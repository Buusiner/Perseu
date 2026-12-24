// Worker que deixa um vídeo leve para caber na conta (painel-nuvem.js o chama só para os que passam do limite).
// Recebe { arquivo, max } e responde { pct }, depois { video } (Blob MP4) ou { motivo }: 'longo', 'formato' ou 'falhou'.
// Lê o MP4 ou MOV, refaz só a imagem em H.264 com WebCodecs e copia o som como está. A taxa sai da duração:
// a maior que cabe no limite. O lado menor vai até 1080 px, ou 720 px quando a taxa é baixa.
const FOLGA = 0.94, TAXA_MAX = 16e6, TAXA_720 = 2.5e6, TAXA_MIN = 1.1e6, CHAVE_S = 2, JANELA = 8 << 20, TENTATIVAS = 3;
const CODECS = ['avc1.64002a', 'avc1.640033', 'avc1.4d002a', 'avc1.42e02a'];

const erro = (motivo) => Object.assign(new Error(motivo), { motivo });

// ---------- Ler o MP4/MOV ----------
const dv = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const nome4 = (b, p) => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
function filhas(b, ini = 0) {
  const l = [], d = dv(b);
  for (let p = ini; p + 8 <= b.length;) {
    let n = d.getUint32(p), cab = 8;
    if (n === 1 && p + 16 <= b.length) { n = Number(d.getBigUint64(p + 8)); cab = 16; } else if (n === 0) n = b.length - p;
    if (n < cab || p + n > b.length) break;
    l.push({ tipo: nome4(b, p + 4), tudo: b.subarray(p, p + n), corpo: b.subarray(p + cab, p + n) });
    p += n;
  }
  return l;
}
const acha = (b, ...caminho) => caminho.reduce((c, t) => c && filhas(c).find((x) => x.tipo === t)?.corpo, b);

async function leMoov(arq) {
  for (let p = 0; p + 8 <= arq.size;) {
    const cab = new Uint8Array(await arq.slice(p, p + 16).arrayBuffer()), d = dv(cab);
    let n = d.getUint32(0);
    if (n === 1 && cab.length === 16) n = Number(d.getBigUint64(8)); else if (n === 0) n = arq.size - p;
    if (n < 8) break;
    if (nome4(cab, 4) === 'moov') return filhas(new Uint8Array(await arq.slice(p, p + n).arrayBuffer()))[0]?.corpo;
    p += n;
  }
  return null;
}

// Tabela de pares (quantos, valor) aberta em uma lista
function abre(b, com) {
  const d = dv(b), l = [];
  for (let i = 0, n = d.getUint32(4); i < n; i++) for (let k = d.getUint32(8 + i * 8), v = com(d, 12 + i * 8); k > 0; k--) l.push(v);
  return l;
}

// Cada amostra: onde está no arquivo, tamanho, tempo de exibição e se é quadro-chave
function amostras(stbl) {
  const t = (n) => acha(stbl, n), stsz = dv(t('stsz')), stsc = dv(t('stsc')), co64 = t('co64'), co = dv(co64 || t('stco'));
  const fixo = stsz.getUint32(4), total = stsz.getUint32(8), blocos = co.getUint32(4), regras = stsc.getUint32(4);
  const dur = abre(t('stts'), (d, p) => d.getUint32(p)), desvio = t('ctts') ? abre(t('ctts'), (d, p) => d.getInt32(p)) : [];
  const stss = t('stss'), chaves = stss && new Set(Array.from({ length: dv(stss).getUint32(4) }, (_, i) => dv(stss).getUint32(8 + i * 4) - 1));
  const l = [];
  let dts = 0, regra = 0;
  for (let c = 0; c < blocos && l.length < total; c++) {
    while (regra + 1 < regras && stsc.getUint32(8 + (regra + 1) * 12) <= c + 1) regra++;
    let p = co64 ? Number(co.getBigUint64(8 + c * 8)) : co.getUint32(8 + c * 4);
    for (let k = stsc.getUint32(12 + regra * 12); k > 0 && l.length < total; k--) {
      const i = l.length, n = fixo || stsz.getUint32(12 + i * 4);
      l.push({ p, n, dts, pts: dts + (desvio[i] || 0), chave: !chaves || chaves.has(i) });
      p += n; dts += dur[i] || 0;
    }
  }
  return l;
}

function codecDe(entrada) {
  const caixas = filhas(entrada.corpo, 78), pega = (t) => caixas.find((x) => x.tipo === t)?.corpo, hex = (x) => x.toString(16);
  const avc = pega('avcC'), hevc = pega('hvcC');
  if (avc) return { codec: 'avc1.' + [avc[1], avc[2], avc[3]].map((x) => hex(x).padStart(2, '0')).join(''), description: avc };
  if (!hevc) return null;
  let compat = 0;
  for (let i = 0, v = dv(hevc).getUint32(2); i < 32; i++) compat = ((compat << 1) | ((v >>> i) & 1)) >>> 0;
  const limites = Array.from(hevc.subarray(6, 12));
  while (limites.length && !limites[limites.length - 1]) limites.pop();
  return {
    codec: ['hvc1', ['', 'A', 'B', 'C'][hevc[1] >> 6] + (hevc[1] & 31), hex(compat), (hevc[1] & 32 ? 'H' : 'L') + hevc[12], ...limites.map(hex)].join('.'),
    description: hevc,
  };
}

function trilhas(moov) {
  if (filhas(moov).some((x) => x.tipo === 'mvex')) throw erro('formato'); // MP4 em fragmentos: as amostras não estão no moov
  return filhas(moov).filter((x) => x.tipo === 'trak').map(({ corpo: trak }) => {
    const mdia = acha(trak, 'mdia'), stbl = acha(mdia, 'minf', 'stbl'), mdhd = acha(mdia, 'mdhd'), stsd = stbl && acha(stbl, 'stsd');
    if (!stsd || !mdhd) return null;
    return { trak, stbl, mdhd, tipo: nome4(acha(mdia, 'hdlr'), 8), entrada: filhas(stsd, 8)[0], escala: dv(mdhd).getUint32(mdhd[0] ? 20 : 12) };
  }).filter((t) => t && t.entrada);
}

// Lê o arquivo em janelas: as amostras vizinhas saem da mesma leitura
function leitor(arq) {
  let ini = 0, buf = new Uint8Array(0);
  return async ({ p, n }) => {
    if (p < ini || p + n > ini + buf.length) { ini = p; buf = new Uint8Array(await arq.slice(p, p + Math.max(n, JANELA)).arrayBuffer()); }
    if (p + n > ini + buf.length) throw erro('formato');
    return buf.subarray(p - ini, p - ini + n);
  };
}

// ---------- Escrever o MP4 ----------
const junta = (partes) => {
  const r = new Uint8Array(partes.reduce((s, x) => s + x.length, 0));
  partes.reduce((p, x) => { r.set(x, p); return p + x.length; }, 0);
  return r;
};
const u32 = (...l) => { const b = new Uint8Array(l.length * 4), d = dv(b); l.forEach((v, i) => d.setUint32(i * 4, v)); return b; };
const u16 = (...l) => { const b = new Uint8Array(l.length * 2), d = dv(b); l.forEach((v, i) => d.setUint16(i * 2, v)); return b; };
const letras = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const caixa = (tipo, ...partes) => { const c = junta(partes); return junta([u32(c.length + 8), letras(tipo), c]); };
const tabela = (tipo, linhas, versao = 0) => caixa(tipo, u32(versao << 24, linhas.length), u32(...linhas.flat()));
function pares(valores) {
  const l = [];
  valores.forEach((v) => { const u = l[l.length - 1]; if (u && u[1] === v) u[0]++; else l.push([1, v]); });
  return l;
}

// Cores do vídeo pronto, para o player não ter de adivinhar
function cores(c) {
  if (!c) return [];
  const n = (mapa, v) => mapa[v] || 2;
  return [caixa('colr', letras('nclx'), u16(n({ bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9 }, c.primaries), n({ bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }, c.transfer), n({ rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6, 'bt2020-ncl': 9 }, c.matrix)), Uint8Array.of(c.fullRange ? 128 : 0))];
}
function entradaVideo(cfg, L, A) {
  return caixa('avc1', new Uint8Array(6), u16(1), new Uint8Array(16), u16(L, A), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff),
    caixa('avcC', new Uint8Array(cfg.description)), ...cores(cfg.colorSpace));
}
// O som não muda; só a descrição é refeita, porque a do MOV tem outro formato
function entradaSom(b) {
  const d = dv(b), versao = d.getUint16(8), p = [...b.keys()].find((i) => nome4(b, i + 4) === 'esds');
  if (p === undefined) throw erro('formato');
  const canais = versao === 2 ? d.getUint32(40) : d.getUint16(16), taxa = versao === 2 ? d.getFloat64(32) : d.getUint32(24) >>> 16;
  return caixa('mp4a', new Uint8Array(6), u16(1), new Uint8Array(8), u16(canais, 16, 0, 0), u32((taxa < 65536 ? taxa : 0) * 65536), b.slice(p, p + d.getUint32(p)));
}
// Os cortes de começo e fim continuam; o tempo do vídeo pronto começa em zero, por isso o desconto
function cortes(trak, desconto) {
  const elst = acha(trak, 'edts', 'elst');
  if (!elst) return [];
  const b = elst.slice(), d = dv(b), v1 = b[0] === 1;
  for (let i = 0, n = d.getUint32(4); i < n; i++) {
    if (v1) { const p = 16 + i * 20, t = d.getBigInt64(p); if (t >= 0n) d.setBigInt64(p, t > BigInt(desconto) ? t - BigInt(desconto) : 0n); }
    else { const p = 12 + i * 12, t = d.getInt32(p); if (t >= 0) d.setInt32(p, Math.max(0, t - desconto)); }
  }
  return [caixa('edts', caixa('elst', b))];
}

function monta(moov, video, som, feito) {
  const { quadros, cfg, L, A, L0 } = feito, ordem = quadros.map((q) => q.pts).sort((a, b) => a - b), zero = ordem[0];
  const passo = ordem.map((t, i) => (i + 1 < ordem.length ? ordem[i + 1] - t : i ? t - ordem[i - 1] : 1));
  const tkhd = acha(video.trak, 'tkhd').slice(), medidas = dv(tkhd), fim = tkhd.length;
  [fim - 8, fim - 4].forEach((p) => medidas.setUint32(p, Math.round(medidas.getUint32(p) * (L / L0))));

  // Som e imagem em blocos de meio segundo, um depois do outro
  const fila = [{ l: quadros.map((q, i) => ({ dados: q.dados, n: q.dados.length, t: (ordem[i] - zero) / video.escala })), blocos: [] }];
  if (som) fila.push({ l: som.dados.map((dados, i) => ({ dados, n: dados.length, t: som.amostras[i].dts / som.escala })), blocos: [] });
  const corpo = [];
  let total = 0;
  for (let ate = 0.5; fila.some((f) => (f.i || 0) < f.l.length); ate += 0.5) for (const f of fila) {
    const bloco = { p: total, n: 0 };
    while ((f.i || 0) < f.l.length && f.l[f.i || 0].t < ate) { const x = f.l[f.i || 0]; corpo.push(x.dados); total += x.n; bloco.n++; f.i = (f.i || 0) + 1; }
    if (bloco.n) f.blocos.push(bloco);
  }
  const lugar = (f, base) => [
    tabela('stsc', f.blocos.map((b, i) => [i + 1, b.n, 1]).filter((x, i, l) => !i || l[i - 1][1] !== x[1])),
    caixa('stsz', u32(0, 0, f.l.length), u32(...f.l.map((x) => x.n))),
    tabela('stco', f.blocos.map((b) => [base + b.p])),
  ];
  const trilha = (t, cab, edicao, tipo, cabMidia, stbl) => caixa('trak', caixa('tkhd', cab), ...edicao, caixa('mdia', caixa('mdhd', t.mdhd),
    caixa('hdlr', u32(0, 0), letras(tipo), new Uint8Array(13)),
    caixa('minf', cabMidia, caixa('dinf', caixa('dref', u32(0, 1), caixa('url ', u32(1)))), caixa('stbl', ...stbl))));
  const cabeca = (base) => caixa('moov', caixa('mvhd', acha(moov, 'mvhd')),
    trilha(video, tkhd, cortes(video.trak, zero), 'vide', caixa('vmhd', u32(1, 0, 0)), [
      caixa('stsd', u32(0, 1), entradaVideo(cfg, L, A)), tabela('stts', pares(passo)),
      ...(quadros.some((q, i) => q.pts !== ordem[i]) ? [tabela('ctts', pares(quadros.map((q, i) => q.pts - ordem[i])), 1)] : []),
      tabela('stss', quadros.flatMap((q, i) => (q.chave ? [[i + 1]] : []))), ...lugar(fila[0], base)]),
    ...(som ? [trilha(som, acha(som.trak, 'tkhd'), cortes(som.trak, 0), 'soun', caixa('smhd', u32(0, 0)), [
      caixa('stsd', u32(0, 1), entradaSom(som.entrada.corpo)), caixa('stts', acha(som.stbl, 'stts')), ...lugar(fila[1], base)])] : []));
  const ftyp = caixa('ftyp', letras('isom'), u32(512), letras('isomiso2avc1mp41'));
  const base = ftyp.length + cabeca(0).length + 8;
  return new Blob([ftyp, cabeca(base), u32(total + 8), letras('mdat'), ...corpo], { type: 'video/mp4' });
}

// ---------- Refazer a imagem ----------
async function codifica(arq, video, taxa, lado, avisa) {
  const { amostras: l, escala, entrada, origem } = video, e = dv(entrada.corpo), L0 = e.getUint16(24), A0 = e.getUint16(26);
  const k = Math.min(1, lado / Math.min(L0, A0)), par = (x) => Math.max(2, Math.round((x * k) / 2) * 2), L = par(L0), A = par(A0);
  const us = (pts) => Math.round((pts * 1e6) / escala), ptsDe = new Map(l.map((a) => [us(a.pts), a.pts]));
  const tempos = l.map((a) => a.pts), dura = (Math.max(...[tempos[0], tempos[tempos.length - 1]]) - tempos[0]) / escala || 1;
  const base = { width: L, height: A, bitrate: Math.round(taxa), framerate: Math.max(1, Math.min(120, Math.round(l.length / dura))), avc: { format: 'avc' }, latencyMode: 'quality' };
  let saida = null;
  for (const codec of CODECS) if (!saida && (await VideoEncoder.isConfigSupported({ ...base, codec })).supported) saida = { ...base, codec };
  if (!saida) throw erro('formato');

  const quadros = [];
  let cfg = null, falha = null, acorda = null, tela = null, chaveEm = -Infinity, direto = null;
  const segue = () => { if (acorda) { acorda(); acorda = null; } }, caiu = (err) => { falha = falha || err; segue(); };
  const enc = new VideoEncoder({
    error: caiu,
    output(q, meta) {
      if (meta && meta.decoderConfig) cfg = meta.decoderConfig;
      const dados = new Uint8Array(q.byteLength); q.copyTo(dados);
      quadros.push({ dados, pts: ptsDe.get(q.timestamp), chave: q.type === 'key' });
      if (quadros.length % 15 === 0) avisa(quadros.length / l.length);
    },
  });
  const dec = new VideoDecoder({
    error: caiu,
    output(f) {
      let q = f;
      try {
        if (falha) return;
        // HDR (iPhone) e vídeo maior que o necessário passam pela tela, que ajusta cor e tamanho; o resto vai direto
        if (direto === null) direto = k === 1 && !/^(pq|hlg|smpte2084|arib-std-b67)$/.test((f.colorSpace && f.colorSpace.transfer) || '') && !/P10|P12/.test(f.format || '');
        if (!direto) {
          if (!tela) { tela = new OffscreenCanvas(L, A).getContext('2d', { alpha: false }); tela.imageSmoothingQuality = 'high'; }
          tela.drawImage(f, 0, 0, L, A);
          q = new VideoFrame(tela.canvas, { timestamp: f.timestamp, alpha: 'discard' });
        }
        const chave = f.timestamp - chaveEm >= CHAVE_S * 1e6;
        if (chave) chaveEm = f.timestamp;
        enc.encode(q, { keyFrame: chave });
      } catch (err) { caiu(err); } finally { f.close(); if (q !== f) q.close(); }
    },
  });
  enc.ondequeue = dec.ondequeue = segue;
  try {
    enc.configure(saida); dec.configure({ ...origem, codedWidth: L0, codedHeight: A0 });
    const pega = leitor(arq);
    for (const a of l) {
      const data = await pega(a);
      while (!falha && dec.decodeQueueSize + enc.encodeQueueSize > 12) await new Promise((ok) => { acorda = ok; });
      if (falha) throw falha;
      dec.decode(new EncodedVideoChunk({ type: a.chave ? 'key' : 'delta', timestamp: us(a.pts), data }));
    }
    await dec.flush(); await enc.flush();
    if (falha) throw falha;
  } finally { [dec, enc].forEach((c) => { if (c.state !== 'closed') c.close(); }); }
  // Quadro perdido no caminho deixaria imagem e som fora de sincronia
  if (!cfg || quadros.length < l.length * 0.98 || quadros.some((q) => q.pts === undefined)) throw erro('falhou');
  return { quadros, cfg, L, A, L0 };
}

async function deixaLeve(arq, max, avisa) {
  if (typeof VideoEncoder === 'undefined' || typeof OffscreenCanvas === 'undefined') throw erro('formato');
  const moov = await leMoov(arq);
  if (!moov) throw erro('formato');
  const todas = trilhas(moov), video = todas.find((t) => t.tipo === 'vide'), sons = todas.filter((t) => t.tipo === 'soun'), som = sons.find((t) => t.entrada.tipo === 'mp4a');
  // Som que não dá para copiar (sem compressão, por exemplo) não pode sumir calado
  if (!video || (sons.length && !som)) throw erro('formato');
  video.origem = codecDe(video.entrada);
  if (!video.origem || !(await VideoDecoder.isConfigSupported(video.origem)).supported) throw erro('formato');
  video.amostras = amostras(video.stbl);
  if (!video.amostras.length) throw erro('formato');
  let pesoSom = 0;
  if (som) {
    som.amostras = amostras(som.stbl); som.dados = [];
    const pega = leitor(arq);
    for (const a of som.amostras) { som.dados.push((await pega(a)).slice()); pesoSom += a.n; }
  }
  const ultima = video.amostras[video.amostras.length - 1], segundos = Math.max(0.1, ultima.dts / video.escala);
  let taxa = Math.min(TAXA_MAX, ((max * FOLGA - pesoSom) * 8) / segundos);
  for (let i = 0; i < TENTATIVAS; i++) {
    if (taxa < TAXA_MIN) throw erro('longo');
    const lado = taxa < TAXA_720 || i === TENTATIVAS - 1 ? 720 : 1080;
    const pronto = monta(moov, video, som, await codifica(arq, video, taxa, lado, avisa));
    if (pronto.size <= max) return pronto;
    taxa *= (max / pronto.size) * 0.92; // o codificador passou da taxa pedida: tenta de novo com menos
  }
  throw erro('falhou');
}

if (typeof WorkerGlobalScope !== 'undefined') {
  onmessage = ({ data }) => deixaLeve(data.arquivo, data.max, (p) => postMessage({ pct: Math.min(99, Math.round(p * 100)) }))
    .then((video) => postMessage({ video }), (err) => { console.error('[video-leve]', err); postMessage({ motivo: err.motivo || 'falhou' }); });
}

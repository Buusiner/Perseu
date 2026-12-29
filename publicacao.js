// Publicação automática no TikTok, no horário agendado.
// A Vercel chama GET /api/auth/tiktok-agendados a cada 15 minutos (vercel.json → schedules), com o CRON_SECRET.
// Cada rodada acompanha os envios que o TikTok ainda processa e publica os vídeos que passaram da hora.
//
// O que a pessoa escolheu ao agendar fica no vídeo, em onboarding.dados.videos (regras do TikTok: a privacidade é dela,
// sem valor padrão; comentários, Duet e Stitch começam desligados; conteúdo de marca não pode ser "só eu"):
//   v.publicar = { legenda, marcaPropria, marcaParceria, aceitoEm: ms em que confirmou,
//                  contas: [{ open_id, nome, privacidade, comentarios, duet, stitch }] }
// Sem essas escolhas o vídeo não sai sozinho: o job grava o erro e a pessoa publica pela página Vídeos.
// A fila fica na tabela tiktok_publicacoes (supabase/publicacao.sql): uma linha por vídeo, conta e horário,
// o que impede publicar duas vezes quando a Vercel repete a chamada.
// No vídeo o job grava: v.tratado (o horário que ele já pegou), v.publicando (0 a 100) e, no fim, v.publicado e
// v.publicadoEm = [{rede,user,url,erro}], ou v.erro e v.erroEm quando nenhuma conta recebeu (ver painel-avisos.js).
const crypto = require('crypto');
const { banco, acesso, chama, linkDoVideo, ERROS, motivoFalha, PRIVACIDADES } = require('./tiktok');
const { podeUsar, SEM_PLANO } = require('./assinatura');
const { contaBloqueada } = require('./auth');
const { limites, contasCobertas, cabe, coube, TEXTO } = require('./limites');

const MIN = 6e4, HORA = 60 * MIN;
const ATRASO_MAX = 2 * HORA; // passou disso sem sair, o vídeo não é mais publicado: o post fora de hora pode não servir
const JANELA = 24 * HORA; // vídeos vencidos há mais tempo que isso ficam como estão (de antes do job existir)
const PRESO = 15 * MIN; // envio sem publish_id há mais tempo que isso: a rodada caiu no meio
const PROCESSA_MAX = 24 * HORA;
const POR_RODADA = 60, LADO_A_LADO = 6; // pessoas atendidas ao mesmo tempo
const PRAZO = 45e3;
const MAX_CONTAS = 20; // por vídeo

const okConta = (s) => /^[\w.-]{1,128}$/.test(String(s || ''));
const noAr = () => ['CRON_SECRET', 'SUPABASE_SERVICE_ROLE_KEY', 'TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'].every((k) => (process.env[k] || '').trim());

// As escolhas de publicação, conferidas. null se faltar alguma coisa que só a pessoa pode decidir.
function escolhas(p) {
  if (!p || typeof p !== 'object' || !(Number(p.aceitoEm) > 0)) return null;
  const marcaParceria = !!p.marcaParceria;
  const contas = (Array.isArray(p.contas) ? p.contas : []).slice(0, MAX_CONTAS)
    .filter((c) => c && okConta(c.open_id) && PRIVACIDADES.includes(c.privacidade))
    .map((c) => ({ open_id: c.open_id, nome: String(c.nome || '').slice(0, 80), privacidade: c.privacidade, comentarios: !!c.comentarios, duet: !!c.duet, stitch: !!c.stitch }));
  if (!contas.length || new Set(contas.map((c) => c.open_id)).size !== contas.length) return null;
  if (marcaParceria && contas.some((c) => c.privacidade === 'SELF_ONLY')) return null;
  return { legenda: String(p.legenda || '').slice(0, 2200), marcaPropria: !!p.marcaPropria, marcaParceria, aceitoEm: Number(p.aceitoEm), contas };
}

// Muda um vídeo na lista da pessoa sem apagar o que outra gravação fez no meio: só grava se a linha não mudou
// desde a leitura (atualizado_em), senão lê de novo. muda(v) devolve o vídeo novo, ou null para não mexer.
// Devolve true só se gravou.
async function noVideo(uid, id, muda) {
  for (let i = 0; i < 3; i++) {
    const l = await banco(`/onboarding?user_id=eq.${uid}&select=dados,atualizado_em`);
    const linha = l.ok && Array.isArray(l.body) && l.body[0];
    if (!linha) return false;
    const dados = linha.dados || {}, videos = Array.isArray(dados.videos) ? dados.videos : [];
    const k = videos.findIndex((v) => v && v.id === id), novo = k > -1 && muda(videos[k]);
    if (!novo) return false;
    const lista = videos.slice();
    lista[k] = { ...novo, mudou: Date.now() };
    const r = await banco(`/onboarding?user_id=eq.${uid}&atualizado_em=eq.${encodeURIComponent(linha.atualizado_em)}&select=user_id`, {
      method: 'PATCH', headers: { prefer: 'return=representation' },
      body: JSON.stringify({ dados: { ...dados, videos: lista }, atualizado_em: new Date().toISOString() }),
    });
    if (r.ok && Array.isArray(r.body) && r.body.length) return true;
    if (!r.ok) { console.error('[publicacao] não consegui gravar o vídeo:', r.status, JSON.stringify(r.body).slice(0, 200)); return false; }
  }
  console.error('[publicacao] o vídeo mudou três vezes seguidas durante a gravação:', id);
  return false;
}

const sem = (v, ...ks) => { const o = { ...v }; ks.forEach((k) => delete o[k]); return o; };
const erroNoVideo = (uid, v, erro) => noVideo(uid, v.id, (x) => (x.agendado === v.agendado && !x.publicado ? { ...sem(x, 'publicando'), tratado: v.agendado, erro, erroEm: Date.now() } : null));

const fila = (filtro, opts) => banco('/tiktok_publicacoes?' + filtro, opts);
async function anota(p, campos) {
  const r = await fila(`user_id=eq.${p.user_id}&video_id=eq.${encodeURIComponent(p.video_id)}&open_id=eq.${encodeURIComponent(p.open_id)}&agendado=eq.${p.agendado}`, {
    method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ ...campos, atualizado_em: new Date().toISOString() }),
  });
  if (!r.ok) console.error('[publicacao] não consegui anotar na fila:', r.status, JSON.stringify(r.body).slice(0, 200));
  Object.assign(p, campos);
}
const falhou = (p, erro) => anota(p, { estado: 'falhou', erro: String(erro).slice(0, 300) });

// Entrega um vídeo a uma conta: confere a conta de novo (regra do TikTok: creator_info logo antes de cada post) e pede o Direct Post.
async function envia(p, v, e) {
  const c = e.contas.find((x) => x.open_id === p.open_id);
  const tok = await acesso(p.user_id, p.open_id);
  if (!tok) return falhou(p, 'A conexão com essa conta do TikTok expirou. Conecte de novo em Contas.');
  const info = await chama(tok, '/post/publish/creator_info/query/');
  if (!info.ok) return falhou(p, ERROS[info.erro && info.erro.code] || 'O TikTok não respondeu na hora de publicar.');
  const d = info.data;
  await anota(p, { usuario: String(d.creator_username || '').slice(0, 80), nome: String(d.creator_nickname || c.nome || '').slice(0, 80) });
  if (!(d.privacy_level_options || []).includes(c.privacidade)) return falhou(p, 'A privacidade escolhida não está mais disponível nessa conta. Publique pela página Vídeos.');
  if (d.max_video_post_duration_sec && v.duracao > d.max_video_post_duration_sec) return falhou(p, `Esse vídeo é mais longo do que essa conta aceita (${d.max_video_post_duration_sec} s).`);
  const video_url = await linkDoVideo('', `${p.user_id}/biblioteca/${v.id}.${v.ext}`);
  if (!video_url) return falhou(p, 'Não achei o arquivo do vídeo na conta.');
  // O que a conta desligou no TikTok fica desligado, mesmo que a pessoa tenha ligado ao agendar.
  const r = await chama(tok, '/post/publish/video/init/', {
    post_info: { title: e.legenda, privacy_level: c.privacidade,
      disable_comment: !c.comentarios || !!d.comment_disabled, disable_duet: !c.duet || !!d.duet_disabled, disable_stitch: !c.stitch || !!d.stitch_disabled,
      brand_content_toggle: e.marcaParceria, brand_organic_toggle: e.marcaPropria },
    source_info: { source: 'PULL_FROM_URL', video_url },
  });
  if (!r.ok) {
    console.error('[publicacao] TikTok recusou:', r.erro && r.erro.code, r.erro && r.erro.message);
    return falhou(p, ERROS[r.erro && r.erro.code] || 'O TikTok recusou o envio.');
  }
  return anota(p, { estado: 'processando', publish_id: String(r.data.publish_id || '') });
}

// Pergunta ao TikTok como está um envio que ele ainda processa.
async function acompanha(p) {
  const idade = Date.now() - new Date(p.criado_em).getTime();
  if (p.estado === 'enviando') return idade > PRESO && falhou(p, 'Não deu para confirmar se o TikTok recebeu o vídeo. Confira no app do TikTok antes de publicar de novo.');
  const tok = await acesso(p.user_id, p.open_id);
  const r = tok && (await chama(tok, '/post/publish/status/fetch/', { publish_id: p.publish_id }));
  const st = r && r.ok ? r.data.status : '';
  if (st === 'PUBLISH_COMPLETE') {
    const post = (r.data.publicaly_available_post_id || [])[0];
    // O envio feito na página Vídeos não passa por envia(), então o @ ainda falta. A página Métricas liga o vídeo ao post por esta url.
    const info = post && !p.usuario ? await chama(tok, '/post/publish/creator_info/query/') : null;
    const usuario = p.usuario || String((info && info.data.creator_username) || '').slice(0, 80);
    return anota(p, { estado: 'publicado', usuario, url: post && usuario ? `https://www.tiktok.com/@${usuario}/video/${post}` : '' });
  }
  if (st === 'FAILED') return falhou(p, motivoFalha(r.data.fail_reason));
  if (st === 'SEND_TO_USER_INBOX') return falhou(p, 'O TikTok mandou o vídeo para a caixa de entrada do app. Termine de publicar por lá.');
  if (idade > PROCESSA_MAX) return falhou(p, 'O TikTok não terminou de processar o vídeo. Confira no app do TikTok.');
}

// Passa para o vídeo o que a fila diz das contas dele.
async function fecha(uid, id, agendado) {
  const l = await fila(`user_id=eq.${uid}&video_id=eq.${encodeURIComponent(id)}&agendado=eq.${agendado}&select=estado,nome,usuario,url,erro`);
  const ps = l.ok && Array.isArray(l.body) ? l.body : [];
  if (!ps.length) return;
  const abertos = ps.filter((p) => p.estado === 'enviando' || p.estado === 'processando').length;
  const em = ps.map((p) => ({ rede: 'tiktok', user: p.usuario || p.nome || 'TikTok', ...(p.url ? { url: p.url } : {}), ...(p.estado === 'falhou' ? { erro: p.erro } : {}) }));
  const saiu = ps.some((p) => p.estado === 'publicado');
  await noVideo(uid, id, (v) => {
    if (v.agendado !== agendado || v.publicado) return null;
    if (abertos) return { ...sem(v, 'erro', 'erroEm'), tratado: agendado, publicando: Math.round(((ps.length - abertos) / ps.length) * 100) };
    const base = { ...sem(v, 'publicando', 'erro', 'erroEm'), tratado: agendado, publicadoEm: em };
    return saiu ? { ...base, publicado: Date.now() } : { ...base, erro: em.find((x) => x.erro).erro, erroEm: Date.now() };
  });
}

// Vídeos que passaram da hora e o job ainda não pegou.
const vencido = (v, agora) => v && v.agendado > 0 && v.agendado <= agora && agora - v.agendado < JANELA && !v.publicado && typeof v.publicando !== 'number' && v.tratado !== v.agendado;

// O motivo de o plano não deixar este envio sair, ou ''
async function noPlano(p, plano) {
  // A conta que saiu do Perseu segue para envia(), que explica melhor
  if (!plano.cobertas.includes(p.open_id) && (await acesso(p.user_id, p.open_id))) return TEXTO.contas(plano.contas);
  return (await coube(p.user_id, plano.videos, p)) ? '' : TEXTO.videos(plano.videos);
}

// Devolve quantos envios esta rodada pegou, ou -1 quando o vídeo não vai para a fila (o erro já ficou nele).
async function pegaVideo(uid, v, agora) {
  const e = escolhas(v.publicar);
  const erro = agora - v.agendado > ATRASO_MAX ? 'O horário passou faz tempo e o vídeo não saiu. Agende de novo ou publique pela página Vídeos.'
    : !e ? 'Faltaram as escolhas de publicação do TikTok (quem pode ver o vídeo), então ele não saiu sozinho. Publique pela página Vídeos.'
      : !v.ext ? 'O arquivo do vídeo não está na conta. Envie de novo na página Vídeos.' : '';
  if (erro) { await erroNoVideo(uid, v, erro); return -1; }
  // Sem resposta do banco, o vídeo espera a próxima rodada
  const plano = await limites(uid).then(async (l) => ({ ...l, cobertas: await contasCobertas(uid, l.contas) })).catch((err) => { console.error('[publicacao]', err.message); return null; });
  if (!plano) return 0;
  // A chave da fila (usuário, vídeo, conta, horário) é única: se outra rodada já pegou, nada volta e nada sai em dobro.
  const r = await fila('on_conflict=user_id,video_id,open_id,agendado&select=*', {
    method: 'POST', headers: { prefer: 'resolution=ignore-duplicates,return=representation' },
    body: JSON.stringify(e.contas.map((c) => ({ user_id: uid, video_id: v.id, open_id: c.open_id, agendado: v.agendado, nome: c.nome, estado: 'enviando' }))),
  });
  if (!r.ok) { console.error('[publicacao] fila recusou:', r.status, JSON.stringify(r.body).slice(0, 200)); return 0; }
  const pegos = Array.isArray(r.body) ? r.body : [];
  if (!pegos.length) return 0;
  // Se a pessoa mudou o horário, tirou do calendário ou apagou o vídeo depois da leitura, nada sai
  const marcou = await noVideo(uid, v.id, (x) => (x.agendado === v.agendado && !x.publicado ? { ...sem(x, 'erro', 'erroEm'), tratado: v.agendado, publicando: 0 } : null));
  if (!marcou) { for (const p of pegos) await falhou(p, 'O vídeo mudou antes do envio, então nada foi publicado.'); return pegos.length; }
  for (const p of pegos) await noPlano(p, plano).then((fora) => (fora ? falhou(p, fora) : envia(p, v, e))).catch((err) => falhou(p, 'Algo falhou no envio ao TikTok.').then(() => console.error('[publicacao] envio caiu:', err && err.message)));
  return pegos.length;
}

// Publica um vídeo na hora (pedido no chat): v já está gravado na conta, com v.agendado = agora e as escolhas.
// Usa a mesma fila do horário marcado, e a rodada seguinte acompanha o que o TikTok ainda processa.
// antes é o vídeo como estava: se nada entrar na fila, o horário que ele tinha volta.
async function publicaJa(uid, v, antes) {
  // Conferido antes de entrar na fila: sem vaga hoje, o vídeo volta a como estava
  const max = await limites(uid).catch(() => null), alvo = ((v.publicar && v.publicar.contas) || []).map((c) => c.open_id);
  const cheio = max && !(await cabe(uid, max.videos, v.id, alvo).catch(() => true)) ? TEXTO.videos(max.videos) : '';
  const n = cheio ? 0 : await pegaVideo(uid, v, Date.now());
  if (n < 1) {
    const volta = antes.agendado > Date.now() ? { agendado: antes.agendado, ...(antes.publicar ? { publicar: antes.publicar } : {}) } : {};
    if (!n) await noVideo(uid, v.id, (x) => (x.agendado === v.agendado && !x.tratado ? { ...sem(x, 'agendado', 'publicar', 'paraContas'), ...volta, ...(volta.agendado && antes.paraContas ? { paraContas: antes.paraContas } : {}) } : null));
    return { ok: false, erro: cheio || 'Não consegui começar o envio ao TikTok. Nada foi publicado.' };
  }
  await fecha(uid, v.id, v.agendado);
  const l = await fila(`user_id=eq.${uid}&video_id=eq.${encodeURIComponent(v.id)}&agendado=eq.${v.agendado}&select=estado,nome,usuario,erro`);
  const contas = (l.ok && Array.isArray(l.body) ? l.body : []).map((p) => ({ conta: p.usuario || p.nome, ...(p.estado === 'falhou' ? { erro: p.erro } : { estado: 'enviado' }) }));
  const falhas = contas.filter((c) => c.erro);
  return contas.length && falhas.length === contas.length ? { ok: false, erro: falhas[0].erro, contas } : { ok: true, contas };
}

// Várias pessoas ao mesmo tempo, mas os vídeos de cada uma em fila: a chave do TikTok dela não pode ser renovada duas vezes juntas.
async function ladoALado(pessoas, faz) {
  const fila = pessoas.slice();
  await Promise.all(Array.from({ length: LADO_A_LADO }, async () => {
    while (fila.length) await faz(fila.shift()).catch((err) => console.error('[publicacao] uma pessoa ficou para a próxima rodada:', err && err.message));
  }));
}
function porPessoa(itens, dono) {
  const m = new Map();
  for (const x of itens) m.set(dono(x), [...(m.get(dono(x)) || []), x]);
  return [...m.values()];
}

// As contas com vídeo vencido, a mais atrasada primeiro. O Supabase entrega até 1.000 linhas por vez, então lê em partes.
async function comVencidos(agora) {
  const PARTE = 500, achadas = [];
  for (let depois = ''; ;) {
    const r = await banco(`/onboarding?select=user_id,videos:dados->videos&dados->videos=not.is.null&order=user_id.asc&limit=${PARTE}${depois && '&user_id=gt.' + depois}`);
    if (!r.ok || !Array.isArray(r.body)) return null;
    for (const c of r.body) {
      const vencidos = (Array.isArray(c.videos) ? c.videos : []).filter((x) => vencido(x, agora)).sort((a, b) => a.agendado - b.agendado);
      if (vencidos.length) achadas.push({ user_id: c.user_id, vencidos });
    }
    if (r.body.length < PARTE) return achadas.sort((a, b) => a.vencidos[0].agendado - b.vencidos[0].agendado);
    depois = r.body[PARTE - 1].user_id;
  }
}

async function rodada() {
  const ate = Date.now() + PRAZO, mexidos = new Map(), feito = { acompanhados: 0, enviados: 0 };
  const marca = (p) => mexidos.set(`${p.user_id}|${p.video_id}|${p.agendado}`, [p.user_id, p.video_id, p.agendado]);

  const ab = await fila('estado=in.(enviando,processando)&select=*&order=criado_em.asc&limit=300');
  if (!ab.ok) return { ok: false, erro: 'Não li a fila de publicação (falta rodar supabase/publicacao.sql?).' };
  await ladoALado(porPessoa(ab.body || [], (p) => p.user_id), async (envios) => {
    for (const p of envios) {
      if (Date.now() > ate) return;
      await acompanha(p).catch((err) => console.error('[publicacao] acompanhar caiu:', err && err.message));
      marca(p); feito.acompanhados++;
    }
  });

  const agora = Date.now();
  // shortcut: lê os vídeos de todas as contas a cada rodada; com dezenas de milhares, guardar os vencidos numa tabela própria
  const contas = await comVencidos(agora);
  if (!contas) return { ok: false, erro: 'Não li os vídeos das contas.' };
  await ladoALado(contas, async (c) => {
    const cheia = () => Date.now() > ate || feito.enviados >= POR_RODADA;
    if (cheia()) return;
    // Sem resposta do banco, os vídeos esperam a próxima rodada
    const [pode, bloqueada] = await Promise.all([podeUsar(c.user_id), contaBloqueada(c.user_id)]).catch(() => [null]);
    if (pode === null) return;
    for (const v of c.vencidos) {
      if (cheia()) return;
      if (!pode || bloqueada) { await erroNoVideo(c.user_id, v, bloqueada ? 'A conta está bloqueada.' : SEM_PLANO); continue; }
      // Mesmo sem envio novo (outra rodada pegou), a fila diz como o vídeo está
      const n = await pegaVideo(c.user_id, v, agora);
      if (n >= 0) marca({ user_id: c.user_id, video_id: v.id, agendado: v.agendado });
      feito.enviados += Math.max(n, 0);
    }
  });

  await ladoALado(porPessoa([...mexidos.values()], ([uid]) => uid), async (videos) => { for (const [uid, id, agendado] of videos) await fecha(uid, id, agendado); });
  return { ok: true, ...feito };
}

// GET /api/auth/tiktok-agendados — só a Vercel chama, com Authorization: Bearer <CRON_SECRET>.
async function agendados(req, res) {
  const sj = (st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  const segredo = (process.env.CRON_SECRET || '').trim();
  if (!segredo) return sj(503, { erro: 'falta CRON_SECRET' });
  const veio = Buffer.from(String(req.headers.authorization || '')), certo = Buffer.from('Bearer ' + segredo);
  if (veio.length !== certo.length || !crypto.timingSafeEqual(veio, certo)) return sj(401, {});
  if (req.method !== 'GET' && req.method !== 'POST') return sj(405, {});
  const r = await rodada().catch((err) => { console.error('[publicacao] rodada caiu:', err && err.stack); return { ok: false }; });
  // Caronas no único horário marcado do site; uma falha aqui não muda o resultado da publicação
  await require('./suporte').limpaImagens().catch((err) => console.error('[suporte] limpeza das imagens:', err.message));
  // Por último, porque cada leitura pode levar mais de um minuto
  await require('./metricas').rodada().catch((err) => console.error('[metricas] leituras automáticas:', err.message));
  sj(r.ok ? 200 : 503, r);
}

module.exports = { agendados, escolhas, noAr, publicaJa };

// POST /api/chat — conversa com o Perseu (Google Gemini). A resposta volta aos pedaços (texto puro),
// para a página do chat ir mostrando enquanto o modelo escreve.
// Variáveis: GEMINI_API_KEY (obrigatória) e GEMINI_MODEL (opcional; padrão gemini-3.5-flash).
const { currentUser, readBody, lerOnboarding } = require('./auth');

// Se o modelo principal estiver lotado ou fora do ar, tenta o mais leve.
const modelos = () => [...new Set([(process.env.GEMINI_MODEL || '').trim() || 'gemini-3.5-flash', 'gemini-3.5-flash-lite'])];
// Cada tentativa: modelo e quanto esperar o começo da resposta (a última espera mais)
// e, entre uma e outra, uma pausa que cresce (o Gemini lotado costuma voltar em poucos segundos)
const tentativas = () => { const m = modelos(), leve = m[m.length - 1]; return [[m[0], 15e3, 0], [leve, 15e3, 800], [m[0], 20e3, 2000], [leve, 15e3, 4000]]; };
const MAX_MSGS = 30, MAX_TXT = 8000, MAX_TOTAL = 60000;

function instrucoes({ dados, nome, agente, formato, videos }) {
  const marca = (dados && dados.marca) || {};
  const linhas = [
    agente
      ? `Seu nome é ${agente}. Você é um agente de IA da equipe do usuário dentro da plataforma Perseu e conversa direto com ele. Apresente-se só como ${agente} e não assine as mensagens.`
      : 'Você é o Perseu, o assistente da plataforma Perseu.',
    'A plataforma cria e publica conteúdo para TikTok e Instagram com agentes de IA: posts, carrosséis, slideshows, legendas e a postagem automática dos vídeos do usuário, além de responder comentários e DMs.',
    'Fale sempre em português do Brasil, num tom próximo e direto. Responda o que foi pedido sem enrolar; use listas e negrito só quando ajudarem a ler.',
    'Quando pedirem um conteúdo (roteiro, legenda, ideias, carrossel), entregue o conteúdo pronto para usar, não só dicas.',
    'Não diga que publicou, agendou ou alterou algo na conta do usuário: aqui você só conversa e escreve. Para publicar, o usuário envia os vídeos na página Vídeos e conecta as redes em Contas.',
  ];
  if (nome) linhas.push(`O nome do usuário é ${nome}.`);
  if (marca.nome) linhas.push(`A marca dele se chama ${marca.nome}.`);
  if (Array.isArray(marca.tom) && marca.tom.length) linhas.push(`Tom de voz da marca: ${marca.tom.join(', ')}.`);
  if (marca.descricao) linhas.push(`Sobre a marca: ${String(marca.descricao).slice(0, 300)}`);
  if (formato) linhas.push(`Formato escolhido para o pedido: ${formato}.`);
  if (videos.length) {
    linhas.push('O usuário está falando destes vídeos da biblioteca dele no Perseu. Use estes dados para responder sobre eles (quando vão ao ar, se já saíram, a duração). Você não assiste ao vídeo: sabe só isto.');
    videos.forEach((v) => linhas.push(`- ${sobreVideo(v)}`));
  }
  return linhas.join('\n');
}

// Os vídeos citados vêm da página só como ids; os dados saem da lista da conta, não do que a página manda.
const quando = (ms) => new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
function sobreVideo(v) {
  const partes = [`"${String(v.titulo || v.nome || 'sem nome').slice(0, 120)}"`];
  if (v.titulo && v.nome) partes.push(`arquivo ${String(v.nome).slice(0, 120)}`);
  if (v.duracao > 0) partes.push(`${Math.round(v.duracao)} s`);
  if (v.criado > 0) partes.push(`enviado em ${quando(v.criado)}`);
  if (v.publicado > 0) partes.push(`publicado em ${quando(v.publicado)}`);
  else if (v.agendado > 0) partes.push(`agendado para ${quando(v.agendado)}`);
  else partes.push('ainda sem data para publicar');
  return partes.join(', ');
}
const videosCitados = (ids, lista) => (Array.isArray(ids) && Array.isArray(lista) ? lista.filter((v) => v && ids.slice(0, 3).includes(v.id)) : []);

// Imagens que o usuário manda: data URL em base64 (a página reduz antes). As mais recentes entram primeiro no limite.
const IMAGEM = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
const MAX_IMGS = 4, MAX_IMGS_TOTAL = 3.5e6;
const imagensDe = (m) => (m.p === 'u' && Array.isArray(m.imgs) ? m.imgs.slice(0, MAX_IMGS).map((u) => IMAGEM.exec(String(u))).filter(Boolean) : []);
const tamanho = (m) => m.parts.reduce((s, p) => s + (p.text ? p.text.length : 0), 0);

// Mensagens vindas da página: [{ p: 'u' | 'm', t: 'texto', imgs?: ['data:image/...'] }].
// Limpa, corta e garante que começa e termina no usuário.
function conversa(lista) {
  let orcamento = MAX_IMGS_TOTAL;
  let msgs = (Array.isArray(lista) ? lista : [])
    .filter((m) => m && (m.p === 'u' || m.p === 'm') && typeof m.t === 'string' && (m.t.trim() || imagensDe(m).length))
    .slice(-MAX_MSGS)
    .reverse()
    .map((m) => {
      const parts = [];
      for (const [, mimeType, data] of imagensDe(m)) {
        if (data.length > orcamento) break;
        orcamento -= data.length;
        parts.push({ inlineData: { mimeType, data } });
      }
      if (m.t.trim()) parts.push({ text: m.t.slice(0, MAX_TXT) });
      return { role: m.p === 'u' ? 'user' : 'model', parts };
    })
    .filter((m) => m.parts.length)
    .reverse();
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  let total = msgs.reduce((s, m) => s + tamanho(m), 0);
  while (msgs.length > 1 && total > MAX_TOTAL) { total -= tamanho(msgs.shift()); while (msgs.length && msgs[0].role !== 'user') total -= tamanho(msgs.shift()); }
  return msgs.length && msgs[msgs.length - 1].role === 'user' ? msgs : null;
}

async function api(req, res, { previa = false, videosPrevia = [] } = {}) {
  const json = (st, o) => { if (res.headersSent) return res.end(); res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  if (req.method !== 'POST') return json(405, { erro: 'Use POST' });
  const chave = (process.env.GEMINI_API_KEY || '').trim();
  if (!chave) return json(503, { erro: 'A IA ainda não está configurada (falta a GEMINI_API_KEY).' });

  // Só quem está logado conversa (a prévia local não tem login e usa uma marca de exemplo).
  let dados = {}, nome = '', cookie;
  if (previa) {
    dados = { marca: { nome: 'Zemly', tom: ['próximo', 'divertido'] } };
    nome = 'Felipe';
  } else {
    const cu = await currentUser(req);
    if (!cu) return json(401, { erro: 'Sua sessão expirou. Entre de novo para continuar.' });
    cookie = cu.cookie;
    const ob = await lerOnboarding(cu);
    dados = (ob.ok && ob.linha && ob.linha.dados) || {};
    const m = cu.user.user_metadata || {};
    nome = String((dados.perfil && dados.perfil.nome) || m.full_name || m.name || '').split(' ')[0];
  }

  const b = await readBody(req, 5e6);
  const contents = conversa(b.mensagens);
  if (!contents) return json(400, { erro: 'Mensagem vazia.' });
  const corta = (s) => (typeof s === 'string' ? s.replace(/[\r\n]+/g, ' ').trim().slice(0, 40) : '');
  const corpo = JSON.stringify({
    systemInstruction: { parts: [{ text: instrucoes({ dados, nome, agente: corta(b.agente), formato: corta(b.formato), videos: videosCitados(b.videos, previa ? videosPrevia : dados.videos) }) }] },
    contents,
    generationConfig: { maxOutputTokens: 4096 },
  });

  // Se quem pediu fechar a página ou parar a resposta, para de pedir ao Gemini também.
  const ctl = new AbortController();
  res.on('close', () => { if (!res.writableFinished) ctl.abort(); });

  // O Gemini às vezes leva um minuto para começar a responder: quem demora perde a vez e o próximo modelo tenta.
  let r, ultimoErro = '';
  for (const [modelo, espera, pausa] of tentativas()) {
    if (pausa && r === null) { await new Promise((ok) => setTimeout(ok, pausa)); if (ctl.signal.aborted) return res.end(); }
    const vez = new AbortController(), relogio = setTimeout(() => vez.abort(), espera);
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:streamGenerateContent?alt=sse`, {
        method: 'POST', signal: AbortSignal.any([ctl.signal, vez.signal]),
        headers: { 'content-type': 'application/json', 'x-goog-api-key': chave },
        body: corpo,
      });
    } catch (e) {
      if (ctl.signal.aborted) return res.end();
      ultimoErro = vez.signal.aborted ? `${modelo}: sem resposta em ${espera / 1000} s` : String(e && e.message || e); r = null; continue;
    } finally { clearTimeout(relogio); }
    if (r.ok) break;
    ultimoErro = `${modelo}: ${r.status} ${(await r.text().catch(() => '')).slice(0, 300)}`;
    if (![404, 429, 500, 503].includes(r.status)) break;
    r = null;
  }
  if (!r || !r.ok) {
    console.error('[chat] Gemini falhou:', ultimoErro);
    const lotado = /\b(429|503)\b|sem resposta/.test(ultimoErro);
    return json(502, { erro: lotado ? 'O Perseu está com muitos pedidos agora. Tente de novo em alguns segundos.' : 'Não consegui responder agora. Tente de novo.' });
  }

  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no', ...(cookie ? { 'set-cookie': cookie } : {}) });
  // Lê o SSE do Gemini ("data: {...}" por evento) e repassa só o texto (sem as partes de raciocínio).
  const dec = new TextDecoder();
  let resto = '', escreveu = false, bloqueado = '';
  const evento = (linha) => {
    if (!linha.startsWith('data:')) return;
    let j; try { j = JSON.parse(linha.slice(5)); } catch { return; }
    const c = j.candidates && j.candidates[0];
    for (const p of (c && c.content && c.content.parts) || []) {
      if (p.text && !p.thought) { res.write(p.text); escreveu = true; }
    }
    if (c && /SAFETY|PROHIBITED|BLOCKLIST/.test(c.finishReason || '')) bloqueado = c.finishReason;
    if (j.promptFeedback && j.promptFeedback.blockReason) bloqueado = j.promptFeedback.blockReason;
  };
  try {
    for await (const pedaco of r.body) {
      resto += dec.decode(pedaco, { stream: true });
      let i;
      while ((i = resto.indexOf('\n')) >= 0) { evento(resto.slice(0, i).trim()); resto = resto.slice(i + 1); }
    }
    evento(resto.trim());
  } catch (e) {
    if (!ctl.signal.aborted) console.error('[chat] resposta cortada:', e && e.message);
  }
  if (!escreveu) res.write(bloqueado ? 'Não posso ajudar com esse pedido. Tente pedir de outro jeito.' : 'Não consegui responder agora. Tente de novo.');
  res.end();
}

module.exports = { api };

// POST /api/chat — conversa com o Perseu (Google Gemini). A resposta volta aos pedaços (texto puro),
// para a página do chat ir mostrando enquanto o modelo escreve. Quando o Perseu usa uma ferramenta (chat-acoes.js),
// os avisos vão no meio do texto entre dois caracteres \u001e, como JSON, na hora em que acontecem:
//   { tipo: 'plano', frase, passos: [{ id, texto, agora }] }  o Gemini pediu as ferramentas (ids únicos na resposta toda)
//   { tipo: 'passo', id, estado: 'fazendo' | 'feito' | 'erro', texto?, agora?, detalhe? }  um passo começou ou terminou
//   { acao, id, nome, quando, legenda }  o que mudou nos vídeos
//   { tipo: 'permissao', contas }  falta a pessoa liberar a publicação nessas contas (permissoes.js)
// Variáveis: GEMINI_API_KEY (obrigatória) e GEMINI_MODEL (opcional; padrão gemini-3.5-flash).
const { currentUser, readBody, lerOnboarding, salvarOnboarding, cookieGravou } = require('./auth');
const { podeUsar, SEM_PLANO } = require('./assinatura');
const { instrucoes } = require('./chat-instrucoes');
const ACOES = require('./chat-acoes');
const { contasDe, banco } = require('./tiktok');
const { noAr, publicaJa } = require('./publicacao');
const { limites } = require('./limites');
const { limpa: permissaoDe } = require('./permissoes');

// Se o modelo principal estiver lotado ou fora do ar, tenta o mais leve.
const modelos = () => [...new Set([(process.env.GEMINI_MODEL || '').trim() || 'gemini-3.5-flash', 'gemini-3.5-flash-lite'])];
// Cada tentativa: modelo e quanto esperar o começo da resposta (a última espera mais)
// e, entre uma e outra, uma pausa que cresce (o Gemini lotado costuma voltar em poucos segundos)
const tentativas = () => { const m = modelos(), leve = m[m.length - 1]; return [[m[0], 15e3, 0], [leve, 15e3, 800], [m[0], 20e3, 2000], [leve, 15e3, 4000]]; };
const MAX_MSGS = 30, MAX_TXT = 8000, MAX_TOTAL = 60000;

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


// Pede ao Gemini, com as tentativas de tentativas(). Devolve a resposta aberta (para ler aos pedaços) ou { erro }.
async function pedeGemini(chave, corpo, sinal) {
  let ultimoErro = '';
  for (const [modelo, espera, pausa] of tentativas()) {
    if (pausa && ultimoErro) { await new Promise((ok) => setTimeout(ok, pausa)); if (sinal.aborted) return { parou: true }; }
    const vez = new AbortController(), relogio = setTimeout(() => vez.abort(), espera);
    let r;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:streamGenerateContent?alt=sse`, {
        method: 'POST', signal: AbortSignal.any([sinal, vez.signal]),
        headers: { 'content-type': 'application/json', 'x-goog-api-key': chave },
        body: corpo,
      });
    } catch (e) {
      if (sinal.aborted) return { parou: true };
      ultimoErro = vez.signal.aborted ? `${modelo}: sem resposta em ${espera / 1000} s` : String(e && e.message || e); continue;
    } finally { clearTimeout(relogio); }
    if (r.ok) return { r };
    ultimoErro = `${modelo}: ${r.status} ${(await r.text().catch(() => '')).slice(0, 300)}`;
    if (![404, 429, 500, 503].includes(r.status)) break;
  }
  console.error('[chat] Gemini falhou:', ultimoErro);
  return { erro: ultimoErro };
}

// Lê o SSE do Gemini ("data: {...}" por evento): o texto vai para a página na hora; as partes do modelo
// (com as assinaturas de raciocínio) e os pedidos de ferramenta voltam para a próxima rodada.
async function le(r, res, sinal) {
  const dec = new TextDecoder(), partes = [], chamadas = [], uso = { entrada: 0, saida: 0 };
  let resto = '', escreveu = false, bloqueado = '';
  const evento = (linha) => {
    if (!linha.startsWith('data:')) return;
    let j; try { j = JSON.parse(linha.slice(5)); } catch { return; }
    // Cada evento traz o total até ali: vale o último
    const u = j.usageMetadata;
    if (u) { uso.entrada = u.promptTokenCount || 0; uso.saida = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0); }
    const c = j.candidates && j.candidates[0];
    for (const p of (c && c.content && c.content.parts) || []) {
      if (p.thought) { if (p.thoughtSignature) partes.push(p); continue; }
      partes.push(p);
      if (p.text) { res.write(p.text.replace(/\u001e/g, '')); escreveu = true; }
      if (p.functionCall) chamadas.push(p.functionCall);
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
    if (!sinal.aborted) console.error('[chat] resposta cortada:', e && e.message);
  }
  return { partes, chamadas, escreveu, bloqueado, uso };
}

// Uma linha por mensagem respondida, só com a quantidade (supabase/uso-ia.sql). Sem a tabela, a conversa segue igual.
async function anotaUso(userId, uso) {
  const r = await banco('/uso_ia', { method: 'POST', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ user_id: userId, ...uso }), signal: AbortSignal.timeout(3e3) }).catch((e) => ({ status: e.message }));
  if (!r.ok) console.error('[chat] não anotei o uso da IA:', r.status);
}

const RODADAS = 4; // pedidos de ferramenta seguidos numa resposta, no máximo

async function api(req, res, { previa = false, videosPrevia = [], gravaPrevia = null } = {}) {
  const json = (st, o) => { if (res.headersSent) return res.end(); res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  if (req.method !== 'POST') return json(405, { erro: 'Use POST' });
  const chave = (process.env.GEMINI_API_KEY || '').trim();
  if (!chave) return json(503, { erro: 'A IA ainda não está configurada (falta a GEMINI_API_KEY).' });

  // Só quem está logado conversa (a prévia local não tem login e usa uma marca de exemplo).
  let dados = {}, nome = '', cu = null, passo = 1, contas = [], semLeitura = false, videosPorDia = 0;
  if (previa) {
    dados = { marca: { nome: 'Zemly', tom: ['próximo', 'divertido'] }, videos: videosPrevia };
    nome = 'Felipe';
  } else {
    cu = await currentUser(req);
    if (!cu) return json(401, { erro: 'Sua sessão expirou. Entre de novo para continuar.' });
    const [ob, tiktok, pode, max] = await Promise.all([lerOnboarding(cu), contasDe(cu.user.id).catch(() => null), podeUsar(cu.user.id).catch(() => null), limites(cu.user.id).catch(() => null)]);
    if (pode === null || !max) return json(503, { erro: 'Não consegui conferir o seu plano agora. Tente de novo.' });
    if (!pode) return json(402, { erro: SEM_PLANO });
    videosPorDia = max.videos;
    semLeitura = !tiktok;
    contas = (tiktok || []).map((c) => ({ open_id: c.open_id, nome: c.nome }));
    dados = (ob.ok && ob.linha && ob.linha.dados) || {};
    passo = (ob.ok && ob.linha && ob.linha.passo) || 1;
    const m = cu.user.user_metadata || {};
    nome = String((dados.perfil && dados.perfil.nome) || m.full_name || m.name || '').split(' ')[0];
  }

  const b = await readBody(req, 5e6);
  const contents = conversa(b.mensagens);
  if (!contents) return json(400, { erro: 'Mensagem vazia.' });
  // O que já foi dito antes desta resposta: só daqui sai uma legenda aprovada (chat-acoes.js)
  const dito = contents.map((m) => m.parts.map((p) => p.text || '').join('\n')).join('\n');
  const corta = (s) => (typeof s === 'string' ? s.replace(/[\r\n]+/g, ' ').trim().slice(0, 40) : '');
  const agente = corta(b.agente);
  const citados = Array.isArray(b.videos) ? b.videos.slice(0, 3).map(String) : [];
  // Vídeos que ainda não chegaram à conta (painel-nuvem.js): o agente explica por que não os vê
  const locais = (Array.isArray(b.locais) ? b.locais : []).slice(0, 5).map((v) => ({ nome: corta(v && v.nome), motivo: corta(v && v.motivo) })).filter((v) => v.nome);
  // O Perseu e os agentes da equipe têm as mesmas ferramentas.
  const comFerramentas = previa ? typeof gravaPrevia === 'function' : !!cu;
  const sistema = { parts: [{ text: instrucoes({ dados, nome, agente, formato: corta(b.formato), citados, contas: semLeitura ? null : contas, permissao: permissaoDe(dados.permissao), locais }) }] };
  const corpo = () => JSON.stringify({
    systemInstruction: sistema, contents,
    ...(comFerramentas ? { tools: ACOES.declaracoes } : {}),
    // Raciocínio curto: conversa e agenda pedem resposta rápida, não um plano longo.
    generationConfig: { maxOutputTokens: 4096, thinkingConfig: { thinkingLevel: 'low' } },
  });

  // A lista de vídeos é relida logo antes de gravar, para não desfazer o que mudou enquanto a IA pensava.
  const conta = previa
    ? { le: async () => videosPrevia.slice(), grava: async (l) => { videosPrevia = l; gravaPrevia(l); return true; } }
    : {
      le: async () => { const ob = await lerOnboarding(cu); dados = (ob.ok && ob.linha && ob.linha.dados) || dados; return Array.isArray(dados.videos) ? dados.videos : []; },
      grava: async (l) => {
        const r = await salvarOnboarding(cu, { passo, dados: { ...dados, videos: l } });
        if (!r.ok) console.error('[chat] não consegui gravar a agenda:', r.status);
        return r.ok;
      },
    };

  // Sem nenhuma conta (as do login oficial ou as da aba Contas, que a página conta) não haveria para onde publicar
  conta.contexto = () => ({ contas, permissao: permissaoDe(dados.permissao), semConta: !semLeitura && !contas.length && !(Number(b.contas) > 0), semLeitura, videosPorDia, conversa: dito });
  if (!previa && noAr()) conta.publica = (v, antes) => publicaJa(cu.user.id, v, antes);

  // Se quem pediu fechar a página ou parar a resposta, para de pedir ao Gemini também.
  const ctl = new AbortController();
  res.on('close', () => { if (!res.writableFinished) ctl.abort(); });

  // O Gemini às vezes leva um minuto para começar a responder: quem demora perde a vez e o próximo modelo tenta.
  const primeira = await pedeGemini(chave, corpo(), ctl.signal);
  if (primeira.parou) return res.end();
  if (primeira.erro) {
    const lotado = /\b(429|503)\b|sem resposta/.test(primeira.erro);
    return json(502, { erro: lotado ? 'O Perseu está com muitos pedidos agora. Tente de novo em alguns segundos.' : 'Não consegui responder agora. Tente de novo.' });
  }

  // Quem pode mexer na agenda recebe o aviso de conta gravada: a próxima página relê a conta.
  const cookies = [cu && cu.cookie, comFerramentas && !previa && cookieGravou(req)].filter(Boolean);
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no', ...(cookies.length ? { 'set-cookie': cookies } : {}) });

  const avisa = (o) => res.write(`\u001e${JSON.stringify(o)}\u001e`);
  let r = primeira.r, escreveu = false, bloqueado = '', respondendo = '';
  const uso = { entrada: 0, saida: 0 };
  for (let rodada = 0; r; rodada++) {
    const lido = await le(r, res, ctl.signal);
    uso.entrada += lido.uso.entrada; uso.saida += lido.uso.saida;
    escreveu = escreveu || lido.escreveu; bloqueado = lido.bloqueado || bloqueado; r = null;
    if (ctl.signal.aborted) break;
    const segue = lido.chamadas.length > 0 && rodada < RODADAS;
    // O passo de responder fica feito quando o Gemini termina; se ele pediu outra ferramenta, só viu o resultado.
    if (respondendo) avisa({ tipo: 'passo', id: respondendo, estado: 'feito', ...(segue ? { texto: 'Ver o resultado' } : {}) });
    if (!segue) break;
    const pid = (id) => `${rodada}-${id}`, plano = ACOES.plano(lido.chamadas, dito);
    respondendo = pid('resposta');
    avisa({ tipo: 'plano', frase: plano.frase, passos: [...plano.passos, { id: 'resposta', texto: 'Ver o resultado e responder', agora: 'Escrevendo a resposta' }].map((p) => ({ ...p, id: pid(p.id) })) });
    const feitas = await ACOES.executa(lido.chamadas, conta, (id, estado, extra) => avisa({ tipo: 'passo', id: pid(id), estado, ...extra }));
    feitas.forEach((f) => f.eventos.forEach(avisa));
    contents.push({ role: 'model', parts: lido.partes });
    contents.push({ role: 'user', parts: lido.chamadas.map((c, i) => ({ functionResponse: { name: c.name, ...(c.id ? { id: c.id } : {}), response: feitas[i].resposta } })) });
    avisa({ tipo: 'passo', id: respondendo, estado: 'fazendo' });
    const prox = await pedeGemini(chave, corpo(), ctl.signal);
    if (prox.r) { r = prox.r; continue; }
    if (prox.parou) break;
    avisa({ tipo: 'passo', id: respondendo, estado: 'erro', detalhe: 'A IA não respondeu agora.' });
    if (feitas.some((f) => f.resposta.ok)) { res.write('Pronto, está feito. Os detalhes estão logo abaixo.'); escreveu = true; }
  }
  if (!escreveu && !ctl.signal.aborted) res.write(bloqueado ? 'Não posso ajudar com esse pedido. Tente pedir de outro jeito.' : 'Não consegui responder agora. Tente de novo.');
  if (cu) await anotaUso(cu.user.id, uso); // antes de fechar: na Vercel a função pode parar logo depois
  res.end();
}

module.exports = { api };

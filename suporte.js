// Suporte: a pessoa abre um atendimento e conversa com a equipe; a equipe responde pelo /admin.
// Tabelas em supabase/suporte.sql. As regras não sabem onde os dados ficam: recebem uma "loja" (o banco aqui, a memória na prévia).
const ASSUNTOS = { conta: 'Conta e login', planos: 'Planos e pagamento', publicacao: 'Publicação no TikTok', agentes: 'Agentes e chat', sugestao: 'Sugestão', outros: 'Outros' };
const MAX_TEXTO = 2000, MAX_ABERTOS = 3, MAX_POR_DIA = 10, MAX_SEGUIDAS = 20, JANELA = 10 * 6e4;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const falha = (st, erro) => Object.assign(new Error(erro), { st });
const agora = () => new Date().toISOString();
const comeco = (t, n) => { const s = t.replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
function textoDe(t) {
  const s = typeof t === 'string' ? t.trim() : '';
  if (!s) throw falha(400, 'Escreva a mensagem.');
  if (s.length > MAX_TEXTO) throw falha(400, `A mensagem passa de ${MAX_TEXTO} caracteres. Divida em duas.`);
  return s;
}

/* ---------- Onde fica guardado ---------- */
const CAMPOS = 'id,user_id,email,assunto,titulo,estado,criado_em,ultima,ultima_de,ultima_em,visto_pessoa_em';
async function bd(caminho, opts) {
  const r = await require('./tiktok').banco(caminho, opts);
  if (r.ok) return r.body;
  console.error('[suporte]', r.status, JSON.stringify(r.body).slice(0, 200));
  throw falha(503, r.status === 404 ? 'O atendimento por aqui ainda não foi ligado. Escreva para o nosso e-mail.' : 'Não deu certo agora. Tente de novo.');
}
const grava = (method, body, volta) => ({ method, headers: { prefer: volta ? 'return=representation' : 'return=minimal' }, body: JSON.stringify(body) });
const noBanco = {
  pedidos: (uid) => bd(`/suporte_pedidos?select=${CAMPOS}&order=ultima_em.desc&limit=${uid ? 100 : 1000}${uid ? '&user_id=eq.' + uid : ''}`),
  pedido: async (id) => (await bd(`/suporte_pedidos?id=eq.${id}&select=${CAMPOS}`))[0],
  cria: async (p) => (await bd('/suporte_pedidos', grava('POST', p, true)))[0],
  muda: (id, campos) => bd('/suporte_pedidos?id=eq.' + id, grava('PATCH', campos)),
  apaga: (id) => bd('/suporte_pedidos?id=eq.' + id, { method: 'DELETE' }),
  mensagens: (id, desde) => bd(`/suporte_mensagens?pedido_id=eq.${id}&id=gt.${desde}&select=id,de,autor,texto,criado_em&order=id.asc&limit=1000`),
  fala: (m) => bd('/suporte_mensagens', grava('POST', m)),
};

/* ---------- Regras ---------- */
// O que a pessoa vê de um pedido. novo: a equipe respondeu e ela ainda não abriu.
const paraPessoa = ({ user_id, email, visto_pessoa_em, ...p }) => ({ ...p, novo: p.ultima_de === 'equipe' && new Date(p.ultima_em) > new Date(visto_pessoa_em) });
const semAutor = ({ autor, ...m }) => m;
const desdeDe = (d) => (Number.isSafeInteger(+d) && +d > 0 ? +d : 0);

async function acha(loja, id, uid) {
  const p = UUID.test(id || '') && await loja.pedido(id);
  if (!p || (uid && p.user_id !== uid)) throw falha(404, 'Não achei esse atendimento.');
  return p;
}
async function escreve(loja, p, de, texto, autor = '') {
  await loja.fala({ pedido_id: p.id, de, autor, texto });
  // Responder um atendimento resolvido abre ele de novo
  await loja.muda(p.id, { ultima: comeco(texto, 120), ultima_de: de, ultima_em: agora(), estado: 'aberto', ...(de === 'pessoa' && { visto_pessoa_em: agora() }) });
}
function cabeMais(abertos) {
  if (abertos.length >= MAX_ABERTOS) throw falha(409, `Você já tem ${MAX_ABERTOS} atendimentos abertos. Continue em um deles ou marque um como resolvido.`);
}

const daPessoa = {
  lista: async (loja, uid) => ({ pedidos: (await loja.pedidos(uid)).map(paraPessoa) }),
  async ve(loja, uid, { id, desde }) {
    const p = await acha(loja, id, uid), mensagens = await loja.mensagens(p.id, desdeDe(desde)), visto = paraPessoa(p);
    if (visto.novo) await loja.muda(p.id, { visto_pessoa_em: agora() });
    return { pedido: { ...visto, novo: false }, mensagens: mensagens.map(semAutor) };
  },
  async abre(loja, uid, email, { assunto, texto }) {
    const t = textoDe(texto), meus = await loja.pedidos(uid);
    if (!Object.hasOwn(ASSUNTOS, String(assunto))) throw falha(400, 'Escolha o assunto.');
    cabeMais(meus.filter((p) => p.estado === 'aberto'));
    if (meus.filter((p) => Date.now() - new Date(p.criado_em) < 864e5).length >= MAX_POR_DIA) throw falha(429, 'Você abriu muitos atendimentos hoje. Continue em um deles.');
    const p = await loja.cria({ user_id: uid, email, assunto, titulo: comeco(t, 80), ultima: comeco(t, 120) });
    // Sem a primeira mensagem, o atendimento não serve para nada
    try { await loja.fala({ pedido_id: p.id, de: 'pessoa', autor: '', texto: t }); } catch (e) { await loja.apaga(p.id).catch(() => {}); throw e; }
    return { id: p.id };
  },
  async responde(loja, uid, { id, texto }) {
    const t = textoDe(texto), p = await acha(loja, id, uid);
    if (p.estado === 'resolvido') cabeMais((await loja.pedidos(uid)).filter((x) => x.estado === 'aberto'));
    const recentes = (await loja.mensagens(p.id, 0)).filter((m) => m.de === 'pessoa' && Date.now() - new Date(m.criado_em) < JANELA);
    if (recentes.length >= MAX_SEGUIDAS) throw falha(429, 'Muitas mensagens seguidas. Espere alguns minutos.');
    await escreve(loja, p, 'pessoa', t);
    return { ok: true };
  },
  async resolve(loja, uid, { id }) { await loja.muda((await acha(loja, id, uid)).id, { estado: 'resolvido' }); return { ok: true }; },
};
const daEquipe = {
  lista: async (loja) => ({ pedidos: await loja.pedidos() }),
  async ver(loja, { id, desde }) { const p = await acha(loja, id); return { pedido: p, mensagens: await loja.mensagens(p.id, desdeDe(desde)) }; },
  async responder(loja, { id, texto }, email) { const t = textoDe(texto); await escreve(loja, await acha(loja, id), 'equipe', t, email); return { ok: true }; },
  async resolver(loja, { id }) { await loja.muda((await acha(loja, id)).id, { estado: 'resolvido' }); return { ok: true }; },
};

/* ---------- Pedidos do navegador ---------- */
async function atende(json, faz) {
  try { json(200, await faz()); } catch (e) {
    if (!e.st) console.error('[suporte]', e.message);
    json(e.st || 502, { erro: e.st ? e.message : 'Não deu certo agora. Tente de novo.' });
  }
}
// GET: a lista, ou um atendimento com ?id (e &desde=<última mensagem que já tem>).
// POST: { assunto, texto } abre · { id, texto } responde · { id, resolvido: true } encerra
function pessoa(loja, uid, email, req, corpo, json) {
  const q = new URL(req.url, 'http://x').searchParams;
  if (req.method === 'GET') return atende(json, () => (q.get('id') ? daPessoa.ve(loja, uid, { id: q.get('id'), desde: q.get('desde') }) : daPessoa.lista(loja, uid)));
  // O cookie é SameSite=Lax; o tipo JSON barra formulários de fora
  if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '')) return json(405, {});
  return atende(json, () => (!corpo.id ? daPessoa.abre(loja, uid, email, corpo) : corpo.resolvido ? daPessoa.resolve(loja, uid, corpo) : daPessoa.responde(loja, uid, corpo)));
}
// POST { acao: 'lista' | 'ver' | 'responder' | 'resolver', id, texto, desde }
function equipe(loja, corpo, email, json) {
  if (!Object.hasOwn(daEquipe, String(corpo.acao))) return json(400, { erro: 'Pedido inválido.' });
  return atende(json, () => daEquipe[corpo.acao](loja, corpo, email));
}

// /api/auth/suporte
async function api(req, res) {
  const { currentUser, readBody } = require('./auth');
  const cu = await currentUser(req);
  const json = (st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cu && cu.cookie && { 'set-cookie': cu.cookie }) }); res.end(JSON.stringify(o)); };
  if (!cu) return json(401, { erro: 'Sua sessão expirou. Entre de novo.' });
  return pessoa(noBanco, cu.user.id, cu.user.email || '', req, req.method === 'POST' ? (await readBody(req)) || {} : {}, json);
}
// POST /api/auth/admin-suporte
async function apiEquipe(req, res) {
  const quem = await require('./admin').soAdmin(req, res);
  return quem && equipe(noBanco, quem.corpo, quem.email, quem.json);
}

module.exports = { ASSUNTOS, MAX_TEXTO, CAMPOS, pessoa, equipe, api, apiEquipe };

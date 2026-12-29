// Suporte: a pessoa abre um atendimento e conversa com a equipe; a equipe responde pelo /admin.
// Tabelas em supabase/suporte.sql. As regras não sabem onde os dados ficam: recebem uma "loja" (o banco aqui, a memória na prévia).
const { randomUUID } = require('crypto');

const ASSUNTOS = { conta: 'Conta e login', planos: 'Planos e pagamento', publicacao: 'Publicação no TikTok', agentes: 'Agentes e chat', sugestao: 'Sugestão', outros: 'Outros' };
const MAX_TEXTO = 2000, MAX_ABERTOS = 3, MAX_POR_DIA = 10, MAX_SEGUIDAS = 20, JANELA = 10 * 6e4;
// MAX_GUARDADAS: arquivos num atendimento, contando os que subiram e não foram enviados
const MAX_GUARDADAS = 40;
const MAX_IMAGENS = 4, MAX_IMAGEM = 10 * 1048576, TIPOS = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const falha = (st, erro) => Object.assign(new Error(erro), { st });
const agora = () => new Date().toISOString();
const comeco = (t, n) => { const s = t.replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
function textoDe(t, podeVazio) {
  const s = typeof t === 'string' ? t.trim() : '';
  if (!s && !podeVazio) throw falha(400, 'Escreva a mensagem.');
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
const BALDE = 'suporte-imagens';
async function arquivos(caminho, corpo, method = 'POST') {
  const r = await require('./tiktok').storage(caminho, { method, body: JSON.stringify(corpo) });
  if (r.ok && r.body) return r.body;
  console.error('[suporte] imagem', r.status, JSON.stringify(r.body).slice(0, 200));
  throw falha(503, 'Não deu para usar a imagem agora. Tente de novo.');
}
const endereco = (s) => require('./auth').env().url + '/storage/v1' + s;
const grava = (method, body, volta) => ({ method, headers: { prefer: volta ? 'return=representation' : 'return=minimal' }, body: JSON.stringify(body) });
const noBanco = {
  pedidos: (uid) => bd(`/suporte_pedidos?select=${CAMPOS}&order=ultima_em.desc&limit=${uid ? 100 : 1000}${uid ? '&user_id=eq.' + uid : ''}`),
  pedido: async (id) => (await bd(`/suporte_pedidos?id=eq.${id}&select=${CAMPOS}`))[0],
  cria: async (p) => (await bd('/suporte_pedidos', grava('POST', p, true)))[0],
  muda: (id, campos) => bd('/suporte_pedidos?id=eq.' + id, grava('PATCH', campos)),
  apaga: (id) => bd('/suporte_pedidos?id=eq.' + id, { method: 'DELETE' }),
  mensagens: (id, desde) => bd(`/suporte_mensagens?pedido_id=eq.${id}&id=gt.${desde}&select=*&order=id.asc&limit=1000`),
  fala: (m) => bd('/suporte_mensagens', grava('POST', m)),
  guardadas: async (id) => (await arquivos('/object/list/' + BALDE, { prefix: id, limit: MAX_GUARDADAS })).length,
  // Onde o navegador entrega o arquivo, e os links que abrem as imagens por um dia: { caminho: link }
  envio: async (caminho) => endereco((await arquivos(`/object/upload/sign/${BALDE}/${caminho}`, {})).url),
  links: async (paths) => Object.fromEntries((await arquivos(`/object/sign/${BALDE}`, { expiresIn: 86400, paths })).filter((x) => x.signedURL).map((x) => [x.path, endereco(x.signedURL)])),
};

// Os arquivos ficam fora do banco: apagar a conta leva os atendimentos, mas não as pastas de imagens deles (uma por atendimento).
// Apaga as pastas sem atendimento. Se o banco não responder, dá erro antes de apagar. Quem chama é o job de publicacao.js.
async function limpaImagens() {
  const lista = (prefix, offset = 0) => arquivos('/object/list/' + BALDE, { prefix, offset, limit: 100 }), orfas = [];
  for (let n = 0, pastas; (pastas = await lista('', n)).length; n += 100) {
    const ids = pastas.map((p) => p.name).filter((nome) => UUID.test(nome));
    const vivos = ids.length ? (await bd(`/suporte_pedidos?id=in.(${ids})&select=id`)).map((p) => p.id) : [];
    orfas.push(...ids.filter((id) => !vivos.includes(id)));
  }
  for (const id of orfas) await arquivos('/object/' + BALDE, { prefixes: (await lista(id)).map((f) => `${id}/${f.name}`) }, 'DELETE');
  if (orfas.length) console.log('[suporte] imagens de', orfas.length, 'atendimentos sem conta apagadas');
}

/* ---------- Regras ---------- */
// O que a pessoa vê de um pedido. novo: a equipe respondeu e ela ainda não abriu.
const paraPessoa = ({ user_id, email, visto_pessoa_em, ...p }) => ({ ...p, novo: p.ultima_de === 'equipe' && new Date(p.ultima_em) > new Date(visto_pessoa_em) });
const semAutor = ({ autor, pedido_id, ...m }) => m;
const daPasta = (id, c) => typeof c === 'string' && c.startsWith(id + '/') && /^[0-9a-f-]{36}\.(png|jpg|webp|gif)$/.test(c.slice(id.length + 1));
const desdeDe = (d) => (Number.isSafeInteger(+d) && +d > 0 ? +d : 0);

async function acha(loja, id, uid) {
  const p = UUID.test(id || '') && await loja.pedido(id);
  if (!p || (uid && p.user_id !== uid)) throw falha(404, 'Não achei esse atendimento.');
  return p;
}
// Troca os caminhos das imagens por links. Uma imagem sem link não derruba a conversa: vai como ''.
async function comLinks(loja, mensagens) {
  const caminhos = mensagens.flatMap((m) => m.imagens || []);
  const links = caminhos.length ? await loja.links(caminhos).catch(() => ({})) : {};
  return mensagens.map((m) => ({ ...m, imagens: (m.imagens || []).map((c) => links[c] || '') }));
}
function imagensDe(p, imagens = []) {
  if (!Array.isArray(imagens) || imagens.length > MAX_IMAGENS || !imagens.every((c) => daPasta(p.id, c))) throw falha(400, 'Imagem inválida.');
  return imagens;
}
// Prepara o envio de uma imagem: o navegador entrega o arquivo direto no armazenamento e depois manda o caminho com a mensagem
async function preparaImagem(loja, p, { tipo, tamanho }) {
  if (!Object.hasOwn(TIPOS, String(tipo))) throw falha(415, 'Use uma imagem PNG, JPG, WEBP ou GIF.');
  if (!(tamanho > 0 && tamanho <= MAX_IMAGEM)) throw falha(413, 'A imagem precisa ter até 10 MB.');
  const caminho = `${p.id}/${randomUUID()}.${TIPOS[tipo]}`;
  return { caminho, envio: await loja.envio(caminho) };
}
async function escreve(loja, p, de, { texto, imagens = [], autor = '' }) {
  // A mensagem e o atendimento levam a mesma hora: é ela que o "visto" compara
  const em = agora();
  await loja.fala({ pedido_id: p.id, de, autor, texto, criado_em: em, ...(imagens.length && { imagens }) });
  // Responder um atendimento resolvido abre ele de novo
  await loja.muda(p.id, { ultima: comeco(texto, 120) || (imagens.length > 1 ? imagens.length + ' imagens' : 'Imagem'), ultima_de: de, ultima_em: em, estado: 'aberto', ...(de === 'pessoa' && { visto_pessoa_em: em }) });
}
function cabeMais(abertos) {
  if (abertos.length >= MAX_ABERTOS) throw falha(409, `Você já tem ${MAX_ABERTOS} atendimentos abertos. Continue em um deles ou marque um como resolvido.`);
}

const daPessoa = {
  lista: async (loja, uid) => ({ pedidos: (await loja.pedidos(uid)).map(paraPessoa) }),
  async ve(loja, uid, { id, desde }) {
    const p = await acha(loja, id, uid), mensagens = await loja.mensagens(p.id, desdeDe(desde)), visto = paraPessoa(p);
    // Visto só até onde a pessoa recebeu: uma resposta que chegou depois desta leitura continua como nova
    if (visto.novo) await loja.muda(p.id, { visto_pessoa_em: new Date(Math.max(...[p.ultima_em, ...mensagens.map((m) => m.criado_em)].map((d) => new Date(d)))).toISOString() });
    return { pedido: { ...visto, novo: false }, mensagens: (await comLinks(loja, mensagens)).map(semAutor) };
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
  async imagem(loja, uid, corpo) {
    const p = await acha(loja, corpo.id, uid);
    if (await loja.guardadas(p.id) >= MAX_GUARDADAS) throw falha(409, `Este atendimento já chegou a ${MAX_GUARDADAS} imagens. Continue só com texto.`);
    return preparaImagem(loja, p, corpo);
  },
  async responde(loja, uid, { id, texto, imagens }) {
    const p = await acha(loja, id, uid), fotos = imagensDe(p, imagens), t = textoDe(texto, fotos.length > 0);
    if (p.estado === 'resolvido') cabeMais((await loja.pedidos(uid)).filter((x) => x.estado === 'aberto'));
    const recentes = (await loja.mensagens(p.id, 0)).filter((m) => m.de === 'pessoa' && Date.now() - new Date(m.criado_em) < JANELA);
    if (recentes.length >= MAX_SEGUIDAS) throw falha(429, 'Muitas mensagens seguidas. Espere alguns minutos.');
    await escreve(loja, p, 'pessoa', { texto: t, imagens: fotos });
    return { ok: true };
  },
  async resolve(loja, uid, { id }) { await loja.muda((await acha(loja, id, uid)).id, { estado: 'resolvido' }); return { ok: true }; },
};
const daEquipe = {
  lista: async (loja) => ({ pedidos: await loja.pedidos() }),
  async ver(loja, { id, desde }) { const p = await acha(loja, id); return { pedido: p, mensagens: await comLinks(loja, await loja.mensagens(p.id, desdeDe(desde))) }; },
  async responder(loja, { id, texto, imagens }, email) {
    const p = await acha(loja, id), fotos = imagensDe(p, imagens);
    await escreve(loja, p, 'equipe', { texto: textoDe(texto, fotos.length > 0), imagens: fotos, autor: email });
    return { ok: true };
  },
  imagem: async (loja, corpo) => preparaImagem(loja, await acha(loja, corpo.id), corpo),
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
// POST: { assunto, texto } abre · { id, tipo, tamanho } prepara uma imagem · { id, texto, imagens } responde · { id, resolvido: true } encerra
function pessoa(loja, uid, email, req, corpo, json) {
  const q = new URL(req.url, 'http://x').searchParams;
  if (req.method === 'GET') return atende(json, () => (q.get('id') ? daPessoa.ve(loja, uid, { id: q.get('id'), desde: q.get('desde') }) : daPessoa.lista(loja, uid)));
  // O cookie é SameSite=Lax; o tipo JSON barra formulários de fora
  if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '')) return json(405, {});
  return atende(json, () => (!corpo.id ? daPessoa.abre(loja, uid, email, corpo) : corpo.resolvido ? daPessoa.resolve(loja, uid, corpo) : corpo.tipo ? daPessoa.imagem(loja, uid, corpo) : daPessoa.responde(loja, uid, corpo)));
}
// POST { acao: 'lista' | 'ver' | 'imagem' | 'responder' | 'resolver', id, desde, texto, imagens, tipo, tamanho }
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

module.exports = { ASSUNTOS, MAX_TEXTO, CAMPOS, pessoa, equipe, api, apiEquipe, limpaImagens };

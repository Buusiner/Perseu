// /api/auth/metricas — os números dos vídeos de cada conta do TikTok da pessoa (página Métricas).
//   GET                    { regra, contas: [{ open_id, user, nome, foto, seguidores, publicados, lidaEm, desde, estado, ler, falta, erro, base, posts }] }
//   POST { open_id }       lê a conta de novo no TikTok e guarda. 202 se outra leitura já está em andamento.
// Cada conta é lida sozinha uma vez por dia: rodada() vai de carona na tarefa marcada (publicacao.js). falta: ms até a próxima.
// As leituras ficam em tiktok_metricas (a última de cada conta) e tiktok_metricas_dias (uma por dia): supabase/metricas.sql.
// Só o servidor lê essas tabelas, sempre com o user_id da sessão: ninguém vê conta, vídeo ou número de outra pessoa.
// Só entram contas do login oficial do TikTok. O @ digitado na página Contas não prova que a conta é da pessoa.
// Nada é lido até ligar uma fonte (variável de ambiente ou tabela configuracoes):
//   METRICAS_OFICIAL=1  o login do TikTok passa a pedir os escopos das métricas; quem já conectou precisa conectar de novo. Grátis.
//   METRICAS_APIFY=1    lê o perfil público das contas sem esses escopos. Cada leitura é cobrada pela Apify.
const { currentUser, readBody, contaBloqueada } = require('./auth');
const { banco, acesso, chama } = require('./tiktok');
const { valor } = require('./configuracoes');
const { diaDe } = require('./limites');
const { analisa, REGRA } = require('./metricas-regra');
const leitura = require('./metricas-leitura');

const MIN = 6e4, HORA = 60 * MIN, DIA = 24 * HORA;
const VENCE = 24 * HORA; // o Perseu relê sozinho a conta lida há mais tempo que isso
const ESPERA = { oficial: 15 * MIN, apify: 6 * HORA }; // entre duas leituras da mesma conta, mesmo a pedido
const ESPERA_FALHA = 6 * HORA; // depois de uma falha, só tenta de novo sozinho passado isso
const POR_RODADA = 4; // leituras automáticas ao mesmo tempo, a cada 15 minutos
const PRESA = 3 * MIN; // leitura que começou há mais tempo que isso caiu no meio
const MOSTRA = 181 * DIA; // 90 dias e os 90 anteriores
const MAX_POSTS = 1000;
const RECONECTAR = 'A conexão com essa conta expirou ou não tem permissão para ler os números. Conecte de novo em Contas.';

const ms = (t) => (t ? new Date(t).getTime() : 0);
const iso = (t) => new Date(t).toISOString();
const eq = (v) => 'eq.' + encodeURIComponent(v);
const fonteDe = (c) => (['user.info.stats', 'video.list'].every((e) => String(c.escopos || '').split(/[\s,]+/).includes(e)) ? 'oficial' : valor('METRICAS_APIFY') === '1' ? 'apify' : '');

async function linhas(path) {
  const r = await banco(path);
  if (!r.ok || !Array.isArray(r.body)) throw Object.assign(new Error(`não li ${path.split('?')[0]}: ${r.status}`), { status: r.status });
  return r.body;
}
const contasDaPessoa = (uid) => linhas(`/tiktok_contas?user_id=${eq(uid)}&select=open_id,nome,foto,escopos,atualizado_em&order=conectado_em.asc`);
// null quando a tabela ainda não foi criada
const guardadas = (uid) => linhas(`/tiktok_metricas?user_id=${eq(uid)}&select=*`).catch((e) => { if (e.status === 404) return null; throw e; });

const semFonte = () => (valor('METRICAS_OFICIAL') === '1' ? 'reconectar' : 'desligada');
function estadoDe(fonte, m, erro, agora) {
  if (m && agora - ms(m.lendo_desde) < PRESA) return 'lendo';
  if (!fonte) return semFonte();
  if (erro === RECONECTAR) return 'reconectar';
  return m && m.lida_em ? 'lida' : 'nova';
}

// Quando a conta pode ser lida de novo sem ninguém pedir. A tentativa que não terminou também espera, para não gastar créditos à toa;
// se a pessoa conectou de novo depois dela, não espera.
function proximaDe(c, m) {
  if (!m) return 0;
  const lida = ms(m.lida_em), tentou = ms(m.tentou_em);
  return Math.max(lida && lida + VENCE, tentou > lida && tentou >= ms(c.atualizado_em) ? tentou + ESPERA_FALHA : 0);
}

async function daPessoa(uid, agora = Date.now()) {
  const { podeUsar } = require('./assinatura'); // aqui dentro porque assinatura.js usa tiktok.js
  const [contas, metricas, pode, envios] = await Promise.all([
    contasDaPessoa(uid), guardadas(uid), podeUsar(uid).catch(() => false),
    linhas(`/tiktok_publicacoes?user_id=${eq(uid)}&estado=eq.publicado&select=open_id,video_id,url`).catch(() => []),
  ]);
  const lista = contas.map((c) => {
    const m = (metricas || []).find((x) => x.open_id === c.open_id), fonte = metricas ? fonteDe(c) : '';
    // Falha de antes do último login não vale mais
    const erro = m && ms(m.tentou_em) >= ms(c.atualizado_em) ? m.erro : '', estado = metricas ? estadoDe(fonte, m, erro, agora) : 'desligada', lidaEm = ms(m && m.lida_em);
    const falta = Math.max(0, proximaDe(c, m) - agora);
    return {
      open_id: c.open_id, user: (m && m.usuario) || '', nome: c.nome, foto: c.foto, estado, lidaEm,
      seguidores: m && Number.isFinite(m.seguidores) ? m.seguidores : null, desde: ms(m && m.desde), erro,
      publicados: envios.filter((e) => e.open_id === c.open_id).length, // pelo Perseu, com ou sem leitura
      ler: !!fonte && estado !== 'lendo' && !falta,
      falta: fonte && pode ? falta : null, // sem plano, nada é lido sozinho
      posts: lidaEm ? m.posts : [],
    };
  });
  return { regra: REGRA, contas: analisa(lista, envios, agora).map((c) => ({ ...c, posts: c.posts.filter((p) => agora - p.em < MOSTRA) })) };
}

// A leitura nova por cima da guardada. Vídeo que a leitura deveria trazer e não trouxe foi apagado ou ficou privado: sai.
// O que é mais antigo do que ela alcança continua, com os números da última vez (p.lido).
function junta(antes, nova, agora) {
  const vistos = new Set(nova.posts.map((p) => p.id));
  const velhos = ((antes && antes.posts) || []).filter((p) => p.em < nova.desde && !vistos.has(p.id));
  const posts = [...nova.posts.map((p) => ({ ...p, lido: agora })), ...velhos].sort((a, b) => b.em - a.em).slice(0, MAX_POSTS);
  // Sem buraco entre as duas leituras, a lista continua completa desde a mais antiga
  const emenda = antes && antes.lida_em && ms(antes.lida_em) >= nova.desde;
  return { posts, desde: emenda ? Math.min(ms(antes.desde), nova.desde) : nova.desde };
}

async function leConta(uid, conta, fonte, antes) {
  const tok = await acesso(uid, conta.open_id);
  if (!tok) throw new Error(RECONECTAR);
  // O @ vem do próprio TikTok, com o login da pessoa
  const info = await chama(tok, '/post/publish/creator_info/query/');
  const usuario = String((info.ok && info.data.creator_username) || (antes && antes.usuario) || '').toLowerCase();
  if (fonte === 'oficial') return { usuario, ...(await leitura.oficial(tok).catch((e) => { throw e.reconectar ? new Error(RECONECTAR) : e; })) };
  if (!/^[a-z0-9._]{2,24}$/.test(usuario)) throw new Error('O TikTok não respondeu agora. Tente de novo em instantes.');
  return { usuario, ...(await leitura.apify(usuario)) };
}

// Lê uma conta e guarda. Devolve { st, erro }, ou { st, recente } quando a última leitura ainda vale.
async function atualiza(uid, openId) {
  const agora = Date.now(), [contas, metricas] = await Promise.all([contasDaPessoa(uid), guardadas(uid)]);
  const conta = contas.find((c) => c.open_id === openId), fonte = conta && metricas && fonteDe(conta);
  if (!conta) return { st: 404, erro: 'Essa conta não está conectada no Perseu.' };
  if (!fonte) return { st: 409, erro: metricas && semFonte() === 'reconectar' ? RECONECTAR : 'A leitura das métricas ainda não está ligada.' };
  const antes = metricas.find((m) => m.open_id === openId);
  if (antes && !antes.erro && agora - ms(antes.lida_em) < ESPERA[fonte]) return { st: 200, recente: true };
  const { podeUsar, SEM_PLANO } = require('./assinatura'); // aqui dentro porque assinatura.js usa tiktok.js
  if (!(await podeUsar(uid))) return { st: 402, erro: SEM_PLANO };

  // Uma leitura por conta de cada vez: só segue quem conseguir marcar a linha
  const filtro = `/tiktok_metricas?user_id=${eq(uid)}&open_id=${eq(openId)}`;
  await banco('/tiktok_metricas?on_conflict=user_id,open_id', { method: 'POST', headers: { prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ user_id: uid, open_id: openId }) });
  const livre = encodeURIComponent(`(lendo_desde.is.null,lendo_desde.lt."${iso(agora - PRESA)}")`);
  const vez = await banco(`${filtro}&or=${livre}&select=open_id`, { method: 'PATCH', headers: { prefer: 'return=representation' }, body: JSON.stringify({ lendo_desde: iso(agora), tentou_em: iso(agora) }) });
  if (!vez.ok) throw new Error('não marquei a leitura: ' + vez.status);
  if (!vez.body.length) return { st: 202 };

  const grava = (campos) => banco(filtro, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ lendo_desde: null, ...campos }) });
  let nova;
  try { nova = await leConta(uid, conta, fonte, antes); } catch (e) {
    console.error('[metricas] leitura falhou:', fonte, e.message);
    // A hora de novo: renovar o acesso durante a leitura muda atualizado_em, e a falha pareceria de antes do login
    await grava({ erro: e.message.slice(0, 300), tentou_em: iso(Date.now()) });
    return { st: 502, erro: e.message };
  }
  const lidaEm = Date.now(), { posts, desde } = junta(antes, nova, lidaEm);
  const seguidores = nova.seguidores ?? (antes ? antes.seguidores : null);
  const r = await grava({ usuario: nova.usuario, seguidores, posts, desde: iso(desde), lida_em: iso(lidaEm), fonte, erro: '' });
  if (!r.ok) throw new Error('não guardei a leitura: ' + r.status);
  // O histórico: a última leitura de cada dia
  const dia = await banco('/tiktok_metricas_dias?on_conflict=user_id,open_id,dia', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({
    user_id: uid, open_id: openId, dia: diaDe(lidaEm), seguidores,
    videos: Object.fromEntries(nova.posts.map((p) => [p.id, [p.views, p.curtidas, p.comentarios, p.envios]])) }) });
  if (!dia.ok) console.error('[metricas] não guardei o histórico:', dia.status);
  return { st: 200 };
}

// As leituras automáticas: as contas vencidas, a mais atrasada primeiro. Uma que falha não para as outras.
// shortcut: o Supabase entrega até 1.000 contas por vez; acima disso, filtrar as vencidas no banco
async function rodada() {
  const agora = Date.now(), { podeUsar } = require('./assinatura'), vez = [];
  const vencidas = (await linhas('/tiktok_contas?select=user_id,open_id,escopos,atualizado_em,tiktok_metricas(lida_em,tentou_em)'))
    .map((c) => ({ ...c, em: proximaDe(c, [].concat(c.tiktok_metricas)[0]) }))
    .filter((c) => fonteDe(c) && c.em <= agora).sort((a, b) => a.em - b.em);
  for (const c of vencidas) {
    if (vez.length >= POR_RODADA) break;
    if (await Promise.all([podeUsar(c.user_id), contaBloqueada(c.user_id)]).then(([pode, bloqueada]) => pode && !bloqueada).catch(() => false)) vez.push(c);
  }
  const feitas = await Promise.all(vez.map((c) => atualiza(c.user_id, c.open_id).catch((e) => { console.error('[metricas]', e.message); return {}; })));
  return { lidas: feitas.filter((r) => r.st === 200).length, tentadas: vez.length };
}

async function api(req, res) {
  const cu = await currentUser(req);
  const sj = (st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cu && cu.cookie ? { 'set-cookie': cu.cookie } : {}) }); res.end(JSON.stringify(o)); };
  if (!cu) return sj(401, { erro: 'Sua sessão expirou. Entre de novo.' });
  try {
    if (req.method === 'GET') return sj(200, await daPessoa(cu.user.id));
    if (req.method !== 'POST') return sj(405, {});
    const { st, ...r } = await atualiza(cu.user.id, String((await readBody(req)).open_id || ''));
    return sj(st, r);
  } catch (e) {
    console.error('[metricas]', e.message);
    sj(503, { erro: 'Não consegui ler as métricas agora. Tente de novo em instantes.' });
  }
}

module.exports = { api, rodada };

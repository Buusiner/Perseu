// Permissão para o Perseu publicar no TikTok o que a pessoa agenda no Calendário ou pede no chat, dada uma vez (janela de painel-permissao.js).
// Fica em onboarding.dados.permissao, no mesmo formato de v.publicar (publicacao.js), sem a legenda:
//   { contas: [{ open_id, nome, privacidade, comentarios, duet, stitch }], marcaPropria, marcaParceria, aceitoEm }
// Quem pode ver, comentários, Duet, Stitch e conteúdo comercial são escolhas da pessoa: o agente nunca muda nenhuma.
//   GET  /api/auth/tiktok-permissao   { contas: [{ open_id, nome, foto, privacidades, ... }], permissao }
//   POST /api/auth/tiktok-permissao   { permissao: {...} } grava  |  { tirar: true } tira
const { currentUser, readBody, lerOnboarding, salvarOnboarding, cookieGravou } = require('./auth');
const { contasDe, acesso, chama, ERROS } = require('./tiktok');
const { escolhas } = require('./publicacao');

const limpa = (p) => {
  const e = escolhas(p);
  if (!e) return null;
  delete e.legenda;
  return e;
};

// Até esta hora a janela só falava do chat: quem liberou antes confirma de novo para valer no Calendário.
const CALENDARIO_DESDE = 1798510625983;
const doCalendario = (p) => { const e = limpa(p); return e && e.aceitoEm >= CALENDARIO_DESDE ? e : null; };

// O navegador só publica dentro da permissão que está na conta: a cópia dele pode ser de antes de a pessoa tirar ou mudar.
function dentro(v, permissao) {
  if (!v || !v.publicar) return v;
  const p = limpa(permissao), ids = (Array.isArray(v.publicar.contas) ? v.publicar.contas : []).map((c) => c && c.open_id);
  return { ...v, publicar: { ...p, legenda: v.publicar.legenda, contas: p ? p.contas.filter((c) => ids.includes(c.open_id)) : [] } };
}

// Passa a permissão para os vídeos já agendados, só nas contas pedidas no chat ou no Calendário (v.paraContas).
// Sem permissão (null), nenhum vídeo que ainda não saiu fica com as escolhas de publicação.
function repassa(videos, permissao) {
  const agora = Date.now();
  return videos.map((v) => {
    if (!v || v.publicado || typeof v.publicando === 'number') return v;
    const pedidas = permissao && v.agendado > agora && Array.isArray(v.paraContas) ? v.paraContas : [];
    if (!v.publicar && !pedidas.length) return v;
    const novo = { ...v, mudou: agora }, contas = pedidas.length ? permissao.contas.filter((c) => pedidas.includes(c.open_id)) : [];
    delete novo.publicar;
    if (contas.length) novo.publicar = { ...permissao, contas, legenda: v.legenda || (v.publicar && v.publicar.legenda) || '' };
    return novo;
  });
}

// Uma conta com o que o TikTok deixa escolher nela agora
async function comOpcoes(uid, c) {
  const tok = await acesso(uid, c.open_id).catch(() => null);
  const r = tok && await chama(tok, '/post/publish/creator_info/query/').catch(() => null);
  const base = { open_id: c.open_id, nome: c.nome, foto: c.foto };
  if (!tok) return { ...base, erro: 'A conexão com essa conta expirou. Conecte de novo em Contas.' };
  if (!r || !r.ok) return { ...base, erro: ERROS[r && r.erro && r.erro.code] || 'O TikTok não respondeu agora.' };
  const d = r.data;
  return { ...base, usuario: d.creator_username || '', privacidades: Array.isArray(d.privacy_level_options) ? d.privacy_level_options : [],
    semComentario: !!d.comment_disabled, semDuet: !!d.duet_disabled, semStitch: !!d.stitch_disabled };
}

async function api(req, res) {
  const cu = await currentUser(req);
  const cookies = cu && cu.cookie ? [cu.cookie] : [];
  const sj = (st, o, mais = []) => { const cs = [...cookies, ...mais]; res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cs.length ? { 'set-cookie': cs } : {}) }); res.end(JSON.stringify(o)); };
  if (!cu) return sj(401, { erro: 'Sua sessão expirou. Entre de novo.' });
  if (req.method !== 'GET' && req.method !== 'POST') return sj(405, {});
  const contas = await contasDe(cu.user.id).catch(() => null);
  if (!contas) return sj(503, { erro: 'Não consegui ler as suas contas agora. Tente de novo.' });

  if (req.method === 'GET') {
    const [ob, lista] = await Promise.all([lerOnboarding(cu), Promise.all(contas.map((c) => comOpcoes(cu.user.id, c)))]);
    if (!ob.ok) return sj(503, { erro: 'Não consegui ler a sua conta agora. Tente de novo.' });
    return sj(200, { contas: lista, permissao: limpa(ob.linha && ob.linha.dados && ob.linha.dados.permissao) });
  }

  const b = await readBody(req);
  let permissao = null;
  if (!b.tirar) {
    permissao = limpa({ ...b.permissao, aceitoEm: Date.now() });
    if (!permissao || permissao.contas.some((c) => !contas.some((x) => x.open_id === c.open_id))) return sj(400, { erro: 'Escolha quem pode ver os vídeos em pelo menos uma conta.' });
  }
  const ob = await lerOnboarding(cu);
  if (!ob.ok || !ob.linha) return sj(409, { erro: 'conta sem cadastro' });
  const dados = { ...(ob.linha.dados || {}) };
  if (permissao) dados.permissao = permissao; else delete dados.permissao;
  if (Array.isArray(dados.videos)) dados.videos = repassa(dados.videos, permissao);
  const r = await salvarOnboarding(cu, { passo: ob.linha.passo, dados });
  if (!r.ok) return sj(503, { erro: 'Não consegui salvar agora. Tente de novo.' });
  sj(200, { ok: true, permissao }, [cookieGravou(req)]);
}

module.exports = { api, limpa, repassa, doCalendario, dentro };

// De onde vêm os números dos vídeos de uma conta do TikTok. As duas fontes devolvem o mesmo formato:
//   { seguidores, posts: [{ id, texto, url, capa, em, seg, views, curtidas, comentarios, envios }], desde }
// desde: a partir de que hora (ms) a lista tem todos os vídeos públicos da conta; 0 quando ela vai até o primeiro.
//   oficial  API do TikTok (escopos user.info.stats e video.list). Grátis.
//   apify    perfil público (ver leApify, em tiktok.js). Cobra por vídeo lido.
const { chama, leApify } = require('./tiktok');

const DIA = 864e5;
const ALCANCE = 181 * DIA; // 90 dias do maior período da página e os 90 anteriores, para comparar
const PAGINA = 20, PAGINAS = 15;
const APIFY_POSTS = 30;
const CAMPOS = 'id,create_time,cover_image_url,share_url,video_description,title,duration,view_count,like_count,comment_count,share_count';

const numero = (v) => (Number.isFinite(+v) ? Math.max(0, +v) : 0);
const texto = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 140);
const link = (v, dominios) => {
  try { const u = new URL(v); return u.protocol === 'https:' && dominios.test(u.hostname) ? u.href : ''; } catch { return ''; }
};
const linkPost = (v) => link(v, /(^|\.)tiktok\.com$/i);
const linkCapa = (v) => link(v, /(^|\.)(tiktokcdn(-[a-z]+)?\.com|ibyteimg\.com)$/i);
const maisAntigo = (posts) => posts.reduce((m, p) => Math.min(m, p.em), Date.now());

async function oficial(tok) {
  const falha = (r) => Object.assign(new Error('O TikTok não respondeu agora. Tente de novo em instantes.'), { reconectar: /^(access_token_invalid|scope_not_authorized)$/.test((r.erro || {}).code) });
  const perfil = await chama(tok, '/user/info/?fields=open_id,follower_count', null, 'GET');
  if (!perfil.ok) throw falha(perfil);
  const limite = Date.now() - ALCANCE, posts = [];
  let cursor, desde = 0;
  for (let i = 0; i < PAGINAS; i++) {
    const r = await chama(tok, `/video/list/?fields=${CAMPOS}`, { max_count: PAGINA, ...(cursor ? { cursor } : {}) });
    if (!r.ok) throw falha(r);
    posts.push(...(r.data.videos || []).filter((v) => v && v.id && v.create_time).map((v) => ({
      id: String(v.id), texto: texto(v.video_description || v.title), url: linkPost(v.share_url), capa: linkCapa(v.cover_image_url),
      em: numero(v.create_time) * 1000, seg: numero(v.duration),
      views: numero(v.view_count), curtidas: numero(v.like_count), comentarios: numero(v.comment_count), envios: numero(v.share_count),
    })));
    if (!r.data.has_more) { desde = 0; break; }
    cursor = r.data.cursor;
    desde = maisAntigo(posts);
    if (desde < limite) break;
  }
  return { seguidores: numero(((perfil.data || {}).user || {}).follower_count), posts, desde };
}

async function apify(usuario) {
  const lista = await leApify(usuario, APIFY_POSTS);
  const autor = (lista.find((i) => i && i.authorMeta) || {}).authorMeta, erro = lista.find((i) => i && i.error);
  if (!autor && erro) {
    throw new Error(/private/i.test(erro.error) ? 'A conta está privada no TikTok. Deixe o perfil público para ler os números.' : 'Não consegui ler esse perfil no TikTok agora. Tente de novo.');
  }
  const itens = lista.filter((i) => i && i.id && i.createTime);
  const posts = itens.map((i) => ({
    id: String(i.id), texto: texto(i.text), url: linkPost(i.webVideoUrl), capa: linkCapa((i.videoMeta || {}).coverUrl),
    em: numero(i.createTime) * 1000, seg: numero((i.videoMeta || {}).duration),
    views: numero(i.playCount), curtidas: numero(i.diggCount), comentarios: numero(i.commentCount), envios: numero(i.shareCount),
  }));
  // Os fixados vêm junto e podem ser bem antigos: não dizem até onde a leitura vai
  const fixados = new Set(itens.filter((i) => i.isPinned).map((i) => String(i.id)));
  return { seguidores: autor ? numero(autor.fans) : null, posts, desde: posts.length < APIFY_POSTS ? 0 : maisAntigo(posts.filter((p) => !fixados.has(p.id))) };
}

module.exports = { oficial, apify };

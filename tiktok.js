// GET /api/tiktok?user=<usuario> — confere se o perfil do TikTok existe e devolve os dados públicos
// (nome, foto, seguidores, curtidas, vídeos). Usado no "Conectar" da página Contas.
// Lê pela Apify (ator clockworks/tiktok-profile-scraper). Leva uns 30 s. Variável: APIFY_TOKEN.
// shortcut: isto só lê o perfil público; publicar na conta ainda precisa do login oficial do TikTok (OAuth).
const { currentUser } = require('./auth');

const ATOR = 'clockworks~tiktok-profile-scraper';

// A foto do TikTok vem num link que expira em poucos dias: baixa aqui e devolve como data: URL.
async function foto(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || !/(^|\.)(tiktokcdn(-[a-z]+)?\.com|tiktokcdn\.com|ibyteimg\.com)$/i.test(u.hostname)) return '';
    const r = await fetch(u, { signal: AbortSignal.timeout(6000) });
    const tipo = (r.headers.get('content-type') || '').split(';')[0].trim();
    if (!r.ok || !/^image\/(jpeg|png|webp)$/i.test(tipo)) return '';
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length && buf.length < 150000 ? `data:${tipo};base64,${buf.toString('base64')}` : '';
  } catch { return ''; }
}

async function perfil(req, res, { previa = false } = {}) {
  const json = (st, o, h = {}) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store', ...h }); res.end(JSON.stringify(o)); };
  if (req.method !== 'GET') return json(405, { erro: 'Use GET' });
  const token = (process.env.APIFY_TOKEN || '').trim();
  if (!token) return json(503, { erro: 'A conexão com o TikTok ainda não está configurada (falta o APIFY_TOKEN).' });
  // Cada consulta gasta créditos da Apify: só para quem está logado (a prévia local não tem login).
  let cookie;
  if (!previa) {
    const cu = await currentUser(req);
    if (!cu) return json(401, { erro: 'Sua sessão expirou. Entre de novo para continuar.' });
    cookie = cu.cookie;
  }
  const extra = cookie ? { 'set-cookie': cookie } : {};
  const user = String(new URL(req.url, 'http://x').searchParams.get('user') || '').trim().replace(/^@+/, '').toLowerCase();
  if (!/^[a-z0-9._]{2,24}$/.test(user)) return json(400, { erro: 'Use de 2 a 24 caracteres: letras, números, ponto e _.' }, extra);

  let itens;
  try {
    const r = await fetch(`https://api.apify.com/v2/acts/${ATOR}/run-sync-get-dataset-items?timeout=90`, {
      method: 'POST',
      signal: AbortSignal.timeout(110000),
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        profiles: [user], resultsPerPage: 1,
        shouldDownloadVideos: false, shouldDownloadCovers: false, shouldDownloadAvatars: false,
        shouldDownloadSubtitles: false, shouldDownloadSlideshowImages: false,
      }),
    });
    if (!r.ok) {
      console.error('[tiktok] Apify respondeu', r.status, (await r.text().catch(() => '')).slice(0, 300));
      return json(502, { erro: r.status === 402 ? 'Acabaram os créditos da leitura do TikTok. Avise a equipe Perseu.' : 'Não consegui falar com o TikTok agora. Tente de novo em instantes.' }, extra);
    }
    itens = await r.json();
  } catch (e) {
    console.error('[tiktok] falhou:', e && e.message);
    return json(504, { erro: 'O TikTok demorou demais para responder. Tente de novo.' }, extra);
  }

  const lista = Array.isArray(itens) ? itens : [];
  const a = (lista.find((i) => i && i.authorMeta) || {}).authorMeta;
  if (!a) {
    const err = lista.find((i) => i && i.error) || {};
    if (err.errorCode === 'NOT_FOUND' || /not exist/i.test(err.error || '')) return json(404, { erro: `Não achei @${user} no TikTok. Confira o usuário.` }, extra);
    if (/private/i.test(err.error || '')) return json(409, { erro: `@${user} é uma conta privada. Deixe o perfil público para conectar.` }, extra);
    if (lista.length === 0) return json(404, { erro: `Não achei vídeos públicos de @${user}. Confira o usuário ou publique um vídeo antes.` }, extra);
    console.error('[tiktok] resposta sem perfil:', JSON.stringify(lista).slice(0, 300));
    return json(502, { erro: 'Não consegui ler esse perfil agora. Tente de novo.' }, extra);
  }
  const n = (v) => (Number.isFinite(+v) ? +v : 0);
  json(200, {
    user: String(a.name || user).toLowerCase(),
    nome: String(a.nickName || a.name || user).slice(0, 60),
    bio: String(a.signature || '').slice(0, 160),
    foto: await foto(a.avatar || a.originalAvatarUrl || ''),
    verificado: !!a.verified,
    privada: !!a.privateAccount,
    seguidores: n(a.fans), seguindo: n(a.following), curtidas: n(a.heart), videos: n(a.video),
    lidoEm: new Date().toISOString(),
  }, extra);
}

module.exports = { perfil };

// GET /api/tiktok?user=<usuario> — confere se o perfil do TikTok existe e devolve os dados públicos
// (nome, foto, seguidores, curtidas, vídeos). Usado no "Conectar" da página Contas.
// Com &posts=1 traz também os números dos vídeos mais recentes (página Métricas).
// Com ?conta=<open_id> no lugar de user, lê uma conta conectada pelo login oficial (o @ dela vem do TikTok).
// Lê pela Apify (ator clockworks/tiktok-profile-scraper). Leva uns 30 s. Variável: APIFY_TOKEN.
// shortcut: isto só lê o perfil público; publicar na conta ainda precisa do login oficial do TikTok (OAuth).
const { currentUser, redirect, readBody, env, cookieGravou } = require('./auth');
const crypto = require('crypto');

const ATOR = 'clockworks~tiktok-profile-scraper';

const MAX_POSTS = 30; // cada vídeo lido é cobrado pela Apify
const doTikTok = (link, dominios) => {
  try { const u = new URL(link); return u.protocol === 'https:' && dominios.test(u.hostname) ? u.href : ''; } catch { return ''; }
};
// Leituras recentes, para clicar várias vezes em Atualizar não gastar créditos à toa.
// shortcut: fica na memória de cada instância da Vercel; levar para o Supabase quando o gasto da Apify pesar.
const LEITURA_VALE = 3600e3, MAX_LEITURAS = 100, leituras = new Map();
const numero = (v) => (Number.isFinite(+v) ? +v : 0);

function lerPosts(lista) {
  return lista.filter((i) => i && i.id && i.createTime).slice(0, MAX_POSTS).map((i) => ({
    id: String(i.id),
    texto: String(i.text || '').replace(/\s+/g, ' ').trim().slice(0, 140),
    url: doTikTok(i.webVideoUrl, /(^|\.)tiktok\.com$/i),
    capa: doTikTok((i.videoMeta || {}).coverUrl, /(^|\.)(tiktokcdn(-[a-z]+)?\.com|ibyteimg\.com)$/i),
    em: numero(i.createTime) * 1000,
    views: numero(i.playCount), curtidas: numero(i.diggCount), comentarios: numero(i.commentCount), envios: numero(i.shareCount),
  }));
}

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
  let cookie, cu;
  if (!previa) {
    cu = await currentUser(req);
    if (!cu) return json(401, { erro: 'Sua sessão expirou. Entre de novo para continuar.' });
    cookie = cu.cookie;
  }
  const extra = cookie ? { 'set-cookie': cookie } : {};
  const busca = new URL(req.url, 'http://x').searchParams, comPosts = busca.get('posts') === '1';
  let pedida = busca.get('user');
  const conta = busca.get('conta');
  if (conta && cu) {
    const tok = okId(conta) && await acesso(cu.user.id, conta);
    if (!tok) return json(409, { erro: 'A conexão com essa conta do TikTok expirou. Conecte de novo em Contas.' }, extra);
    const r = await chama(tok, '/post/publish/creator_info/query/');
    pedida = r.data.creator_username;
    if (!pedida) return json(502, { erro: ERROS[r.erro && r.erro.code] || 'O TikTok não respondeu agora. Tente de novo.' }, extra);
  }
  const user = String(pedida || '').trim().replace(/^@+/, '').toLowerCase();
  if (!/^[a-z0-9._]{2,24}$/.test(user)) return json(400, { erro: 'Use de 2 a 24 caracteres: letras, números, ponto e _.' }, extra);

  const guardada = comPosts && leituras.get(user);
  if (guardada && Date.now() - Date.parse(guardada.lidoEm) < LEITURA_VALE) return json(200, guardada, extra);

  let itens;
  try {
    const r = await fetch(`https://api.apify.com/v2/acts/${ATOR}/run-sync-get-dataset-items?timeout=90`, {
      method: 'POST',
      signal: AbortSignal.timeout(110000),
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        profiles: [user], resultsPerPage: comPosts ? MAX_POSTS : 1,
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
  const lido = {
    user: String(a.name || user).toLowerCase(),
    nome: String(a.nickName || a.name || user).slice(0, 60),
    bio: String(a.signature || '').slice(0, 160),
    foto: await foto(a.avatar || a.originalAvatarUrl || ''),
    verificado: !!a.verified,
    privada: !!a.privateAccount,
    seguidores: numero(a.fans), seguindo: numero(a.following), curtidas: numero(a.heart), videos: numero(a.video),
    ...(comPosts ? { posts: lerPosts(lista) } : {}),
    lidoEm: new Date().toISOString(),
  };
  if (comPosts) {
    leituras.delete(user);
    leituras.set(user, lido);
    if (leituras.size > MAX_LEITURAS) leituras.delete(leituras.keys().next().value);
  }
  json(200, lido, extra);
}

/* ---------- Login oficial do TikTok (Login Kit + Content Posting API) ----------
   GET  /api/auth/tiktok            abre o login do TikTok (precisa estar logado no Perseu)
   GET  /api/auth/tiktok/callback   o TikTok volta aqui; troca o código pelas chaves e guarda a conta
   POST /api/auth/tiktok-sair       { open_id } desconecta a conta
   Variáveis: TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET e SUPABASE_SERVICE_ROLE_KEY. As chaves de acesso de cada conta
   ficam só na tabela tiktok_contas (supabase/tiktok.sql), que nenhum navegador consegue ler. */
const TT = 'https://open.tiktokapis.com/v2';
const ESCOPOS = 'user.info.basic,video.publish,video.upload';
const ESTADO = 'perseu_tt_estado';
const chaves = () => ({ key: (process.env.TIKTOK_CLIENT_KEY || '').trim(), secret: (process.env.TIKTOK_CLIENT_SECRET || '').trim() });
const volta = (req) => {
  const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}/api/auth/tiktok/callback`;
};
const seguro = (req) => ((req.headers['x-forwarded-proto'] || '').startsWith('https') ? '; Secure' : '');

// Supabase com a chave secreta (só no servidor): a tabela não tem acesso pela chave pública.
async function banco(path, opts = {}) {
  const sk = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!sk) return { ok: false, status: 503, body: { erro: 'falta SUPABASE_SERVICE_ROLE_KEY' } };
  const r = await fetch(env().url + '/rest/v1' + path, { ...opts, headers: { apikey: sk, authorization: `Bearer ${sk}`, 'content-type': 'application/json', ...(opts.headers || {}) } });
  const body = await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, body };
}

// Contas conectadas de uma pessoa, sem as chaves de acesso (é o que vai para a página). null se a leitura falhou.
async function contasDe(userId) {
  if (!userId) return [];
  const r = await banco(`/tiktok_contas?user_id=eq.${encodeURIComponent(userId)}&select=open_id,nome,foto,conectado_em&order=conectado_em.asc`);
  return r.ok && Array.isArray(r.body) ? r.body : null;
}

async function conectar(req, res) {
  const cu = await currentUser(req);
  if (!cu) return redirect(res, '/login?de=' + encodeURIComponent('/painel/contas#tiktok'));
  const { key } = chaves();
  if (!key) return redirect(res, '/painel/contas?tiktok=config#tiktok');
  const estado = crypto.randomBytes(24).toString('hex');
  const u = new URL('https://www.tiktok.com/v2/auth/authorize/');
  u.searchParams.set('client_key', key);
  u.searchParams.set('scope', ESCOPOS);
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('redirect_uri', volta(req));
  u.searchParams.set('state', estado);
  // Sempre mostra a tela do TikTok: sem isto ele reaproveita a conta já logada e não dá para conectar uma segunda.
  u.searchParams.set('disable_auto_auth', '1');
  // PKCE, exigido pelo TikTok: o TikTok usa o SHA-256 do verificador em hexadecimal.
  const verificador = crypto.randomBytes(32).toString('hex');
  u.searchParams.set('code_challenge', crypto.createHash('sha256').update(verificador).digest('hex'));
  u.searchParams.set('code_challenge_method', 'S256');
  const h = { 'set-cookie': `${ESTADO}=${estado}.${verificador}; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=600${seguro(req)}` };
  if (cu.cookie) h['set-cookie'] = [h['set-cookie'], cu.cookie];
  redirect(res, u.toString(), h);
}

async function callback(req, res) {
  const q = new URL(req.url, 'http://x').searchParams;
  const apaga = `${ESTADO}=; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=0${seguro(req)}`;
  const fim = (r, ...cookies) => redirect(res, `/painel/contas?tiktok=${r}#tiktok`, { 'set-cookie': [apaga, ...cookies.filter(Boolean)] });
  const m = (req.headers.cookie || '').match(new RegExp(`(?:^|; )${ESTADO}=([a-f0-9]+)\\.([a-f0-9]+)`));
  const estado = q.get('state') || '';
  // O estado confere que o pedido saiu do Perseu nesta mesma janela (protege contra CSRF).
  if (!m || estado.length !== m[1].length || !crypto.timingSafeEqual(Buffer.from(estado), Buffer.from(m[1]))) return fim('erro');
  if (q.get('error') || !q.get('code')) return fim(q.get('error') === 'access_denied' ? 'cancelado' : 'erro');
  const cu = await currentUser(req);
  if (!cu) return redirect(res, '/login', { 'set-cookie': apaga });
  const { key, secret } = chaves();
  if (!key || !secret) return fim('config', cu.cookie);
  const t = await fetch(TT + '/oauth/token/', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_key: key, client_secret: secret, code: q.get('code'), grant_type: 'authorization_code', redirect_uri: volta(req), code_verifier: m[2] }),
  }).then((r) => r.json()).catch(() => ({}));
  if (!t.access_token || !t.open_id) { console.error('[tiktok] troca do código falhou:', t.error || '', t.error_description || ''); return fim('erro', cu.cookie); }
  const i = await fetch(TT + '/user/info/?fields=open_id,avatar_url,display_name', { headers: { authorization: `Bearer ${t.access_token}` } }).then((r) => r.json()).catch(() => ({}));
  const u = (i.data && i.data.user) || {};
  const [conectadas, max] = await Promise.all([contasDe(cu.user.id), require('./limites').limites(cu.user.id).then((l) => l.contas)]).catch(() => []);
  if (!conectadas || !max) return fim('erro', cu.cookie);
  const repetida = conectadas.some((c) => c.open_id === t.open_id);
  if (!repetida && conectadas.length >= max) { await revoga(t.access_token); return fim('limite', cu.cookie); }
  const agora = Date.now();
  const s = await banco('/tiktok_contas?on_conflict=user_id,open_id', {
    method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      user_id: cu.user.id, open_id: t.open_id, nome: String(u.display_name || 'TikTok').slice(0, 80), foto: u.avatar_url ? await foto(u.avatar_url) : '',
      escopos: String(t.scope || ''), access_token: t.access_token, refresh_token: t.refresh_token || '',
      expira_em: new Date(agora + (t.expires_in || 86400) * 1000).toISOString(),
      refresh_expira_em: new Date(agora + (t.refresh_expires_in || 31536000) * 1000).toISOString(),
      atualizado_em: new Date(agora).toISOString(),
    }),
  });
  if (!s.ok) { console.error('[tiktok] não consegui guardar a conta:', s.status, JSON.stringify(s.body).slice(0, 200)); return fim('erro', cu.cookie); }
  fim(repetida ? 'repetida' : 'ok', cu.cookie, cookieGravou(req));
}

// Avisa o TikTok para cancelar a autorização; se falhar, a conta sai do Perseu mesmo assim.
async function revoga(tok) {
  const { key, secret } = chaves();
  if (tok && key && secret) await fetch(TT + '/oauth/revoke/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_key: key, client_secret: secret, token: tok }) }).catch(() => {});
}

async function sair(req, res) {
  const json = (st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  if (req.method !== 'POST') return json(405, {});
  const cu = await currentUser(req);
  if (cu && cu.cookie) res.setHeader('set-cookie', cu.cookie);
  if (!cu) return json(401, { erro: 'Sua sessão expirou. Entre de novo.' });
  const id = String((await readBody(req)).open_id || '');
  if (!/^[\w.-]{1,128}$/.test(id)) return json(400, { erro: 'Conta inválida.' });
  const filtro = `/tiktok_contas?user_id=eq.${encodeURIComponent(cu.user.id)}&open_id=eq.${encodeURIComponent(id)}`;
  const l = await banco(filtro + '&select=access_token');
  const tok = l.ok && l.body && l.body[0] && l.body[0].access_token;
  await revoga(tok);
  const d = await banco(filtro, { method: 'DELETE', headers: { prefer: 'return=minimal' } });
  // A página guardada ainda mostraria a conta
  if (d.ok) { res.setHeader('set-cookie', cookieGravou(req)); res.setHeader('clear-site-data', '"prefetchCache"'); }
  json(d.ok ? 200 : 503, { ok: d.ok });
}

/* ---- Publicar no TikTok (Content Posting API) ----
   POST /api/auth/tiktok-criador  { open_id }                      creator_info: apelido, foto, privacidades e limites
   POST /api/auth/tiktok-envio    { tamanho, tipo }                link assinado para o navegador subir o vídeo no Storage
   POST /api/auth/tiktok-publicar { open_id, caminho, video, modo, ... }  modo 'publicar' (Direct Post) ou 'rascunho' (caixa do app)
   POST /api/auth/tiktok-status   { open_id, publish_id, caminho } situação da publicação; apaga o arquivo no fim
   O vídeo fica num bucket privado do Supabase (tiktok-videos) e o TikTok o busca em www.perseu.dev/media/tiktok/...,
   que o vercel.json repassa ao Storage (o TikTok só aceita links de domínio verificado). */
const BUCKET = 'tiktok-videos';
const MAX_VIDEO = 50 * 1048576; // shortcut: limite por arquivo do plano grátis do Supabase; aumentar junto com o plano
const sj = (res, st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
const okId = (s) => /^[\w.-]{1,128}$/.test(String(s || ''));
const okCaminho = (uid, c) => typeof c === 'string' && c.startsWith(uid + '/') && /^[\w-]+\/[\w-]+\.(mp4|mov|webm)$/.test(c);

async function storage(path, opts = {}) {
  const sk = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const r = await fetch(env().url + '/storage/v1' + path, { ...opts, headers: { apikey: sk, authorization: `Bearer ${sk}`, 'content-type': 'application/json', ...(opts.headers || {}) } });
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => null) };
}

// Chave de acesso da conta, renovada quando está para vencer (dura ~24 h; a de renovação, ~1 ano).
async function acesso(userId, openId) {
  const filtro = `/tiktok_contas?user_id=eq.${encodeURIComponent(userId)}&open_id=eq.${encodeURIComponent(openId)}`;
  const l = await banco(filtro + '&select=access_token,refresh_token,expira_em');
  const c = l.ok && l.body && l.body[0];
  if (!c) return null;
  if (new Date(c.expira_em).getTime() - Date.now() > 120000) return c.access_token;
  const { key, secret } = chaves();
  const t = await fetch(TT + '/oauth/token/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_key: key, client_secret: secret, grant_type: 'refresh_token', refresh_token: c.refresh_token }) }).then((r) => r.json()).catch(() => ({}));
  if (!t.access_token) { console.error('[tiktok] renovação falhou:', t.error || '', t.error_description || ''); return null; }
  const agora = Date.now();
  await banco(filtro, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({
    access_token: t.access_token, refresh_token: t.refresh_token || c.refresh_token,
    expira_em: new Date(agora + (t.expires_in || 86400) * 1000).toISOString(),
    ...(t.refresh_expires_in ? { refresh_expira_em: new Date(agora + t.refresh_expires_in * 1000).toISOString() } : {}),
    atualizado_em: new Date(agora).toISOString() }) });
  return t.access_token;
}

async function chama(tok, path, corpo) {
  const r = await fetch(TT + path, { method: 'POST', headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json; charset=UTF-8' }, body: JSON.stringify(corpo || {}) });
  const j = await r.json().catch(() => ({}));
  const e = j.error || {};
  return { ok: r.ok && (!e.code || e.code === 'ok'), data: j.data || {}, erro: e.code && e.code !== 'ok' ? e : null };
}

// Lê o pedido: precisa ser POST, de alguém logado, e devolve { cu, b } ou já respondeu.
async function pedido(req, res) {
  if (req.method !== 'POST') { sj(res, 405, {}); return null; }
  const cu = await currentUser(req);
  if (cu && cu.cookie) res.setHeader('set-cookie', cu.cookie);
  if (!cu) { sj(res, 401, { erro: 'Sua sessão expirou. Entre de novo.' }); return null; }
  return { cu, b: await readBody(req) };
}
async function comAcesso(req, res) {
  const p = await pedido(req, res);
  if (!p) return null;
  if (!okId(p.b.open_id)) { sj(res, 400, { erro: 'Conta inválida.' }); return null; }
  const tok = await acesso(p.cu.user.id, p.b.open_id);
  if (!tok) { sj(res, 409, { erro: 'A conexão com essa conta do TikTok expirou. Conecte de novo em Contas.' }); return null; }
  return { ...p, tok };
}

// Mensagens dos códigos de erro do TikTok (creator_info e publicação).
const ERROS = { spam_risk_too_many_posts: 'Essa conta atingiu o limite de posts de hoje no TikTok. Tente amanhã.', unaudited_client_can_only_post_to_private_accounts: 'O TikTok ainda não liberou posts públicos pelo Perseu. Use "Enviar como rascunho" e termine de publicar no app do TikTok.', url_ownership_unverified: 'O TikTok não reconheceu o domínio do vídeo.', privacy_level_option_mismatch: 'Essa privacidade não está disponível para essa conta. Escolha de novo.', spam_risk_too_many_pending_share: 'Essa conta já tem rascunhos demais esperando no app do TikTok. Publique ou apague alguns e tente de novo.', reached_active_user_cap: 'O limite diário de contas do app no TikTok foi atingido. Tente amanhã.', spam_risk_user_banned_from_posting: 'O TikTok impediu essa conta de publicar no momento.', rate_limit_exceeded: 'Muitos pedidos seguidos. Espere um minuto e tente de novo.', scope_not_authorized: 'Essa conta não deu permissão para publicar. Conecte de novo em Contas.' };

// Motivos do fail_reason do status da publicação (a janela de publicar e o job de publicação automática usam).
const FALHAS = { file_format_check_failed: 'O TikTok não aceitou o formato do vídeo. Use MP4 (H.264).', duration_check_failed: 'A duração do vídeo não é aceita pelo TikTok.', frame_rate_check_failed: 'A taxa de quadros do vídeo não é aceita pelo TikTok.', picture_size_check_failed: 'O tamanho da imagem do vídeo não é aceito pelo TikTok.', video_pull_failed: 'O TikTok não conseguiu baixar o vídeo. Tente de novo.', spam_risk_too_many_posts: 'Essa conta atingiu o limite de posts de hoje.', spam_risk_user_banned_from_posting: 'Essa conta está impedida de publicar no momento.', auth_removed: 'A conta tirou a permissão do Perseu. Conecte de novo em Contas.' };
const motivoFalha = (m) => FALHAS[m] || 'O TikTok não conseguiu publicar o vídeo' + (m ? ' (' + m + ')' : '') + '.';

async function criador(req, res) {
  const p = await comAcesso(req, res);
  if (!p) return;
  const r = await chama(p.tok, '/post/publish/creator_info/query/');
  if (!r.ok) return sj(res, 502, { erro: ERROS[r.erro && r.erro.code] || 'O TikTok não respondeu agora. Tente de novo.', codigo: r.erro && r.erro.code });
  const d = r.data;
  sj(res, 200, { apelido: d.creator_nickname || '', usuario: d.creator_username || '', foto: d.creator_avatar_url || '',
    privacidades: Array.isArray(d.privacy_level_options) ? d.privacy_level_options : [],
    semComentario: !!d.comment_disabled, semDuet: !!d.duet_disabled, semStitch: !!d.stitch_disabled,
    maxSegundos: d.max_video_post_duration_sec || 0 });
}

async function envio(req, res) {
  const p = await pedido(req, res);
  if (!p) return;
  const tamanho = Number(p.b.tamanho) || 0, tipo = String(p.b.tipo || '');
  if (!tamanho || tamanho > MAX_VIDEO) return sj(res, 413, { erro: 'O vídeo precisa ter até 50 MB.' });
  const ext = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' }[tipo];
  if (!ext) return sj(res, 415, { erro: 'Use um vídeo MP4, MOV ou WEBM.' });
  const caminho = `${p.cu.user.id}/${crypto.randomUUID()}.${ext}`;
  const s = await storage(`/object/upload/sign/${BUCKET}/${caminho}`, { method: 'POST', body: '{}' });
  if (!s.ok || !s.body || !s.body.url) { console.error('[tiktok] link de envio falhou:', s.status, JSON.stringify(s.body).slice(0, 200)); return sj(res, 503, { erro: 'Não deu para preparar o envio agora.' }); }
  sj(res, 200, { caminho, envio: env().url + '/storage/v1' + s.body.url });
}

// Link que o TikTok usa para buscar o vídeo: no domínio verificado, com uma assinatura do Storage que vale 1 hora.
const SITE = 'www.perseu.dev';
async function linkDoVideo(host, caminho) {
  const s = await storage(`/object/sign/${BUCKET}/${caminho}`, { method: 'POST', body: JSON.stringify({ expiresIn: 3600 }) });
  const token = s.ok && s.body && s.body.signedURL && new URL(s.body.signedURL, 'http://x').searchParams.get('token');
  if (!token) return '';
  return `https://${!host || /localhost|127\.0\.0\.1/.test(host) ? SITE : host}/media/tiktok/${caminho}?token=${encodeURIComponent(token)}`;
}
const linkPublico = (req, caminho) => linkDoVideo(req.headers['x-forwarded-host'] || req.headers.host, caminho);

// Guarda a vaga do dia na mesma fila do horário marcado (tiktok_publicacoes). Devolve { anota } ou { st, erro }.
async function reserva(uid, b) {
  const { limites, contasCobertas, coube, TEXTO } = require('./limites'); // aqui dentro porque limites.js usa este arquivo
  const max = await limites(uid);
  if (!(await contasCobertas(uid, max.contas)).includes(b.open_id)) return { st: 402, erro: TEXTO.contas(max.contas) };
  const envio = { user_id: uid, video_id: /^[\w-]{1,48}$/.test(String(b.video || '')) ? String(b.video) : b.caminho.split('/')[1].split('.')[0], open_id: b.open_id, agendado: Date.now() };
  const anota = async (campos) => {
    const r = await banco(`/tiktok_publicacoes?user_id=eq.${uid}&video_id=eq.${envio.video_id}&open_id=eq.${encodeURIComponent(envio.open_id)}&agendado=eq.${envio.agendado}`, {
      method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ ...campos, atualizado_em: new Date().toISOString() }) }).catch(() => ({}));
    if (!r.ok) console.error('[tiktok] não consegui anotar o envio:', r.status);
  };
  const r = await banco('/tiktok_publicacoes', { method: 'POST', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ ...envio, estado: 'enviando' }) });
  if (!r.ok) throw new Error('não reservei o envio: ' + r.status);
  const ok = await coube(uid, max.videos, envio).catch(async (e) => { await anota({ estado: 'falhou', erro: 'Não consegui conferir o limite do plano.' }); throw e; });
  if (!ok) { await anota({ estado: 'falhou', erro: TEXTO.videos(max.videos) }); return { st: 402, erro: TEXTO.videos(max.videos) }; }
  return { anota };
}

const PRIVACIDADES = ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY'];
async function publicar(req, res) {
  const p = await comAcesso(req, res);
  if (!p) return;
  const { podeUsar, SEM_PLANO } = require('./assinatura'); // aqui dentro porque assinatura.js usa este arquivo
  const pode = await podeUsar(p.cu.user.id).catch(() => null);
  if (!pode) return sj(res, pode === null ? 503 : 402, { erro: pode === null ? 'Não consegui conferir o seu plano agora. Tente de novo.' : SEM_PLANO });
  const b = p.b;
  if (!okCaminho(p.cu.user.id, b.caminho)) return sj(res, 400, { erro: 'Vídeo inválido.' });
  const vaga = await reserva(p.cu.user.id, b).catch((e) => { console.error('[tiktok]', e.message); return { st: 503, erro: 'Não consegui conferir o limite do seu plano agora. Tente de novo.' }; });
  if (vaga.erro) return sj(res, vaga.st, { erro: vaga.erro });
  const recusa = async (st, o) => { await vaga.anota({ estado: 'falhou', erro: o.erro }); sj(res, st, o); };
  const video_url = await linkPublico(req, b.caminho);
  if (!video_url) return recusa(503, { erro: 'Não achei o vídeo enviado. Tente de novo.' });
  let r;
  if (b.modo === 'rascunho') {
    r = await chama(p.tok, '/post/publish/inbox/video/init/', { source_info: { source: 'PULL_FROM_URL', video_url } });
  } else {
    // As regras do TikTok: a pessoa escolhe a privacidade (sem padrão) e, com conteúdo de marca, não pode ser "só eu".
    const marca = !!b.marcaParceria, sua = !!b.marcaPropria;
    if (!PRIVACIDADES.includes(b.privacidade)) return recusa(400, { erro: 'Escolha quem pode ver o vídeo.' });
    if (marca && b.privacidade === 'SELF_ONLY') return recusa(400, { erro: 'Conteúdo de marca não pode ser privado.' });
    r = await chama(p.tok, '/post/publish/video/init/', {
      post_info: { title: String(b.legenda || '').slice(0, 2200), privacy_level: b.privacidade,
        disable_comment: !b.comentarios, disable_duet: !b.duet, disable_stitch: !b.stitch,
        brand_content_toggle: marca, brand_organic_toggle: sua },
      source_info: { source: 'PULL_FROM_URL', video_url },
    });
  }
  if (!r.ok) {
    console.error('[tiktok] publicação recusada:', r.erro && r.erro.code, r.erro && r.erro.message);
    const msg = ERROS[r.erro && r.erro.code];
    return recusa(502, { erro: msg || 'O TikTok recusou o envio agora. Tente de novo.', codigo: r.erro && r.erro.code });
  }
  // O rascunho termina no app do TikTok: não há o que acompanhar
  await vaga.anota({ publish_id: String(r.data.publish_id || ''), ...(b.modo === 'rascunho' ? { estado: 'publicado', erro: 'Enviado como rascunho' } : { estado: 'processando' }) });
  sj(res, 200, { publish_id: r.data.publish_id });
}

async function situacao(req, res) {
  const p = await comAcesso(req, res);
  if (!p) return;
  if (!/^[\w.~-]{1,200}$/.test(String(p.b.publish_id || ''))) return sj(res, 400, { erro: 'Envio inválido.' });
  const r = await chama(p.tok, '/post/publish/status/fetch/', { publish_id: p.b.publish_id });
  if (!r.ok) return sj(res, 502, { erro: 'Não deu para ver a situação agora.' });
  const st = r.data.status || '';
  // Terminou (publicado, na caixa do app ou falhou): o TikTok já baixou o vídeo, então o Perseu apaga a cópia.
  if (['PUBLISH_COMPLETE', 'SEND_TO_USER_INBOX', 'FAILED'].includes(st) && okCaminho(p.cu.user.id, p.b.caminho)) {
    await storage(`/object/${BUCKET}`, { method: 'DELETE', body: JSON.stringify({ prefixes: [p.b.caminho] }) }).catch(() => {});
  }
  // O que falhou devolve a vaga do dia
  if (st === 'FAILED') await banco(`/tiktok_publicacoes?user_id=eq.${p.cu.user.id}&publish_id=eq.${encodeURIComponent(p.b.publish_id)}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'falhou', erro: motivoFalha(r.data.fail_reason), atualizado_em: new Date().toISOString() }) }).catch(() => {});
  sj(res, 200, { status: st, motivo: r.data.fail_reason || '' });
}

module.exports = { perfil, conectar, callback, sair, contasDe, criador, envio, publicar, situacao, storage, BUCKET, MAX_VIDEO, banco, acesso, chama, linkDoVideo, ERROS, FALHAS, motivoFalha, PRIVACIDADES };



// Login do Perseu com Supabase (Google por enquanto).
// Configuração em .env: SUPABASE_URL e SUPABASE_ANON_KEY.
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const ANON_KEY = process.env.SUPABASE_ANON_KEY || '';
const COOKIE = 'perseu_sessao';
const configured = () => !!(SUPABASE_URL && ANON_KEY);

function baseUrl(req) {
  return `http://${req.headers.host}`;
}

function readCookie(req) {
  const m = (req.headers.cookie || '').match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`));
  if (!m) return null;
  try { return JSON.parse(Buffer.from(decodeURIComponent(m[1]), 'base64url').toString('utf8')); }
  catch { return null; }
}

function sessionCookie(s) {
  const v = Buffer.from(JSON.stringify(s)).toString('base64url');
  return `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`;
}
const clearCookie = `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;

async function supa(path, opts = {}) {
  const r = await fetch(SUPABASE_URL + path, {
    ...opts,
    headers: { apikey: ANON_KEY, 'content-type': 'application/json', ...(opts.headers || {}) },
  });
  const body = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, body };
}

const getUser = (accessToken) =>
  supa('/auth/v1/user', { headers: { authorization: `Bearer ${accessToken}` } });

// Valida a sessão do cookie; renova o token se expirou. Retorna { user, cookie? } ou null.
async function currentUser(req) {
  const s = readCookie(req);
  if (!s || !configured()) return null;
  let r = await getUser(s.access_token);
  if (r.ok) return { user: r.body };
  if (!s.refresh_token) return null;
  const t = await supa('/auth/v1/token?grant_type=refresh_token', {
    method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }),
  });
  if (!t.ok) return null;
  r = await getUser(t.body.access_token);
  if (!r.ok) return null;
  return { user: r.body, cookie: sessionCookie({ access_token: t.body.access_token, refresh_token: t.body.refresh_token }) };
}

function readBody(req) {
  return new Promise((resolve) => {
    let d = '';
    req.on('data', (c) => { d += c; if (d.length > 1e5) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch { resolve({}); } });
  });
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function page(title, inner) {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} — Perseu</title><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/perseu.css">
<style>
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0c0c0c;color:#f2f2f2;font-family:Manrope,Inter,system-ui,sans-serif}
.card{width:min(440px,92vw);padding:40px 36px;border-radius:24px;background:linear-gradient(180deg,#171717,#121212);border:1px solid #262626;box-shadow:0 30px 60px -30px rgba(0,0,0,.6);text-align:center}
.logo{display:inline-flex;gap:10px;align-items:center;font-weight:650;font-size:18px;letter-spacing:.14em;margin-bottom:28px}
.logo svg{width:20px;height:20px;color:#b8893f}
img.avatar{width:72px;height:72px;border-radius:50%;object-fit:cover;margin-bottom:14px}
h1{font-size:22px;margin:0 0 6px}p{margin:0 0 24px;color:#a3a3a3;font-size:14px}
a.btn,button.btn{display:inline-block;padding:11px 20px;border-radius:12px;background:#262626;color:#f2f2f2;text-decoration:none;font:inherit;font-size:14px;border:0;cursor:pointer}
a.btn:hover,button.btn:hover{background:#303030}
</style></head><body><div class="card">
<div class="logo"><svg viewBox="12 6 176 176"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="22"><path d="M142.9,49.2 L108.1,23.9 Q100.0,18.0 95.9,27.1 L71.8,81.4"/><path d="M161.6,125.1 L174.9,84.2 Q178.0,74.7 168.0,73.6 L109.0,67.4"/><path d="M95.2,166.3 L138.2,166.3 Q148.2,166.3 146.1,156.6 L133.8,98.5"/><path d="M35.4,115.9 L48.7,156.8 Q51.8,166.3 60.5,161.3 L111.9,131.6"/><path d="M64.9,43.5 L30.1,68.8 Q22.0,74.7 29.4,81.4 L73.6,121.1"/></g></svg>PERSEU</div>
${inner}</div></body></html>`;
}

function send(res, status, html, headers = {}) {
  res.writeHead(status, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers });
  res.end(html);
}
function redirect(res, to, headers = {}) {
  res.writeHead(302, { location: to, 'cache-control': 'no-store', ...headers });
  res.end();
}

// Página que recebe o retorno do Supabase (tokens no #hash) e cria a sessão no servidor.
const callbackPage = page('Entrando', `<h1>Entrando…</h1><p id="msg">Só um instante.</p>
<script>
(async function(){
  var h = new URLSearchParams(location.hash.slice(1));
  var q = new URLSearchParams(location.search);
  if (h.get('error') || q.get('error') || !h.get('access_token')) { location.replace('/login?erro=google'); return; }
  var r = await fetch('/api/auth/session', { method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token') }) });
  history.replaceState(null, '', location.pathname);
  location.replace(r.ok ? (q.get('de') && q.get('de').startsWith('/') ? q.get('de') : '/painel') : '/login?erro=sessao');
})();
</script>`);

// Retorna true se a rota foi tratada aqui.
async function handleAuth(req, res) {
  const u = new URL(req.url, 'http://x');

  if (u.pathname === '/api/auth/google') {
    if (!configured()) {
      return send(res, 503, page('Login indisponível', `<h1>Login com Google ainda não configurado</h1>
<p>Preencha SUPABASE_URL e SUPABASE_ANON_KEY no arquivo .env e reinicie o servidor.</p><a class="btn" href="/login">Voltar</a>`));
    }
    const back = new URL('/auth/callback', baseUrl(req));
    const de = u.searchParams.get('de');
    if (de && de.startsWith('/')) back.searchParams.set('de', de);
    const url = new URL(SUPABASE_URL + '/auth/v1/authorize');
    url.searchParams.set('provider', 'google');
    url.searchParams.set('redirect_to', back.toString());
    return redirect(res, url.toString());
  }

  if (u.pathname === '/auth/callback') return send(res, 200, callbackPage);

  if (u.pathname === '/api/auth/session' && req.method === 'POST') {
    const b = await readBody(req);
    if (!b.access_token || !configured()) { res.writeHead(400); return res.end(); }
    const r = await getUser(b.access_token);
    if (!r.ok) { res.writeHead(401); return res.end(); }
    res.writeHead(204, { 'set-cookie': sessionCookie({ access_token: b.access_token, refresh_token: b.refresh_token }) });
    return res.end();
  }

  if (u.pathname === '/api/auth/sair') {
    const s = readCookie(req);
    if (s && configured()) {
      await supa('/auth/v1/logout', { method: 'POST', headers: { authorization: `Bearer ${s.access_token}` } }).catch(() => {});
    }
    return redirect(res, '/login', { 'set-cookie': clearCookie });
  }

  if (u.pathname === '/painel') {
    const cu = await currentUser(req);
    if (!cu) return redirect(res, '/login', { 'set-cookie': clearCookie });
    const m = cu.user.user_metadata || {};
    const nome = m.full_name || m.name || cu.user.email;
    const foto = m.avatar_url || m.picture;
    return send(res, 200, page('Painel', `${foto ? `<img class="avatar" src="${esc(foto)}" alt="" referrerpolicy="no-referrer">` : ''}
<h1>Olá, ${esc(nome)}</h1><p>Você entrou como ${esc(cu.user.email)}.</p>
<a class="btn" href="/api/auth/sair">Sair</a>`), cu.cookie ? { 'set-cookie': cu.cookie } : {});
  }

  // Já logado e abrindo /login: vai direto para o painel.
  if (u.pathname === '/login' && readCookie(req) && configured()) {
    const cu = await currentUser(req);
    if (cu) return redirect(res, '/painel', cu.cookie ? { 'set-cookie': cu.cookie } : {});
  }

  return false;
}

module.exports = { handleAuth, configured };

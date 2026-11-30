// Login do Perseu com Supabase (Google por enquanto).
// Usado pelas funções da Vercel (pasta api/) e pelo servidor local (server.js).
// Variáveis: SUPABASE_URL e SUPABASE_ANON_KEY (.env local / Environment Variables na Vercel).

const env = () => ({
  // Aceita a URL com ou sem /rest/v1 no final (é comum copiar a do Data API).
  url: (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/(rest|auth)\/v1$/, ''),
  key: (process.env.SUPABASE_ANON_KEY || '').trim(),
});
const configured = () => { const e = env(); return !!(e.url && e.key); };
const COOKIE = 'perseu_sessao';

function origin(req) {
  const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `${proto}://${host}`;
}
const isHttps = (req) => origin(req).startsWith('https:');

function readCookie(req) {
  const m = (req.headers.cookie || '').match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`));
  if (!m) return null;
  try { return JSON.parse(Buffer.from(decodeURIComponent(m[1]), 'base64url').toString('utf8')); }
  catch { return null; }
}
function sessionCookie(req, s) {
  const v = Buffer.from(JSON.stringify(s)).toString('base64url');
  return `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${isHttps(req) ? '; Secure' : ''}`;
}
const clearCookie = (req) => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isHttps(req) ? '; Secure' : ''}`;

async function supa(path, opts = {}) {
  const e = env();
  const r = await fetch(e.url + path, {
    ...opts,
    headers: { apikey: e.key, 'content-type': 'application/json', ...(opts.headers || {}) },
  });
  const body = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, body };
}
const getUser = (token) => supa('/auth/v1/user', { headers: { authorization: `Bearer ${token}` } });

// Valida a sessão do cookie; renova o token se expirou. Retorna { user, cookie? } ou null.
async function currentUser(req) {
  const s = readCookie(req);
  if (!s || !configured()) return null;
  let r = await getUser(s.access_token);
  if (r.ok) return { user: r.body, token: s.access_token };
  if (!s.refresh_token) return null;
  const t = await supa('/auth/v1/token?grant_type=refresh_token', {
    method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }),
  });
  if (!t.ok) return null;
  r = await getUser(t.body.access_token);
  if (!r.ok) return null;
  return { user: r.body, token: t.body.access_token, cookie: sessionCookie(req, { access_token: t.body.access_token, refresh_token: t.body.refresh_token }) };
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body; // já interpretado pela Vercel
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  return new Promise((resolve) => {
    let d = '';
    req.on('data', (c) => { d += c; if (d.length > 1e5) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch { resolve({}); } });
  });
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function page(title, inner, extraCss = '') {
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
a.btn{display:inline-block;padding:11px 20px;border-radius:12px;background:#262626;color:#f2f2f2;text-decoration:none;font-size:14px}
a.btn:hover{background:#303030}
${extraCss}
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
const query = (req) => new URL(req.url, 'http://x').searchParams;

// GET /api/auth/google — manda para o login do Google pelo Supabase.
async function google(req, res) {
  if (!configured()) {
    return send(res, 503, page('Login indisponível', `<h1>Login com Google ainda não configurado</h1>
<p>Faltam SUPABASE_URL e SUPABASE_ANON_KEY nas variáveis de ambiente.</p><a class="btn" href="/login">Voltar</a>`));
  }
  const back = new URL('/auth/callback', origin(req));
  const de = query(req).get('de');
  if (de && de.startsWith('/') && !de.startsWith('//')) back.searchParams.set('de', de);
  const url = new URL(env().url + '/auth/v1/authorize');
  url.searchParams.set('provider', 'google');
  url.searchParams.set('redirect_to', back.toString());
  redirect(res, url.toString());
}

// POST /api/auth/session — recebe os tokens da página /auth/callback e grava o cookie.
async function session(req, res) {
  if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
  const b = await readBody(req);
  if (!b.access_token || !configured()) { res.writeHead(400); return res.end(); }
  const r = await getUser(b.access_token);
  if (!r.ok) { res.writeHead(401); return res.end(); }
  res.writeHead(204, { 'set-cookie': sessionCookie(req, { access_token: b.access_token, refresh_token: b.refresh_token }) });
  res.end();
}

// GET /api/auth/sair — encerra a sessão.
async function sair(req, res) {
  const s = readCookie(req);
  if (s && configured()) {
    await supa('/auth/v1/logout', { method: 'POST', headers: { authorization: `Bearer ${s.access_token}` } }).catch(() => {});
  }
  redirect(res, '/login', { 'set-cookie': clearCookie(req) });
}

// GET /painel — área logada (por enquanto, só a saudação).
async function painel(req, res) {
  const cu = await currentUser(req);
  if (!cu) return redirect(res, '/login', { 'set-cookie': clearCookie(req) });
  const ob = await lerOnboarding(cu);
  const extra = cu.cookie ? { 'set-cookie': cu.cookie } : {};
  // Conta nova (ou passo a passo incompleto): vai para a criação de conta.
  if (ob.ok && !(ob.linha && ob.linha.concluido_em)) return redirect(res, '/comecar', extra);
  const m = cu.user.user_metadata || {};
  const html = require('./painel').render({
    nome: m.full_name || m.name || cu.user.email,
    foto: m.avatar_url || m.picture,
    email: cu.user.email,
    dados: (ob.linha && ob.linha.dados) || {},
  });
  send(res, 200, html, cu.cookie ? { 'set-cookie': cu.cookie } : {});
}

// ---- Criação de conta (onboarding) ----
// Tabela public.onboarding no Supabase (ver supabase/onboarding.sql). ok=false se a tabela ainda não existe.
async function lerOnboarding(cu) {
  const r = await supa('/rest/v1/onboarding?select=passo,dados,concluido_em&limit=1', {
    headers: { authorization: 'Bearer ' + cu.token },
  }).catch(() => ({ ok: false }));
  if (!r.ok) return { ok: false };
  return { ok: true, linha: Array.isArray(r.body) ? r.body[0] || null : null };
}

async function salvarOnboarding(cu, { passo, dados, concluir }) {
  const linha = { user_id: cu.user.id, passo: Math.max(1, Math.min(20, +passo || 1)), dados: dados || {}, atualizado_em: new Date().toISOString() };
  if (concluir) linha.concluido_em = new Date().toISOString();
  return supa('/rest/v1/onboarding?on_conflict=user_id', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + cu.token, prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(linha),
  });
}

// GET /comecar — passo a passo de criação de conta.
async function comecar(req, res) {
  const cu = await currentUser(req);
  if (!cu) return redirect(res, '/login', { 'set-cookie': clearCookie(req) });
  const ob = await lerOnboarding(cu);
  const m = cu.user.user_metadata || {};
  const html = require('./onboarding').render({
    nome: m.full_name || m.name || '',
    email: cu.user.email,
    estado: ob.linha || null,
    salvaNoServidor: ob.ok,
  });
  send(res, 200, html, cu.cookie ? { 'set-cookie': cu.cookie } : {});
}

// GET/POST /api/onboarding — lê e grava o progresso.
async function onboardingApi(req, res) {
  const cu = await currentUser(req);
  const json = (st, obj) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
  if (!cu) return json(401, { erro: 'sem sessão' });
  if (req.method === 'GET') { const ob = await lerOnboarding(cu); return json(ob.ok ? 200 : 503, ob); }
  if (req.method !== 'POST') return json(405, {});
  const b = await readBody(req);
  if (JSON.stringify(b.dados || {}).length > 400000) return json(413, { erro: 'dados grandes demais' });
  const r = await salvarOnboarding(cu, b);
  json(r.ok ? 200 : 503, { ok: r.ok });
}

// Página estática /auth/callback (gerada em site/auth/callback.html).
// Tela "Entrando": foto do Partenon e card de vidro fosco, com texto escuro para contraste.
const VIDRO = `
:root{color-scheme:light}
body{background:#2b5fa8 url(/assets/entrando.jpg) center/cover no-repeat;color:#0f1d3a}
body::before{content:"";position:fixed;inset:0;background:radial-gradient(60% 50% at 50% 50%,rgba(255,255,255,.08),rgba(8,20,45,.18))}
.card{position:relative;background:linear-gradient(135deg,rgba(255,255,255,.16),rgba(255,255,255,.04) 45%,rgba(255,255,255,.10));
  border:1px solid rgba(255,255,255,.38);
  -webkit-backdrop-filter:blur(5px) saturate(160%) brightness(1.06);backdrop-filter:blur(5px) saturate(160%) brightness(1.06);
  box-shadow:0 24px 60px -28px rgba(10,25,60,.45),inset 0 1.5px 0 rgba(255,255,255,.75),inset 0 -1px 0 rgba(255,255,255,.25),
    inset 1.5px 0 0 rgba(255,255,255,.35),inset -1px 0 0 rgba(255,255,255,.2),inset 0 0 22px rgba(255,255,255,.12)}
.card::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  background:radial-gradient(120% 60% at 10% 0%,rgba(255,255,255,.28),transparent 45%),radial-gradient(90% 50% at 100% 100%,rgba(255,255,255,.14),transparent 50%)}
.card.liquido{-webkit-backdrop-filter:url(#lente) saturate(135%) brightness(1.14);backdrop-filter:url(#lente) saturate(135%) brightness(1.14)}
.logo{color:#0f1d3a}.logo svg{color:#8a5a14}
h1,p,.logo{text-shadow:0 0 18px rgba(255,255,255,.9),0 0 6px rgba(255,255,255,.7),0 1px 2px rgba(255,255,255,.7)}
h1{color:#0b1733;font-weight:700}
p{color:#1c2c52}
.carregando{width:22px;height:22px;margin:16px auto 0;border-radius:50%;border:2.5px solid rgba(15,29,58,.15);border-top-color:#0f1d3a;animation:gira .8s linear infinite}
@keyframes gira{to{transform:rotate(360deg)}}`;
// Vidro líquido: um mapa de deslocamento entorta o fundo perto das bordas (como uma lente) e deixa o centro limpo.
// Só navegadores Chromium aceitam backdrop-filter com filtro SVG; nos outros fica o vidro claro com blur leve.
const LENTE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="lente" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feImage id="lente-mapa" x="0" y="0" preserveAspectRatio="none" result="mapa"/>
<feDisplacementMap in="SourceGraphic" in2="mapa" scale="70" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="1.4"/></filter></svg>
<script>
(function(){
  var c=document.querySelector('.card');if(!c||!(navigator.userAgentData||/Chrome\\//.test(navigator.userAgent)))return;
  var w=Math.round(c.offsetWidth),h=Math.round(c.offsetHeight),r=24,borda=46;
  var cv=document.createElement('canvas');cv.width=w;cv.height=h;var x=cv.getContext('2d'),img=x.createImageData(w,h),d=img.data;
  for(var py=0;py<h;py++)for(var px=0;px<w;px++){
    var qx=Math.max(r-px,0,px-(w-1-r)),qy=Math.max(r-py,0,py-(h-1-r));
    var dist=Math.min(px,py,w-1-px,h-1-py);if(qx&&qy)dist=r-Math.hypot(qx,qy);
    var t=Math.max(0,1-dist/borda);t=t*t*t;
    var nx=(px-w/2)/(w/2),ny=(py-h/2)/(h/2),i=(py*w+px)*4;
    d[i]=128-127*t*nx;d[i+1]=128-127*t*ny;d[i+2]=128;d[i+3]=255;}
  x.putImageData(img,0,0);
  var m=document.getElementById('lente-mapa');m.setAttribute('width',w);m.setAttribute('height',h);m.setAttribute('href',cv.toDataURL());
  c.classList.add('liquido');
})();
</script>`;
const callbackHtml = () => page('Entrando', `<h1>Entrando…</h1><p>Só um instante.</p><div class="carregando" aria-hidden="true"></div>
${LENTE}
<script>
(async function(){
  var h = new URLSearchParams(location.hash.slice(1));
  var q = new URLSearchParams(location.search);
  if (h.get('error') || q.get('error') || !h.get('access_token')) { location.replace('/login?erro=google'); return; }
  var r = await fetch('/api/auth/session', { method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token') }) });
  history.replaceState(null, '', location.pathname);
  var de = q.get('de');
  location.replace(r.ok ? (de && de.charAt(0) === '/' && de.charAt(1) !== '/' ? de : '/painel') : '/login?erro=sessao');
})();
</script>`, VIDRO);

module.exports = { google, session, sair, painel, comecar, onboardingApi, configured, callbackHtml };

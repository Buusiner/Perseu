// Servidor local do site Perseu.
// Padrão (offline): serve apenas o que já está salvo em ./site.
// Modo "mirror" (MIRROR=1): busca em usekleos.app o que faltar,
// troca Kleos -> Perseu nos arquivos de texto e salva em ./site.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch {}
const { handleAuth, configured: authConfigured } = require('./auth');

const ORIGIN = 'https://usekleos.app';
const PORT = Number(process.env.PORT || 4321);
const OFFLINE = process.env.MIRROR !== '1';
const ROOT = path.join(__dirname, 'site');

const TEXT_TYPES = /text\/|javascript|json|xml|svg|x-component/;

function rebrand(s) {
  return s
    .replace(/usekleos\.app/g, 'useperseu.app')
    .replace(/KLEOS/g, 'PERSEU')
    .replace(/Kleos/g, 'Perseu')
    .replace(/kleos/g, 'perseu')
    // Logo: "KLE" + símbolo + "S"  ->  símbolo + "PERSEU" (HTML e componente React)
    .replace(/<span aria-hidden="true">KLE<\/span>(<svg aria-hidden="true" class="lp-perseu__simbolo"[\s\S]*?<\/svg>)<span aria-hidden="true">S<\/span>/g,
      '$1<span aria-hidden="true">PERSEU</span>')
    .split('(0,r.jsx)("span",{"aria-hidden":"true",children:"KLE"}),(0,r.jsx)(i,{className:"lp-perseu__simbolo"}),(0,r.jsx)("span",{"aria-hidden":"true",children:"S"})')
    .join('(0,r.jsx)(i,{className:"lp-perseu__simbolo"}),(0,r.jsx)("span",{"aria-hidden":"true",children:"PERSEU"})');
}
module.exports.rebrand = rebrand;

// Mapeia URL (com query) para um arquivo em disco.
function fileFor(urlPath) {
  const u = new URL(urlPath, 'http://x');
  let p = decodeURIComponent(u.pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (u.search) {
    const h = crypto.createHash('sha1').update(u.search).digest('hex').slice(0, 16);
    p = path.posix.join(path.posix.dirname(p), '__q', h + '__' + path.posix.basename(p));
  }
  const full = path.join(ROOT, p);
  if (!full.startsWith(ROOT)) throw new Error('path traversal');
  return full;
}

function guessType(file) {
  const ext = path.extname(file.replace(/__q.*__/, '')).toLowerCase();
  return ({
    '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
    '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp4': 'video/mp4',
    '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8',
  })[ext];
}

async function handle(req, res) {
  // Analytics do site original (PostHog / Cloudflare): não encaminhar na cópia local.
  if (/^\/(ingest|cdn-cgi)\//.test(req.url)) { res.writeHead(204); return res.end(); }
  // Login (Supabase): /api/auth/*, /auth/callback, /painel
  if ((await handleAuth(req, res)) !== false) return;
  const file = fileFor(req.url);
  const metaFile = file + '.__meta.json';
  if (fs.existsSync(file)) {
    let type = guessType(file);
    if (fs.existsSync(metaFile)) type = JSON.parse(fs.readFileSync(metaFile, 'utf8')).type || type;
    res.writeHead(200, { 'content-type': type || 'application/octet-stream' });
    return fs.createReadStream(file).pipe(res);
  }
  // /_next/image?url=/landing/x.jpg sem versão salva: serve o arquivo original de /landing.
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/_next/image' && (u.searchParams.get('url') || '').startsWith('/landing/')) {
    const local = fileFor(u.searchParams.get('url'));
    if (fs.existsSync(local)) {
      res.writeHead(200, { 'content-type': guessType(local) || 'image/jpeg' });
      return fs.createReadStream(local).pipe(res);
    }
  }
  if (OFFLINE) {
    const isPage = (req.headers['accept'] || '').includes('text/html') && !req.headers['rsc'];
    if (isPage) {
      // Mesma página com ?query ou barra no final: serve a versão salva.
      const clean = u.pathname.replace(/\/+$/, '') || '/';
      const page = fileFor(clean);
      if (fs.existsSync(page)) {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        return fs.createReadStream(page).pipe(res);
      }
      // Qualquer outra página que não existe na cópia: vai para o login.
      console.log('redirecionado para /login:', req.url);
      res.writeHead(302, { location: '/login' });
      return res.end();
    }
    console.log('404:', req.url);
    res.writeHead(404); return res.end('not found');
  }

  const r = await fetch(ORIGIN + req.url, {
    headers: { 'user-agent': 'Mozilla/5.0', 'accept': req.headers['accept'] || '*/*',
      ...(req.headers['rsc'] ? { rsc: req.headers['rsc'] } : {}) },
    redirect: 'follow',
  });
  const type = r.headers.get('content-type') || 'application/octet-stream';
  let body = Buffer.from(await r.arrayBuffer());
  if (TEXT_TYPES.test(type)) body = Buffer.from(rebrand(body.toString('utf8')), 'utf8');
  if (r.ok && !req.headers['rsc']) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
    fs.writeFileSync(metaFile, JSON.stringify({ type }));
  }
  res.writeHead(r.status, { 'content-type': type });
  res.end(body);
}

http.createServer((req, res) => {
  handle(req, res).catch((e) => { console.error(req.url, e.message); res.writeHead(502); res.end(); });
}).listen(PORT, () => {
  console.log(`Perseu em http://localhost:${PORT} ${OFFLINE ? '(offline)' : '(mirror)'}`);
  console.log(authConfigured() ? 'Login Supabase: configurado' : 'Login Supabase: falta preencher o .env');
});

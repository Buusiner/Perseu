// Servidor local do Perseu: imita o que a Vercel faz (ver vercel.json).
//   - arquivos estáticos de ./site, com /login servindo login.html (cleanUrls)
//   - funções de ./api para o login, /painel e /_next/image
//   - páginas que não existem: 404.html (que leva ao /login)
// Uso: node server.js   (ou: npm run dev)
const http = require('http');
const fs = require('fs');
const path = require('path');
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch {}

const PORT = Number(process.env.PORT || 4321);
const ROOT = path.join(__dirname, 'site');
const auth = require('./auth');

const routes = {
  '/api/auth/google': require('./api/auth/google'),
  '/api/auth/session': require('./api/auth/session'),
  '/api/auth/sair': require('./api/auth/sair'),
  '/painel': require('./api/painel'),
  '/comecar': require('./api/comecar'),
  '/api/onboarding': require('./api/onboarding'),
  '/api/ler-link': require('./api/ler-link'),
  '/_next/image': require('./api/image'),
};
const noop = require('./api/noop');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml', '.mp4': 'video/mp4', '.webm': 'video/webm',
};
const SPECIAL_TYPES = { 'opengraph-image': 'image/png', 'twitter-image': 'image/png' };

function staticFile(pathname) {
  const clean = decodeURIComponent(pathname).replace(/\/+$/, '') || '/';
  const base = path.join(ROOT, clean);
  if (!base.startsWith(ROOT)) return null;
  for (const f of [base, base + '.html', path.join(base, 'index.html')]) {
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
  return null;
}

function serve(res, file, status = 200) {
  const type = TYPES[path.extname(file).toLowerCase()] || SPECIAL_TYPES[path.basename(file)] || 'application/octet-stream';
  res.writeHead(status, { 'content-type': type });
  fs.createReadStream(file).pipe(res);
}

async function handle(req, res) {
  const { pathname } = new URL(req.url, 'http://x');
  if (/^\/(ingest|cdn-cgi)\//.test(pathname)) return noop(req, res);
  if (routes[pathname]) return routes[pathname](req, res);
  // Só no servidor local: prévia do painel sem login, com um usuário de exemplo.
  if (pathname === '/comecar-previa') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(require('./onboarding').render({ nome: 'Felipe', email: 'felipe@exemplo.com', estado: null, salvaNoServidor: false }));
  }
  if (pathname === '/painel-previa') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(require('./painel').render({ nome: 'Felipe', email: 'felipe@exemplo.com' }));
  }
  const file = staticFile(pathname);
  if (file) return serve(res, file);
  console.log('404:', req.url);
  serve(res, path.join(ROOT, '404.html'), 404);
}

http.createServer((req, res) => {
  handle(req, res).catch((e) => { console.error(req.url, e); res.writeHead(500); res.end(); });
}).listen(PORT, () => {
  console.log(`Perseu em http://localhost:${PORT}`);
  console.log(auth.configured() ? 'Login Supabase: configurado' : 'Login Supabase: falta preencher o .env');
});

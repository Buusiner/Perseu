// /_next/image?url=...&w=...&q=... (via rewrite em vercel.json)
// O site é estático, então não há otimizador de imagens: redireciona para a versão
// já salva em /_img (manifesto) ou para o arquivo original.
const manifest = require('./_image-manifest.json');

module.exports = (req, res) => {
  const q = new URL(req.url, 'http://x').searchParams;
  const src = q.get('url') || '';
  let to = manifest[`${src}|${q.get('w')}|${q.get('q')}`];
  if (!to && src.startsWith('/') && !src.startsWith('//')) to = src;
  if (!to && /^https:\/\/[a-z0-9.-]+\.r2\.dev\//.test(src)) to = src;
  if (!to) { res.writeHead(404); return res.end(); }
  res.writeHead(307, { location: to, 'cache-control': 'public, max-age=86400' });
  res.end();
};

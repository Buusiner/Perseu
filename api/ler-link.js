// GET /api/ler-link?url=... — lê nome, ícone e descrição de um link de app (App Store, Play ou site).
// Usado no passo "Conte da sua marca". Só aceita http(s) em endereços públicos.
const PRIVADO = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?|.*\.local$|.*\.internal$)/i;

function meta(html, nomes) {
  for (const n of nomes) {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${n}["']`, 'i');
    const m = html.match(re);
    if (m) return (m[1] || m[2]).trim();
  }
  return '';
}
// Ícones declarados na página (<link rel="apple-touch-icon"> e <link rel="icon">), do maior para o menor.
function icones(html) {
  const out = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
    const rel = (tag.match(/\brel=["']([^"']+)["']/i) || [])[1] || '';
    const href = (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1];
    if (!href || !/(^|\s)(apple-touch-icon(-precomposed)?|icon|shortcut icon)(\s|$)/i.test(rel)) continue;
    const tam = +((tag.match(/\bsizes=["'](\d+)x\d+/i) || [])[1] || (/apple/i.test(rel) ? 180 : 32));
    if (/\.svg(\?|$)/i.test(href)) continue; // SVG pode trazer script; fica de fora
    out.push({ href, tam: /apple/i.test(rel) ? tam + 1000 : tam });
  }
  return out.sort((a, b) => b.tam - a.tam).map((i) => i.href);
}
// Baixa a imagem aqui no servidor e devolve como data: URL, para não depender de o site deixar
// a imagem ser mostrada em outro endereço (muitos bloqueiam).
async function baixaImagem(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || PRIVADO.test(u.hostname)) return '';
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch(u, { signal: ctl.signal, redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (compatible; PerseuBot/1.0)' } });
    clearTimeout(t);
    const tipo = (r.headers.get('content-type') || '').split(';')[0].trim();
    if (!r.ok || !/^image\/(png|jpe?g|webp|gif|x-icon|vnd\.microsoft\.icon)$/i.test(tipo)) return '';
    const buf = Buffer.from(await r.arrayBuffer());
    if (!buf.length || buf.length > 200000) return '';
    return `data:${tipo};base64,${buf.toString('base64')}`;
  } catch { return ''; }
}
const limpa = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();

module.exports = async (req, res) => {
  const json = (st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  let alvo;
  try { alvo = new URL(new URL(req.url, 'http://x').searchParams.get('url') || ''); } catch { return json(400, { erro: 'Link inválido' }); }
  if (!/^https?:$/.test(alvo.protocol) || PRIVADO.test(alvo.hostname)) return json(400, { erro: 'Link inválido' });
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 7000);
    const r = await fetch(alvo, { signal: ctl.signal, redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (compatible; PerseuBot/1.0)', 'accept-language': 'pt-BR,pt;q=0.9' } });
    clearTimeout(t);
    const html = (await r.text()).slice(0, 600000);
    let nome = limpa(meta(html, ['og:title', 'twitter:title']) || (html.match(/<title[^>]*>([^<]+)/i) || [])[1] || '');
    nome = nome.replace(/\s*[-–|]\s*(Apps on Google Play|Apps no Google Play|App Store|on the App Store|na App Store).*$/i, '').replace(/^(App Store:|Download)\s*/i, '').trim();
    const descricao = limpa(meta(html, ['og:description', 'description', 'twitter:description'])).slice(0, 160);
    // Logo: primeiro o ícone do app/site; a imagem de compartilhamento (og:image) costuma ser um banner
    const loja = /apps\.apple\.com|play\.google\.com/i.test(alvo.hostname);
    const og = meta(html, ['og:image', 'twitter:image']);
    const candidatos = (loja ? [og] : [...icones(html), og]).filter(Boolean).map((h) => { try { return new URL(h, r.url || alvo).toString(); } catch { return ''; } }).filter(Boolean);
    if (!loja) candidatos.push(new URL('/favicon.ico', r.url || alvo).toString());
    let icone = '';
    for (const c of [...new Set(candidatos)].slice(0, 4)) { icone = await baixaImagem(c); if (icone) break; }
    const cor = meta(html, ['theme-color']);
    json(200, { nome: nome.slice(0, 40), descricao, icone, cor: /^#[0-9a-f]{3,8}$/i.test(cor) ? cor : '' });
  } catch {
    json(502, { erro: 'Não consegui ler esse link' });
  }
};

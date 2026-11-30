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
    let icone = meta(html, ['og:image', 'twitter:image']);
    if (icone) icone = new URL(icone, alvo).toString();
    const cor = meta(html, ['theme-color']);
    json(200, { nome: nome.slice(0, 40), descricao, icone, cor: /^#[0-9a-f]{3,8}$/i.test(cor) ? cor : '' });
  } catch {
    json(502, { erro: 'Não consegui ler esse link' });
  }
};

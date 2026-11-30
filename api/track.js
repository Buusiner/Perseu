// POST /api/track — registra uma visita (chamado por /assets/visita.js em cada página).
// Grava com a chave secreta do Supabase; sem a chave configurada, não faz nada.
const { env, readCookie, readBody } = require('../auth');

const ROBO = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse/i;
const corta = (s, n) => (typeof s === 'string' ? s.slice(0, n) : null);

function aparelho(ua) {
  if (/ipad|tablet/i.test(ua)) return 'tablet';
  if (/mobi|iphone|android/i.test(ua)) return 'celular';
  return 'computador';
}
function navegador(ua) {
  if (/edg\//i.test(ua)) return 'Edge';
  if (/opr\//i.test(ua)) return 'Opera';
  if (/chrome\//i.test(ua)) return 'Chrome';
  if (/firefox\//i.test(ua)) return 'Firefox';
  if (/safari\//i.test(ua)) return 'Safari';
  return 'Outro';
}
// Lê quem está logado pelo token do cookie, sem chamar o Supabase (só para estatística).
function quem(req) {
  const s = readCookie(req);
  if (!s || !s.access_token) return {};
  try {
    const p = JSON.parse(Buffer.from(s.access_token.split('.')[1], 'base64url').toString('utf8'));
    return { user_id: /^[0-9a-f-]{36}$/i.test(p.sub || '') ? p.sub : null, email: corta(p.email, 200) };
  } catch { return {}; }
}
const dec = (v) => { try { return v ? decodeURIComponent(v) : null; } catch { return v; } };

module.exports = async (req, res) => {
  const chave = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const ua = req.headers['user-agent'] || '';
  const fim = () => { res.writeHead(204, { 'cache-control': 'no-store' }); res.end(); };
  if (req.method !== 'POST' || !chave || !env().url || ROBO.test(ua)) return fim();
  const b = await readBody(req);
  if (!b || typeof b.caminho !== 'string' || !b.caminho.startsWith('/')) return fim();
  const linha = {
    caminho: corta(b.caminho, 300),
    origem: corta(b.origem, 500) || null,
    utm: b.utm && typeof b.utm === 'object' ? { source: corta(b.utm.source, 100), medium: corta(b.utm.medium, 100), campaign: corta(b.utm.campaign, 100) } : null,
    visitante: corta(b.visitante, 64),
    pais: corta(req.headers['x-vercel-ip-country'], 8) || null,
    regiao: corta(dec(req.headers['x-vercel-ip-country-region']), 60) || null,
    cidade: corta(dec(req.headers['x-vercel-ip-city']), 80) || null,
    aparelho: aparelho(ua),
    navegador: navegador(ua),
    ...quem(req),
  };
  // Espera gravar antes de responder: na Vercel a função pode ser congelada logo após a resposta.
  await fetch(env().url + '/rest/v1/page_views', {
    method: 'POST',
    headers: { apikey: chave, authorization: 'Bearer ' + chave, 'content-type': 'application/json', prefer: 'return=minimal' },
    body: JSON.stringify(linha),
  }).catch(() => {});
  fim();
};

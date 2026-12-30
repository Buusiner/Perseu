// Meta: a tag do pixel (site/assets/pixel.js) e o envio da compra pela API de Conversões.
// O navegador e o servidor mandam a mesma compra com o mesmo event_id: a Meta conta uma vez só.
// O envio só funciona com o META_CAPI_ACCESS_TOKEN, das variáveis de ambiente ou do Supabase Vault (supabase/meta.sql). Nada aqui lança erro: a assinatura não depende da Meta.
const crypto = require('crypto');
const { origin, ipDe, emailDe } = require('./auth');
const { banco } = require('./tiktok');
const { PLANOS } = require('./planos');

const PIXEL = '1043652515462546'; // o mesmo de site/assets/pixel.js
const API = `https://graph.facebook.com/v26.0/${PIXEL}/events`;
const RECENTE = 24 * 36e5; // a Meta junta os dois envios se chegarem em até 48 horas
const GUARDA_DIAS = 30;    // origem de quem não pagou
const ESPERA = 4e3;

const idCompra = (assinatura) => 'purchase_' + assinatura;
const sha256 = (s) => crypto.createHash('sha256').update(String(s).trim().toLowerCase()).digest('hex');
const tenta = async (oque, fn) => { try { return await fn(); } catch (e) { console.error('[meta]', oque, e.name === 'TimeoutError' ? 'sem resposta' : e.message); return null; } };

// A primeira compra da pessoa, enquanto é recente: é o que o navegador manda no Purchase
function compraRecente(ls) {
  const [l] = ls.filter((x) => x.pago_em).sort((a, b) => Date.parse(a.pago_em) - Date.parse(b.pago_em));
  if (!l || l.estado === 'estornada' || Date.now() - Date.parse(l.pago_em) > RECENTE) return null;
  return { id: idCompra(l.id), plano: l.plano, nome: PLANOS[l.plano].nome, ciclo: l.ciclo, valor: Number(l.valor) };
}

function tagPixel(compra) {
  const dados = compra ? ` data-compra="${JSON.stringify(compra).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"` : '';
  return `<script src="/assets/pixel.js?v=1" defer${dados}></script>`;
}

/* ---------- Token ---------- */
// O do Vault fica na memória por alguns minutos, também quando não há nenhum: salvar ou trocar vale sem publicar de novo.
// Se a leitura falhar, vale o que já se sabia, e ela é refeita em poucos segundos. O valor nunca vai para o log.
const TOKEN_VALE = 5 * 60e3, FALHA_VALE = 5e3;
let guardado = '', valeAte = 0, lendo = null;
async function leVault() {
  const valor = await tenta('não li o token no Supabase (falta rodar supabase/meta.sql?):', async () => {
    const r = await banco('/rpc/meta_capi_token', { method: 'POST', body: '{}', signal: AbortSignal.timeout(ESPERA) });
    if (!r.ok) throw new Error('resposta ' + r.status);
    return typeof r.body === 'string' ? r.body.trim() : '';
  });
  if (valor !== null) guardado = valor;
  valeAte = Date.now() + (valor === null ? FALHA_VALE : TOKEN_VALE);
  return guardado;
}
async function lerToken() {
  const doAmbiente = (process.env.META_CAPI_ACCESS_TOKEN || '').trim();
  if (doAmbiente) return doAmbiente;
  if (Date.now() < valeAte) return guardado;
  lendo = lendo || leVault().finally(() => { lendo = null; });
  return lendo;
}

/* ---------- De onde veio o pedido (supabase/meta.sql) ---------- */
// Quem confirma o Pix é o aviso do Asaas, que não sabe nada do navegador: o que a Meta usa fica guardado ao assinar
const cookieMeta = (req, nome) => ((req.headers.cookie || '').match(new RegExp(`(?:^|; )${nome}=(fb\\.\\d\\.\\d+\\.[\\w.-]{1,500})(?:;|$)`)) || [])[1] || null;
function paginaDe(req) {
  try { const u = new URL(req.headers.referer); return u.origin + u.pathname; } catch { return origin(req); }
}
async function guardaOrigem(req, assinatura) {
  if (!(await lerToken())) return;
  await tenta('não guardei a origem da compra (falta rodar supabase/meta.sql?):', async () => {
    const linha = { assinatura_id: assinatura, ip: ipDe(req) || null, navegador: String(req.headers['user-agent'] || '').slice(0, 500) || null, fbp: cookieMeta(req, '_fbp'), fbc: cookieMeta(req, '_fbc'), pagina: paginaDe(req) };
    const velhas = new Date(Date.now() - GUARDA_DIAS * 864e5).toISOString();
    const [r] = await Promise.all([
      banco('/meta_compras?on_conflict=assinatura_id', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(linha), signal: AbortSignal.timeout(ESPERA) }),
      banco('/meta_compras?criado_em=lt.' + velhas, { method: 'DELETE', headers: { prefer: 'return=minimal' }, signal: AbortSignal.timeout(ESPERA) }),
    ]);
    if (!r.ok) throw new Error('resposta ' + r.status);
  });
}
const filtroOrigem = (assinatura) => '/meta_compras?assinatura_id=eq.' + encodeURIComponent(assinatura);
async function lerOrigem(assinatura) {
  const r = await banco(filtroOrigem(assinatura), { signal: AbortSignal.timeout(ESPERA) });
  return (r.ok && Array.isArray(r.body) && r.body[0]) || {};
}

/* ---------- Envio ---------- */
// O corpo da resposta não vai para o log: a mensagem de erro da Meta pode repetir o token
async function manda(evento, token) {
  for (let vez = 1; vez <= 2; vez++) {
    const r = await tenta('compra não enviada:', () => fetch(API, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: [evento], access_token: token }), signal: AbortSignal.timeout(ESPERA),
    }));
    if (r && r.ok) return true;
    if (!r) continue;
    const { error = {} } = await r.json().catch(() => ({}));
    console.error('[meta] a Meta recusou a compra:', r.status, 'código', Number(error.code) || '-', Number(error.error_subcode) || '-');
    if (r.status < 500) return false;
  }
  return false;
}

// l: a linha da assinatura; cobranca: o pagamento confirmado, lido no Asaas. Quem chama garante que é a primeira compra.
async function enviaCompra(l, cobranca) {
  const token = await lerToken();
  if (!token) return;
  await tenta('compra não enviada:', async () => {
    const [origem, email] = await Promise.all([
      tenta('não li a origem da compra:', () => lerOrigem(l.id)).then((o) => o || {}),
      tenta('não li o e-mail da compra:', () => emailDe(l.user_id)),
    ]);
    const enviou = await manda({
      event_name: 'Purchase', event_time: Math.floor(Date.now() / 1000), event_id: idCompra(l.id), action_source: 'website',
      ...(origem.pagina && { event_source_url: origem.pagina }),
      user_data: {
        ...(email && { em: [sha256(email)] }), external_id: [sha256(l.user_id)],
        ...(origem.ip && { client_ip_address: origem.ip }), ...(origem.navegador && { client_user_agent: origem.navegador }),
        ...(origem.fbp && { fbp: origem.fbp }), ...(origem.fbc && { fbc: origem.fbc }),
      },
      custom_data: { value: Number(cobranca.value), currency: 'BRL', content_name: 'Perseu ' + PLANOS[l.plano].nome, content_ids: [l.plano], content_type: 'product', content_category: l.ciclo },
    }, token);
    if (enviou && origem.assinatura_id) await banco(filtroOrigem(l.id), { method: 'DELETE', headers: { prefer: 'return=minimal' }, signal: AbortSignal.timeout(ESPERA) });
  });
}

module.exports = { PIXEL, compraRecente, tagPixel, guardaOrigem, enviaCompra };

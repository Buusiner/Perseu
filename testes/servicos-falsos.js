// Supabase, Asaas e Meta de mentira para os testes: nada sai do computador.
const { Readable } = require('stream');

const UID = '11111111-1111-4111-8111-111111111111';
const EMAIL = 'Ana@Exemplo.com';
const TOKEN_META = 'token-de-teste';

Object.assign(process.env, {
  SUPABASE_URL: 'https://supabase.teste', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'servico',
  ASAAS_API_KEY: 'chave', ASAAS_URL: 'https://asaas.teste', ASAAS_WEBHOOK_TOKEN: 'webhook', COBRAR_PLANOS: '1', PRECO_TESTE: '', ADMIN_EMAILS: '',
});

const agora = () => new Date().toISOString();
const novo = () => ({ assinaturas: [], meta_compras: [], reembolsos: [], configuracoes: [], onboarding: [], cobrancas: [], meta: [], respostaMeta: () => [200, { events_received: 1 }], semTabelaMeta: false, vault: () => [200, null], leiturasVault: 0, usuario: { id: UID, email: EMAIL, created_at: '2026-01-01T00:00:00Z', last_sign_in_at: agora() } });
const mundo = novo();
const zera = () => { Object.assign(mundo, novo()); delete process.env.META_CAPI_ACCESS_TOKEN; };

const resposta = (st, corpo) => new Response(st === 204 ? null : JSON.stringify(corpo), { status: st });
const passa = (linha, filtros) => filtros.every(([campo, f]) => (f === 'is.null' ? linha[campo] == null : f.startsWith('eq.') ? String(linha[campo]) === f.slice(3)
  : f.startsWith('lt.') ? linha[campo] < f.slice(3) : f.startsWith('in.(') ? f.slice(4, -1).split(',').includes(linha[campo]) : true));

function supabase(url, metodo, corpo) {
  if (url.pathname === '/auth/v1/user' || url.pathname.startsWith('/auth/v1/admin/users/')) return resposta(200, mundo.usuario);
  if (url.pathname === '/auth/v1/admin/users') return corpo.email === 'repetido@exemplo.com' ? resposta(422, { msg: 'already registered' }) : resposta(200, { id: UID });
  if (url.pathname === '/auth/v1/token') return resposta(200, { access_token: 'a', refresh_token: 'r', user: mundo.usuario });
  if (url.pathname === '/rest/v1/rpc/meta_capi_token') { mundo.leiturasVault++; return resposta(...mundo.vault()); }
  const nome = url.pathname.replace('/rest/v1/', '');
  if (nome === 'meta_compras' && mundo.semTabelaMeta) return resposta(404, { message: 'tabela não existe' });
  const filtros = [...url.searchParams].filter(([c]) => !['select', 'order', 'limit', 'on_conflict'].includes(c));
  const chave = url.searchParams.get('on_conflict'), igual = metodo === 'POST' && chave && mundo[nome].find((l) => l[chave] === corpo[chave]);
  if (igual) { Object.assign(igual, corpo); return resposta(201, null); }
  if (metodo === 'POST') { mundo[nome].push({ estado: 'aguardando', pago_de: null, pago_ate: null, pago_em: null, pagamento_id: '', proximo: null, criado_em: agora(), ...corpo }); return resposta(201, null); }
  const achadas = mundo[nome].filter((l) => passa(l, filtros));
  if (metodo === 'PATCH') { achadas.forEach((l) => Object.assign(l, corpo)); return resposta(200, achadas); }
  if (metodo === 'DELETE') { mundo[nome] = mundo[nome].filter((l) => !achadas.includes(l)); return resposta(200, achadas); }
  return resposta(200, structuredClone(achadas));
}

function asaas(url, metodo, corpo) {
  const [, tipo, id, sub] = url.pathname.split('/');
  if (tipo === 'customers') return resposta(200, metodo === 'GET' ? { data: [] } : { id: 'cus_1' });
  if (tipo === 'subscriptions') {
    if (metodo === 'POST' && !id) {
      const n = mundo.cobrancas.length + 1, nova = { id: 'pay_' + n, subscription: 'sub_' + n, status: 'PENDING', value: corpo.value, dueDate: corpo.nextDueDate, billingType: corpo.billingType };
      mundo.cobrancas.push(nova);
      return resposta(200, { id: nova.subscription });
    }
    if (sub === 'payments') return resposta(200, { data: mundo.cobrancas.filter((c) => c.subscription === id) });
    return resposta(200, {});
  }
  const c = mundo.cobrancas.find((x) => x.id === id);
  if (sub === 'pixQrCode') return resposta(200, { payload: 'pix', encodedImage: 'aaaa' });
  if (sub === 'payWithCreditCard') { if (corpo.creditCard.ccv === '000') return resposta(400, {}); c.status = 'CONFIRMED'; }
  if (metodo === 'PUT') Object.assign(c, corpo);
  return resposta(200, c);
}

globalThis.fetch = async (endereco, { method = 'GET', body } = {}) => {
  const url = new URL(endereco), corpo = body ? JSON.parse(body) : null;
  if (url.host === 'supabase.teste') return supabase(url, method, corpo);
  if (url.host === 'asaas.teste') return asaas(url, method, corpo);
  if (url.host === 'graph.facebook.com') { mundo.meta.push({ url: String(endereco), corpo }); const r = mundo.respostaMeta(); return resposta(...r); }
  throw new Error('chamada inesperada: ' + url.host);
};

const COOKIE = 'perseu_sessao=' + Buffer.from(JSON.stringify({ access_token: 'a', refresh_token: 'r' })).toString('base64url');
// Chama uma função de api/ como a Vercel chama; devolve { st, corpo, cookies }
async function pede(fn, metodo, url, corpo, headers = {}) {
  const req = Object.assign(Readable.from(corpo ? [Buffer.from(JSON.stringify(corpo))] : []), {
    method: metodo, url, socket: {},
    headers: { host: 'www.perseu.dev', 'x-forwarded-proto': 'https', cookie: COOKIE, 'content-type': 'application/json', ...headers },
  });
  let st, cab, texto = '';
  const res = { writeHead: (s, h) => { st = s; cab = h || {}; }, end: (t) => { texto = t || ''; } };
  await fn(req, res);
  return { st, corpo: texto ? JSON.parse(texto) : null, cookies: [].concat((cab && cab['set-cookie']) || []) };
}

module.exports = { mundo, zera, pede, UID, EMAIL, COOKIE, TOKEN_META };

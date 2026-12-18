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
// Quem chama precisa devolver o cookie: a renovação invalida o token antigo, e sem o novo a pessoa é deslogada.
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
.pm{display:block;object-fit:contain}.logo .pm{width:26px;height:26px;filter:brightness(0) invert(1)}
img.avatar{width:72px;height:72px;border-radius:50%;object-fit:cover;margin-bottom:14px}
h1{font-size:22px;margin:0 0 6px}p{margin:0 0 24px;color:#a3a3a3;font-size:14px}
a.btn{display:inline-block;padding:11px 20px;border-radius:12px;background:#262626;color:#f2f2f2;text-decoration:none;font-size:14px}
a.btn:hover{background:#303030}
${extraCss}
</style></head><body><div class="card">
<div class="logo"><img class="pm" src="/assets/perseu-simbolo-azul.png" alt="">PERSEU</div>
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

// POST /api/auth/senha — { email, senha, criar } → entra (ou cria a conta e entra) e grava o cookie.
// shortcut: conta criada já confirmada, sem checar o e-mail (fase de testes); ligar a verificação antes de abrir ao público.
async function senha(req, res) {
  const json = (status, obj, headers = {}) => {
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers });
    res.end(JSON.stringify(obj));
  };
  if (req.method !== 'POST') return json(405, { erro: 'Método não permitido.' });
  if (!configured()) return json(503, { erro: 'Login ainda não configurado.' });
  const b = await readBody(req);
  const email = String(b.email || '').trim().toLowerCase();
  const pass = String(b.senha || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return json(400, { erro: 'Confira o e-mail.' });
  if (pass.length < 6 || pass.length > 72) return json(400, { erro: 'A senha precisa ter de 6 a 72 caracteres.' });
  if (b.criar) {
    const sk = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    if (!sk) return json(503, { erro: 'Criação de conta ainda não configurada.' });
    const c = await supa('/auth/v1/admin/users', {
      method: 'POST', headers: { apikey: sk, authorization: `Bearer ${sk}` },
      body: JSON.stringify({ email, password: pass, email_confirm: true }),
    });
    if (!c.ok) {
      const ja = c.status === 422 || /already|registered|exists/i.test(JSON.stringify(c.body));
      return json(ja ? 409 : 400, { erro: ja ? 'Esse e-mail já tem conta. Entre com a sua senha.' : 'Não deu para criar a conta agora.' });
    }
  }
  const t = await supa('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password: pass }) });
  if (!t.ok) return json(401, { erro: 'E-mail ou senha errados.' });
  json(200, { ok: true }, { 'set-cookie': sessionCookie(req, { access_token: t.body.access_token, refresh_token: t.body.refresh_token }) });
}

// GET /api/auth/sair — encerra a sessão.
async function sair(req, res) {
  const s = readCookie(req);
  if (s && configured()) {
    await supa('/auth/v1/logout?scope=local', { method: 'POST', headers: { authorization: `Bearer ${s.access_token}` } }).catch(() => {});
  }
  redirect(res, '/login', { 'set-cookie': clearCookie(req) });
}

// GET /painel — área logada (por enquanto, só a saudação).
async function painel(req, res) {
  // Lê a conta e o cadastro ao mesmo tempo (eram duas idas ao Supabase em fila). A leitura antecipada só vale
  // se o mesmo token foi confirmado pelo currentUser; senão (token renovado) lê de novo com o token novo.
  const s = readCookie(req);
  const [cu, cedo] = await Promise.all([currentUser(req), s && s.access_token ? lerOnboarding({ token: s.access_token }) : null]);
  if (!cu) return redirect(res, '/login'); // sem apagar o cookie: pode ser só uma falha passageira do Supabase
  const ob = cedo && cedo.ok && cu.token === s.access_token ? cedo : await lerOnboarding(cu);
  const extra = cu.cookie ? { 'set-cookie': cu.cookie } : {};
  // Conta nova (ou passo a passo incompleto): vai para a criação de conta.
  if (ob.ok && !(ob.linha && ob.linha.concluido_em)) {
    // Acesso livre: quem já respondeu o quiz e chegou nos planos entra direto, com o plano marcado liberado de graça.
    if (!(require('./onboarding').ACESSO_LIVRE && ob.linha && ob.linha.passo >= 11)) return redirect(res, '/comecar', extra);
    const dados = ob.linha.dados || {}, pl = dados.plano || {};
    dados.plano = Object.assign({}, pl, { escolhido: pl.escolhido || pl.id || 'pro', status: 'ativo', gratis: true, liberado_em: pl.liberado_em || new Date().toISOString() });
    const r = await salvarOnboarding(cu, { passo: ob.linha.passo, dados, concluir: true });
    if (!r.ok) { console.error('[painel] não consegui concluir a criação de conta:', r.status, JSON.stringify(r.body).slice(0, 300)); return redirect(res, '/comecar', extra); }
    ob.linha.dados = dados;
  }
  const m = cu.user.user_metadata || {};
  const pag = ((u) => { const p = u.searchParams.get('p') || u.pathname.split('/').pop(); return { agentes: 'agentes', videos: 'videos', contas: 'contas', chat: 'chat', configuracoes: 'config', calendario: 'calendario' }[p] || 'inicio'; })(new URL(req.url, 'http://x'));
  // Contas do TikTok conectadas pelo login oficial (sem as chaves de acesso, que ficam só no servidor).
  const tiktok = pag === 'contas' || pag === 'videos' ? await require('./tiktok').contasDe(cu.user.id) : [];
  const html = require('./painel').render({
    tiktok,
    nome: m.full_name || m.name || cu.user.email,
    foto: m.avatar_url || m.picture,
    email: cu.user.email,
    dados: (ob.linha && ob.linha.dados) || {},
    // /painel/agentes, /painel/videos, /painel/contas, /painel/chat, /painel/configuracoes e /painel/calendario (na Vercel chegam como /api/painel?p=...)
    pagina: pag,
  });
  // O painel só pode ser embutido pelo próprio site (o iframe dos Agentes), nunca por outro (clickjacking).
  send(res, 200, html, { 'content-security-policy': "frame-ancestors 'self'", ...(cu.cookie ? { 'set-cookie': cu.cookie } : {}) });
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
  if (!cu) return redirect(res, '/login'); // sem apagar o cookie: pode ser só uma falha passageira do Supabase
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
// Versão dos textos em site/termos.html e site/privacidade.html; trocar quando eles mudarem (o app pede o aceite de novo).
const TERMOS_VERSAO = '2026-12-11';
const aceiteValido = (a) => a && a.versao === TERMOS_VERSAO && a.termos === true && a.privacidade === true && a.maior18 === true && !Number.isNaN(Date.parse(a.em));

async function onboardingApi(req, res) {
  const cu = await currentUser(req);
  if (cu && cu.cookie) res.setHeader('set-cookie', cu.cookie);
  const json = (st, obj) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
  if (!cu) return json(401, { erro: 'sem sessão' });
  if (req.method === 'GET') { const ob = await lerOnboarding(cu); return json(ob.ok ? 200 : 503, ob); }
  if (req.method !== 'POST') return json(405, {});
  const b = await readBody(req);
  // Guarda qual agente está escolhido (b.agenteAtivo.id).
  if (b.agenteAtivo) {
    const { agentesDe } = require('./painel');
    const ob = await lerOnboarding(cu);
    if (!ob.ok || !ob.linha) return json(409, { erro: 'conta sem cadastro' });
    const id = String(b.agenteAtivo.id || '');
    if (!agentesDe(ob.linha.dados).some((a) => a.id === id)) return json(404, { erro: 'agente não encontrado' });
    const r = await salvarOnboarding(cu, { passo: ob.linha.passo, dados: { ...(ob.linha.dados || {}), agenteAtivo: id } });
    return json(r.ok ? 200 : 503, { ok: r.ok });
  }
  // Exclui um agente (b.excluirAgente.id). Sempre sobra pelo menos um.
  if (b.excluirAgente) {
    const { agentesDe } = require('./painel');
    const ob = await lerOnboarding(cu);
    if (!ob.ok || !ob.linha) return json(409, { erro: 'conta sem cadastro' });
    const agentes = agentesDe(ob.linha.dados);
    if (agentes.length <= 1) return json(400, { erro: 'precisa de pelo menos um agente' });
    const i = agentes.findIndex((a) => a.id === b.excluirAgente.id);
    if (i < 0) return json(404, { erro: 'agente não encontrado' });
    agentes.splice(i, 1);
    const dados = { ...(ob.linha.dados || {}), agentes };
    delete dados.agente;
    const r = await salvarOnboarding(cu, { passo: ob.linha.passo, dados });
    return json(r.ok ? 200 : 503, { ok: r.ok });
  }
  // Exclui uma conta pedida à equipe Perseu na criação da conta (b.excluirConta = { rede, handle }).
  if (b.excluirConta) {
    const ob = await lerOnboarding(cu);
    if (!ob.ok || !ob.linha) return json(409, { erro: 'conta sem cadastro' });
    const dados = { ...(ob.linha.dados || {}) };
    const lista = dados.hosted && Array.isArray(dados.hosted.contas) ? dados.hosted.contas : [];
    const igual = (c) => c && c.rede === b.excluirConta.rede && String(c.handle || '').replace(/^@+/, '').toLowerCase() === String(b.excluirConta.handle || '').replace(/^@+/, '').toLowerCase();
    if (!lista.some(igual)) return json(404, { erro: 'conta não encontrada' });
    dados.hosted = { ...dados.hosted, contas: lista.filter((c) => !igual(c)) };
    const r = await salvarOnboarding(cu, { passo: ob.linha.passo, dados });
    return json(r.ok ? 200 : 503, { ok: r.ok });
  }
  // Só os agentes: edita um (b.agente, com id) ou cria um (b.novoAgente). Junta com o que já está salvo,
  // sem mexer no resto do passo a passo.
  const pedido = b.agente || b.novoAgente;
  if (pedido) {
    const { FORMAS, CORES, agentesDe } = require('./painel');
    const nome = String(pedido.nome || '').trim();
    if (!/^[\p{L}\p{N}]{1,10}$/u.test(nome) || !FORMAS[pedido.forma] || !CORES.some((c) => c[0] === pedido.cor)) return json(400, { erro: 'agente inválido' });
    const ob = await lerOnboarding(cu);
    if (!ob.ok || !ob.linha) return json(409, { erro: 'conta sem cadastro' });
    const agentes = agentesDe(ob.linha.dados);
    const novo = { nome, forma: pedido.forma, cor: pedido.cor };
    let id;
    if (b.novoAgente) {
      if (agentes.length >= 20) return json(400, { erro: 'limite de agentes' });
      id = require('crypto').randomUUID().slice(0, 8);
      agentes.push({ id, ...novo });
    } else {
      const i = agentes.findIndex((a) => a.id === (pedido.id || agentes[0].id));
      if (i < 0) return json(404, { erro: 'agente não encontrado' });
      id = agentes[i].id;
      agentes[i] = { id, ...novo };
    }
    const dados = { ...(ob.linha.dados || {}), agentes };
    delete dados.agente;
    const r = await salvarOnboarding(cu, { passo: ob.linha.passo, dados });
    return json(r.ok ? 200 : 503, { ok: r.ok, id });
  }
  if (JSON.stringify(b.dados || {}).length > 400000) return json(413, { erro: 'dados grandes demais' });
  // Aceite dos Termos de uso e da Privacidade (1ª tela do passo a passo): sem ele, a conta não é concluída.
  const ac = b.dados && b.dados.aceite;
  if (ac && !aceiteValido(ac)) delete b.dados.aceite;
  if (b.concluir && !(b.dados && b.dados.aceite)) return json(400, { erro: 'Aceite os Termos de uso e a Política de Privacidade para continuar.' });
  const r = await salvarOnboarding(cu, b);
  if (!r.ok) console.error('[onboarding] falha ao salvar:', r.status, JSON.stringify(r.body).slice(0, 300));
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
.logo{color:#0f1d3a}.logo svg{color:#8a5a14}.logo .pm{filter:none}
h1,p,.logo{text-shadow:0 0 14px rgba(255,255,255,.75),0 1px 2px rgba(255,255,255,.6)}
h1{color:#0b1733;font-weight:700}
p{color:#1c2c52}
.carregando{width:22px;height:22px;margin:16px auto 0;border-radius:50%;border:2.5px solid rgba(15,29,58,.15);border-top-color:#0f1d3a;animation:gira .8s linear infinite}
@keyframes gira{to{transform:rotate(360deg)}}`;
const callbackHtml = () => page('Entrando', `<h1>Entrando…</h1><p>Só um instante.</p><div class="carregando" aria-hidden="true"></div>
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

module.exports = { TERMOS_VERSAO, google, session, senha, sair, painel, comecar, onboardingApi, configured, callbackHtml, currentUser, readCookie, readBody, page, send, redirect, env, lerOnboarding };

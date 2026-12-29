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
// Marca quem abriu o painel com o cadastro completo: a página inicial manda direto para /painel (redirects do vercel.json).
// Não dá acesso a nada: quem confere a sessão é o /painel.
const COOKIE_PAINEL = 'perseu_painel';
const cookiePainel = (req, entra) => `${COOKIE_PAINEL}=${entra ? 1 : ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${entra ? 60 * 60 * 24 * 30 : 0}${isHttps(req) ? '; Secure' : ''}`;

const ESPERA_BANCO = 10e3; // com o Supabase lento, o pedido desiste em vez de ficar pendurado e juntar fila
async function supa(path, opts = {}) {
  const e = env();
  const r = await fetch(e.url + path, {
    signal: AbortSignal.timeout(ESPERA_BANCO), ...opts,
    headers: { apikey: e.key, 'content-type': 'application/json', ...(opts.headers || {}) },
  });
  const body = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, body };
}
// Pedidos simultâneos da mesma sessão (uma tela abre vários) dividem uma consulta só
const consultando = new Map();
function getUser(token) {
  if (!consultando.has(token)) consultando.set(token, supa('/auth/v1/user', { headers: { authorization: `Bearer ${token}` } }).finally(() => consultando.delete(token)));
  return consultando.get(token);
}
// O Supabase recusou de verdade. Cheio (429) ou fora do ar (5xx) não diz nada sobre a sessão: vira erro, e a pessoa tenta de novo sem ser deslogada
function recusou(r) {
  if (r.status >= 400 && r.status < 500 && r.status !== 429) return true;
  throw new Error('o Supabase não confirmou a sessão: ' + r.status);
}

// Conta bloqueada no /admin: o Supabase não renova a sessão, e aqui a que já estava aberta também para
const bloqueado = (user) => !!(user && user.banned_until && new Date(user.banned_until) > new Date());
// Para quem não tem sessão (a publicação automática). Lança erro se o Supabase não responder.
async function contaBloqueada(userId) {
  const sk = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const r = await supa('/auth/v1/admin/users/' + encodeURIComponent(userId), { headers: { apikey: sk, authorization: `Bearer ${sk}` } });
  if (!r.ok) throw new Error('não li a conta: ' + r.status);
  return bloqueado(r.body);
}

// Valida a sessão do cookie; renova o token se expirou. Retorna { user, cookie? } ou null.
// Lança erro se o Supabase não responder (configuracoes.js mostra o aviso).
// Quem chama precisa devolver o cookie: a renovação invalida o token antigo, e sem o novo a pessoa é deslogada.
async function currentUser(req) {
  const s = readCookie(req);
  if (!s || !configured()) return null;
  let r = await getUser(s.access_token);
  if (r.ok) return bloqueado(r.body) ? null : { user: r.body, token: s.access_token };
  if (recusou(r) && !s.refresh_token) return null;
  const t = await supa('/auth/v1/token?grant_type=refresh_token', {
    method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }),
  });
  if (!t.ok && recusou(t)) return null;
  // Vai também no aviso de erro (configuracoes.js), se algo falhar daqui para a frente
  req.cookieNovo = sessionCookie(req, { access_token: t.body.access_token, refresh_token: t.body.refresh_token });
  r = await getUser(t.body.access_token);
  if ((!r.ok && recusou(r)) || bloqueado(r.body)) return null;
  return { user: r.body, token: t.body.access_token, cookie: req.cookieNovo };
}

// A conta lida há pouco (usuário, cadastro, contas do TikTok e assinatura), para o menu do painel não esperar o Supabase a cada clique.
// Só o painel usa: as APIs continuam conferindo a sessão. A chave é o token inteiro, já validado pelo Supabase.
// Até CONTA_FRESCA a leitura vale como está; até CONTA_GUARDADA ela é mostrada e relida por trás.
const CONTA_FRESCA = 60e3, CONTA_GUARDADA = 10 * 60e3, MAX_CONTAS = 500;
const contas = new Map();
// Hora da última gravação desta pessoa. Vai em cookie porque, na Vercel, quem grava e quem lê podem ser instâncias diferentes.
const COOKIE_GRAVOU = 'perseu_gravou';
const gravouEm = (req) => Number(((req.headers.cookie || '').match(new RegExp(`(?:^|; )${COOKIE_GRAVOU}=(\\d+)`)) || [])[1]) || 0;
const cookieGravou = (req) => `${COOKIE_GRAVOU}=${Date.now()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${CONTA_GUARDADA / 1000}${isHttps(req) ? '; Secure' : ''}`;

// O que o token diz de si (exp, sub), sem conferir a assinatura: quem confere é o Supabase, no getUser.
function lerToken(token) {
  try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')) || {}; } catch { return {}; }
}
function guardaConta(token, user, ob, tiktok, assinatura, lidoEm) {
  const antes = contas.get(token);
  contas.delete(token);
  if (!ob.ok) return;
  // Se só o TikTok falhou, a conta vale com o que já se sabia dele e é relida por trás na próxima página
  contas.set(token, { user, linha: JSON.stringify(ob.linha), tiktok: tiktok || (antes && antes.tiktok) || [], completa: !!tiktok, assinatura, lidoEm });
  if (contas.size > MAX_CONTAS) contas.delete(contas.keys().next().value);
}
// Relê sem renovar o token: o cookie novo não teria como chegar ao navegador.
async function releConta(token, guardada) {
  const lidoEm = Date.now();
  if (lidoEm - guardada.relendo < ESPERA_BANCO) return;
  guardada.relendo = lidoEm;
  try {
    const [u, ob, tiktok, assinatura] = await Promise.all([getUser(token), lerOnboarding({ token }), contasTikTok(guardada.user.id), lerAssinatura(guardada.user.id)]);
    if (u.ok ? bloqueado(u.body) : recusou(u)) contas.delete(token);
    else if (ob.ok) guardaConta(token, u.body, ob, tiktok, assinatura, lidoEm);
  } catch (e) { console.error('[painel] sigo com a conta guardada:', e.message); }
}

// Contas do TikTok conectadas pelo login oficial (sem as chaves de acesso, que ficam só no servidor). null se não deu para ler.
const contasTikTok = (userId) => require('./tiktok').contasDe(userId).catch(() => null);

// Situação da assinatura; null com o acesso livre ou se não deu para ler.
const lerAssinatura = async (userId) => (require('./configuracoes').acessoLivre() ? null
  : require('./assinatura').situacaoDe(userId).catch((e) => { console.error('[painel]', e.message); return null; }));

// Retorna { cu, ob, tiktok, assinatura, guardada } ou null sem sessão. guardada: veio da leitura de há pouco.
async function lerConta(req) {
  const s = readCookie(req), token = s && s.access_token, agora = Date.now();
  const guardada = token && contas.get(token);
  if (guardada && guardada.lidoEm > gravouEm(req) && agora - guardada.lidoEm < CONTA_GUARDADA && lerToken(token).exp * 1000 > agora) {
    if (!guardada.completa || agora - guardada.lidoEm > CONTA_FRESCA) releConta(token, guardada);
    return { cu: { user: guardada.user, token }, ob: { ok: true, linha: JSON.parse(guardada.linha) }, tiktok: guardada.tiktok, assinatura: guardada.assinatura, guardada: true };
  }
  // Lê tudo ao mesmo tempo (eram quatro idas ao Supabase em fila). A leitura antecipada só vale
  // se o mesmo token foi confirmado pelo currentUser; senão (token renovado) lê de novo com o token novo.
  const dono = token && lerToken(token).sub;
  const [cu, cedo, tiktokCedo, assinaturaCedo] = await Promise.all([currentUser(req), token ? lerOnboarding({ token }) : null, dono ? contasTikTok(dono) : null, dono ? lerAssinatura(dono) : null]);
  if (!cu) return null;
  const mesmo = cu.token === token, mesmoDono = mesmo && cu.user.id === dono;
  const [ob, tiktok, assinatura] = await Promise.all([mesmo && cedo && cedo.ok ? cedo : lerOnboarding(cu),
    mesmoDono ? tiktokCedo : contasTikTok(cu.user.id), mesmoDono ? assinaturaCedo : lerAssinatura(cu.user.id)]);
  guardaConta(cu.token, cu.user, ob, tiktok, assinatura, agora);
  return { cu, ob, tiktok, assinatura };
}

// limite: tamanho máximo do corpo, em caracteres (o chat com imagens pede mais que o padrão)
async function readBody(req, limite = 1e5) {
  if (req.body && typeof req.body === 'object') return req.body; // já interpretado pela Vercel
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  return new Promise((resolve) => {
    let d = '';
    req.on('data', (c) => { d += c; if (d.length > limite) { resolve({}); req.destroy(); } });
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
  if (!r.ok && recusou(r)) { res.writeHead(401); return res.end(); }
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
  if (!t.ok && /banned/i.test(JSON.stringify(t.body))) return json(403, { erro: 'Esta conta está bloqueada. Fale com a gente pela Ajuda.' });
  if (!t.ok && recusou(t)) return json(401, { erro: 'E-mail ou senha errados.' });
  json(200, { ok: true }, { 'set-cookie': sessionCookie(req, { access_token: t.body.access_token, refresh_token: t.body.refresh_token }) });
}

// GET /api/auth/sair — encerra a sessão.
async function sair(req, res) {
  const s = readCookie(req);
  if (s) contas.delete(s.access_token);
  if (s && configured()) {
    await supa('/auth/v1/logout?scope=local', { method: 'POST', headers: { authorization: `Bearer ${s.access_token}` } }).catch(() => {});
  }
  redirect(res, '/login', { 'set-cookie': [clearCookie(req), cookiePainel(req, false)] });
}

// GET /painel — área logada (por enquanto, só a saudação).
async function painel(req, res) {
  const conta = await lerConta(req);
  if (!conta) return redirect(res, '/login', { 'set-cookie': cookiePainel(req, false) }); // sem apagar o cookie da sessão
  const { cu, ob, tiktok } = conta;
  const cookies = (entra) => ({ 'set-cookie': [cu.cookie, cookiePainel(req, entra)].filter(Boolean) });
  // Conta nova (ou passo a passo incompleto): vai para a criação de conta.
  if (ob.ok && !(ob.linha && ob.linha.concluido_em)) {
    // Acesso livre: quem já respondeu o quiz e chegou nos planos entra direto, com o plano marcado liberado de graça.
    if (!(require('./configuracoes').acessoLivre() && ob.linha && ob.linha.passo >= 11)) return redirect(res, '/comecar', cookies(false));
    const dados = ob.linha.dados || {}, pl = dados.plano || {};
    dados.plano = Object.assign({}, pl, { escolhido: pl.escolhido || pl.id || 'pro', status: 'ativo', gratis: true, liberado_em: pl.liberado_em || new Date().toISOString() });
    const r = await salvarOnboarding(cu, { passo: ob.linha.passo, dados, concluir: true });
    if (!r.ok) { console.error('[painel] não consegui concluir a criação de conta:', r.status, JSON.stringify(r.body).slice(0, 300)); return redirect(res, '/comecar', cookies(false)); }
    contas.delete(cu.token);
    ob.linha.dados = dados;
  }
  const pag = ((u) => { const p = u.searchParams.get('p') || u.pathname.split('/').pop(); return { metricas: 'metricas', conteudos: 'postados', planos: 'planos', agentes: 'agentes', videos: 'videos', contas: 'contas', chat: 'chat', configuracoes: 'config', calendario: 'calendario', suporte: 'suporte' }[p] || 'novo'; })(new URL(req.url, 'http://x'));
  // Com a cobrança ligada, o plano que vale é o da assinatura; o do cadastro é só o que a pessoa marcou
  let assinatura = null;
  if (!require('./configuracoes').acessoLivre()) {
    // A guardada só serve a quem já tem acesso e fora de Planos: quem acabou de pagar entra na hora
    const serve = conta.assinatura && (!conta.guardada || (conta.assinatura.acesso && pag !== 'planos'));
    assinatura = serve ? conta.assinatura : await lerAssinatura(cu.user.id);
    if (ob.linha && assinatura) {
      const a = assinatura;
      ob.linha.dados = { ...(ob.linha.dados || {}), plano: a.acesso ? { id: a.plano, escolhido: a.plano, status: 'ativo', ciclo: a.ciclo, basicContas: a.contas } : { status: a.aguardando ? 'aguardando_pagamento' : 'depois' } };
    }
  }
  const m = cu.user.user_metadata || {};
  if (pag === 'agentes' && require('./agentes').vaiParaConversa(ob.linha && ob.linha.dados, new URL(req.url, 'http://x').searchParams)) return redirect(res, '/painel/chat?agentes=1', cookies(ob.ok));
  const html = require('./painel').render({
    tiktok: tiktok || [],
    assinatura,
    admin: require('./admin').ehAdmin(cu.user.email),
    nome: m.full_name || m.name || cu.user.email,
    foto: m.avatar_url || m.picture,
    email: cu.user.email,
    criada: cu.user.created_at,
    acesso: cu.user.app_metadata && cu.user.app_metadata.provider,
    dados: (ob.linha && ob.linha.dados) || {},
    // /painel é o Novo chat (/painel/novo também); /painel/metricas, /painel/conteudos, /painel/planos, /painel/agentes, /painel/videos, /painel/contas, /painel/chat, /painel/configuracoes e /painel/calendario (na Vercel chegam como /api/painel?p=...)
    pagina: pag,
  });
  // O painel só pode ser embutido pelo próprio site (o iframe dos Agentes), nunca por outro (clickjacking).
  send(res, 200, html, { 'content-security-policy': "frame-ancestors 'self'", ...cookies(ob.ok) });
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
  if (!cu) return redirect(res, '/login');
  const m = cu.user.user_metadata || {};
  // Com a cobrança ligada, só a assinatura diz se já há um plano; o cadastro é gravado pelo navegador
  const [ob, a] = await Promise.all([lerOnboarding(cu), require('./configuracoes').acessoLivre() ? null : require('./assinatura').situacaoDe(cu.user.id).catch((e) => { console.error('[comecar]', e.message); return null; })]);
  const html = require('./onboarding').render({
    admin: require('./admin').ehAdmin(cu.user.email),
    planoAtivo: a && a.acesso ? { id: a.plano, cortesia: a.estado === 'cortesia' } : null,
    assinatura: a,
    nome: m.full_name || m.name || '',
    email: cu.user.email,
    estado: ob.linha || null,
    salvaNoServidor: ob.ok,
  });
  send(res, 200, html, { 'content-security-policy': "frame-ancestors 'self'", ...(cu.cookie && { 'set-cookie': cu.cookie }) }); // tem pagamento: outro site não pode embutir
}

// GET/POST /api/onboarding — lê e grava o progresso.
// Versão dos textos em site/termos.html e site/privacidade.html; trocar quando eles mudarem (o app pede o aceite de novo).
const TERMOS_VERSAO = '2026-12-29';
const aceiteValido = (a) => a && a.versao === TERMOS_VERSAO && a.termos === true && a.privacidade === true && a.maior18 === true && !Number.isNaN(Date.parse(a.em));

async function onboardingApi(req, res) {
  const cu = await currentUser(req);
  const json = (st, obj) => {
    const gravou = req.method === 'POST' && st === 200;
    const cookies = [cu && cu.cookie, gravou && cookieGravou(req)].filter(Boolean);
    // Quem gravou não pode ver a página buscada antes da gravação
    res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cookies.length && { 'set-cookie': cookies }), ...(gravou && { 'clear-site-data': '"prefetchCache"' }) });
    res.end(JSON.stringify(obj));
  };
  if (!cu) return json(401, { erro: 'sem sessão' });
  if (req.method === 'GET') { const ob = await lerOnboarding(cu); return json(ob.ok ? 200 : 503, ob); }
  if (req.method !== 'POST') return json(405, {});
  const b = await readBody(req);
  // Só os agentes (escolher, excluir, editar ou criar), sem mexer no resto do passo a passo: agentes.js
  if (b.agenteAtivo || b.excluirAgente || b.agente || b.novoAgente) {
    const ob = await lerOnboarding(cu);
    if (!ob.ok || !ob.linha) return json(409, { erro: 'conta sem cadastro' });
    const max = b.novoAgente ? await require('./limites').limites(cu.user.id).then((l) => l.agentes, () => null) : Infinity;
    if (max === null) return json(503, { erro: 'Não consegui conferir o seu plano agora. Tente de novo.' });
    const m = require('./agentes').mudaAgentes(ob.linha.dados, b, max);
    if (!m.dados) return json(m.st, m.corpo);
    const r = await salvarOnboarding(cu, { passo: ob.linha.passo, dados: m.dados });
    return json(r.ok ? 200 : 503, { ok: r.ok, ...m.corpo });
  }
  // Perfil, avisos e marca (Configurações), sem mexer no resto do cadastro: ajustes.js
  const ajustes = require('./ajustes');
  if (ajustes.ehAjuste(b)) {
    const ob = await lerOnboarding(cu);
    if (!ob.ok || !ob.linha) return json(409, { erro: 'conta sem cadastro' });
    const dados = ajustes.mudaAjustes(ob.linha.dados, b);
    if (!dados) return json(400, { erro: 'Confira os dados.' });
    const r = await salvarOnboarding(cu, { passo: ob.linha.passo, dados });
    return json(r.ok ? 200 : 503, { ok: r.ok });
  }
  // Sem isto, um pedido que esta API não conhece (de uma aba antiga) gravaria um cadastro vazio por cima do que existe
  if (!b.dados || typeof b.dados !== 'object' || Array.isArray(b.dados)) return json(400, { erro: 'pedido inválido' });
  if (JSON.stringify(b.dados || {}).length > 400000) return json(413, { erro: 'dados grandes demais' });
  // Aceite dos Termos de uso e da Privacidade (1ª tela do passo a passo): sem ele, a conta não é concluída.
  const ac = b.dados && b.dados.aceite;
  if (ac && !aceiteValido(ac)) delete b.dados.aceite;
  if (b.concluir && !(b.dados && b.dados.aceite)) return json(400, { erro: 'Aceite os Termos de uso e a Política de Privacidade para continuar.' });
  // Vídeos, nome, agentes e a permissão deles têm API própria: quem salva o cadastro inteiro (criação de conta, Planos) pode ter uma cópia velha
  const atual = await lerOnboarding(cu);
  if (!atual.ok) return json(503, { ok: false });
  const doServidor = (atual.linha && atual.linha.dados) || {};
  b.dados = { ...(b.dados || {}) };
  for (const k of ['videos', 'perfil', 'permissao', 'agentes']) { if (k in doServidor) b.dados[k] = doServidor[k]; else delete b.dados[k]; }
  // O aceite de uma versão anterior continua guardado: é o registro de que a pessoa aceitou
  if (!b.dados.aceite && doServidor.aceite) b.dados.aceite = doServidor.aceite;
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

module.exports = { TERMOS_VERSAO, google, session, senha, sair, painel, comecar, onboardingApi, configured, callbackHtml, origin, contaBloqueada, bloqueado, currentUser, readCookie, readBody, page, send, redirect, env, lerOnboarding, salvarOnboarding, cookieGravou };

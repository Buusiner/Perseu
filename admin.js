// Área de admin (/admin): usuários, criação de conta, tráfego e pedidos.
// Só abre para os e-mails em ADMIN_EMAILS. Lê tudo com a chave secreta (SUPABASE_SERVICE_ROLE_KEY), só no servidor.
const { currentUser, page, send, redirect, env } = require('./auth');

const admins = () => (process.env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function servico(caminho) {
  const chave = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const r = await fetch(env().url + caminho, { headers: { apikey: chave, authorization: 'Bearer ' + chave } }).catch(() => null);
  if (!r) return { erro: 'rede' };
  const corpo = await r.json().catch(() => null);
  return r.ok ? corpo : { erro: r.status, msg: (corpo && (corpo.message || corpo.msg || corpo.error)) || '' };
}

async function coletar() {
  const [u, ob, pv] = await Promise.all([
    servico('/auth/v1/admin/users?per_page=1000'),
    servico('/rest/v1/onboarding?select=user_id,passo,dados,concluido_em,criado_em,atualizado_em'),
    servico('/rest/v1/page_views?select=criado_em,caminho,origem,utm,visitante,email,pais,regiao,cidade,aparelho,navegador&order=criado_em.desc&limit=10000'),
  ]);
  const avisos = [];
  if (!u || u.erro) avisos.push('Não consegui ler os usuários (confira a SUPABASE_SERVICE_ROLE_KEY).');
  const motivo = (x) => (x && x.msg ? ': ' + x.msg : x && x.erro ? ' (erro ' + x.erro + ')' : '');
  if (!Array.isArray(ob)) avisos.push('Não consegui ler a criação de conta' + motivo(ob) + '. Rode supabase/onboarding.sql no Supabase.');
  if (!Array.isArray(pv)) avisos.push('Não consegui ler as visitas' + motivo(pv) + '. Rode supabase/admin.sql no Supabase.');
  const usuarios = ((u && u.users) || []).map((x) => ({
    id: x.id, email: x.email, nome: (x.user_metadata && (x.user_metadata.full_name || x.user_metadata.name)) || '',
    provedor: (x.app_metadata && x.app_metadata.provider) || '', criado: x.created_at, ultimo: x.last_sign_in_at,
  }));
  return { usuarios, onboarding: Array.isArray(ob) ? ob : [], visitas: Array.isArray(pv) ? pv : [], avisos };
}

async function admin(req, res) {
  const cu = await currentUser(req);
  if (!cu) return redirect(res, '/login');
  const email = (cu.user.email || '').toLowerCase();
  if (!admins().includes(email)) {
    return send(res, 403, page('Acesso restrito', `<h1>Acesso restrito</h1><p>Esta área é só para administradores do Perseu.</p><a class="btn" href="/painel">Voltar ao painel</a>`));
  }
  if (!(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()) {
    return send(res, 503, page('Admin', `<h1>Falta configurar</h1><p>Adicione SUPABASE_SERVICE_ROLE_KEY nas variáveis de ambiente.</p><a class="btn" href="/painel">Voltar ao painel</a>`));
  }
  send(res, 200, render(await coletar(), email), {
    ...(cu.cookie ? { 'set-cookie': cu.cookie } : {}),
    'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer',
  });
}

function render(dados, email) {
  const json = JSON.stringify(dados).replace(/</g, '\\u003c').replace(new RegExp('[  ]', 'g'), '');
  return `<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<script>try{if(localStorage.getItem('perseu:tema')==='claro')document.documentElement.dataset.tema='claro'}catch(e){}</script>
<title>Admin — Perseu</title><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/assets/admin.css">
</head><body>
<div class="app">
  <aside class="lado">
    <div class="marca"><span class="q"><svg viewBox="12 6 176 176" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="24"><path d="M142.9,49.2 L108.1,23.9 Q100.0,18.0 95.9,27.1 L71.8,81.4"/><path d="M161.6,125.1 L174.9,84.2 Q178.0,74.7 168.0,73.6 L109.0,67.4"/><path d="M95.2,166.3 L138.2,166.3 Q148.2,166.3 146.1,156.6 L133.8,98.5"/><path d="M35.4,115.9 L48.7,156.8 Q51.8,166.3 60.5,161.3 L111.9,131.6"/><path d="M64.9,43.5 L30.1,68.8 Q22.0,74.7 29.4,81.4 L73.6,121.1"/></svg></span><b>Perseu</b><small>ADMIN</small></div>
    <nav id="menu"></nav>
    <div class="sep"></div>
    <div class="titulo-lista">Cadastros recentes</div>
    <div id="recentes"></div>
    <div class="rodape"><span>${esc(email)}</span><a href="/painel">Painel</a></div>
  </aside>
  <main class="principal">
    <div class="abas"><span class="aba on" id="aba-tit"></span><span class="aba" id="aba-sub"></span>
      <div class="acoes"><button class="bt" id="bt-tema">Tema</button><button class="bt" id="bt-csv">Exportar CSV</button><a class="bt" href="">Atualizar</a></div></div>
    <div class="barra"><input id="busca" type="search" placeholder="Buscar nesta tabela"><select id="periodo" aria-label="Período"><option value="1">Hoje</option><option value="7">7 dias</option><option value="30" selected>30 dias</option><option value="0">Tudo</option></select><span class="info" id="info"></span></div>
    <div class="fx"><span class="ref" id="ref">A1</span><i>fx</i><span class="val" id="val"></span></div>
    <div id="avisos"></div>
    <div id="kpis"></div>
    <div class="folha" id="folha"></div>
  </main>
</div>
<script>window.__ADMIN__=${json};</script>
<script src="/assets/admin.js"></script>
</body></html>`;
}

// GET /api/eu — diz se quem está logado é admin (usado para mostrar o botão Admin).
async function eu(req, res) {
  const cu = await currentUser(req).catch(() => null);
  const ehAdmin = !!cu && admins().includes((cu.user.email || '').toLowerCase());
  res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cu && cu.cookie ? { 'set-cookie': cu.cookie } : {}) });
  res.end(JSON.stringify({ logado: !!cu, admin: ehAdmin }));
}

module.exports = { admin, render, eu };

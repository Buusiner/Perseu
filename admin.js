// Área de admin (/admin): usuários, criação de conta, tráfego e pedidos.
// Só abre para os e-mails em ADMIN_EMAILS. Lê tudo com a chave secreta (SUPABASE_SERVICE_ROLE_KEY), só no servidor.
const { currentUser, page, send, redirect, env } = require('./auth');
const { ACESSO_LIVRE } = require('./onboarding');

const admins = () => (process.env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const ehAdmin = (email) => admins().includes(String(email || '').toLowerCase());
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function servico(caminho) {
  const chave = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const r = await fetch(env().url + caminho, { headers: { apikey: chave, authorization: 'Bearer ' + chave } }).catch(() => null);
  if (!r) return { erro: 'rede' };
  const corpo = await r.json().catch(() => null);
  return r.ok ? corpo : { erro: r.status, msg: (corpo && (corpo.message || corpo.msg || corpo.error)) || '' };
}

// Com a cobrança ligada, o plano de cada pessoa é o da assinatura, não o que está no cadastro
async function comAssinaturas(ob, avisos) {
  const ls = await servico('/rest/v1/assinaturas?select=*&order=criado_em.desc');
  if (!Array.isArray(ls)) { avisos.push('Não consegui ler as assinaturas. Rode supabase/assinaturas.sql no Supabase.'); return; }
  const { situacao } = require('./assinatura');
  for (const o of ob) {
    const s = situacao(ls.filter((l) => l.user_id === o.user_id)), a = s.plano ? s : s.aguardando;
    o.dados = { ...(o.dados || {}), plano: a ? { escolhido: a.plano, ciclo: a.ciclo, pagamento: a.forma, status: s.plano ? s.estado : 'aguardando_pagamento', pagoAte: s.pagoAte } : {} };
  }
}

// O Supabase entrega no máximo 1.000 linhas por pedido: busca as visitas em partes, até 20 mil.
// As páginas -previa só existem no computador de quem programa: não são visitas de verdade
const PARTE = 1000, PARTES = 20;
async function lerVisitas() {
  const tudo = [];
  for (let i = 0; i < PARTES; i++) {
    const l = await servico(`/rest/v1/page_views?select=criado_em,caminho,origem,utm,visitante,email,pais&caminho=not.like.*-previa*&order=criado_em.desc,id.desc&limit=${PARTE}&offset=${i * PARTE}`);
    if (!Array.isArray(l)) return i ? tudo : l;
    tudo.push(...l);
    if (l.length < PARTE) break;
  }
  return tudo;
}

async function coletar() {
  const [u, ob, pv, ct, pb] = await Promise.all([
    servico('/auth/v1/admin/users?per_page=1000'),
    servico('/rest/v1/onboarding?select=user_id,passo,dados,concluido_em,criado_em,atualizado_em'),
    lerVisitas(),
    // Nunca pedir access_token nem refresh_token aqui: o que esta função lê vai para a página
    servico('/rest/v1/tiktok_contas?select=user_id,nome,escopos,conectado_em,refresh_expira_em&order=conectado_em.desc'),
    servico('/rest/v1/tiktok_publicacoes?select=user_id,video_id,nome,usuario,estado,erro,agendado,criado_em&order=criado_em.desc&limit=1000'),
  ]);
  const avisos = [];
  if (!u || u.erro) avisos.push('Não consegui ler os usuários (confira a SUPABASE_SERVICE_ROLE_KEY).');
  const motivo = (x) => (x && x.msg ? ': ' + x.msg : x && x.erro ? ' (erro ' + x.erro + ')' : '');
  if (!Array.isArray(ob)) avisos.push('Não consegui ler a criação de conta' + motivo(ob) + '. Rode supabase/onboarding.sql no Supabase.');
  if (!Array.isArray(pv)) avisos.push('Não consegui ler as visitas' + motivo(pv) + '. Rode supabase/admin.sql no Supabase.');
  if (!Array.isArray(ct)) avisos.push('Não consegui ler as contas do TikTok' + motivo(ct) + '.');
  if (!Array.isArray(pb)) avisos.push('Não consegui ler as publicações' + motivo(pb) + '.');
  const usuarios = ((u && u.users) || []).map((x) => ({
    id: x.id, email: x.email, nome: (x.user_metadata && (x.user_metadata.full_name || x.user_metadata.name)) || '',
    provedor: (x.app_metadata && x.app_metadata.provider) || '', criado: x.created_at, ultimo: x.last_sign_in_at, admin: ehAdmin(x.email),
  }));
  if (!ACESSO_LIVRE && Array.isArray(ob)) await comAssinaturas(ob, avisos);
  const lista = (x) => (Array.isArray(x) ? x : []);
  const { agentesDe } = require('./painel');
  const agentes = lista(ob).flatMap((o) => agentesDe(o.dados).map((a) => ({ user_id: o.user_id, nome: a.nome })));
  return { usuarios, onboarding: lista(ob), visitas: lista(pv), contas: lista(ct), publicacoes: lista(pb), agentes, cobranca: !ACESSO_LIVRE, avisos };
}

async function admin(req, res) {
  const cu = await currentUser(req);
  if (!cu) return redirect(res, '/login');
  const email = (cu.user.email || '').toLowerCase();
  if (!ehAdmin(email)) {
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
  const json = JSON.stringify(dados).replace(/</g, '\\u003c').replace(new RegExp('[\u2028\u2029]', 'g'), '');
  return `<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Admin — Perseu</title><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/assets/admin.css?v=5">
</head><body>
<div class="app">
  <aside class="lado" id="lado">
    <div class="marca"><span><img src="/assets/perseu-simbolo-azul.png" alt=""></span><b>Perseu Admin</b></div>
    <nav id="menu" aria-label="Seções do admin"></nav>
    <a class="nav sair" href="/painel" id="voltar"></a>
  </aside>
  <div class="principal">
    <header class="topo"><button class="abre" id="abre" type="button" aria-label="Abrir o menu" aria-expanded="false" aria-controls="lado"></button>
      <div class="eu"><span class="av" id="eu-av" aria-hidden="true"></span><span><b>${esc(email)}</b><small>Administrador</small></span></div></header>
    <main>
      <div class="cab"><div><h1 id="titulo" tabindex="-1"></h1><p id="sub"></p></div><div class="acoes"><span id="periodo"></span><button class="bt cheio" id="bt-csv" type="button"></button></div></div>
      <p class="avisos" id="avisos" role="status"></p>
      <div class="cards" id="cards"></div>
      <div id="quadros"></div>
      <div class="filtros" id="filtros"><label class="busca"><span class="so-leitor">Buscar</span><input id="busca" type="search"></label><div id="selects"></div></div>
      <section class="quadro" id="quadro"><div class="rola" id="tabela" tabindex="0" role="region" aria-label="Tabela"></div>
        <footer><span id="info" role="status"></span><nav id="paginas" aria-label="Páginas da tabela"></nav></footer></section>
    </main>
  </div>
</div>
<dialog id="ficha" aria-labelledby="ficha-t"></dialog>
<script>window.__ADMIN__=${json};</script>
<script src="/assets/admin.js?v=4"></script>
</body></html>`;
}

// GET /api/eu — diz se quem está logado é admin (usado para mostrar o botão Admin).
async function eu(req, res) {
  const cu = await currentUser(req).catch(() => null);
  const admin = !!cu && ehAdmin(cu.user.email);
  res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cu && cu.cookie ? { 'set-cookie': cu.cookie } : {}) });
  res.end(JSON.stringify({ logado: !!cu, admin }));
}

module.exports = { admin, ehAdmin, render, eu };

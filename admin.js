// Área de admin (/admin): usuários, criação de conta, tráfego e pedidos.
// Só abre para os e-mails em ADMIN_EMAILS. Lê tudo com a chave secreta (SUPABASE_SERVICE_ROLE_KEY), só no servidor.
const { currentUser, readBody, bloqueado, page, send, redirect, env } = require('./auth');
const { adminEmails, acessoLivre } = require('./configuracoes');
const { PLANOS, valorDe } = require('./planos');
const { ASSUNTOS, CAMPOS } = require('./suporte');

const admins = () => adminEmails().split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const ehAdmin = (email) => admins().includes(String(email || '').toLowerCase());
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function servico(caminho, { method = 'GET', body, headers } = {}) {
  const chave = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const r = await fetch(env().url + caminho, { method, headers: { apikey: chave, authorization: 'Bearer ' + chave, 'content-type': 'application/json', ...headers }, ...(body && { body: JSON.stringify(body) }) }).catch(() => null);
  if (!r) return { erro: 'rede' };
  const corpo = await r.json().catch(() => null);
  return r.ok ? corpo : { erro: r.status, msg: (corpo && (corpo.message || corpo.msg || corpo.error)) || '' };
}

// Com a cobrança ligada, o plano de cada pessoa é o da assinatura, não o que está no cadastro
function comAssinaturas(ob, ls) {
  const { situacao } = require('./assinatura');
  for (const o of ob) {
    const s = situacao(ls.filter((l) => l.user_id === o.user_id)), a = s.plano ? s : s.aguardando;
    o.dados = { ...(o.dados || {}), plano: a ? { escolhido: a.plano, ciclo: a.ciclo, pagamento: a.forma, status: s.plano ? s.estado : 'aguardando_pagamento', pagoAte: s.pagoAte } : {} };
  }
}

// Quanto será a próxima cobrança: com uma troca de plano marcada, já é o preço do plano novo
const comCobranca = (l) => ({ ...l, cobra: l.proximo ? valorDe(l.proximo) : Number(l.valor) });

// O Supabase entrega no máximo 1.000 linhas por pedido: busca em partes, até 20 mil
const PARTE = 1000, PARTES = 20;
async function lerTudo(caminho) {
  const tudo = [];
  for (let i = 0; i < PARTES; i++) {
    const l = await servico(`/rest/v1/${caminho}&limit=${PARTE}&offset=${i * PARTE}`);
    if (!Array.isArray(l)) return i ? tudo : l;
    tudo.push(...l);
    if (l.length < PARTE) break;
  }
  return tudo;
}

// O que coletar() lê vai para a página: o telefone e a foto da pessoa ficam de fora
const semPerfil = ({ dados, ...o }) => { const { perfil, ...resto } = dados || {}; return { ...o, dados: resto }; };

async function coletar() {
  const [u, ob, pv, ct, pb, as, ia, rb, su] = await Promise.all([
    servico('/auth/v1/admin/users?per_page=1000'),
    servico('/rest/v1/onboarding?select=user_id,passo,dados,concluido_em,criado_em,atualizado_em'),
    // As páginas -previa só existem no computador de quem programa: não são visitas de verdade
    lerTudo('page_views?select=criado_em,caminho,origem,utm,visitante,email,pais&caminho=not.like.*-previa*&order=criado_em.desc,id.desc'),
    // Nunca pedir access_token nem refresh_token aqui: o que esta função lê vai para a página
    servico('/rest/v1/tiktok_contas?select=user_id,nome,escopos,conectado_em,refresh_expira_em&order=conectado_em.desc'),
    servico('/rest/v1/tiktok_publicacoes?select=user_id,video_id,nome,usuario,estado,erro,agendado,criado_em&order=criado_em.desc&limit=1000'),
    lerTudo('assinaturas?select=id,user_id,plano,ciclo,contas,valor,forma,estado,pago_de,pago_ate,pago_em,proximo,criado_em&order=criado_em.desc,id.desc'),
    lerTudo('uso_ia?select=user_id,criado_em,entrada,saida&order=criado_em.desc,id.desc'),
    lerTudo('reembolsos?select=id,user_id,email,valor,estado,erro,aprovado_por,negado_por,pedido_em,reembolsado_em,negado_em&order=pedido_em.desc,id.desc'),
    lerTudo(`suporte_pedidos?select=${CAMPOS}&order=ultima_em.desc,id.desc`),
  ]);
  const avisos = [];
  if (!u || u.erro) avisos.push('Não consegui ler os usuários (confira a SUPABASE_SERVICE_ROLE_KEY).');
  const motivo = (x) => (x && x.msg ? ': ' + x.msg : x && x.erro ? ' (erro ' + x.erro + ')' : '');
  if (!Array.isArray(ob)) avisos.push('Não consegui ler a criação de conta' + motivo(ob) + '. Rode supabase/onboarding.sql no Supabase.');
  if (!Array.isArray(pv)) avisos.push('Não consegui ler as visitas' + motivo(pv) + '. Rode supabase/admin.sql no Supabase.');
  if (!Array.isArray(ct)) avisos.push('Não consegui ler as contas do TikTok' + motivo(ct) + '.');
  if (!Array.isArray(pb)) avisos.push('Não consegui ler as publicações' + motivo(pb) + '.');
  // Só a foto do login do Google; a enviada em Configurações fica fora daqui
  const fotoDe = (m) => (/^https:\/\//.test((m && (m.avatar_url || m.picture)) || '') ? m.avatar_url || m.picture : '');
  const usuarios = ((u && u.users) || []).map((x) => ({
    id: x.id, email: x.email, nome: (x.user_metadata && (x.user_metadata.full_name || x.user_metadata.name)) || '',
    provedor: (x.app_metadata && x.app_metadata.provider) || '', foto: fotoDe(x.user_metadata), criado: x.created_at, ultimo: x.last_sign_in_at, admin: ehAdmin(x.email), bloqueado: bloqueado(x),
  }));
  if (!acessoLivre() && Array.isArray(ob) && Array.isArray(as)) comAssinaturas(ob, as);
  const lista = (x) => (Array.isArray(x) ? x : []);
  for (const x of usuarios) x.reembolsoAte = require('./reembolso').prazo(lista(as).filter((l) => l.user_id === x.id));
  const { agentesDe } = require('./painel');
  const agentes = lista(ob).flatMap((o) => agentesDe(o.dados).map((a) => ({ user_id: o.user_id, nome: a.nome })));
  return { usuarios, onboarding: lista(ob).map(semPerfil), visitas: lista(pv), contas: lista(ct), publicacoes: lista(pb), agentes, assinaturas: Array.isArray(as) ? as.map(require('./assinatura').emVigor).map(comCobranca) : null, uso: Array.isArray(ia) ? ia : null, reembolsos: Array.isArray(rb) ? rb : null, suporte: Array.isArray(su) ? su : null, cobranca: !acessoLivre(), avisos };
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const PARA_SEMPRE = '876000h'; // 100 anos: o Supabase só bloqueia por prazo
// As assinaturas que o Asaas ainda cobra desta pessoa. Sem a tabela, ninguém assina; null se não deu para ler.
async function cobradas(id) {
  const l = await servico(`/rest/v1/assinaturas?user_id=eq.${id}&estado=in.(ativa,aguardando)&select=id,estado`);
  return Array.isArray(l) ? l : l && l.erro === 404 ? [] : null;
}
// Só passa um POST em JSON de um admin; senão responde e devolve null
async function soAdmin(req, res) {
  const cu = await currentUser(req);
  const json = (st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cu && cu.cookie && { 'set-cookie': cu.cookie }) }); res.end(JSON.stringify(o)); };
  const nega = (st, o) => { json(st, o); return null; };
  if (!cu) return nega(401, { erro: 'Sua sessão expirou. Entre de novo.' });
  if (!ehAdmin(cu.user.email)) return nega(403, { erro: 'Só administradores podem fazer isso.' });
  // O cookie é SameSite=Lax; o tipo JSON barra formulários de fora
  if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '')) return nega(405, {});
  return { json, corpo: (await readBody(req)) || {}, email: cu.user.email };
}

// O pedido em nome da pessoa: entra na fila de Reembolsos, e o dinheiro só volta quando um admin aprovar lá
async function solicitaPor(id) {
  const alvo = await servico('/auth/v1/admin/users/' + id);
  if (!alvo || alvo.erro) throw Object.assign(new Error('Não achei essa conta.'), { st: 404 });
  const { cobrancas, ...pedido } = await require('./reembolso').solicita(alvo);
  return { ok: true, pedido };
}
// POST /api/auth/admin-reembolso — ver reembolso.js:
//   { id, acao: 'devolver' | 'negar' | 'conferir' }  id do pedido · { id, acao: 'solicitar' }  id da pessoa
async function mudaReembolso(req, res) {
  const quem = await soAdmin(req, res);
  if (!quem) return;
  const { id, acao } = quem.corpo, { devolve, nega, conferePedido } = require('./reembolso');
  if (acao === 'solicitar' ? !UUID.test(id || '') : !Number.isSafeInteger(id) || !['devolver', 'negar', 'conferir'].includes(acao)) return quem.json(400, { erro: 'Pedido inválido.' });
  try {
    const r = acao === 'solicitar' ? await solicitaPor(id) : acao === 'devolver' ? await devolve(id, quem.email) : acao === 'negar' ? await nega(id, quem.email) : await conferePedido(id);
    console.log('[admin]', quem.email, acao, 'reembolso', id);
    quem.json(200, r);
  } catch (e) {
    console.error('[admin] reembolso', id, e.message);
    quem.json(e.st || 502, { erro: e.st ? e.message : 'Não deu certo agora. Tente de novo.' });
  }
}

// POST /api/auth/admin-usuario — ações do admin numa conta:
//   { id, acao: 'gratis', plano }  dá o plano de graça (plano vazio tira) · { id, acao: 'bloquear' | 'liberar' }
async function mudaUsuario(req, res) {
  const quem = await soAdmin(req, res);
  if (!quem) return;
  const { json } = quem, { id, acao, plano } = quem.corpo;
  if (!UUID.test(id || '')) return json(400, { erro: 'Usuário inválido.' });

  const abertas = acao === 'liberar' ? [] : await cobradas(id);
  if (!abertas) return json(502, { erro: 'Não consegui ler a assinatura dessa pessoa. Tente de novo.' });
  let r;
  if (acao === 'gratis') {
    if (plano && !Object.hasOwn(PLANOS, plano)) return json(400, { erro: 'Esse plano não existe.' });
    if (plano && abertas.some((l) => l.estado === 'ativa')) return json(409, { erro: 'Essa pessoa já paga um plano. Ela precisa cancelar a assinatura antes, para não ser cobrada.' });
    r = plano
      ? await servico('/rest/v1/assinaturas?on_conflict=id', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=representation' }, body: { id: 'cortesia-' + id, user_id: id, plano, estado: 'cortesia' } })
      : await servico('/rest/v1/assinaturas?id=eq.cortesia-' + id, { method: 'DELETE', headers: { prefer: 'return=representation' } });
    if (r && r.erro === 404) return json(503, { erro: 'Falta criar a tabela de assinaturas no Supabase (supabase/assinaturas.sql).' });
  } else if (acao === 'bloquear' || acao === 'liberar') {
    const alvo = await servico('/auth/v1/admin/users/' + id);
    if (!alvo || alvo.erro) return json(404, { erro: 'Não achei essa conta.' });
    if (acao === 'bloquear' && ehAdmin(alvo.email)) return json(409, { erro: 'Não dá para bloquear um administrador.' });
    // Primeiro a cobrança: bloqueada, a pessoa não conseguiria entrar para cancelar
    if (acao === 'bloquear' && abertas.length) {
      try { await require('./assinatura').cancelar(id); } catch (e) {
        if (e.st !== 404) { console.error('[admin] não cancelei a assinatura:', e.message); return json(502, { erro: 'Não consegui cancelar a assinatura no Asaas, então não bloqueei. Tente de novo.' }); }
      }
    }
    r = await servico('/auth/v1/admin/users/' + id, { method: 'PUT', body: { ban_duration: acao === 'bloquear' ? PARA_SEMPRE : 'none' } });
  } else return json(400, {});
  if (!r || r.erro) { console.error('[admin]', acao, r && r.erro, r && r.msg); return json(502, { erro: 'Não deu certo agora. Tente de novo.' }); }
  console.log('[admin]', quem.email, acao, plano || '', id);
  json(200, { ok: true });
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
  const json = JSON.stringify({ ...dados, assuntos: ASSUNTOS }).replace(/</g, '\\u003c').replace(new RegExp('[\u2028\u2029]', 'g'), '');
  return `<!DOCTYPE html>
<html lang="pt-BR" class="ps-claro"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Admin — Perseu</title><link rel="icon" href="/icon.svg">
<link rel="stylesheet" href="/landing/perseu-system.css?v=9"><link rel="stylesheet" href="/assets/admin.css?v=19">
</head><body>
<a class="pula" href="#titulo">Pular para o conteúdo</a>
<header class="topo">
  <div class="marca"><button type="button" class="atalho" id="abre-lado" aria-label="Menu" aria-expanded="false" aria-controls="lado"><i data-ic="menu"></i></button>
    <img src="/assets/perseu-simbolo-azul.png" alt=""><b>Perseu Admin</b></div>
  <div class="procura" role="search"><i data-ic="lupa"></i><input id="procura" type="search" placeholder="Buscar…" aria-label="Buscar usuário ou página" role="combobox" aria-expanded="false" aria-controls="achados" aria-autocomplete="list" autocomplete="off"><ul class="menu" id="achados" role="listbox" aria-label="Resultados" hidden></ul></div>
  <div class="atalhos">
    <button type="button" class="chave" id="ocultar" role="switch" aria-checked="false"><span>Ocultar valores</span><i data-ic="olho"></i><b aria-hidden="true"></b></button>
    <div class="solta"><button type="button" class="pilula" data-menu="m-exportar" aria-label="Exportar" aria-expanded="false" aria-controls="m-exportar"><i data-ic="baixar"></i><span>Exportar</span><i data-ic="baixo"></i></button>
      <div class="menu dir" id="m-exportar" hidden></div></div>
    <button type="button" class="atalho" id="sino" data-v="atencao"><i data-ic="sino"></i></button>
    <a class="atalho larga" href="/painel/configuracoes" aria-label="Configurações da sua conta" title="Configurações da sua conta"><i data-ic="engrenagem"></i></a>
    <div class="solta"><button type="button" class="atalho" data-menu="m-eu" aria-label="Sua conta" aria-expanded="false" aria-controls="m-eu"><i data-ic="pessoa"></i></button>
      <div class="menu dir" id="m-eu" hidden><p><b id="eu">${esc(email)}</b>Administrador</p><a class="estreita" href="/painel/configuracoes">Configurações da sua conta</a><a href="/api/auth/sair">Sair</a></div></div>
  </div>
</header>
<aside id="lado"><nav id="menu" aria-label="Seções do admin"></nav></aside>
<div id="fundo-lado"></div>
<main>
  <div class="cab"><div><h1 id="titulo" tabindex="-1"></h1><p id="sub"></p></div><button class="bt" id="bt-csv" type="button"></button><button class="bt" id="bt-reembolsos" type="button" data-v="reembolsos">Ver reembolsos</button></div>
  <p class="avisos" id="avisos" role="status"></p>
  <div id="hoje"></div>
  <div id="periodo"></div>
  <div id="quadros"></div>
  <div class="numeros" id="numeros"></div>
  <section id="caixa" aria-label="Atendimentos do suporte" hidden></section>
  <div class="abas" id="abas" role="group" aria-label="O que mostrar na tabela"></div>
  <div class="filtros" id="filtros"><label class="busca"><i data-ic="lupa"></i><span class="so-leitor">Buscar na tabela</span><input id="busca" type="search"></label><div id="selects"></div></div>
  <section id="quadro" aria-label="Tabela"><div class="rola" id="tabela" tabindex="0" role="region" aria-label="Linhas da tabela"></div>
    <footer><span id="info" role="status"></span><nav id="paginas" aria-label="Páginas da tabela"></nav></footer></section>
</main>
<dialog id="ficha" aria-labelledby="ficha-t"></dialog>
<script>window.__ADMIN__=${json};</script>
<script src="/assets/admin-linhas.js?v=1"></script>
<script src="/assets/admin-graficos.js?v=1"></script>
<script src="/assets/admin-lado.js?v=7"></script>
<script src="/assets/admin-topo.js?v=3"></script>
<script src="/assets/admin-suporte.js?v=4"></script>
<script src="/assets/admin.js?v=19"></script>
</body></html>`;
}

// GET /api/eu — diz se quem está logado é admin (usado para mostrar o botão Admin).
async function eu(req, res) {
  const cu = await currentUser(req).catch(() => null);
  const admin = !!cu && ehAdmin(cu.user.email);
  res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cu && cu.cookie ? { 'set-cookie': cu.cookie } : {}) });
  res.end(JSON.stringify({ logado: !!cu, admin }));
}

module.exports = { admin, soAdmin, mudaUsuario, mudaReembolso, ehAdmin, render, eu };

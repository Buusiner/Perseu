/* Perseu — área de admin. Os dados chegam em window.__ADMIN__ (gerado no servidor, só para admins). */
(function () {
  'use strict';
  var D = Object.assign({ usuarios: [], onboarding: [], visitas: [], contas: [], publicacoes: [], agentes: [], avisos: [] }, window.__ADMIN__);
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var data = function (s) { return s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''; };
  var dia = function (s) { return s ? new Date(s).toLocaleDateString('pt-BR') : ''; };
  var host = function (u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u || ''; } };
  var PLANOS = { basic: 'Basic', pro: 'Pro', plus: 'Plus', ultra: 'Business', agency: 'Agency' };
  var ORIGENS = { instagram: 'Instagram', x: 'X (Twitter)', whatsapp: 'WhatsApp', amigo: 'Amigo indicou', outro: 'Outro' };
  var OBJ = { criar: 'Criar e postar', dms: 'DMs e comentários', ambos: 'Os dois' };

  var ob = {}; D.onboarding.forEach(function (o) { ob[o.user_id] = o; });
  var porId = {}; D.usuarios.forEach(function (u) { porId[u.id] = u; });
  var email = function (id) { return (porId[id] || {}).email || id; };
  var de = function (lista, id) { return lista.filter(function (x) { return x.user_id === id; }); };
  var iso = function (t) { var d = new Date(t || NaN); return isNaN(d) ? '' : d.toISOString(); };
  var comId = function (id, l) { l.id = id; return l; };

  var periodo = 30, busca = '', vista = '', ordem = null, pagina = 1, filtros = {}, marcados = {};
  var POR_PAGINA = 10, ATIVO_DIAS = 30, PARADO_DIAS = 2, ATRASO_MIN = 30;
  var ESTADOS = { ativo: 'Ativo', ativa: 'Ativo', cortesia: 'Cortesia', cancelada: 'Cancelado', vencida: 'Vencido', aguardando_pagamento: 'Aguardando pagamento', depois: '' };
  function noPeriodo(s) { if (!periodo) return true; var lim = new Date(); lim.setHours(0, 0, 0, 0); lim.setDate(lim.getDate() - periodo + 1); return new Date(s) >= lim; }

  // Agrupa visitas por uma chave: [chave, visitas, visitantes únicos]
  function agrupa(lista, f) {
    var m = {};
    lista.forEach(function (v) { var k = f(v) || '(direto)'; if (!m[k]) m[k] = { v: 0, u: {} }; m[k].v++; if (v.visitante) m[k].u[v.visitante] = 1; });
    return Object.keys(m).map(function (k) { return [k, m[k].v, Object.keys(m[k].u).length]; }).sort(function (a, b) { return b[1] - a[1]; });
  }

  // Cada vista: título, colunas [nome, tipo] e linhas (arrays de valores crus)
  var VISTAS = {
    geral: { tit: 'Visão geral', sub: 'O resumo do Perseu no período.', periodo: true },
    atencao: { tit: 'Atenção', sub: 'O que travou ou deu errado e pode precisar de você.' },
    caminho: { tit: 'Caminho do usuário', sub: 'Quantas pessoas chegaram a cada etapa do Perseu.' },
    usuarios: { tit: 'Usuários', sub: 'Quem tem conta no Perseu, com função, situação e plano.' },
    conta: { tit: 'Criação de conta', sub: 'O que cada pessoa respondeu ao criar a conta.' },
    pedidos: { tit: 'Planos e pedidos', sub: 'Planos, contas Hosted e convites de time.' },
    contas: { tit: 'Contas do TikTok', sub: 'As contas conectadas e se a conexão ainda vale.' },
    videos: { tit: 'Vídeos', sub: 'Os vídeos enviados e a situação de cada um.' },
    publicacoes: { tit: 'Publicações', sub: 'Os envios automáticos para o TikTok.' },
    agentes: { tit: 'Agentes', sub: 'Os agentes que cada pessoa criou.' },
    visitas: { tit: 'Visitas', sub: 'Quem entrou no site e quando.', periodo: true },
    paginas: { tit: 'Páginas', sub: 'As páginas mais vistas.', periodo: true },
    origens: { tit: 'Origens', sub: 'De onde as pessoas chegam.', periodo: true },
    locais: { tit: 'País', sub: 'De onde são as visitas.', periodo: true },
    dias: { tit: 'Por dia', sub: 'Visitas dia a dia.', periodo: true },
  };
  var GRUPOS = [
    { tit: 'Resumo', ic: 'grade', itens: ['geral', 'atencao', 'caminho'] },
    { tit: 'Pessoas', ic: 'pessoas', itens: ['usuarios', 'conta', 'pedidos'] },
    { tit: 'Conteúdo', ic: 'video', itens: ['videos', 'publicacoes', 'agentes', 'contas'] },
    { tit: 'Insights', ic: 'grafico', itens: ['visitas', 'paginas', 'origens', 'locais', 'dias'] },
  ];
  var IC = {
    alerta: '<path d="M12 4 3 19.5h18z"/><path d="M12 10v4M12 17h.01"/>',
    grafico: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    seta: '<path d="m7 10 5 5 5-5"/>',
    conexao: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>',
    video: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="m10.5 9 4.5 3-4.5 3z"/>',
    enviar: '<path d="M20.5 3.5 10 14M20.5 3.5 14 20.5l-4-6.5-6.5-4z"/>',
    agente: '<path d="M6 10c0-3 1-6 2.5-6S11 7 11.5 8h1C13 7 14 4 15.5 4S18 7 18 10v4a6 6 0 0 1-12 0z"/><path d="M10 12.5v2M14 12.5v2"/>',
    grade: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    pessoas: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 6M18 19a5.5 5.5 0 0 0-2.5-4.6"/>',
    lista: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    cartao: '<rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="M3.5 10h17"/>',
    olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    escudo: '<path d="M12 3.5 19 6v5.5c0 4.2-2.8 7.3-7 9-4.2-1.7-7-4.8-7-9V6z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
    pessoa: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/>',
    baixar: '<path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19h14"/>',
    voltar: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l-4 4 4 4M6 12h9"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  };
  var ic = function (n) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; };

  // Uma linha por pessoa: e-mail (ou visitante anônimo), quantas visitas, última e primeira entrada.
  function pessoas(lista) {
    var g = {};
    lista.forEach(function (v) {
      var k = v.email ? v.email.toLowerCase() : 'Anônimo · ' + (v.visitante || '?').slice(0, 8);
      var p = g[k] || (g[k] = [k, 0, v.criado_em, v.criado_em]);
      p[1]++;
      if (v.criado_em > p[2]) p[2] = v.criado_em;
      if (v.criado_em < p[3]) p[3] = v.criado_em;
    });
    return Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return a[2] < b[2] ? 1 : -1; });
  }

  function porPagina(lista) { return agrupa(lista, function (v) { return v.caminho; }); }
  function videoSituacao(v) {
    if (v.publicado) return 'Publicado';
    if (v.erro) return 'Com erro';
    if (v.publicando != null) return 'Publicando';
    if (!v.agendado) return 'Rascunho';
    return Date.now() - v.agendado > ATRASO_MIN * 6e4 ? 'Atrasado' : 'Agendado';
  }
  var VIDEOS = [];
  D.onboarding.forEach(function (o) { ((o.dados || {}).videos || []).forEach(function (v) { VIDEOS.push({ user_id: o.user_id, v: v, sit: videoSituacao(v) }); }); });
  function vencida(c) { return !!c.refresh_expira_em && new Date(c.refresh_expira_em).getTime() < Date.now(); }
  var ENVIO = { enviando: 'Enviando', processando: 'Processando', publicado: 'Publicado', falhou: 'Falhou' };

  // O que pede ação: [e-mail, o que houve, detalhes, desde]
  var ATENCAO = (function () {
    var lin = [], parado = function (s) { return Date.now() - new Date(s).getTime() > PARADO_DIAS * 864e5; };
    var poe = function (id, oque, detalhe, desde) { lin.push(comId(id, [email(id), oque, detalhe, iso(desde)])); };
    VIDEOS.forEach(function (x) {
      if (x.sit === 'Com erro') poe(x.user_id, 'Vídeo com erro', (x.v.nome || 'Sem nome') + ': ' + x.v.erro, x.v.erroEm);
      if (x.sit === 'Atrasado') poe(x.user_id, 'Vídeo não saiu no horário', x.v.nome || 'Sem nome', x.v.agendado);
    });
    // Quando nenhuma conta recebe, o erro já está no vídeo; aqui entram as falhas em só parte das contas
    D.publicacoes.forEach(function (p) {
      if (p.estado === 'falhou' && !VIDEOS.some(function (x) { return x.user_id === p.user_id && x.v.id === p.video_id && x.sit === 'Com erro'; })) poe(p.user_id, 'Publicação falhou', (p.usuario ? '@' + p.usuario + ': ' : '') + p.erro, p.criado_em);
    });
    D.contas.filter(vencida).forEach(function (c) { poe(c.user_id, 'Conexão do TikTok expirou', c.nome, c.refresh_expira_em); });
    D.onboarding.forEach(function (o) {
      var h = (o.dados || {}).hosted || {}, p = (o.dados || {}).plano || {};
      if (D.cobranca && p.status === 'vencida') poe(o.user_id, 'Pagamento vencido', PLANOS[p.escolhido], p.pagoAte);
      if (!h.pulou && h.contas && h.contas.length) poe(o.user_id, 'Pediu contas Hosted', h.contas.length + (h.contas.length > 1 ? ' contas' : ' conta'), o.atualizado_em);
    });
    D.usuarios.forEach(function (u) {
      var o = ob[u.id], desde = o ? o.atualizado_em : u.criado;
      if (!(o && o.concluido_em) && parado(desde)) poe(u.id, 'Não terminou o cadastro', o ? 'Parou no passo ' + o.passo : 'Não começou', desde);
    });
    return lin.sort(function (a, b) { return a[3] < b[3] ? 1 : -1; });
  })();

  function caminho() {
    var tem = function (f) { return D.usuarios.filter(f).length; }, total = D.usuarios.length;
    var video = function (f) { return tem(function (u) { return de(VIDEOS, u.id).some(f); }); };
    return [
      ['Criou a conta', total],
      ['Terminou o cadastro', tem(function (u) { return (ob[u.id] || {}).concluido_em; })],
      ['Criou um agente', tem(function (u) { return de(D.agentes, u.id).length; })],
      ['Conectou o TikTok', tem(function (u) { return de(D.contas, u.id).length; })],
      ['Enviou um vídeo', video(function () { return true; })],
      ['Agendou um vídeo', video(function (x) { return x.v.agendado; })],
      ['Publicou um vídeo', video(function (x) { return x.sit === 'Publicado'; })],
    ].map(function (l) { return [l[0], l[1], total ? Math.round(l[1] / total * 100) : 0]; });
  }

  function tabela(vid) {
    if (vid === 'atencao') return { col: [['E-mail'], ['O que houve'], ['Detalhes'], ['Desde', 'd']], lin: ATENCAO };
    if (vid === 'caminho') return { col: [['Etapa'], ['Pessoas', 'n'], ['Do total', 'pct']], lin: caminho() };
    if (vid === 'contas') return {
      col: [['E-mail'], ['Conta'], ['Conexão'], ['Pode publicar'], ['Conectada em', 'd']],
      lin: D.contas.map(function (c) { return comId(c.user_id, [email(c.user_id), c.nome, vencida(c) ? 'Expirada' : 'Ativa', (c.escopos || '').indexOf('video.publish') > -1 ? 'Sim' : 'Não', c.conectado_em]); }),
    };
    if (vid === 'videos') return {
      col: [['E-mail'], ['Vídeo'], ['Situação'], ['Agendado para', 'd'], ['Erro'], ['Enviado em', 'd']],
      lin: VIDEOS.map(function (x) { return comId(x.user_id, [email(x.user_id), x.v.nome || 'Sem nome', x.sit, iso(x.v.agendado), x.sit === 'Com erro' ? x.v.erro : '', iso(x.v.criado)]); }).sort(function (a, b) { return a[5] < b[5] ? 1 : -1; }),
    };
    if (vid === 'publicacoes') return {
      col: [['E-mail'], ['Conta'], ['Situação'], ['Motivo'], ['Horário', 'd']],
      lin: D.publicacoes.map(function (p) { return comId(p.user_id, [email(p.user_id), p.usuario ? '@' + p.usuario : p.nome, ENVIO[p.estado] || p.estado, p.erro, iso(p.agendado)]); }),
    };
    if (vid === 'agentes') return { col: [['E-mail'], ['Agente']], lin: D.agentes.map(function (a) { return comId(a.user_id, [email(a.user_id), a.nome]); }) };
    var vis = D.visitas.filter(function (v) { return noPeriodo(v.criado_em); });
    if (vid === 'usuarios') return {
      col: [['Usuário', 'u'], ['E-mail'], ['Função', 'f'], ['Situação', 's'], ['Plano'], ['Cadastro', 'dia']],
      lin: D.usuarios.map(function (u) {
        var p = ((ob[u.id] || {}).dados || {}).plano || {}, l = [u.nome || (u.email || '').split('@')[0], u.email, u.admin ? 'Administrador' : 'Usuário', ativo(u) ? 'Ativo' : 'Inativo',
          p.escolhido ? PLANOS[p.escolhido] + (p.status === 'aguardando_pagamento' ? ' (a pagar)' : p.status === 'vencida' ? ' (vencido)' : '') : '', u.criado];
        l.id = u.id; return l;
      }),
    };
    if (vid === 'conta') return {
      col: [['E-mail'], ['Status'], ['Objetivo'], ['Conheceu por'], ['Marca'], ['Link do app', '', true], ['Cores', '', true], ['Tom', '', true], ['Frase', '', true], ['Comentários', '', true], ['DMs', '', true], ['Time', 'n', true], ['Atualizado', 'd']],
      lin: D.onboarding.map(function (o) {
        var u = porId[o.user_id] || {}, d = o.dados || {}, m = d.marca || {}, a = d.automacao || {};
        return comId(o.user_id, [u.email || o.user_id, o.concluido_em ? 'Concluída' : 'Passo ' + o.passo, OBJ[d.objetivo] || '', (ORIGENS[d.origem] || '') + (d.origemOutro ? ': ' + d.origemOutro : ''),
          m.nome || '', m.link || '', (m.cores || []).join(' '), (m.tom || []).join(', '), m.frase || '', a.comentarios ? 'Sim' : 'Não', a.dms ? 'Sim' : 'Não', (d.time || []).length, o.atualizado_em]);
      }),
    };
    if (vid === 'pedidos') {
      var lin = [];
      D.onboarding.forEach(function (o) {
        var u = porId[o.user_id] || {}, d = o.dados || {}, p = d.plano || {}, h = d.hosted || {};
        if (p.escolhido) lin.push(comId(o.user_id, [u.email, 'Plano ' + PLANOS[p.escolhido], p.ciclo === 'anual' ? 'Anual' : 'Mensal', p.pagamento === 'pix' ? 'Pix' : p.pagamento ? 'Cartão' : '', ESTADOS[p.status] || '', '', o.atualizado_em]));
        if (!h.pulou && h.contas && h.contas.length) lin.push(comId(o.user_id, [u.email, 'Hosted · ' + h.contas.length + ' contas', '', '', 'Aguardando criação', h.contas.map(function (c) { return (c.rede === 'tiktok' ? 'TikTok' : 'IG') + ' @' + c.handle; }).join(', '), o.atualizado_em]));
        (d.time || []).forEach(function (e) { lin.push(comId(o.user_id, [u.email, 'Convite de time', '', '', 'Convite pendente', e, o.atualizado_em])); });
      });
      return { col: [['E-mail'], ['Pedido'], ['Ciclo'], ['Pagamento'], ['Status'], ['Detalhes'], ['Atualizado', 'd']], lin: lin };
    }
    if (vid === 'visitas') return {
      col: [['Pessoa'], ['Visitas', 'n'], ['Última entrada', 'd'], ['Primeira entrada', 'd']],
      lin: pessoas(vis),
    };
    if (vid === 'paginas') return { col: [['Página'], ['Visitas', 'barra'], ['Visitantes', 'n']], lin: porPagina(vis) };
    if (vid === 'origens') return { col: [['Origem'], ['Visitas', 'barra'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return v.utm && v.utm.source ? 'utm: ' + v.utm.source : host(v.origem); }) };
    if (vid === 'locais') return { col: [['País'], ['Visitas', 'barra'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return v.pais === 'Brasil' || v.pais === 'BR' ? 'Brasil' : v.pais ? 'Outro país' : '(sem informação)'; }) };
    if (vid === 'dias') return { col: [['Dia'], ['Visitas', 'n'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return dia(v.criado_em); }).sort(function (a, b) { return b[0].split('/').reverse().join('') > a[0].split('/').reverse().join('') ? 1 : -1; }) };
    // geral: resumo
    var novos = D.usuarios.filter(function (u) { return noPeriodo(u.criado); }).length;
    var uniq = {}; vis.forEach(function (v) { if (v.visitante) uniq[v.visitante] = 1; });
    return { col: [['Indicador'], ['Valor', 'n']], lin: [
      ['Usuários cadastrados', D.usuarios.length], ['Novos usuários no período', novos],
      ['Criação de conta concluída', D.onboarding.filter(function (o) { return o.concluido_em; }).length],
      ['Criação de conta em andamento', D.onboarding.filter(function (o) { return !o.concluido_em; }).length],
      ['Contas do TikTok conectadas', D.contas.length], ['Vídeos enviados', VIDEOS.length], ['Agentes criados', D.agentes.length],
      ['Contas com plano', D.onboarding.filter(function (o) { return o.dados && o.dados.plano && o.dados.plano.escolhido; }).length],
      ['Contas Hosted pedidas', D.onboarding.reduce(function (s, o) { var h = (o.dados || {}).hosted || {}; return s + (!h.pulou && h.contas ? h.contas.length : 0); }, 0)],
      ['Visitas no período', vis.length], ['Visitantes únicos no período', Object.keys(uniq).length],
      ['Visitas de usuários logados', vis.filter(function (v) { return v.email; }).length],
    ] };
  }

  function ativo(u) { return !!u.ultimo && Date.now() - new Date(u.ultimo).getTime() < ATIVO_DIAS * 864e5; }
  function iniciais(s) { return String(s || '?').trim().split(/[\s._-]+/).slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toUpperCase(); }
  function avatar(s) { var n = 0; String(s).split('').forEach(function (c) { n = (n * 31 + c.charCodeAt(0)) % 6; }); return '<span class="av c' + n + '" aria-hidden="true">' + esc(iniciais(s)) + '</span>'; }

  function barra(v, max) { return '<span class="trilho" aria-hidden="true"><i style="width:' + (max ? v / max * 100 : 0) + '%"></i></span>'; }
  function celula(v, tipo, l, max) {
    var txt = tipo === 'd' ? data(v) : tipo === 'dia' ? dia(v) : tipo === 'pct' ? v + '%' : v == null ? '' : String(v);
    if (txt === '') return '<span class="vazio">—</span>';
    if (tipo === 'barra') return '<span class="medida">' + barra(v, max) + '<b>' + num(v) + '</b></span>';
    if (tipo === 'u') return '<span class="quem">' + avatar(l[1]) + '<b>' + esc(txt) + '</b></span>';
    if (tipo === 'f') return '<span class="tag ' + (v === 'Administrador' ? 'gelo' : 'cinza') + '">' + (v === 'Administrador' ? ic('escudo') : '') + esc(txt) + '</span>';
    if (/^(Ativo|Ativa|Concluída|Sim|Publicado)$/.test(txt)) return '<span class="tag verde ponto">' + txt + '</span>';
    if (/^(Inativo|Vencido|Cancelado|Expirada|Com erro|Falhou|Atrasado)$/.test(txt)) return '<span class="tag vermelha ponto">' + txt + '</span>';
    if (/^(Agendado|Publicando|Enviando|Processando)$/.test(txt)) return '<span class="tag azul">' + txt + '</span>';
    if (/^(Aguardando|Passo|Convite pendente)/.test(txt)) return '<span class="tag amarela">' + esc(txt) + '</span>';
    return esc(txt);
  }

  var atual = null;
  function linhas() {
    var t = tabela(vista), q = busca.toLowerCase();
    var lin = t.lin.filter(function (l) {
      if (q && l.join(' ').toLowerCase().indexOf(q) < 0) return false;
      if (vista !== 'usuarios') return true;
      return (!filtros.funcao || l[2] === filtros.funcao) && (!filtros.situacao || l[3] === filtros.situacao) && (!filtros.plano || (filtros.plano === '-' ? !l[4] : l[4].indexOf(filtros.plano) === 0));
    });
    if (ordem) {
      var i = ordem.c, s = ordem.dir;
      lin = lin.slice().sort(function (a, b) { var x = a[i], y = b[i]; if (x === y) return 0; if (x == null || x === '') return 1; if (y == null || y === '') return -1; return (typeof x === 'string' ? x.localeCompare(y, 'pt-BR') : x - y) * s; });
    }
    return { col: t.col, lin: lin };
  }
  function desenha() {
    atual = linhas();
    var us = vista === 'usuarios', comFicha = atual.lin.some(function (l) { return l.id; }), total = atual.lin.length, pags = Math.max(1, Math.ceil(total / POR_PAGINA));
    pagina = Math.min(pagina, pags);
    var de = (pagina - 1) * POR_PAGINA, vis = atual.lin.slice(de, de + POR_PAGINA);
    var cab = '<tr>' + (us ? '<th class="marca-l"><input type="checkbox" id="todos" aria-label="Marcar os desta página"' + (vis.length && vis.every(function (l) { return marcados[l.id]; }) ? ' checked' : '') + '></th>' : '') +
      atual.col.map(function (c, i) {
        if (c[2]) return '';
        var o = ordem && ordem.c === i ? ordem.dir : 0;
        return '<th' + (c[1] === 'n' ? ' class="n"' : '') + ' aria-sort="' + (o ? (o > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" data-c="' + i + '">' + esc(c[0]) + '<i aria-hidden="true">' + (o ? (o > 0 ? '↑' : '↓') : '↕') + '</i></button></th>';
      }).join('') + (comFicha ? '<th class="n">Ações</th>' : '') + '</tr>';
    var max = atual.col.map(function (c, i) { return c[1] === 'barra' ? Math.max.apply(null, atual.lin.map(function (l) { return l[i]; })) : 0; });
    var corpo = vis.map(function (l) {
      return '<tr>' + (us ? '<td class="marca-l"><input type="checkbox" data-id="' + esc(l.id) + '" aria-label="Marcar ' + esc(l[1]) + '"' + (marcados[l.id] ? ' checked' : '') + '></td>' : '') +
        l.map(function (v, c) { var tipo = atual.col[c][1]; return atual.col[c][2] ? '' : '<td' + (tipo === 'n' ? ' class="n"' : '') + '>' + celula(v, tipo, l, max[c]) + '</td>'; }).join('') +
        (comFicha ? '<td class="n"><button class="mais" type="button" data-ficha="' + esc(l.id) + '" aria-label="Ver detalhes de ' + esc(email(l.id)) + '">•••</button></td>' : '') + '</tr>';
    }).join('');
    $('#tabela').innerHTML = '<table><thead>' + cab + '</thead><tbody>' + corpo + '</tbody></table>' + (total ? '' : '<p class="nada">' + (busca || Object.keys(filtros).some(function (k) { return filtros[k]; }) ? 'Nada encontrado com esse filtro.' : 'Nada por aqui ainda.') + '</p>');
    var n = qtdMarcados();
    $('#info').textContent = total ? 'Mostrando ' + (de + 1) + '–' + (de + vis.length) + ' de ' + total + (n ? ' · ' + n + (n > 1 ? ' marcados' : ' marcado') : '') : '';
    $('#bt-csv').innerHTML = ic('baixar') + (n ? 'Exportar marcados' : 'Exportar CSV');
    var nums = []; for (var p = 1; p <= pags; p++) if (p === 1 || p === pags || Math.abs(p - pagina) < 2) nums.push(p);
    var bot = function (p, txt, rot, off, on) { return '<button type="button" data-p="' + p + '" aria-label="' + rot + '"' + (off ? ' disabled' : '') + (on ? ' aria-current="page"' : '') + '>' + txt + '</button>'; };
    $('#paginas').innerHTML = pags < 2 ? '' : bot(pagina - 1, '‹', 'Página anterior', pagina === 1) + nums.map(function (p, i) { return (i && p - nums[i - 1] > 1 ? '<span>…</span>' : '') + bot(p, p, 'Página ' + p, false, p === pagina); }).join('') + bot(pagina + 1, '›', 'Próxima página', pagina === pags);
  }
  function qtdMarcados() { return vista === 'usuarios' ? atual.lin.filter(function (l) { return marcados[l.id]; }).length : 0; }

  function conta(lista, f) { return lista.filter(f).length; }
  function diferentes(lista, f) { var m = {}; lista.forEach(function (x) { var k = f(x); if (k) m[k] = 1; }); return Object.keys(m).length; }
  function daPessoa(x) { return x.user_id; }
  // Os cartões do topo de cada página: [ícone, cor, nome, número, explicação]
  var CARDS = {
    geral: function (vis) {
      return [['pessoas', 'azul', 'Usuários', D.usuarios.length, conta(D.usuarios, function (u) { return noPeriodo(u.criado); }) + ' novos no período'],
        ['olho', 'verde', 'Visitas', vis.length, diferentes(vis, function (v) { return v.visitante; }) + ' visitantes diferentes'],
        ['conexao', 'gelo', 'Contas do TikTok', D.contas.length, 'de ' + diferentes(D.contas, daPessoa) + ' pessoas'],
        ['video', 'cinza', 'Vídeos', VIDEOS.length, 'com horário marcado: ' + conta(VIDEOS, sit('Agendado'))]];
    },
    atencao: function () {
      var tipo = function (re) { return conta(ATENCAO, function (l) { return re.test(l[1]); }); };
      return [['alerta', 'vermelha', 'Para resolver', ATENCAO.length, 'no total'], ['video', 'amarela', 'Vídeos e publicações', tipo(/^(Vídeo|Publicação)/), 'com erro ou atraso'],
        ['conexao', 'azul', 'Conexões', tipo(/^Conexão/), 'do TikTok expiradas'], ['pessoa', 'cinza', 'Cadastros parados', tipo(/cadastro$/), 'há mais de ' + PARADO_DIAS + ' dias']];
    },
    usuarios: function () {
      var us = D.usuarios, at = conta(us, ativo);
      return [['pessoas', 'azul', 'Total de usuários', us.length, conta(us, function (u) { return Date.now() - new Date(u.criado).getTime() < 30 * 864e5; }) + ' novos em 30 dias'],
        ['pessoa', 'verde', 'Ativos', at, 'entraram nos últimos ' + ATIVO_DIAS + ' dias'],
        ['pessoa', 'cinza', 'Inativos', us.length - at, 'sem entrar há mais de ' + ATIVO_DIAS + ' dias'],
        ['escudo', 'gelo', 'Administradores', conta(us, function (u) { return u.admin; }), 'com acesso a esta área']];
    },
    conta: function () {
      var feitas = conta(D.onboarding, function (o) { return o.concluido_em; });
      return [['lista', 'azul', 'Começaram', D.onboarding.length, 'a criar a conta'], ['pessoa', 'verde', 'Terminaram', feitas, 'todas as etapas'], ['alerta', 'amarela', 'No meio do caminho', D.onboarding.length - feitas, 'ainda não terminaram']];
    },
    pedidos: function () {
      var lin = tabela('pedidos').lin, tipo = function (re) { return conta(lin, function (l) { return re.test(l[1]); }); };
      return [['cartao', 'azul', 'Planos escolhidos', tipo(/^Plano/), 'ao criar a conta ou assinar'], ['conexao', 'gelo', 'Pedidos Hosted', tipo(/^Hosted/), 'aguardando criação'], ['pessoas', 'cinza', 'Convites de time', tipo(/^Convite/), 'pendentes']];
    },
    videos: function () {
      return [['video', 'azul', 'Vídeos', VIDEOS.length, 'enviados'], ['cal', 'gelo', 'Agendados', conta(VIDEOS, sit('Agendado')), 'com horário marcado'], ['enviar', 'verde', 'Publicados', conta(VIDEOS, sit('Publicado')), 'já no ar'],
        ['alerta', 'vermelha', 'Com problema', conta(VIDEOS, function (x) { return x.sit === 'Com erro' || x.sit === 'Atrasado'; }), 'com erro ou atrasados']];
    },
    publicacoes: function () {
      var est = function (re) { return conta(D.publicacoes, function (p) { return re.test(p.estado); }); };
      return [['cal', 'azul', 'Em andamento', est(/^(enviando|processando)$/), 'o TikTok está recebendo'], ['enviar', 'verde', 'Publicadas', est(/^publicado$/), 'já no ar'], ['alerta', 'vermelha', 'Falharam', est(/^falhou$/), 'não saíram']];
    },
    agentes: function () {
      return [['agente', 'azul', 'Agentes', D.agentes.length, 'criados'], ['pessoas', 'gelo', 'Pessoas com agente', diferentes(D.agentes, daPessoa), 'de ' + D.usuarios.length + ' usuários']];
    },
    contas: function () {
      var venc = conta(D.contas, vencida);
      return [['conexao', 'azul', 'Contas conectadas', D.contas.length, 'no TikTok'], ['conexao', 'verde', 'Conexão ativa', D.contas.length - venc, 'prontas para usar'], ['alerta', 'vermelha', 'Conexão expirada', venc, 'precisam conectar de novo']];
    },
    visitas: function (vis) {
      var u = diferentes(vis, function (v) { return v.visitante; });
      return [['olho', 'azul', 'Visitas', vis.length, 'no período'], ['pessoa', 'verde', 'Visitantes', u, 'diferentes'], ['pessoas', 'gelo', 'Com conta', conta(vis, function (v) { return v.email; }), 'visitas de quem estava logado'],
        ['grafico', 'cinza', 'Visitas por visitante', u ? (vis.length / u).toFixed(1).replace('.', ',') : 0, 'em média']];
    },
  };
  function num(v) { return typeof v === 'number' ? v.toLocaleString('pt-BR') : v; }
  function sit(s) { return function (x) { return x.sit === s; }; }
  function cards(vis) {
    $('#cards').innerHTML = (CARDS[vista] ? CARDS[vista](vis) : []).map(function (x) { return '<div class="card"><span class="bola ' + x[1] + '">' + ic(x[0]) + '</span><div><span>' + x[2] + '</span><b>' + num(x[3]) + '</b><small>' + x[4] + '</small></div></div>'; }).join('');
  }

  // Colunas por dia (ou por hora, em "Hoje"). quando(x) dá a data de cada item.
  var MAX_DIAS = 60;
  function colunas(lista, quando) {
    var porHora = periodo === 1, passo = new Date(), cols = [], onde = {};
    var chave = function (d) { return porHora ? d.getHours() : d.toDateString(); };
    var n = porHora ? 24 : periodo || MAX_DIAS;
    if (!periodo) {
      var primeiro = lista.reduce(function (m, x) { return Math.min(m, new Date(quando(x)).getTime()); }, Date.now());
      n = Math.min(MAX_DIAS, Math.max(7, Math.ceil((Date.now() - primeiro) / 864e5) + 1));
    }
    passo.setHours(0, 0, 0, 0);
    if (!porHora) passo.setDate(passo.getDate() - n + 1);
    for (var i = 0; i < n; i++) {
      var d = new Date(passo); if (porHora) d.setHours(i); else d.setDate(d.getDate() + i);
      onde[chave(d)] = cols.length;
      cols.push({ rot: porHora ? i + 'h' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), v: 0 });
    }
    lista.forEach(function (x) { var d = new Date(quando(x)); if (d < passo) return; var c = cols[onde[chave(d)]]; if (c) c.v++; });
    return cols;
  }
  function teto(v) { if (v <= 4) return 4; var p = Math.pow(10, Math.floor(Math.log10(v))); return [1, 1.5, 2, 3, 4, 6, 8, 10].map(function (x) { return x * p; }).filter(function (x) { return x >= v; })[0]; }
  function grafico(tit, lista, quando, um, varios) {
    var cols = colunas(lista, quando), max = teto(Math.max.apply(null, cols.map(function (c) { return c.v; }))), total = cols.reduce(function (s, c) { return s + c.v; }, 0);
    var pula = Math.ceil(cols.length / 6), nome = function (v) { return num(v) + ' ' + (v === 1 ? um : varios); };
    var pe = periodo === 1 ? 'por hora, hoje' : 'por dia, últimos ' + cols.length + ' dias';
    return quadro(tit, pe, '<div class="graf" role="img" aria-label="' + tit + ': ' + nome(total) + ', ' + pe + '"><div class="eixo"><span>' + num(max) + '</span><span>' + num(max / 2) + '</span><span>0</span></div><div class="cols">' +
      cols.map(function (c, i) {
        return '<div class="col' + (i < cols.length / 4 ? ' esq' : i > cols.length * 3 / 4 ? ' dir' : '') + '" data-dica="' + c.rot + ' · ' + nome(c.v) + '"><i style="height:' + c.v / max * 100 + '%"></i>' + (i % pula === 0 ? '<small>' + c.rot + '</small>' : '') + '</div>';
      }).join('') + '</div></div>');
  }
  function quadro(tit, sub, corpo, vai) {
    return '<section class="bloco"><header><div><h2>' + tit + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (vai ? '<button type="button" class="link" data-v="' + vai + '" aria-label="Ver tudo de ' + tit + '">Ver tudo</button>' : '') + '</header>' + corpo + '</section>';
  }
  function barras(lin, max, fim) {
    return lin.length ? '<ul class="barras">' + lin.map(function (l) { return '<li><span>' + esc(l[0]) + '</span><b>' + num(l[1]) + (fim ? ' <small>' + fim(l) + '</small>' : '') + '</b>' + barra(l[1], max) + '</li>'; }).join('') + '</ul>' : '<p class="nada">Nada por aqui ainda.</p>';
  }
  function quadroCaminho(vai) { return quadro('Caminho do usuário', 'Quantas pessoas chegaram a cada etapa', barras(caminho(), D.usuarios.length, function (l) { return l[2] + '%'; }), vai); }
  function quadroVisitas(vis) { return grafico('Visitas', vis, function (v) { return v.criado_em; }, 'visita', 'visitas'); }
  function quadroAtencao() {
    return quadro('Atenção', '', ATENCAO.length ? '<ul class="avisa">' + ATENCAO.slice(0, 5).map(function (l) { return '<li><button type="button" data-ficha="' + esc(l.id) + '"><b>' + esc(l[1]) + '</b><small>' + esc(l[0]) + '</small></button></li>'; }).join('') + '</ul>' : '<p class="nada">Tudo certo por aqui.</p>', 'atencao');
  }
  // Os quadros que aparecem acima da tabela (ou no lugar dela)
  var QUADROS = {
    geral: function (vis) {
      var pags = porPagina(vis).slice(0, 7);
      return '<div class="dois">' + quadroVisitas(vis) + quadroAtencao() + '</div><div class="tres">' + quadroCaminho('caminho') + quadro('Páginas mais vistas', 'No período', barras(pags, pags.length ? pags[0][1] : 0), 'paginas') +
        grafico('Novas contas', D.usuarios.filter(function (u) { return noPeriodo(u.criado); }), function (u) { return u.criado; }, 'conta', 'contas') + '</div>';
    },
    caminho: function () { return quadroCaminho(); },
    visitas: quadroVisitas,
    dias: quadroVisitas,
  };
  var SEM_TABELA = { geral: 1, caminho: 1 };
  function topo() {
    var vis = D.visitas.filter(function (v) { return noPeriodo(v.criado_em); });
    cards(vis);
    $('#quadros').innerHTML = QUADROS[vista] ? QUADROS[vista](vis) : '';
  }
  function selects() {
    var sel = function (id, rot, ops, v) { return '<select data-f="' + id + '" aria-label="' + rot + '">' + ops.map(function (o) { return '<option value="' + o[0] + '"' + (String(v || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    $('#selects').innerHTML = vista === 'usuarios'
      ? sel('funcao', 'Função', [['', 'Todas as funções'], ['Administrador', 'Administrador'], ['Usuário', 'Usuário']], filtros.funcao) +
        sel('situacao', 'Situação', [['', 'Todas as situações'], ['Ativo', 'Ativo'], ['Inativo', 'Inativo']], filtros.situacao) +
        sel('plano', 'Plano', [['', 'Todos os planos'], ['Basic', 'Basic'], ['Pro', 'Pro'], ['Plus', 'Plus'], ['Business', 'Business'], ['-', 'Sem plano']], filtros.plano) : '';
    $('#periodo').innerHTML = VISTAS[vista].periodo ? sel('periodo', 'Período', [['1', 'Hoje'], ['7', '7 dias'], ['30', '30 dias'], ['0', 'Tudo']], String(periodo)) : '';
  }
  function grupoDe(v) { return GRUPOS.filter(function (g) { return g.itens.indexOf(v) > -1; })[0]; }
  function menu() {
    var n = ATENCAO.length ? '<span class="conta">' + ATENCAO.length + '<span class="so-leitor"> para resolver</span></span>' : '';
    $('#menu').innerHTML = GRUPOS.map(function (g, i) {
      return '<div class="grupo"><button type="button" class="nav" data-g="' + i + '" aria-expanded="false" aria-controls="grupo-' + i + '">' + ic(g.ic) + g.tit + (g.itens.indexOf('atencao') > -1 ? n : '') + ic('seta') + '</button><div class="itens" id="grupo-' + i + '"><div>' +
        g.itens.map(function (id) { return '<button type="button" class="sub" data-v="' + id + '">' + VISTAS[id].tit + (id === 'atencao' ? n : '') + '</button>'; }).join('') + '</div></div></div>';
    }).join('');
  }
  function abreGrupo(i, sim) { $('[data-g="' + i + '"]').setAttribute('aria-expanded', String(sim)); }
  function abre(v) {
    vista = v; busca = ''; ordem = null; pagina = 1; filtros = {}; marcados = {};
    $('#busca').value = ''; $('#busca').placeholder = v === 'usuarios' ? 'Buscar por nome ou e-mail' : 'Buscar nesta tabela';
    $('#titulo').textContent = VISTAS[v].tit; $('#sub').textContent = VISTAS[v].sub;
    document.querySelectorAll('#menu .sub').forEach(function (b) { if (b.dataset.v === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    abreGrupo(GRUPOS.indexOf(grupoDe(v)), true);
    $('#filtros').hidden = $('#quadro').hidden = !!SEM_TABELA[v];
    history.replaceState(null, '', '#' + v);
    menuAberto(false); selects(); topo(); desenha();
  }
  function menuAberto(sim) { $('#lado').classList.toggle('aberto', sim); $('#abre').setAttribute('aria-expanded', String(sim)); }

  function ficha(id) {
    var u = porId[id]; if (!u) return;
    var o = ob[id] || {}, d = o.dados || {}, p = d.plano || {}, h = d.hosted || {}, m = d.marca || {};
    var visitas = D.visitas.filter(function (v) { return (v.email || '').toLowerCase() === (u.email || '').toLowerCase(); }).length;
    var itens = [['E-mail', u.email], ['Função', u.admin ? 'Administrador' : 'Usuário'], ['Entrou com', u.provedor === 'google' ? 'Google' : 'E-mail e senha'], ['Cadastro', data(u.criado)], ['Último login', data(u.ultimo)],
      ['Criação de conta', o.concluido_em ? 'Concluída' : o.passo ? 'Parou no passo ' + o.passo : 'Não começou'], ['Marca', m.nome], ['Link do app', m.link], ['Tom', (m.tom || []).join(', ')], ['Frase', m.frase], ['Objetivo', OBJ[d.objetivo]], ['Conheceu por', ORIGENS[d.origem]], ['Quer responder', [(d.automacao || {}).comentarios && 'Comentários', (d.automacao || {}).dms && 'DMs'].filter(Boolean).join(' e ')],
      ['Plano', p.escolhido ? [PLANOS[p.escolhido], p.ciclo, ESTADOS[p.status]].filter(Boolean).join(' · ') : ''], ['Vale até', p.pagoAte && p.pagoAte.split('-').reverse().join('/')],
      ['Contas do TikTok', de(D.contas, id).map(function (c) { return c.nome; }).join(', ')], ['Vídeos', de(VIDEOS, id).length], ['Agentes', de(D.agentes, id).map(function (a) { return a.nome; }).join(', ')],
      ['Contas Hosted', !h.pulou && h.contas ? h.contas.length : 0], ['Visitas', visitas]];
    $('#ficha').innerHTML = '<div class="ficha-topo">' + avatar(u.email) + '<h2 id="ficha-t">' + esc(u.nome || u.email) + '</h2></div><dl>' + itens.filter(function (x) { return x[1] !== '' && x[1] != null; }).map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') +
      '</dl><div class="ficha-acoes"><button type="button" class="bt" data-copia="' + esc(u.email) + '">Copiar e-mail</button><button type="button" class="bt cheio" data-fecha>Fechar</button></div>';
    $('#ficha').showModal();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (e.target === $('#ficha')) return $('#ficha').close();
    if (!b) return;
    var x = b.dataset;
    if (x.v) { abre(x.v); if (!b.isConnected) { $('#titulo').focus(); window.scrollTo(0, 0); } }
    else if (x.g) abreGrupo(x.g, b.getAttribute('aria-expanded') !== 'true');
    else if (x.c) { ordem = { c: +x.c, dir: ordem && ordem.c === +x.c ? -ordem.dir : 1 }; desenha(); $('#tabela [data-c="' + x.c + '"]').focus(); }
    else if (x.p) { pagina = +x.p; desenha(); }
    else if (x.ficha) ficha(x.ficha);
    else if ('fecha' in x) $('#ficha').close();
    else if (x.copia) navigator.clipboard.writeText(x.copia).then(function () { b.textContent = 'Copiado'; }, function () { b.textContent = 'Não deu para copiar'; });
    else if (b.id === 'abre') menuAberto(!$('#lado').classList.contains('aberto'));
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.f === 'periodo') { periodo = +t.value; pagina = 1; topo(); desenha(); }
    else if (t.dataset.f) { filtros[t.dataset.f] = t.value; pagina = 1; desenha(); }
    else if (t.id === 'todos') { var de = (pagina - 1) * POR_PAGINA; atual.lin.slice(de, de + POR_PAGINA).forEach(function (l) { marcados[l.id] = t.checked; }); desenha(); $('#todos').focus(); }
    else if (t.dataset.id) { var id = t.dataset.id; marcados[id] = t.checked; desenha(); $('#tabela [data-id="' + id + '"]').focus(); }
  });
  $('#busca').addEventListener('input', function () { busca = this.value.trim(); pagina = 1; desenha(); });
  $('#bt-csv').onclick = function () {
    var lin = qtdMarcados() ? atual.lin.filter(function (l) { return marcados[l.id]; }) : atual.lin;
    var tudo = [atual.col.map(function (c) { return c[0]; })].concat(lin.map(function (l) { return l.map(function (v, i) { var t = atual.col[i][1]; return t === 'd' ? data(v) : t === 'dia' ? dia(v) : v; }); }));
    var csv = tudo.map(function (l) { return l.map(function (v) { v = v == null ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'perseu-' + vista + '-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  };
  $('#voltar').innerHTML = ic('voltar') + 'Voltar ao painel'; $('#abre').innerHTML = ic('menu');
  $('#eu-av').textContent = iniciais($('.eu b').textContent);
  $('#avisos').textContent = (D.avisos || []).join(' ');
  menu();
  abre(VISTAS[location.hash.slice(1)] ? location.hash.slice(1) : 'geral');
})();

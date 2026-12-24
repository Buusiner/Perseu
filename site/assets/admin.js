/* Perseu — área de admin. Os dados chegam em window.__ADMIN__ (gerado no servidor, só para admins). */
(function () {
  'use strict';
  var D = window.__ADMIN__ || { usuarios: [], onboarding: [], visitas: [], avisos: [] };
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var data = function (s) { return s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''; };
  var dia = function (s) { return s ? new Date(s).toLocaleDateString('pt-BR') : ''; };
  var host = function (u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u || ''; } };
  var PLANOS = { basic: 'Basic', pro: 'Pro', plus: 'Plus', ultra: 'Business', agency: 'Agency' };
  var ORIGENS = { instagram: 'Instagram', x: 'X (Twitter)', whatsapp: 'WhatsApp', amigo: 'Amigo indicou', outro: 'Outro' };
  var OBJ = { criar: 'Criar e postar', dms: 'DMs e comentários', ambos: 'Os dois' };

  var ob = {}; D.onboarding.forEach(function (o) { ob[o.user_id] = o; });
  var porEmail = {}; D.usuarios.forEach(function (u) { porEmail[(u.email || '').toLowerCase()] = u; });

  var periodo = 30, busca = '', vista = 'usuarios', ordem = null, pagina = 1, filtros = {}, marcados = {};
  var POR_PAGINA = 10, ATIVO_DIAS = 30;
  var ESTADOS = { ativo: 'Ativo', ativa: 'Ativo', cortesia: 'Cortesia', cancelada: 'Cancelado', vencida: 'Vencido', aguardando_pagamento: 'Aguardando pagamento', depois: '' };
  function noPeriodo(s) { if (!periodo) return true; var t = new Date(s).getTime(), lim = periodo === 1 ? new Date().setHours(0, 0, 0, 0) : Date.now() - periodo * 864e5; return t >= lim; }

  // Agrupa visitas por uma chave: [chave, visitas, visitantes únicos]
  function agrupa(lista, f) {
    var m = {};
    lista.forEach(function (v) { var k = f(v) || '(direto)'; if (!m[k]) m[k] = { v: 0, u: {} }; m[k].v++; if (v.visitante) m[k].u[v.visitante] = 1; });
    return Object.keys(m).map(function (k) { return [k, m[k].v, Object.keys(m[k].u).length]; }).sort(function (a, b) { return b[1] - a[1]; });
  }

  // Cada vista: título, colunas [nome, tipo] e linhas (arrays de valores crus)
  var VISTAS = {
    geral: { tit: 'Visão geral', sub: 'O resumo do Perseu no período.', ic: 'grade', periodo: true },
    usuarios: { tit: 'Usuários', sub: 'Quem tem conta no Perseu, com função, situação e plano.', ic: 'pessoas' },
    conta: { tit: 'Criação de conta', sub: 'O que cada pessoa respondeu ao criar a conta.', ic: 'lista' },
    pedidos: { tit: 'Planos e pedidos', sub: 'Planos, contas Hosted e convites de time.', ic: 'cartao' },
    visitas: { tit: 'Visitas', sub: 'Quem entrou no site e quando.', ic: 'olho', periodo: true },
    paginas: { tit: 'Páginas', sub: 'As páginas mais vistas.', ic: 'doc', periodo: true },
    origens: { tit: 'Origens', sub: 'De onde as pessoas chegam.', ic: 'link', periodo: true },
    locais: { tit: 'País', sub: 'De onde são as visitas.', ic: 'globo', periodo: true },
    dias: { tit: 'Por dia', sub: 'Visitas dia a dia.', ic: 'cal', periodo: true },
  };
  var IC = {
    grade: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    pessoas: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 6M18 19a5.5 5.5 0 0 0-2.5-4.6"/>',
    lista: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    cartao: '<rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="M3.5 10h17"/>',
    olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 1 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1-1"/>',
    globo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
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

  function tabela(vid) {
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
      col: [['E-mail'], ['Status'], ['Objetivo'], ['Conheceu por'], ['Marca'], ['Link do app'], ['Cores'], ['Tom'], ['Frase'], ['Comentários'], ['DMs'], ['Time', 'n'], ['Atualizado', 'd']],
      lin: D.onboarding.map(function (o) {
        var u = D.usuarios.filter(function (x) { return x.id === o.user_id; })[0] || {}, d = o.dados || {}, m = d.marca || {}, a = d.automacao || {};
        return [u.email || o.user_id, o.concluido_em ? 'Concluída' : 'Passo ' + o.passo, OBJ[d.objetivo] || '', (ORIGENS[d.origem] || '') + (d.origemOutro ? ': ' + d.origemOutro : ''),
          m.nome || '', m.link || '', (m.cores || []).join(' '), (m.tom || []).join(', '), m.frase || '', a.comentarios ? 'Sim' : 'Não', a.dms ? 'Sim' : 'Não', (d.time || []).length, o.atualizado_em];
      }),
    };
    if (vid === 'pedidos') {
      var lin = [];
      D.onboarding.forEach(function (o) {
        var u = D.usuarios.filter(function (x) { return x.id === o.user_id; })[0] || {}, d = o.dados || {}, p = d.plano || {}, h = d.hosted || {};
        if (p.escolhido) lin.push([u.email, 'Plano ' + PLANOS[p.escolhido], p.ciclo === 'anual' ? 'Anual' : 'Mensal', p.pagamento === 'pix' ? 'Pix' : p.pagamento ? 'Cartão' : '', ESTADOS[p.status] || '', '', o.atualizado_em]);
        if (!h.pulou && h.contas && h.contas.length) lin.push([u.email, 'Hosted · ' + h.contas.length + ' contas', '', '', 'Aguardando criação', h.contas.map(function (c) { return (c.rede === 'tiktok' ? 'TikTok' : 'IG') + ' @' + c.handle; }).join(', '), o.atualizado_em]);
        (d.time || []).forEach(function (e) { lin.push([u.email, 'Convite de time', '', '', 'Convite pendente', e, o.atualizado_em]); });
      });
      return { col: [['E-mail'], ['Pedido'], ['Ciclo'], ['Pagamento'], ['Status'], ['Detalhes'], ['Atualizado', 'd']], lin: lin };
    }
    if (vid === 'visitas') return {
      col: [['Pessoa'], ['Visitas', 'n'], ['Última entrada', 'd'], ['Primeira entrada', 'd']],
      lin: pessoas(vis),
    };
    if (vid === 'paginas') return { col: [['Página'], ['Visitas', 'n'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return v.caminho; }) };
    if (vid === 'origens') return { col: [['Origem'], ['Visitas', 'n'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return v.utm && v.utm.source ? 'utm: ' + v.utm.source : host(v.origem); }) };
    if (vid === 'locais') return { col: [['País'], ['Visitas', 'n'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return v.pais === 'Brasil' || v.pais === 'BR' ? 'Brasil' : v.pais ? 'Outro país' : '(sem informação)'; }) };
    if (vid === 'dias') return { col: [['Dia'], ['Visitas', 'n'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return dia(v.criado_em); }).sort(function (a, b) { return b[0].split('/').reverse().join('') > a[0].split('/').reverse().join('') ? 1 : -1; }) };
    // geral: resumo
    var novos = D.usuarios.filter(function (u) { return noPeriodo(u.criado); }).length;
    var uniq = {}; vis.forEach(function (v) { if (v.visitante) uniq[v.visitante] = 1; });
    return { col: [['Indicador'], ['Valor', 'n']], lin: [
      ['Usuários cadastrados', D.usuarios.length], ['Novos usuários no período', novos],
      ['Criação de conta concluída', D.onboarding.filter(function (o) { return o.concluido_em; }).length],
      ['Criação de conta em andamento', D.onboarding.filter(function (o) { return !o.concluido_em; }).length],
      ['Contas com plano', D.onboarding.filter(function (o) { return o.dados && o.dados.plano && o.dados.plano.escolhido; }).length],
      ['Contas Hosted pedidas', D.onboarding.reduce(function (s, o) { var h = (o.dados || {}).hosted || {}; return s + (!h.pulou && h.contas ? h.contas.length : 0); }, 0)],
      ['Visitas no período', vis.length], ['Visitantes únicos no período', Object.keys(uniq).length],
      ['Visitas de usuários logados', vis.filter(function (v) { return v.email; }).length],
    ] };
  }

  function ativo(u) { return !!u.ultimo && Date.now() - new Date(u.ultimo).getTime() < ATIVO_DIAS * 864e5; }
  function iniciais(s) { return String(s || '?').trim().split(/[\s._-]+/).slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toUpperCase(); }
  function avatar(s) { var n = 0; String(s).split('').forEach(function (c) { n = (n * 31 + c.charCodeAt(0)) % 6; }); return '<span class="av c' + n + '" aria-hidden="true">' + esc(iniciais(s)) + '</span>'; }

  function celula(v, tipo, l) {
    var txt = tipo === 'd' ? data(v) : tipo === 'dia' ? dia(v) : v == null ? '' : String(v);
    if (txt === '') return '<span class="vazio">—</span>';
    if (tipo === 'u') return '<span class="quem">' + avatar(l[1]) + '<b>' + esc(txt) + '</b></span>';
    if (tipo === 'f') return '<span class="tag ' + (v === 'Administrador' ? 'roxa' : 'cinza') + '">' + (v === 'Administrador' ? ic('escudo') : '') + esc(txt) + '</span>';
    if (/^(Ativo|Concluída|Sim)$/.test(txt)) return '<span class="tag verde ponto">' + txt + '</span>';
    if (/^(Inativo|Vencido|Cancelado)$/.test(txt)) return '<span class="tag vermelha ponto">' + txt + '</span>';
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
    var us = vista === 'usuarios', total = atual.lin.length, pags = Math.max(1, Math.ceil(total / POR_PAGINA));
    pagina = Math.min(pagina, pags);
    var de = (pagina - 1) * POR_PAGINA, vis = atual.lin.slice(de, de + POR_PAGINA);
    var cab = '<tr>' + (us ? '<th class="marca-l"><input type="checkbox" id="todos" aria-label="Marcar os desta página"' + (vis.length && vis.every(function (l) { return marcados[l.id]; }) ? ' checked' : '') + '></th>' : '') +
      atual.col.map(function (c, i) {
        var o = ordem && ordem.c === i ? ordem.dir : 0;
        return '<th' + (c[1] === 'n' ? ' class="n"' : '') + ' aria-sort="' + (o ? (o > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" data-c="' + i + '">' + esc(c[0]) + '<i aria-hidden="true">' + (o ? (o > 0 ? '↑' : '↓') : '↕') + '</i></button></th>';
      }).join('') + (us ? '<th class="n">Ações</th>' : '') + '</tr>';
    var corpo = vis.map(function (l) {
      return '<tr>' + (us ? '<td class="marca-l"><input type="checkbox" data-id="' + esc(l.id) + '" aria-label="Marcar ' + esc(l[1]) + '"' + (marcados[l.id] ? ' checked' : '') + '></td>' : '') +
        l.map(function (v, c) { var tipo = atual.col[c][1]; return '<td' + (tipo === 'n' ? ' class="n"' : '') + '>' + celula(v, tipo, l) + '</td>'; }).join('') +
        (us ? '<td class="n"><button class="mais" type="button" data-ficha="' + esc(l.id) + '" aria-label="Ver detalhes de ' + esc(l[1]) + '">•••</button></td>' : '') + '</tr>';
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

  function cards() {
    var k = [], us = D.usuarios, at = us.filter(ativo).length;
    if (vista === 'usuarios') k = [
      ['pessoas', 'azul', 'Total de usuários', us.length, us.filter(function (u) { return Date.now() - new Date(u.criado).getTime() < 30 * 864e5; }).length + ' novos em 30 dias'],
      ['pessoa', 'verde', 'Ativos', at, 'entraram nos últimos ' + ATIVO_DIAS + ' dias'],
      ['pessoa', 'cinza', 'Inativos', us.length - at, 'sem entrar há mais de ' + ATIVO_DIAS + ' dias'],
      ['escudo', 'roxa', 'Administradores', us.filter(function (u) { return u.admin; }).length, 'com acesso a esta área']];
    if (vista === 'geral') {
      var vis = D.visitas.filter(function (v) { return noPeriodo(v.criado_em); }), u = {};
      vis.forEach(function (v) { if (v.visitante) u[v.visitante] = 1; });
      k = [['pessoas', 'azul', 'Usuários', us.length, 'cadastrados'], ['olho', 'verde', 'Visitas', vis.length, 'no período'], ['pessoa', 'cinza', 'Visitantes únicos', Object.keys(u).length, 'no período'],
        ['lista', 'roxa', 'Contas concluídas', D.onboarding.filter(function (o) { return o.concluido_em; }).length, 'criação de conta']];
    }
    $('#cards').innerHTML = k.map(function (x) { return '<div class="card"><span class="bola ' + x[1] + '">' + ic(x[0]) + '</span><div><span>' + x[2] + '</span><b>' + x[3] + '</b><small>' + x[4] + '</small></div></div>'; }).join('');
  }
  function selects() {
    var sel = function (id, rot, ops, v) { return '<select data-f="' + id + '" aria-label="' + rot + '">' + ops.map(function (o) { return '<option value="' + o[0] + '"' + (String(v || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    $('#selects').innerHTML = vista === 'usuarios'
      ? sel('funcao', 'Função', [['', 'Todas as funções'], ['Administrador', 'Administrador'], ['Usuário', 'Usuário']], filtros.funcao) +
        sel('situacao', 'Situação', [['', 'Todas as situações'], ['Ativo', 'Ativo'], ['Inativo', 'Inativo']], filtros.situacao) +
        sel('plano', 'Plano', [['', 'Todos os planos'], ['Basic', 'Basic'], ['Pro', 'Pro'], ['Plus', 'Plus'], ['Business', 'Business'], ['-', 'Sem plano']], filtros.plano)
      : VISTAS[vista].periodo ? sel('periodo', 'Período', [['1', 'Hoje'], ['7', '7 dias'], ['30', '30 dias'], ['0', 'Tudo']], String(periodo)) : '';
  }
  function abre(v) {
    vista = v; busca = ''; ordem = null; pagina = 1; filtros = {}; marcados = {};
    $('#busca').value = ''; $('#busca').placeholder = v === 'usuarios' ? 'Buscar por nome ou e-mail' : 'Buscar nesta tabela';
    $('#titulo').textContent = VISTAS[v].tit; $('#sub').textContent = VISTAS[v].sub;
    $('#menu').innerHTML = Object.keys(VISTAS).map(function (id) { return '<button type="button" class="nav" data-v="' + id + '"' + (id === v ? ' aria-current="page"' : '') + '>' + ic(VISTAS[id].ic) + VISTAS[id].tit + '</button>'; }).join('');
    menuAberto(false); selects(); cards(); desenha();
  }
  function menuAberto(sim) { $('#lado').classList.toggle('aberto', sim); $('#abre').setAttribute('aria-expanded', String(sim)); }

  function ficha(id) {
    var u = D.usuarios.filter(function (x) { return x.id === id; })[0]; if (!u) return;
    var o = ob[id] || {}, d = o.dados || {}, p = d.plano || {}, h = d.hosted || {};
    var visitas = D.visitas.filter(function (v) { return (v.email || '').toLowerCase() === (u.email || '').toLowerCase(); }).length;
    var itens = [['E-mail', u.email], ['Função', u.admin ? 'Administrador' : 'Usuário'], ['Entrou com', u.provedor === 'google' ? 'Google' : 'E-mail e senha'], ['Cadastro', data(u.criado)], ['Último login', data(u.ultimo)],
      ['Criação de conta', o.concluido_em ? 'Concluída' : o.passo ? 'Parou no passo ' + o.passo : 'Não começou'], ['Marca', (d.marca || {}).nome],
      ['Plano', p.escolhido ? [PLANOS[p.escolhido], p.ciclo, ESTADOS[p.status]].filter(Boolean).join(' · ') : ''], ['Vale até', p.pagoAte && p.pagoAte.split('-').reverse().join('/')],
      ['Contas Hosted', !h.pulou && h.contas ? h.contas.length : 0], ['Visitas', visitas]];
    $('#ficha').innerHTML = '<div class="ficha-topo">' + avatar(u.email) + '<h2 id="ficha-t">' + esc(u.nome || u.email) + '</h2></div><dl>' + itens.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + (x[1] === '' || x[1] == null ? '—' : esc(x[1])) + '</dd>'; }).join('') +
      '</dl><div class="ficha-acoes"><button type="button" class="bt" data-copia="' + esc(u.email) + '">Copiar e-mail</button><button type="button" class="bt cheio" data-fecha>Fechar</button></div>';
    $('#ficha').showModal();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (e.target === $('#ficha')) return $('#ficha').close();
    if (!b) return;
    var x = b.dataset;
    if (x.v) abre(x.v);
    else if (x.c) { ordem = { c: +x.c, dir: ordem && ordem.c === +x.c ? -ordem.dir : 1 }; desenha(); $('#tabela [data-c="' + x.c + '"]').focus(); }
    else if (x.p) { pagina = +x.p; desenha(); }
    else if (x.ficha) ficha(x.ficha);
    else if ('fecha' in x) $('#ficha').close();
    else if (x.copia) navigator.clipboard.writeText(x.copia).then(function () { b.textContent = 'Copiado'; }, function () { b.textContent = 'Não deu para copiar'; });
    else if (b.id === 'abre') menuAberto(!$('#lado').classList.contains('aberto'));
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.f === 'periodo') { periodo = +t.value; pagina = 1; cards(); desenha(); }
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
  abre('usuarios');
})();

/* Perseu — área de admin. Os dados chegam em window.__ADMIN__ (gerado no servidor, só para admins). */
(function () {
  'use strict';
  var D = window.__ADMIN__ || { usuarios: [], onboarding: [], visitas: [], avisos: [] };
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var data = function (s) { return s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''; };
  var dia = function (s) { return s ? new Date(s).toLocaleDateString('pt-BR') : ''; };
  var host = function (u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u || ''; } };
  var PLANOS = { basic: 'Basic', pro: 'Pro', plus: 'Plus', ultra: 'Ultra', agency: 'Agency' };
  var ORIGENS = { instagram: 'Instagram', x: 'X (Twitter)', whatsapp: 'WhatsApp', amigo: 'Amigo indicou', outro: 'Outro' };
  var OBJ = { criar: 'Criar e postar', dms: 'DMs e comentários', ambos: 'Os dois' };

  var ob = {}; D.onboarding.forEach(function (o) { ob[o.user_id] = o; });
  var porEmail = {}; D.usuarios.forEach(function (u) { porEmail[(u.email || '').toLowerCase()] = u; });

  var periodo = 30, busca = '', vista = 'geral', ordem = null;
  function noPeriodo(s) { if (!periodo) return true; var t = new Date(s).getTime(), lim = periodo === 1 ? new Date().setHours(0, 0, 0, 0) : Date.now() - periodo * 864e5; return t >= lim; }

  // Agrupa visitas por uma chave: [chave, visitas, visitantes únicos]
  function agrupa(lista, f) {
    var m = {};
    lista.forEach(function (v) { var k = f(v) || '(direto)'; if (!m[k]) m[k] = { v: 0, u: {} }; m[k].v++; if (v.visitante) m[k].u[v.visitante] = 1; });
    return Object.keys(m).map(function (k) { return [k, m[k].v, Object.keys(m[k].u).length]; }).sort(function (a, b) { return b[1] - a[1]; });
  }

  // Cada vista: título, colunas [nome, tipo] e linhas (arrays de valores crus)
  var VISTAS = {
    geral: { tit: 'Visão geral', ic: 'grade' },
    usuarios: { tit: 'Usuários', ic: 'pessoas', n: function () { return D.usuarios.length; } },
    conta: { tit: 'Criação de conta', ic: 'lista', n: function () { return D.onboarding.length; } },
    pedidos: { tit: 'Planos e Hosted', ic: 'cartao' },
    visitas: { tit: 'Visitas', ic: 'olho', n: function () { return D.visitas.length; } },
    paginas: { tit: 'Páginas', ic: 'doc' },
    origens: { tit: 'Origens', ic: 'link' },
    locais: { tit: 'Países e cidades', ic: 'globo' },
    aparelhos: { tit: 'Aparelhos', ic: 'tela' },
    dias: { tit: 'Por dia', ic: 'cal' },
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
    tela: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8 20h8"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  };
  var ic = function (n) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + IC[n] + '</svg>'; };

  function tabela(vid) {
    var vis = D.visitas.filter(function (v) { return noPeriodo(v.criado_em); });
    if (vid === 'usuarios') return {
      col: [['E-mail'], ['Nome'], ['Entrou com'], ['Cadastro', 'd'], ['Último login', 'd'], ['Criação de conta'], ['Marca'], ['Plano'], ['Hosted', 'n'], ['Visitas', 'n']],
      lin: D.usuarios.map(function (u) {
        var o = ob[u.id] || {}, d = o.dados || {}, h = d.hosted || {};
        var nv = D.visitas.filter(function (v) { return (v.email || '').toLowerCase() === (u.email || '').toLowerCase(); }).length;
        return [u.email, u.nome, u.provedor, u.criado, u.ultimo, o.concluido_em ? 'Concluída' : (o.passo ? 'Passo ' + o.passo + ' de 10' : 'Não começou'),
          (d.marca && d.marca.nome) || '', d.plano && d.plano.escolhido ? PLANOS[d.plano.escolhido] + (d.plano.status === 'aguardando_pagamento' ? ' (a pagar)' : '') : '',
          !h.pulou && h.contas ? h.contas.length : 0, nv];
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
        if (p.escolhido) lin.push([u.email, 'Plano ' + PLANOS[p.escolhido], p.ciclo === 'anual' ? 'Anual' : 'Mensal', p.pagamento === 'pix' ? 'Pix' : p.pagamento ? 'Cartão' : '', p.status === 'aguardando_pagamento' ? 'Aguardando pagamento' : p.status || '', '', o.atualizado_em]);
        if (!h.pulou && h.contas && h.contas.length) lin.push([u.email, 'Hosted · ' + h.contas.length + ' contas', '', '', 'Aguardando criação', h.contas.map(function (c) { return (c.rede === 'tiktok' ? 'TikTok' : 'IG') + ' @' + c.handle; }).join(', '), o.atualizado_em]);
        (d.time || []).forEach(function (e) { lin.push([u.email, 'Convite de time', '', '', 'Convite pendente', e, o.atualizado_em]); });
      });
      return { col: [['E-mail'], ['Pedido'], ['Ciclo'], ['Pagamento'], ['Status'], ['Detalhes'], ['Atualizado', 'd']], lin: lin };
    }
    if (vid === 'visitas') return {
      col: [['Quando', 'd'], ['Página'], ['Origem'], ['Campanha'], ['Usuário'], ['País'], ['Região'], ['Cidade'], ['Aparelho'], ['Navegador'], ['Visitante']],
      lin: vis.map(function (v) { var u = v.utm || {}; return [v.criado_em, v.caminho, host(v.origem), [u.source, u.medium, u.campaign].filter(Boolean).join(' / '), v.email || '', v.pais || '', v.regiao || '', v.cidade || '', v.aparelho || '', v.navegador || '', (v.visitante || '').slice(0, 8)]; }),
    };
    if (vid === 'paginas') return { col: [['Página'], ['Visitas', 'n'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return v.caminho; }) };
    if (vid === 'origens') return { col: [['Origem'], ['Visitas', 'n'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return v.utm && v.utm.source ? 'utm: ' + v.utm.source : host(v.origem); }) };
    if (vid === 'locais') return { col: [['País · cidade'], ['Visitas', 'n'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return [v.pais, v.cidade].filter(Boolean).join(' · ') || '(sem local)'; }) };
    if (vid === 'aparelhos') return { col: [['Aparelho · navegador'], ['Visitas', 'n'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return (v.aparelho || '?') + ' · ' + (v.navegador || '?'); }) };
    if (vid === 'dias') return { col: [['Dia'], ['Visitas', 'n'], ['Visitantes', 'n']], lin: agrupa(vis, function (v) { return dia(v.criado_em); }).sort(function (a, b) { return b[0].split('/').reverse().join('') > a[0].split('/').reverse().join('') ? 1 : -1; }) };
    // geral: resumo
    var novos = D.usuarios.filter(function (u) { return noPeriodo(u.criado); }).length;
    var uniq = {}; vis.forEach(function (v) { if (v.visitante) uniq[v.visitante] = 1; });
    return { col: [['Indicador'], ['Valor', 'n']], lin: [
      ['Usuários cadastrados', D.usuarios.length], ['Novos usuários no período', novos],
      ['Criação de conta concluída', D.onboarding.filter(function (o) { return o.concluido_em; }).length],
      ['Criação de conta em andamento', D.onboarding.filter(function (o) { return !o.concluido_em; }).length],
      ['Planos reservados', D.onboarding.filter(function (o) { return o.dados && o.dados.plano && o.dados.plano.escolhido; }).length],
      ['Contas Hosted pedidas', D.onboarding.reduce(function (s, o) { var h = (o.dados || {}).hosted || {}; return s + (!h.pulou && h.contas ? h.contas.length : 0); }, 0)],
      ['Visitas no período', vis.length], ['Visitantes únicos no período', Object.keys(uniq).length],
      ['Visitas de usuários logados', vis.filter(function (v) { return v.email; }).length],
    ] };
  }

  var LETRAS = function (i) { var s = ''; i++; while (i) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; };
  var atual = null;

  function desenha() {
    var t = tabela(vista), q = busca.toLowerCase();
    var lin = t.lin.filter(function (l) { return !q || l.join(' ').toLowerCase().indexOf(q) >= 0; });
    if (ordem && ordem.v === vista) {
      var i = ordem.c, s = ordem.dir;
      lin = lin.slice().sort(function (a, b) { var x = a[i], y = b[i]; if (x === y) return 0; if (x == null || x === '') return 1; if (y == null || y === '') return -1; return (x > y ? 1 : -1) * s; });
    }
    atual = { col: t.col, lin: lin };
    var cab1 = '<tr><th class="canto"></th>' + t.col.map(function (c, i) { return '<th>' + LETRAS(i) + '</th>'; }).join('') + '</tr>';
    var cab2 = '<tr class="nomes"><th class="canto">1</th>' + t.col.map(function (c, i) { var m = ordem && ordem.v === vista && ordem.c === i ? (ordem.dir > 0 ? ' ▲' : ' ▼') : ''; return '<th data-c="' + i + '">' + esc(c[0]) + m + '</th>'; }).join('') + '</tr>';
    var corpo = lin.map(function (l, r) {
      return '<tr><td class="num">' + (r + 2) + '</td>' + l.map(function (v, c) {
        var tipo = t.col[c][1], txt = tipo === 'd' ? data(v) : v;
        var cls = (tipo === 'n' ? 'n' : '') + (txt === '' || txt == null ? ' vazio' : '');
        if (/^(Concluída|Sim)$/.test(txt)) txt = '<span class="tag ok">' + txt + '</span>';
        else if (/^(Aguardando|Passo|Convite)/.test(txt)) txt = '<span class="tag esp">' + esc(txt) + '</span>';
        else txt = esc(txt);
        return '<td class="' + cls + '" data-r="' + r + '" data-c="' + c + '">' + (txt === '' ? '—' : txt) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    $('#folha').innerHTML = '<table><thead>' + cab1 + cab2 + '</thead><tbody>' + (corpo || '') + '</tbody></table>' + (lin.length ? '' : '<p class="nada">Nada por aqui' + (q ? ' com essa busca' : ' ainda') + '.</p>');
    $('#info').textContent = lin.length + (lin.length === 1 ? ' linha' : ' linhas');
    $('#aba-tit').innerHTML = ic(VISTAS[vista].ic) + VISTAS[vista].tit;
    $('#ref').textContent = 'A1'; $('#val').textContent = '';
    kpis();
  }
  function kpis() {
    if (vista !== 'geral') { $('#kpis').innerHTML = ''; return; }
    var vis = D.visitas.filter(function (v) { return noPeriodo(v.criado_em); }), u = {};
    vis.forEach(function (v) { if (v.visitante) u[v.visitante] = 1; });
    var k = [['Usuários', D.usuarios.length, 'cadastrados'], ['Visitas', vis.length, 'no período'], ['Visitantes únicos', Object.keys(u).length, 'no período'], ['Contas concluídas', D.onboarding.filter(function (o) { return o.concluido_em; }).length, 'criação de conta']];
    $('#kpis').innerHTML = '<div class="kpis">' + k.map(function (x) { return '<div class="kpi"><span>' + x[0] + '</span><b>' + x[1] + '</b><small>' + x[2] + '</small></div>'; }).join('') + '</div>';
  }
  function menu() {
    $('#menu').innerHTML = Object.keys(VISTAS).map(function (id) {
      var v = VISTAS[id];
      return '<button class="nav' + (id === vista ? ' on' : '') + '" data-v="' + id + '">' + ic(v.ic) + '<span>' + v.tit + '</span>' + (v.n ? '<span class="n">' + v.n() + '</span>' : '') + '</button>';
    }).join('');
    var rec = D.usuarios.slice().sort(function (a, b) { return a.criado < b.criado ? 1 : -1; }).slice(0, 12);
    $('#recentes').innerHTML = rec.map(function (u) { return '<button class="recente" data-email="' + esc(u.email) + '">' + esc(u.email) + '<small>' + dia(u.criado) + '</small></button>'; }).join('') || '<p class="recente">Ninguém ainda.</p>';
  }

  document.addEventListener('click', function (e) {
    var n = e.target.closest('.nav'); if (n) { vista = n.dataset.v; busca = ''; $('#busca').value = ''; menu(); desenha(); return; }
    var r = e.target.closest('.recente[data-email]'); if (r) { vista = 'usuarios'; busca = r.dataset.email; $('#busca').value = busca; menu(); desenha(); return; }
    var th = e.target.closest('thead tr.nomes th[data-c]');
    if (th) { var c = +th.dataset.c; ordem = ordem && ordem.v === vista && ordem.c === c ? { v: vista, c: c, dir: -ordem.dir } : { v: vista, c: c, dir: 1 }; desenha(); return; }
    var td = e.target.closest('td[data-c]');
    if (td) {
      document.querySelectorAll('td.sel').forEach(function (x) { x.classList.remove('sel'); });
      td.classList.add('sel');
      var v = atual.lin[+td.dataset.r][+td.dataset.c], tipo = atual.col[+td.dataset.c][1];
      $('#ref').textContent = LETRAS(+td.dataset.c) + (+td.dataset.r + 2);
      $('#val').textContent = tipo === 'd' ? data(v) : (v == null ? '' : v);
    }
  });
  $('#busca').addEventListener('input', function () { busca = this.value.trim(); desenha(); });
  $('#periodo').addEventListener('change', function () { periodo = +this.value; menu(); desenha(); });
  $('#bt-tema').onclick = function () { var H = document.documentElement; if (H.dataset.tema === 'claro') { delete H.dataset.tema; localStorage.setItem('perseu:tema', 'escuro'); } else { H.dataset.tema = 'claro'; localStorage.setItem('perseu:tema', 'claro'); } };
  $('#bt-csv').onclick = function () {
    var linhas = [atual.col.map(function (c) { return c[0]; })].concat(atual.lin.map(function (l) { return l.map(function (v, i) { return atual.col[i][1] === 'd' ? data(v) : v; }); }));
    var csv = linhas.map(function (l) { return l.map(function (v) { v = v == null ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'perseu-' + vista + '-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  };
  $('#avisos').textContent = (D.avisos || []).join(' ');
  menu(); desenha();
})();

/* Perseu admin — o período escolhido, as métricas ao longo do tempo e os gráficos de "Hoje" e do resumo. */
// A: { D, assinaturas, emDia, mensal, num, dinheiro, dataBr, soLeitor, ic, mudou }
window.AdminGraficos = function (A) {
  'use strict';
  var L = window.AdminLinhas, D = A.D, $ = function (s) { return document.querySelector(s); };
  var GUARDA = 'perseu-admin-graficos', PADRAO = ['vendas', 'liquido', 'contas', 'visitas', 'mensagens', 'publicacoes'];
  var ms = function (t) { return new Date(t || NaN).getTime(); };
  var itens = function (lista, quando, valor) { return (lista || []).map(function (x) { return { t: ms(quando(x)), v: valor ? valor(x) : 1 }; }).filter(function (x) { return !isNaN(x.t); }); };

  var vendas = itens(A.assinaturas, function (a) { return a.pago_em; }, function (a) { return Number(a.valor); });
  var devolvidos = itens((D.reembolsos || []).filter(function (r) { return r.estado === 'reembolsado'; }), function (r) { return r.reembolsado_em; }, function (r) { return -Number(r.valor); });
  var criado = function (x) { return x.criado_em; };
  // vai: a página com os detalhes. sem: a tabela que falta para ter o dado.
  var METRICAS = {
    vendas: { nome: 'Vendas novas', rs: true, itens: vendas, vai: 'receita', sem: !D.assinaturas && 'assinaturas', ajuda: 'O valor dos planos no dia do primeiro pagamento. Renovações e descontos de troca de plano não entram.' },
    liquido: { nome: 'Vendas líquidas', rs: true, itens: vendas.concat(devolvidos), vai: 'reembolsos', sem: !D.assinaturas ? 'assinaturas' : !D.reembolsos && 'reembolsos', ajuda: 'As vendas novas menos o que foi devolvido, no dia da devolução.' },
    contas: { nome: 'Novas contas', itens: itens(D.usuarios, function (u) { return u.criado; }), vai: 'usuarios' },
    visitas: { nome: 'Visitas', itens: itens(D.visitas, criado), vai: 'visitas', ajuda: 'Páginas abertas no site e no painel.' },
    mensagens: { nome: 'Mensagens da IA', itens: itens(D.uso, criado), vai: 'uso', sem: !D.uso && 'uso-ia', ajuda: 'Respostas da IA no chat.' },
    publicacoes: { nome: 'Publicações no TikTok', itens: itens(D.publicacoes.filter(function (p) { return p.estado === 'publicado'; }), criado), vai: 'videos', ajuda: 'Uma por conta em que o vídeo saiu.' },
    tiktok: { nome: 'Contas do TikTok', itens: itens(D.contas, function (c) { return c.conectado_em; }), vai: 'usuarios', ajuda: 'Contas conectadas no dia. As que foram desconectadas não entram.' },
  };
  var valor = function (m, v) { return m.rs ? A.dinheiro(v) : A.num(v); };

  function lembrados() {
    try { var l = JSON.parse(localStorage.getItem(GUARDA)).filter(function (id) { return METRICAS[id]; }); return l.length ? l : PADRAO; } catch (e) { return PADRAO; }
  }
  var escolhidos = lembrados(), periodo = '30', de = '', ate = '', compara = 'antes', grao = '';
  var metricaHoje = D.cobranca ? 'vendas' : 'visitas', diaComparado = 1;

  /* ---------- Período ---------- */
  var PERIODOS = [['hoje', 'Hoje'], ['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['mes', 'Este mês'], ['ano', 'Este ano'], ['tudo', 'Tudo']];
  function primeiro() {
    var t = Date.now();
    Object.keys(METRICAS).forEach(function (id) { METRICAS[id].itens.forEach(function (x) { if (x.t < t) t = x.t; }); });
    return t;
  }
  function intervalo() {
    var agora = new Date(), hoje = L.zero(agora), ini = hoje, fim = agora;
    if (periodo === '7' || periodo === '30') ini = L.maisDias(hoje, 1 - periodo);
    else if (periodo === 'mes') ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    else if (periodo === 'ano') ini = new Date(hoje.getFullYear(), 0, 1);
    else if (periodo === 'tudo') ini = L.zero(primeiro());
    else if (periodo === 'outro') { ini = new Date(de + 'T00:00'); fim = new Date(Math.min(agora, L.maisDias(ate + 'T00:00', 1))); }
    return { ini: ini, fim: fim, dias: Math.round((L.zero(fim - 1) - ini) / 864e5) + 1, aberto: +fim === +agora };
  }
  // Os itens com criado_em dentro do período
  function doPeriodo(lista) { var i = intervalo(); return lista.filter(function (x) { var t = ms(x.criado_em); return t >= i.ini && t < i.fim; }); }
  // "3 – 9 de dez." ou "3 de dez.": fim não entra no intervalo
  function datas(ini, fim, comAno) {
    var f = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: comAno ? 'numeric' : undefined }), ult = new Date(fim - 1);
    return ini.toDateString() === ult.toDateString() ? f.format(ini) : f.formatRange(ini, ult);
  }
  function hora(t) { return new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function campoDia(t) { var d = new Date(t); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  function graos(i) { return i.dias === 1 ? [['hora', 'Por hora']] : [['dia', 'Por dia']].concat(i.dias > 7 ? [['semana', 'Por semana']] : [], i.dias > 31 ? [['mes', 'Por mês']] : []); }
  function graoDe(i) {
    var gs = graos(i).map(function (g) { return g[0]; });
    return gs.indexOf(grao) > -1 ? grao : i.dias === 1 ? 'hora' : i.dias <= 45 ? 'dia' : i.dias <= 200 ? 'semana' : 'mes';
  }
  var comparado = function () { return periodo === 'tudo' ? 'nada' : compara; };

  function select(id, rot, ops, v) {
    return '<select data-filtro="' + id + '" aria-label="' + rot + '">' + ops.map(function (o) { return '<option value="' + o[0] + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
  }
  function barra(comEdicao) {
    var i = intervalo(), hoje = campoDia(new Date()), ops = PERIODOS.concat(periodo === 'outro' ? [['outro', 'Outras datas']] : []);
    return '<div class="barra"><div class="junto">' + select('periodo', 'Período', ops, periodo) +
      '<div class="solta"><button type="button" class="bt" data-menu="m-datas" aria-label="Escolher as datas: ' + datas(i.ini, i.fim) + '" aria-expanded="false" aria-controls="m-datas">' + A.ic('cal') + datas(i.ini, i.fim) + '</button>' +
      '<form class="menu solto" id="m-datas" hidden><label>De<input type="date" name="de" required max="' + hoje + '" value="' + campoDia(i.ini) + '"></label><label>Até<input type="date" name="ate" required max="' + hoje + '" value="' + campoDia(i.fim - 1) + '"></label><p class="erro" role="alert"></p><button class="bt cheio">Aplicar</button></form></div></div>' +
      (periodo === 'tudo' ? '' : '<span>comparado com</span>' + select('compara', 'Comparar com', [['antes', 'Período anterior'], ['ano', 'Ano anterior'], ['nada', 'Nada']], compara)) +
      '<div class="fim">' + select('grao', 'Agrupar', graos(i), graoDe(i)) +
      (comEdicao ? '<div class="solta"><button type="button" class="bt" data-menu="m-graficos" aria-expanded="false" aria-controls="m-graficos">' + A.ic('engrenagem') + 'Editar gráficos</button><fieldset class="menu dir solto" id="m-graficos" hidden><legend class="so-leitor">Gráficos que aparecem</legend>' +
        Object.keys(METRICAS).map(function (id) { return '<label><input type="checkbox" data-grafico="' + id + '"' + (escolhidos.indexOf(id) > -1 ? ' checked' : '') + '>' + METRICAS[id].nome + '</label>'; }).join('') + '</fieldset></div>' : '') + '</div></div>';
  }

  /* ---------- Gráficos do período ---------- */
  function serie(m) {
    var i = intervalo(), ls = L.limites(i.ini, i.fim, graoDe(i)), modo = comparado(), lb = modo === 'nada' ? null : L.desloca(ls, modo, i.dias);
    var a = L.somas(m.itens, ls), b = lb && L.somas(m.itens, lb);
    return { i: i, ls: ls, lb: lb, a: a, b: b, ta: L.total(a), tb: b && L.total(b) };
  }
  function selo(a, b) {
    if (!(b > 0) || a === b) return '';
    var p = (a - b) / b * 100;
    return '<span class="selo ' + (p > 0 ? 'sobe' : 'desce') + '">' + (p > 0 ? '+' : '−') + Math.abs(p).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%' + A.soLeitor(' em relação ao período comparado') + '</span>';
  }
  function info(m) { return m.ajuda ? '<button type="button" class="info" aria-label="' + m.ajuda + '" data-ajuda="' + m.ajuda + '">' + A.ic('info') + '</button>' : ''; }
  function semTabela(m) { return '<p class="vazio">Sem dados: falta criar a tabela no Supabase (supabase/' + m.sem + '.sql).</p>'; }
  function cartao(id) {
    var m = METRICAS[id], cab = '<header><h3>' + '<button type="button" data-v="' + m.vai + '">' + m.nome + '</button></h3>';
    if (m.sem) return '<section class="celula">' + cab + '</header>' + semTabela(m) + '</section>';
    var s = serie(m), um = s.a.length === 1;
    var pontas = s.i.dias === 1 ? [hora(s.i.ini), hora(s.i.fim)] : [datas(s.ls[0], s.ls[1]), um ? '' : datas(s.ls[s.ls.length - 2], s.i.fim)];
    return '<section class="celula">' + cab + info(m) + selo(s.ta, s.tb) + '</header><p class="valores"><strong>' + valor(m, s.ta) + '</strong>' +
      (s.b ? '<span>' + A.soLeitor('Antes: ') + valor(m, s.tb) + '</span>' : '') + '</p><div class="graf" data-metrica="' + id + '" tabindex="0" role="group" aria-label="Gráfico de ' + m.nome + '. Use as setas para ver cada ponto."></div><p class="pontas"><span>' + pontas[0] + '</span><span>' + pontas[1] + '</span></p></section>';
  }
  function desenhaCartao(el) {
    var m = METRICAS[el.dataset.metrica], s = serie(m), n = s.a.length, porHora = graoDe(s.i) === 'hora';
    var rot = function (ls, k) { return porHora ? datas(ls[k], ls[k + 1]) + ', ' + hora(ls[k]) : datas(ls[k], ls[k + 1]); };
    L.desenha(el, {
      fmt: function (v) { return valor(m, v); }, parcial: s.i.aberto,
      passos: s.a.map(function (v, k) { return { x: n > 1 ? k / (n - 1) : 1, a: v, b: s.b && s.b[k], dicaA: rot(s.ls, k), dicaB: s.lb ? rot(s.lb, k) : '' }; }),
    });
  }
  // ids: os gráficos a mostrar; sem ids, os que a pessoa escolheu
  function cartoes(el, ids) {
    ids = ids || Object.keys(METRICAS).filter(function (id) { return escolhidos.indexOf(id) > -1; });
    el.innerHTML = ids.map(cartao).join('');
    el.querySelectorAll('.graf').forEach(desenhaCartao);
  }

  /* ---------- Hoje ---------- */
  function hoje(el) {
    var m = METRICAS[metricaHoje], agora = new Date(), ini = L.zero(agora), outro = L.maisDias(ini, -diaComparado), passou = agora - ini;
    var ate = function (dia, t) { return L.total(m.itens.filter(function (x) { return x.t >= dia && x.t < +dia + t; }).map(function (x) { return x.v; })); };
    var nomes = Object.keys(METRICAS).map(function (id) { return [id, METRICAS[id].nome]; }), dias = [];
    for (var d = 1; d <= 30; d++) dias.push([d, L.maisDias(ini, -d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })]);
    var x = passou / 864e5, passos = [];
    for (var h = 0; h <= 24; h++) passos.push({ t: h * 36e5, rot: h === 24 ? '23:59' : ('0' + h).slice(-2) + ':00' });
    passos.push({ t: passou, rot: hora(agora) });
    passos.sort(function (p, q) { return p.t - q.t; });

    var cobrar = A.emDia.filter(function (a) { return a.pago_ate <= campoDia(L.maisDias(ini, 30)); }).sort(function (a, b) { return a.pago_ate < b.pago_ate ? -1 : 1; });
    var desligada = D.cobranca ? '' : 'A cobrança está desligada.', falta = !D.assinaturas && 'Falta criar a tabela de assinaturas no Supabase.';
    var bloco = function (tit, v, sub) { return '<section class="bloco-hoje"><h2>' + tit + '</h2><button type="button" class="link" data-v="receita" aria-label="Ver ' + tit + '">Ver</button><strong>' + (falta ? '—' : A.dinheiro(v)) + '</strong><p>' + (falta || desligada || sub) + '</p></section>'; };
    el.innerHTML = '<div class="hoje"><section class="dia" aria-label="O dia de hoje"><div class="dia-topo"><div>' + select('metrica', 'O que mostrar', nomes, metricaHoje) + '<strong>' + (m.sem ? '—' : valor(m, ate(ini, passou))) + '</strong><small>' + hora(agora) + '</small></div>' +
      '<div>' + select('dia', 'Comparar com o dia', dias, diaComparado) + '<span>' + (m.sem ? '—' : valor(m, ate(outro, 864e5))) + '</span><small>no dia todo</small></div></div>' +
      (m.sem ? semTabela(m) : '<div class="graf" tabindex="0" role="group" aria-label="Gráfico de ' + m.nome + ' hoje, hora a hora. Use as setas para ver cada ponto."></div><p class="pontas">' +
        '<span' + (x < 0.2 ? ' class="some"' : '') + '>00:00</span><b style="left:' + Math.min(90, Math.max(10, x * 100)) + '%">Agora, ' + hora(agora) + '</b><span' + (x > 0.8 ? ' class="some"' : '') + '>23:59</span></p>') + '</section>' +
      '<div class="lado">' + bloco('Entra por mês', A.mensal, 'De ' + A.emDia.length + (A.emDia.length === 1 ? ' assinatura em dia.' : ' assinaturas em dia.') + ' O plano anual conta como 1/12.') +
        bloco('Próximas cobranças', cobrar.reduce(function (s, a) { return s + a.cobra; }, 0), cobrar.length ? 'Nos próximos 30 dias. A primeira é em ' + A.dataBr(cobrar[0].pago_ate) + '.' : 'Nenhuma nos próximos 30 dias.') + '</div></div>';
    if (!m.sem) L.desenha(el.querySelector('.graf'), {
      grade: 24, fmt: function (v) { return valor(m, v); },
      passos: passos.map(function (p) { return { x: p.t / 864e5, a: p.t <= passou ? ate(ini, p.t) : null, b: ate(outro, p.t), dicaA: 'hoje, ' + p.rot, dicaB: datas(outro, +outro + 1) + ', ' + p.rot }; }),
    });
  }

  document.addEventListener('change', function (e) {
    var t = e.target, f = t.dataset.filtro;
    if (t.dataset.grafico) {
      var id = t.dataset.grafico;
      escolhidos = t.checked ? escolhidos.concat(id) : escolhidos.filter(function (x) { return x !== id; });
      if (!escolhidos.length) { escolhidos = [id]; t.checked = true; } // sobra pelo menos um
      try { localStorage.setItem(GUARDA, JSON.stringify(escolhidos)); } catch (x) { /* sem guardar, vale só nesta visita */ }
      return cartoes($('#cartoes'));
    }
    if (!f) return;
    if (f === 'metrica') metricaHoje = t.value;
    else if (f === 'dia') diaComparado = +t.value;
    else if (f === 'periodo') periodo = t.value;
    else if (f === 'compara') compara = t.value;
    else grao = t.value;
    if (f === 'metrica' || f === 'dia') hoje($('#hoje')); else A.mudou();
    $('[data-filtro="' + f + '"]').focus();
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'm-datas') return;
    e.preventDefault();
    var c = e.target.elements;
    if (c.de.value > c.ate.value) { e.target.querySelector('.erro').textContent = 'A primeira data precisa vir antes.'; return; }
    periodo = 'outro'; de = c.de.value; ate = c.ate.value;
    A.mudou(); $('[data-menu="m-datas"]').focus();
  });

  // Os totais do período, para o CSV
  function resumo() {
    var i = intervalo();
    return [['Período', datas(i.ini, i.fim, true)]].concat(Object.keys(METRICAS).filter(function (id) { return !METRICAS[id].sem; }).map(function (id) { var m = METRICAS[id]; return [m.nome + ' no período', valor(m, serie(m).ta)]; }));
  }
  return { doPeriodo: doPeriodo, barra: barra, cartoes: cartoes, hoje: hoje, resumo: resumo };
};

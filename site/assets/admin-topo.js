/* Perseu admin — barra de cima: menu das páginas, menus que abrem, busca geral e ocultar valores. */
// A: { vistas, usuarios, exportar, pendentes, esc, ic, soLeitor, abre, ficha, exporta, oculto, ocultar }
window.AdminTopo = function (A) {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, vista = '';
  // Quantas páginas cabem no menu; as outras ficam em "Mais"
  var LARGURAS = [[matchMedia('(max-width:480px)'), 2], [matchMedia('(max-width:800px)'), 4]], CABEM = 6;

  function aviso(n) { return n ? '<span class="conta">' + n + A.soLeitor(' para resolver') + '</span>' : ''; }
  function menu() {
    var ids = Object.keys(A.vistas), cabe = (LARGURAS.filter(function (l) { return l[0].matches; })[0] || [0, CABEM])[1], resto = ids.slice(cabe), noResto = resto.indexOf(vista) > -1;
    var item = function (id) { return '<button type="button" data-v="' + id + '"' + (id === vista ? ' aria-current="page"' : '') + '>' + A.vistas[id].menu + aviso(A.pendentes(id)) + '</button>'; };
    $('#menu').innerHTML = ids.slice(0, cabe).map(item).join('') + '<div class="solta"><button type="button" data-menu="m-mais" aria-expanded="false" aria-controls="m-mais"' + (noResto ? ' aria-current="true"' : '') + '>' + (noResto ? A.vistas[vista].menu : 'Mais') + A.ic('baixo') + '</button><div class="menu" id="m-mais" hidden>' + resto.map(item).join('') + '</div></div>';
  }
  LARGURAS.forEach(function (l) { l[0].addEventListener('change', menu); });

  function fecha(menos) {
    document.querySelectorAll('[data-menu][aria-expanded=true]').forEach(function (b) { if (b !== menos) { b.setAttribute('aria-expanded', 'false'); $('#' + b.dataset.menu).hidden = true; } });
  }

  /* ---------- Busca geral ---------- */
  var campo = $('#procura'), lista = $('#achados'), marcado = -1;
  function opcoes() { return lista.querySelectorAll('[role=option]'); }
  function fechaBusca() { lista.hidden = true; campo.setAttribute('aria-expanded', 'false'); campo.removeAttribute('aria-activedescendant'); marcado = -1; }
  function procura() {
    var q = campo.value.trim().toLowerCase();
    if (!q) return fechaBusca();
    var tem = function (s) { return (s || '').toLowerCase().indexOf(q) > -1; };
    var us = A.usuarios.filter(function (u) { return tem(u.nome) || tem(u.email); }).slice(0, 6).map(function (u) { return 'data-ficha="' + A.esc(u.id) + '"><b>' + A.esc(u.nome || u.email) + '</b><small>' + A.esc(u.email) + '</small>'; });
    var ps = Object.keys(A.vistas).filter(function (id) { return tem(A.vistas[id].menu) || tem(A.vistas[id].tit); }).map(function (id) { return 'data-v="' + id + '"><b>' + A.vistas[id].menu + '</b><small>Página do admin</small>'; });
    lista.innerHTML = us.concat(ps).map(function (x, i) { return '<li role="option" id="achado-' + i + '" aria-selected="false" ' + x + '</li>'; }).join('') || '<li class="vazio">Nada encontrado.</li>';
    lista.hidden = false; campo.setAttribute('aria-expanded', 'true'); marca(-1);
  }
  function marca(i) {
    var os = opcoes(); marcado = i;
    os.forEach(function (o, k) { o.setAttribute('aria-selected', String(k === i)); });
    if (os[i]) { campo.setAttribute('aria-activedescendant', os[i].id); os[i].scrollIntoView({ block: 'nearest' }); } else campo.removeAttribute('aria-activedescendant');
  }
  function escolhe(o) {
    campo.value = ''; fechaBusca();
    if (o.dataset.ficha) A.ficha(o.dataset.ficha); else { A.abre(o.dataset.v); $('#titulo').focus(); }
  }
  campo.addEventListener('input', procura);
  campo.addEventListener('focus', procura);
  campo.addEventListener('blur', fechaBusca);
  campo.addEventListener('keydown', function (e) {
    var n = opcoes().length;
    if (e.key === 'Escape') fechaBusca();
    else if (n && !lista.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); marca(e.key === 'ArrowDown' ? (marcado + 1) % n : (marcado < 1 ? n : marcado) - 1); }
    else if (n && !lista.hidden && e.key === 'Enter') { e.preventDefault(); escolhe(opcoes()[Math.max(0, marcado)]); }
  });
  // O campo só perde o foco depois do clique: assim a lista não some antes
  lista.addEventListener('mousedown', function (e) { e.preventDefault(); });
  lista.addEventListener('click', function (e) { var o = e.target.closest('[role=option]'); if (o) escolhe(o); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-menu]');
    if (b) {
      var abrir = b.getAttribute('aria-expanded') !== 'true';
      fecha(b); b.setAttribute('aria-expanded', String(abrir)); $('#' + b.dataset.menu).hidden = !abrir;
      return;
    }
    var x = e.target.closest('[data-exporta]');
    if (x) A.exporta(x.dataset.exporta);
    // Os menus .solto têm campos: um clique dentro não fecha
    if (!e.target.closest('.menu.solto')) fecha();
  });
  document.addEventListener('keydown', function (e) {
    var b = e.key === 'Escape' && $('[data-menu][aria-expanded=true]');
    if (b) { fecha(); b.focus(); }
  });
  document.addEventListener('focusin', function (e) { var s = e.target.closest('.solta'); fecha(s && s.querySelector('[data-menu]')); });

  $('#ocultar').setAttribute('aria-checked', String(A.oculto));
  $('#ocultar').addEventListener('click', function () {
    var sim = this.getAttribute('aria-checked') !== 'true';
    this.setAttribute('aria-checked', String(sim)); A.ocultar(sim);
  });
  document.querySelectorAll('[data-ic]').forEach(function (i) { i.outerHTML = A.ic(i.dataset.ic); });
  $('#m-exportar').innerHTML = Object.keys(A.exportar).map(function (id) { return '<button type="button" data-exporta="' + id + '">' + A.exportar[id] + '</button>'; }).join('');
  var n = A.pendentes('atencao');
  $('#sino').setAttribute('aria-label', 'Atenção: ' + (n ? n + ' para resolver' : 'nada para resolver'));
  if (n) $('#sino').insertAdjacentHTML('beforeend', '<span class="conta" aria-hidden="true">' + (n > 99 ? '99+' : n) + '</span>');

  return { mostra: function (v) { vista = v; menu(); } };
};

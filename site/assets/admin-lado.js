/* Perseu admin — barra lateral: páginas em grupos, subpáginas que abrem e, em telas estreitas, a gaveta. */
// A: { vistas, pendentes, ic, soLeitor }
window.AdminLado = function (A) {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, vista = '', aba = '', abertos = {};
  // Ícones cheios, com os recortes em evenodd
  var CHEIOS = {
    geral: 'M12 2.6 3.4 9.3v9.4a2.6 2.6 0 0 0 2.6 2.6h12a2.6 2.6 0 0 0 2.6-2.6V9.3zM12 11.4a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6z',
    atencao: 'M10.2 3.7 2.4 17.3a2.1 2.1 0 0 0 1.8 3.1h15.6a2.1 2.1 0 0 0 1.8-3.1L13.8 3.7a2.1 2.1 0 0 0-3.6 0zM11 9h2v5h-2zM11 15.7h2v2h-2z',
    usuarios: 'M9 3.5a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM1.8 20.2a7.2 7.2 0 0 1 14.4 0zM15.2 3.6a4 4 0 0 1 0 7.8 6 6 0 0 0 0-7.8zM17 13.6a7.2 7.2 0 0 1 5.2 6.6h-4a9.2 9.2 0 0 0-2.7-6.3z',
    videos: 'M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM9.8 7.8v8.4l6.6-4.2z',
    receita: 'M4.6 4.5h14.8A2.6 2.6 0 0 1 22 7.1v1.6H2V7.1a2.6 2.6 0 0 1 2.6-2.6zM2 11h20v5.9a2.6 2.6 0 0 1-2.6 2.6H4.6A2.6 2.6 0 0 1 2 16.9zM5 14.6v2h4.5v-2z',
    reembolsos: 'M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM10.3 6.6 6 10.7l4.3 4.1v-3.1h2.9a1.7 1.7 0 0 1 0 3.4H12v2h1.2a3.7 3.7 0 0 0 0-7.4h-2.9z',
    visitas: 'M5.6 3h12.8A2.6 2.6 0 0 1 21 5.6v12.8a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 18.4V5.6A2.6 2.6 0 0 1 5.6 3zM7 11v6h2v-6zM11 7v10h2V7zM15 13v4h2v-4z',
    uso: 'M9.5 5c1 5 2.5 6.5 7.5 7.5-5 1-6.5 2.5-7.5 7.5-1-5-2.5-6.5-7.5-7.5 5-1 6.5-2.5 7.5-7.5zM18 2.5c.5 2.5 1.2 3.2 3.7 3.7-2.5.5-3.2 1.2-3.7 3.7-.5-2.5-1.2-3.2-3.7-3.7 2.5-.5 3.2-1.2 3.7-3.7z',
    painel: 'M5 3h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM15 3h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM5 13h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2zM15 13h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z',
    ajuda: 'M5 3.5h14A2.5 2.5 0 0 1 21.5 6v9a2.5 2.5 0 0 1-2.5 2.5h-6L8 21.5v-4H5A2.5 2.5 0 0 1 2.5 15V6A2.5 2.5 0 0 1 5 3.5zM7 9.5v2h2v-2zM11 9.5v2h2v-2zM15 9.5v2h2v-2z',
  };
  var GRUPOS = [['geral', 'atencao', 'usuarios', 'videos'], ['receita', 'reembolsos', 'visitas', 'uso']];
  var LINKS = [['painel', '/painel', 'Painel do Perseu'], ['ajuda', '/ajuda', 'Ajuda']];

  function cheio(n) { return '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="' + CHEIOS[n] + '"/></svg>'; }
  function item(id) {
    var v = A.vistas[id], n = A.pendentes(id), aqui = id === vista;
    var linha = '<button type="button" class="item" data-v="' + id + '"' + (aqui ? ' aria-current="page"' : '') + '>' + cheio(id) + '<span>' + v.menu + '</span>' + (n ? '<span class="conta">' + n + A.soLeitor(' para resolver') + '</span>' : '') + '</button>';
    if (!v.abas) return '<li>' + linha + '</li>';
    return '<li class="com-sub">' + linha + '<button type="button" class="seta" data-abre="' + id + '" aria-expanded="' + !!abertos[id] + '" aria-controls="sub-' + id + '" aria-label="Subpáginas de ' + v.menu + '">' + A.ic('baixo') + '</button><ul id="sub-' + id + '"' + (abertos[id] ? '' : ' hidden') + '>' +
      Object.keys(v.abas).map(function (a) { return '<li><button type="button" data-v="' + id + '" data-aba="' + a + '"' + (aqui && a === aba ? ' aria-current="true"' : '') + '>' + v.abas[a] + '</button></li>'; }).join('') + '</ul></li>';
  }
  function desenha() {
    $('#menu').innerHTML = GRUPOS.map(function (g) { return '<ul>' + g.map(item).join('') + '</ul>'; }).join('') +
      '<ul>' + LINKS.map(function (l) { return '<li><a class="item" href="' + l[1] + '">' + cheio(l[0]) + '<span>' + l[2] + '</span></a></li>'; }).join('') + '</ul>';
  }

  /* ---------- Gaveta ---------- */
  var botao = $('#abre-lado'), estreita = matchMedia('(max-width:1000px)');
  function gaveta(sim) {
    document.documentElement.classList.toggle('com-gaveta', sim);
    botao.setAttribute('aria-expanded', String(sim));
    $('main').inert = sim;
  }
  function aberta() { return botao.getAttribute('aria-expanded') === 'true'; }
  botao.addEventListener('click', function () { gaveta(!aberta()); if (aberta()) $('#menu [aria-current=page]').focus(); });
  $('#fundo-lado').addEventListener('click', function () { gaveta(false); });
  estreita.addEventListener('change', function () { gaveta(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberta()) { gaveta(false); botao.focus(); } });
  $('#menu').addEventListener('click', function (e) {
    var b = e.target.closest('[data-abre]');
    if (!b) return;
    var id = b.dataset.abre; abertos[id] = !abertos[id];
    b.setAttribute('aria-expanded', String(abertos[id])); $('#sub-' + id).hidden = !abertos[id];
  });

  return { mostra: function (v, a) { if (v !== vista) abertos[v] = true; vista = v; aba = a; desenha(); gaveta(false); } };
};

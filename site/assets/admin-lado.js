/* Perseu admin — barra lateral: páginas em grupos, subpáginas que abrem e, em telas estreitas, a gaveta. */
// A: { vistas, pendentes, ic, soLeitor }
window.AdminLado = function (A) {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, vista = '', aba = '', abertos = {};
  // Ícones cheios numa grade de 18: os recortes são evenodd; MACIO arredonda as pontas
  var MACIO = ' stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="';
  var CHEIOS = {
    geral: '<path d="M7.8 2.2a1.9 1.9 0 0 1 2.4 0l5 4A2.1 2.1 0 0 1 16 7.85V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7.85A2.1 2.1 0 0 1 2.8 6.2zM9 8.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8zM9 9.85a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3z"/>',
    atencao: '<path d="M7.4 2.9a1.85 1.85 0 0 1 3.2 0l5.65 9.9a1.85 1.85 0 0 1-1.6 2.8H3.35a1.85 1.85 0 0 1-1.6-2.8zM9 6a.7.7 0 0 0-.7.7v3.1a.7.7 0 0 0 1.4 0V6.7A.7.7 0 0 0 9 6zM9 11.6a.85.85 0 1 0 0 1.7.85.85 0 0 0 0-1.7z"/>',
    usuarios: '<circle cx="7.1" cy="5.5" r="3.05"/><path d="M9.78 2.67a3.05 3.05 0 1 1 0 5.66 3.9 3.9 0 0 0 0-5.66z"/><path d="M2 15.4a.5.5 0 0 1-.5-.55c.25-3 2.45-5 5.5-5s5.25 2 5.5 5a.5.5 0 0 1-.5.55zM11.7 9.95c2.75.25 4.6 2.15 4.8 4.9a.5.5 0 0 1-.5.55h-2.35c.1-2.2-.6-4.1-1.95-5.45z"/>',
    videos: '<path fill="none"' + MACIO + '1.35" d="M15.6 9.2A6.6 6.6 0 1 1 13.3 4"/><path' + MACIO + '.8" d="M14.9 2.3v3.3l-3.3-.3z"/><path' + MACIO + '1.2" d="M7.6 6.9v4.2L11.1 9z"/>',
    receita: '<path fill="none"' + MACIO + '1.3" d="M6.2 6V4.3a1.3 1.3 0 0 1 1.3-1.3h3a1.3 1.3 0 0 1 1.3 1.3V6"/><path d="M3.9 5.5h10.2a2.4 2.4 0 0 1 2.4 2.4v5.7a2.4 2.4 0 0 1-2.4 2.4H3.9a2.4 2.4 0 0 1-2.4-2.4V7.9a2.4 2.4 0 0 1 2.4-2.4zM4.7 7.9l-.4 1.05q2.05.85 4.1 1v1.15h1.2V9.95q2.05-.15 4.1-1L13.3 7.9Q9 9.55 4.7 7.9z"/>',
    reembolsos: '<path' + MACIO + '.6" d="M4.7 2.1h8.6a1.6 1.6 0 0 1 1.6 1.6v11.9l-1.97-1.25-1.96 1.25L9 14.35 7.03 15.6l-1.96-1.25L3.1 15.6V3.7a1.6 1.6 0 0 1 1.6-1.6zM8 4.1 4.9 7 8 9.9V7.95h2a1.15 1.15 0 0 1 0 2.3H8.9v1.9H10a3.05 3.05 0 0 0 0-6.1H8z"/>',
    suporte: '<path fill="none"' + MACIO + '1.35" d="M3.2 9.6V8.4a5.8 5.8 0 0 1 11.6 0v1.2M14.4 13c-.3 1.5-1.6 2.4-3.6 2.5"/><rect x="1.9" y="8.8" width="3.7" height="5" rx="1.5"/><rect x="12.4" y="8.8" width="3.7" height="5" rx="1.5"/><circle cx="9.9" cy="15.5" r="1.25"/>',
    visitas: '<path d="M4 2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM5.5 8.6a.65.65 0 0 0-.65.65v2.9a.65.65 0 0 0 1.3 0v-2.9a.65.65 0 0 0-.65-.65zM9 5a.65.65 0 0 0-.65.65v6.5a.65.65 0 0 0 1.3 0v-6.5A.65.65 0 0 0 9 5zM12.5 7.5a.65.65 0 0 0-.65.65v4a.65.65 0 0 0 1.3 0v-4a.65.65 0 0 0-.65-.65z"/>',
    uso: '<path' + MACIO + '.7" d="M11.3 1.9q.75 3.85 4.6 4.6-3.85.75-4.6 4.6-.75-3.85-4.6-4.6 3.85-.75 4.6-4.6zM5.6 8.9q.55 2.85 3.4 3.4-2.85.55-3.4 3.4-.55-2.85-3.4-3.4 2.85-.55 3.4-3.4z"/>',
    painel: '<rect x="2" y="2" width="6.25" height="6.25" rx="1.4"/><rect x="9.75" y="2" width="6.25" height="6.25" rx="1.4"/><rect x="2" y="9.75" width="6.25" height="6.25" rx="1.4"/><rect x="9.75" y="9.75" width="6.25" height="6.25" rx="1.4"/>',
    ajuda: '<path d="M4 2.3h10a2.2 2.2 0 0 1 2.2 2.2v6.4a2.2 2.2 0 0 1-2.2 2.2H9.3l-3.2 2.6a.6.6 0 0 1-1-.45V13.1H4a2.2 2.2 0 0 1-2.2-2.2V4.5A2.2 2.2 0 0 1 4 2.3zM5.5 5.4a.65.65 0 0 0 0 1.3h4.3a.65.65 0 0 0 0-1.3zM12.4 5.4a.65.65 0 0 0 0 1.3h.1a.65.65 0 0 0 0-1.3zM5.5 8.5a.65.65 0 0 0 0 1.3h.1a.65.65 0 0 0 0-1.3zM8.2 8.5a.65.65 0 0 0 0 1.3h4.3a.65.65 0 0 0 0-1.3z"/>',
  };
  var GRUPOS = [['geral', 'atencao', 'usuarios', 'videos'], ['suporte', 'receita', 'reembolsos', 'visitas', 'uso']];
  var LINKS = [['painel', '/painel', 'Painel do Perseu'], ['ajuda', '/ajuda', 'Ajuda']];

  function cheio(n) { return '<svg class="ic" viewBox="0 0 18 18" fill="currentColor" fill-rule="evenodd" aria-hidden="true">' + CHEIOS[n] + '</svg>'; }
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

  return { mostra: function (v, a) { if (v !== vista) abertos[v] = true; vista = v; aba = a; desenha(); gaveta(false); }, atualiza: function () { if (!$('#menu').contains(document.activeElement)) desenha(); } };
};

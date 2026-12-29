/* Perseu admin — barra lateral: páginas, subpáginas da página aberta e, em telas estreitas, a gaveta. */
// A: { vistas, pendentes(id), soLeitor }
window.AdminLado = function (A) {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, vista = '', aba = '';
  // Ícones cheios numa grade de 20: os recortes são evenodd. Nas seções, o desenho é um recorte no QUADRO.
  var QUADRO = 'M6.3 2.3h7.4a4 4 0 0 1 4 4v7.4a4 4 0 0 1-4 4H6.3a4 4 0 0 1-4-4V6.3a4 4 0 0 1 4-4z';
  var ICONES = {
    geral: '<path d="M8.4 2.7a2.5 2.5 0 0 1 3.2 0l4.5 3.8a2.5 2.5 0 0 1 .9 1.9v6.1a2.5 2.5 0 0 1-2.5 2.5h-1.6a.8.8 0 0 1-.8-.8v-3a2.1 2.1 0 0 0-4.2 0v3a.8.8 0 0 1-.8.8H5.5A2.5 2.5 0 0 1 3 14.5V8.4a2.5 2.5 0 0 1 .9-1.9z"/>',
    atencao: '<path d="M10 2.2a5.3 5.3 0 0 0-5.3 5.3c0 3-.75 4.2-1.55 5.2a1.1 1.1 0 0 0 .85 1.8h12a1.1 1.1 0 0 0 .85-1.8c-.8-1-1.55-2.2-1.55-5.2A5.3 5.3 0 0 0 10 2.2zM7.6 15.8h4.8a2.45 2.45 0 0 1-4.8 0z"/>',
    usuarios: '<circle cx="10" cy="6" r="3.5"/><path d="M10 11c-3.8 0-6.4 1.85-6.9 4.75A1.05 1.05 0 0 0 4.15 17h11.7a1.05 1.05 0 0 0 1.05-1.25C16.4 12.85 13.8 11 10 11z"/>',
    videos: '<path d="M5.2 2.6h9.6a2.5 2.5 0 0 1 2.5 2.5v6.1a2.5 2.5 0 0 1-2.5 2.5H5.2a2.5 2.5 0 0 1-2.5-2.5V5.1a2.5 2.5 0 0 1 2.5-2.5zM8.3 6v4.3a.6.6 0 0 0 .91.51l3.55-2.15a.6.6 0 0 0 0-1.02L9.21 5.49A.6.6 0 0 0 8.3 6zM5.2 15.5h9.6a.8.8 0 0 1 0 1.6H5.2a.8.8 0 0 1 0-1.6z"/>',
    suporte: '<path d="' + QUADRO + 'M7 6h6a1.8 1.8 0 0 1 1.8 1.8v3A1.8 1.8 0 0 1 13 12.6h-2.2l-2.3 1.8a.45.45 0 0 1-.73-.35V12.6H7a1.8 1.8 0 0 1-1.8-1.8v-3A1.8 1.8 0 0 1 7 6z"/>',
    receita: '<path d="M9.1 2.5a2 2 0 0 1 1.8 0l5.5 2.8a1.35 1.35 0 0 1-.6 2.55H4.2a1.35 1.35 0 0 1-.6-2.55zM10 4.5a.85.85 0 1 0 0 1.7.85.85 0 0 0 0-1.7zM4.6 8.9h2.1v4.3H4.6zM8.95 8.9h2.1v4.3h-2.1zM13.3 8.9h2.1v4.3h-2.1zM4 14.2h12a1.4 1.4 0 0 1 0 2.8H4a1.4 1.4 0 0 1 0-2.8z"/>',
    reembolsos: '<path d="' + QUADRO + 'M8.75 6.2 5.8 8.85l2.95 2.65V9.7h2a1.15 1.15 0 0 1 0 2.3H9v1.7h1.75a2.85 2.85 0 0 0 0-5.7h-2z"/>',
    visitas: '<path fill="none" stroke="currentColor" stroke-width="1.7" d="M4.8 10.1a1.65 1.65 0 0 1 1.65 1.65v2.7a1.65 1.65 0 0 1-3.3 0v-2.7A1.65 1.65 0 0 1 4.8 10.1zM10 3.4a1.65 1.65 0 0 1 1.65 1.65v9.4a1.65 1.65 0 0 1-3.3 0v-9.4A1.65 1.65 0 0 1 10 3.4zM15.2 6.6a1.65 1.65 0 0 1 1.65 1.65v6.2a1.65 1.65 0 0 1-3.3 0v-6.2a1.65 1.65 0 0 1 1.65-1.65z"/>',
    uso: '<path stroke="currentColor" stroke-width=".9" stroke-linejoin="round" d="M12.2 2.6q.8 4.1 4.9 4.9-4.1.8-4.9 4.9-.8-4.1-4.9-4.9 4.1-.8 4.9-4.9zM6.2 10.3q.6 3 3.6 3.6-3 .6-3.6 3.6-.6-3-3.6-3.6 3-.6 3.6-3.6z"/>',
    voltar: '<path d="' + QUADRO + 'M8.2 5.7 4.9 9.4a.9.9 0 0 0 0 1.2l3.3 3.7 1.35-1.2-1.95-2.2h7.1V9.1H7.6l1.95-2.2z"/>',
    ajuda: '<path d="' + QUADRO + 'M10 5.3a2.95 2.95 0 0 0-2.95 2.6.8.8 0 0 0 1.6.2 1.35 1.35 0 1 1 1.9 1.4c-.85.37-1.35 1-1.35 1.85v.15a.8.8 0 0 0 1.6 0c0-.23.1-.4.4-.54A2.95 2.95 0 0 0 10 5.3zM10 12.9a.95.95 0 1 0 0 1.9.95.95 0 0 0 0-1.9z"/>',
  };
  var PAGINAS = ['geral', 'atencao', 'usuarios', 'videos', 'receita', 'visitas', 'uso'], ATENDIMENTO = ['suporte', 'reembolsos'];
  var LINKS = [['voltar', '/painel', 'Voltar' + A.soLeitor(' ao painel')], ['ajuda', '/ajuda', 'Ajuda']];

  function icone(n) { return '<svg class="ic" viewBox="0 0 20 20" fill="currentColor" fill-rule="evenodd" aria-hidden="true">' + ICONES[n] + '</svg>'; }
  // As subpáginas aparecem embaixo da página aberta
  function item(id) {
    var v = A.vistas[id], n = A.pendentes(id), aqui = id === vista;
    return '<li><button type="button" class="item" data-v="' + id + '"' + (aqui ? ' aria-current="page"' : '') + '>' + icone(id) + '<span>' + v.menu + '</span>' +
      (n ? '<span class="conta">' + n + A.soLeitor(' para resolver') + '</span>' : '') + '</button>' +
      (aqui && v.abas ? '<ul>' + Object.keys(v.abas).map(function (a) { return '<li><button type="button" data-v="' + id + '" data-aba="' + a + '"' + (a === aba ? ' aria-current="true"' : '') + '>' + v.abas[a] + '</button></li>'; }).join('') + '</ul>' : '') + '</li>';
  }
  // O título da seção também leva a uma página: atributos do botão ou do link em "vai"
  function secao(tag, vai, nome, destino, itens) {
    return '<' + tag + ' class="secao" ' + vai + '>' + nome + A.soLeitor(': ' + destino) + '<svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 3.8 4.2 4.2L6 12.2"/></svg></' + tag + '><ul aria-label="' + nome + '">' + itens + '</ul>';
  }
  function desenha() {
    $('#menu').innerHTML = '<ul>' + PAGINAS.map(item).join('') + '</ul>' +
      secao('button', 'type="button" data-v="atencao"', 'Atendimento', 'ver tudo para resolver', ATENDIMENTO.map(item).join('')) +
      secao('a', 'href="/"', 'Perseu', 'página inicial do site', LINKS.map(function (l) { return '<li><a class="item" href="' + l[1] + '">' + icone(l[0]) + '<span>' + l[2] + '</span></a></li>'; }).join(''));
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

  return { mostra: function (v, a) { vista = v; aba = a; desenha(); gaveta(false); }, atualiza: function () { if (!$('#menu').contains(document.activeElement)) desenha(); } };
};

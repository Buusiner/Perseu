/* Perseu — criação de conta: prepara a entrada de cada passo. O movimento está em cenas.css. */
(function () {
  'use strict';
  var parado = matchMedia('(prefers-reduced-motion: reduce)');
  var todos = function (r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); };
  var numera = function (l) { l.forEach(function (e, i) { e.style.setProperty('--i', i); }); };
  var peca = function (txt, i) { var e = document.createElement('i'); e.textContent = txt; e.style.setProperty('--i', i); return e; };

  // O leitor de tela lê a cópia escondida, com o texto inteiro, e não as palavras soltas
  function palavras(el) {
    var txt = el.textContent, lido = document.createElement('span'), visto = document.createElement('span');
    lido.className = 'so-leitor'; lido.textContent = txt; visto.setAttribute('aria-hidden', 'true');
    txt.split(' ').forEach(function (p, i) {
      var caixa = document.createElement('span'); caixa.className = 'palavra'; caixa.appendChild(peca(p, i));
      if (i) visto.append(' ');
      visto.appendChild(caixa);
    });
    el.replaceChildren(lido, visto);
  }

  // As letras do botão entram uma a uma
  function letras(bt) {
    var no = bt && bt.firstChild; if (!no || no.nodeType !== 3 || parado.matches) return;
    var caixa = document.createElement('span'); caixa.className = 'letras'; caixa.setAttribute('aria-hidden', 'true');
    bt.setAttribute('aria-label', no.textContent);
    Array.from(no.textContent).forEach(function (l, i) { caixa.appendChild(peca(l, i)); });
    no.replaceWith(caixa);
  }

  function conta(el) {
    var fim = parseInt(el.textContent, 10), t0 = performance.now() + 420;
    (function anda() {
      var x = Math.min(1, Math.max(0, (performance.now() - t0) / 900));
      el.textContent = Math.round(fim * (1 - Math.pow(1 - x, 3))) + '%';
      if (x < 1 && el.isConnected) requestAnimationFrame(anda);
    })();
  }

  function digita(campo) {
    var txt = campo.placeholder, n = 0; if (campo.value) return;
    campo.placeholder = '';
    setTimeout(function anda() { campo.placeholder = txt.slice(0, ++n); if (n < txt.length) setTimeout(anda, 45); }, 620);
  }

  window.letrasDoBotao = letras;
  window.encena = function (passo) {
    if (parado.matches) return;
    todos(passo, 'h1,.subtitulo').forEach(palavras);
    letras(passo.querySelector('.acoes .bt'));
    numera(Array.from(passo.children));
    ['.termo', '.opcao', '.m-fontes>*', '.conta', '.tp tbody tr'].forEach(function (s) { numera(todos(passo, s)); });
    todos(passo, '.apps-grupo').forEach(function (g) { numera(todos(g, '.app')); });
    todos(passo, '.tp thead th').forEach(function (th, c) { todos(th, ':scope>*').forEach(function (e) { e.style.setProperty('--i', c); }); });
    todos(passo, '.estudo .num').forEach(conta);
    todos(passo, '#m-link').forEach(digita);
    // As contas partem do centro da órbita
    var centro = passo.querySelector('.orbita .centro');
    if (centro) todos(passo, '.conta').forEach(function (c) {
      c.style.setProperty('--dx', centro.offsetLeft + centro.offsetWidth / 2 - c.offsetLeft - c.offsetWidth / 2 + 'px');
      c.style.setProperty('--dy', centro.offsetTop + centro.offsetHeight / 2 - c.offsetTop - c.offsetHeight / 2 + 'px');
    });
  };
})();

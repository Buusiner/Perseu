/* Progresso da criação de conta: a constelação de Perseu, do primeiro ao último passo.
   As posições vêm do mapa real do céu (Miram, Gamma, Mirfak, Algol, Delta, Epsilon, Menkib e Atik), deitadas para caber no quadro.
   "de" é a estrela de onde sai a linha até ela. */
(function () {
  'use strict';
  var ESTRELAS = [
    { x: 20, y: 34 },
    { x: 58, y: 64, de: 0 },
    { x: 108, y: 104, de: 1 },
    { x: 226, y: 50, de: 2 },
    { x: 142, y: 146, de: 2 },
    { x: 238, y: 166, de: 4 },
    { x: 296, y: 154, de: 5 },
    { x: 346, y: 122, de: 6 }
  ];

  // atual: índice do passo aberto; -1 antes de começar; igual ao total quando tudo foi respondido.
  window.desenhaConstelacao = function (svg, atual, nomes) {
    // São 8 estrelas e pode haver menos passos: cada passo acende até a estrela dele, e a última fecha o desenho.
    var ultima = ESTRELAS.length - 1, linhas = '', pontos = '', nome = nomes[atual], antes = svg.dataset.atual;
    if (atual >= nomes.length) atual = ESTRELAS.length;
    else if (atual > 0) atual = Math.round(atual * ultima / (nomes.length - 1));
    // Só as estrelas que este passo acendeu entram animadas, uma depois da outra
    var nova = function (i) { return antes !== undefined && i > antes && i <= atual ? ' nova" style="--n:' + (i - antes - 1) : ''; };
    svg.dataset.atual = atual;
    ESTRELAS.forEach(function (e, i) {
      var estado = i < atual ? 'feita' : i === atual ? 'agora' : '';
      var o = ESTRELAS[e.de];
      if (o) linhas += '<line class="' + (i <= atual ? 'feita' : '') + nova(i) + '" x1="' + o.x + '" y1="' + o.y + '" x2="' + e.x + '" y2="' + e.y + '" pathLength="1"/>';
      pontos += '<g class="' + estado + nova(i) + '" transform="translate(' + e.x + ' ' + e.y + ')">' + (estado === 'agora' ? '<circle class="halo" r="15"/>' : '') + '<circle class="estrela" r="' + (estado ? 7 : 5) + '"/>' +
        (estado === 'agora' ? '<text y="42" text-anchor="middle">' + nome + '</text>' : '') + '</g>';
    });
    svg.innerHTML = linhas + pontos;
  };
})();

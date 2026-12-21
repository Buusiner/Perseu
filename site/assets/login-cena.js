// Cena do quadro do login (site/login.html): cada peça com data-em aparece nesse segundo do ciclo
// e some com as outras no fim; com data-ate, some antes (os "digitando"). Movimento reduzido: fica o estado final.
(function () {
  var cena = document.querySelector('.cena');
  if (!cena || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var CICLO = 14, FIM = 12.6, ENTRA = 0.45;
  var escondido = { opacity: 0, transform: 'translateY(6px)' };
  var visivel = { opacity: 1, transform: 'none' };

  // O easing vai em cada trecho: no ciclo inteiro ele adiantaria o tempo de todas as peças.
  function quadro(base, offset) { return Object.assign({ offset: offset, easing: 'ease-out' }, base); }

  cena.querySelectorAll('[data-em]').forEach(function (el) {
    var em = parseFloat(el.dataset.em), ate = el.dataset.ate ? parseFloat(el.dataset.ate) : FIM;
    var some = Math.min(ate + ENTRA, CICLO);
    el.animate([
      quadro(escondido, 0),
      quadro(escondido, em / CICLO),
      quadro(visivel, (em + ENTRA) / CICLO),
      quadro(visivel, ate / CICLO),
      quadro(escondido, some / CICLO),
      quadro(escondido, 1),
    ], { duration: CICLO * 1000, iterations: Infinity });
  });

  // Os três pontos do "digitando" pulsam em sequência.
  cena.querySelectorAll('.cena-digita i').forEach(function (ponto, i) {
    ponto.animate([{ opacity: 0.3 }, { opacity: 1 }, { opacity: 0.3 }], { duration: 900, delay: i * 150, iterations: Infinity });
  });
})();

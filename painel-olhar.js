'use strict';
// O agente olha para o cursor: no perfil (painel.js) e, ao passar o mouse, nas conversas e no topo do chat.
// Tudo aqui roda no navegador. ES5, como o resto do painel.

// Para onde os olhos (ax, ay) e o corpo (bx, by) vão. A posição é medida pela caixa de fora, que não se mexe.
// escala: tamanho do desenho em relação ao do perfil; alcance: quanto os olhos podem andar neste formato.
function rumoOlhar(olhos, mx, my, escala, alcance) {
  var r = olhos.ownerSVGElement.parentNode.getBoundingClientRect();
  var dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height * .55), d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / (300 * escala));
  return [dx / d * 9 * f * alcance, dy / d * 6.5 * f * alcance, dx / d * 18 * f * escala, dy / d * 10 * f * escala];
}

// Um quadro do movimento: os olhos vão na frente e o corpo vem atrás, mais devagar. Devolve se ainda falta andar.
function andaOlhar(olhos, rumo) {
  var svg = olhos.ownerSVGElement, x = olhos._x || 0, y = olhos._y || 0, cx = svg._x || 0, cy = svg._y || 0;
  x += (rumo[0] - x) * .11; y += (rumo[1] - y) * .11; cx += (rumo[2] - cx) * .045; cy += (rumo[3] - cy) * .045;
  olhos._x = x; olhos._y = y; svg._x = cx; svg._y = cy;
  olhos.style.transform = 'translate(' + x.toFixed(3) + 'px,' + y.toFixed(3) + 'px)';
  svg.style.translate = cx.toFixed(2) + 'px ' + cy.toFixed(2) + 'px';
  return Math.abs(rumo[0] - x) > .01 || Math.abs(rumo[1] - y) > .01 || Math.abs(rumo[2] - cx) > .05 || Math.abs(rumo[3] - cy) > .05;
}

// Nas conversas e no topo do chat: segue o cursor enquanto ele está em cima e depois volta à pose de descanso do CSS.
// A forma vira em 3D para o lado do cursor e, de tempos em tempos, faz um gesto curto, sempre diferente do anterior.
function olharNoMouse(rumoOlhar, andaOlhar) {
  if (!matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) return;
  var PERFIL = 190, vivos = [], alvo = null, mx = 0, my = 0, pedido = 0;
  // Cada gesto recebe o tempo t (0 a 1) e devolve graus em x, y e z, altura (fração do tamanho) e esticada.
  // Todos começam e terminam parados, então emendam em qualquer pose.
  var sen = function (t) { return Math.sin(Math.PI * t); }, GESTOS = [
    function (t) { return [0, 22 * sen(t) * sen(3 * t), 0, 0, 0]; },                                     // vira de um lado para o outro
    function (t) { return [-17 * sen(t) * sen(4 * t), 0, 0, 0, 0]; },                                    // concorda
    function (t) { return [18 * sen(t) * sen(2 * t), 18 * sen(t) * (1 - Math.cos(2 * Math.PI * t)) / 2, 0, 0, 0]; }, // roda como uma moeda
    function (t) { return [6 * sen(t) * sen(t), 16 * sen(t) * sen(t), 11 * sen(t) * sen(t), 0, 0]; },    // inclina, curioso
    function (t) { var v = sen(t) * sen(t); return [10 * v * sen(2 * t), 0, 0, -.09 * v, .06 * sen(t) * sen(3 * t)]; }, // pulinho
  ], DURA = 1300, PAUSA = 1100;
  function gesto(svg, agora, dentro) {
    if (!svg._gesto && dentro && agora >= svg._proximo) {
      var i; do { i = Math.floor(Math.random() * GESTOS.length); } while (i === svg._anterior);
      svg._anterior = i; svg._gesto = { faz: GESTOS[i], inicio: agora };
    }
    if (!svg._gesto) return [0, 0, 0, 0, 0];
    var t = (agora - svg._gesto.inicio) / DURA;
    if (t < 1) return svg._gesto.faz(Math.max(0, t));
    svg._gesto = null; svg._proximo = agora + PAUSA;
    return [0, 0, 0, 0, 0];
  }
  // Perspectiva, uma borda mais escura do lado que fica para trás (a espessura) e os olhos um pouco à frente do corpo.
  function vira(olhos, svg, tamanho, g) {
    var escala = tamanho / PERFIL, rx = svg._y / (10 * escala) * -12 + g[0], ry = svg._x / (18 * escala) * 16 + g[1], rad = Math.PI / 180, fundo = tamanho * .11;
    svg.style.transform = 'perspective(' + tamanho * 5 + 'px) translateY(' + (g[3] * tamanho).toFixed(2) + 'px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) rotate(' + (svg._giro + g[2]).toFixed(2) + 'deg) scale(' + (1 - g[4]).toFixed(3) + ',' + (1 + g[4]).toFixed(3) + ')';
    svg.style.filter = svg._contorno + 'drop-shadow(' + (-Math.sin(ry * rad) * fundo).toFixed(2) + 'px ' + (Math.sin(rx * rad) * fundo).toFixed(2) + 'px 0 color-mix(in srgb,var(--cor) 62%,#000))';
    olhos.style.transform = 'translate(' + (olhos._x + g[1] * .05).toFixed(3) + 'px,' + (olhos._y - g[0] * .05).toFixed(3) + 'px)';
  }
  function desperta(olhos) {
    var svg = olhos.ownerSVGElement, pose = new DOMMatrix(getComputedStyle(olhos).transform), corpo = new DOMMatrix(getComputedStyle(svg).transform);
    olhos._descanso = [pose.e, pose.f, 0, 0]; olhos._x = pose.e; olhos._y = pose.f;
    svg._giro = svg._inclina = Math.atan2(corpo.b, corpo.a) * 180 / Math.PI;
    svg._contorno = getComputedStyle(svg).filter.replace('none', '') + ' ';
    svg._gesto = null; svg._proximo = performance.now() + 350;
    vivos.push(olhos);
  }
  function quadro(agora) {
    pedido = 0;
    vivos = vivos.filter(function (olhos) {
      if (!olhos.isConnected) return false;
      var svg = olhos.ownerSVGElement, dentro = olhos === alvo, tamanho = svg.parentNode.offsetWidth, giro = dentro ? 0 : svg._inclina;
      if (!tamanho) return false;
      var falta = andaOlhar(olhos, dentro ? rumoOlhar(olhos, mx, my, tamanho / PERFIL, Math.max(.6, +svg.dataset.alcance || 1)) : olhos._descanso);
      svg._giro += (giro - svg._giro) * .08;
      vira(olhos, svg, tamanho, gesto(svg, agora, dentro));
      if (dentro || falta || svg._gesto || Math.abs(giro - svg._giro) > .05) return true;
      olhos.style.transform = svg.style.transform = svg.style.translate = svg.style.filter = '';
      return false;
    });
    if (vivos.length) pedido = requestAnimationFrame(quadro);
  }
  function olha(olhos, x, y) {
    setTimeout(function () {
      alvo = olhos; mx = x; my = y;
      if (olhos && olhos.isConnected && vivos.indexOf(olhos) < 0) desperta(olhos);
      if (vivos.length && !pedido) pedido = requestAnimationFrame(quadro);
    }, 160);
  }
  addEventListener('pointermove', function (e) {
    var dono = e.pointerType !== 'touch' && e.target.closest('.conversa-linha,.conversa,.ch-tit');
    olha(dono ? dono.querySelector('.olhos') : null, e.clientX, e.clientY);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { olha(null, 0, 0); });
}

const script = `(${olharNoMouse})(${rumoOlhar},${andaOlhar});`;

module.exports = { rumoOlhar, andaOlhar, script };

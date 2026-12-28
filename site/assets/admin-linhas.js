/* Perseu admin — contas de período e gráfico de linha. Não conhece os dados do Perseu. */
window.AdminLinhas = (function () {
  'use strict';
  function zero(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d; }
  function maisDias(t, n) { var d = new Date(t); d.setDate(d.getDate() + n); return d; }

  // Onde começa o próximo intervalo. A semana conta 7 dias a partir do início; o mês é o do calendário.
  var PROXIMO = {
    hora: function (d) { return new Date(d.getTime() + 36e5); },
    dia: function (d) { return maisDias(d, 1); },
    semana: function (d) { return maisDias(d, 7); },
    mes: function (d) { return new Date(d.getFullYear(), d.getMonth() + 1, 1); },
  };
  // As divisas dos intervalos: [início, …, fim]. O último intervalo pode ficar pela metade.
  function limites(ini, fim, grao) {
    var ls = [];
    for (var d = new Date(ini); d < fim; d = PROXIMO[grao](d)) ls.push(d);
    return ls.concat(new Date(fim));
  }
  // As mesmas divisas no período comparado: um ano antes, ou tantos dias antes
  function desloca(ls, modo, dias) {
    return ls.map(function (d) {
      if (modo !== 'ano') return maisDias(d, -dias);
      var a = new Date(d); a.setFullYear(a.getFullYear() - 1); return a;
    });
  }
  // Soma os itens { t, v } em cada intervalo
  function somas(itens, ls) {
    var tot = ls.slice(1).map(function () { return 0; });
    itens.forEach(function (x) {
      if (x.t < ls[0] || x.t >= ls[ls.length - 1]) return;
      var a = 0, b = ls.length - 1;
      while (b - a > 1) { var m = (a + b) >> 1; if (x.t >= ls[m]) a = m; else b = m; }
      tot[a] += x.v;
    });
    return tot;
  }
  function total(vs) { return vs.reduce(function (s, v) { return s + v; }, 0); }

  // Desenha em el. o.passos: [{ x: 0 a 1, a, b, dicaA, dicaB }], a = período atual, b = comparado (null = sem ponto).
  // o.parcial: o último trecho ainda não terminou e sai tracejado. o.grade: quantas divisões verticais.
  function desenha(el, o) {
    var vs = [0];
    o.passos.forEach(function (p) { if (p.a != null) vs.push(p.a); if (p.b != null) vs.push(p.b); });
    var min = Math.min.apply(null, vs), max = Math.max.apply(null, vs), vao = max - min || 1;
    var y = function (v) { return 100 - (v - min) / vao * 100; };
    var traco = function (k, de, ate) {
      return o.passos.filter(function (p) { return p[k] != null; }).slice(de, ate).map(function (p, i) { return (i ? 'L' : 'M') + (p.x * 1000).toFixed(1) + ' ' + y(p[k]).toFixed(2); }).join('');
    };
    var path = function (classe, d) { return d ? '<path class="' + classe + '" d="' + d + '"/>' : ''; };
    var grade = ''; for (var i = 0; o.grade && i <= o.grade; i++) grade += 'M' + i / o.grade * 1000 + ' 0V100';
    var comA = o.passos.filter(function (p) { return p.a != null; }), fim = comA[comA.length - 1], n = comA.length;
    var parte = o.parcial && n > 1;
    el.innerHTML = '<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">' + path('grade', grade) + path('antes', traco('b')) +
      path('atual', parte ? traco('a', 0, -1) : traco('a')) + (parte ? path('atual parcial', traco('a', -2)) : '') + '</svg>' +
      (fim ? '<i class="ponta" style="left:' + fim.x * 100 + '%;top:' + y(fim.a) + '%"></i>' : '') + '<i class="mira" hidden></i><div class="dica" role="status" hidden></div>';
    var mira = el.querySelector('.mira'), dica = el.querySelector('.dica'), onde = -1;
    function mostra(i) {
      var p = o.passos[i]; onde = i; mira.hidden = dica.hidden = !p;
      if (!p) return;
      mira.style.left = dica.style.left = p.x * 100 + '%';
      dica.className = 'dica' + (p.x < 0.3 ? ' esq' : p.x > 0.7 ? ' dir' : '');
      dica.innerHTML = (p.a != null ? '<span><b>' + o.fmt(p.a) + '</b>' + p.dicaA + '</span>' : '') + (p.b != null ? '<span class="antes"><b>' + o.fmt(p.b) + '</b>' + p.dicaB + '</span>' : '');
    }
    function some() { mostra(-1); }
    el.onpointermove = el.onpointerdown = function (e) {
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, perto = 0;
      o.passos.forEach(function (p, i) { if (Math.abs(p.x - x) < Math.abs(o.passos[perto].x - x)) perto = i; });
      if (perto !== onde) mostra(perto);
    };
    el.onpointerleave = el.onblur = some;
    el.onkeydown = function (e) {
      var anda = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (e.key === 'Escape') return some();
      if (!anda) return;
      e.preventDefault();
      mostra(onde < 0 ? (anda > 0 ? 0 : o.passos.length - 1) : Math.max(0, Math.min(o.passos.length - 1, onde + anda)));
    };
  }

  return { zero: zero, maisDias: maisDias, limites: limites, desloca: desloca, somas: somas, total: total, desenha: desenha };
})();

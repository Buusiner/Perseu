/* <halftone-field>: céu em pontos (meio-tom) do Perseu, desenhado em canvas.
   Os pontos são sempre círculos numa grade alinhada; só o tamanho muda, conforme a máscara.
   Desenha uma vez e só redesenha quando o tamanho muda (com debounce).

   Atributos (todos opcionais):
     density         espaçamento da grade em px (padrão 16)
     density-mobile  espaçamento abaixo de 640px de largura (padrão 12)
     dot-color       cor dos pontos (padrão #fff); aceita o nome de um token, como --azul
     background      fundo do elemento, qualquer valor CSS (ex.: um degradê)
     mask            nuvem | onda | circulo | faixa (padrão nuvem)
     intensity       tamanho máximo do ponto, de 0 a 1 do espaço da grade (padrão .9)
     base-color      cor dos pontinhos do céu, em toda a área (padrão: sem pontinhos)
     base-size       diâmetro desses pontinhos em px (padrão 2)
     seed            muda o desenho das nuvens e das ondas (padrão 1)
     origin          centro do círculo, em % (padrão "100% 0%")
     radius          raio do círculo, em fração do maior lado (padrão .75)
     cloud-zone      área onde ficam as nuvens, "x0 y0 x1 y1" em frações (padrão "0 0 1 1")
*/
(function () {
  if (!('customElements' in window) || customElements.get('halftone-field')) return;

  function suave(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  // Número pseudoaleatório fixo para cada semente: o desenho é sempre o mesmo
  function aleatorio(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  // Nuvens: cada uma é um grupo de manchas alongadas na horizontal, como na hero.
  // zona = [x0, y0, x1, y1] em frações do elemento: os centros das nuvens ficam dentro dela.
  function criaNuvens(seed, zona) {
    var r = aleatorio(seed * 7919 + 11), manchas = [], n = 3;
    for (var i = 0; i < n; i++) {
      var cx = zona[0] + ((i + 0.5) / n) * (zona[2] - zona[0]) + (r() - 0.5) * 0.08;
      var cy = zona[1] + (0.25 + r() * 0.5) * (zona[3] - zona[1]);
      var tam = 0.05 + r() * 0.05;
      for (var j = 0; j < 5; j++) {
        manchas.push({ x: cx + (r() - 0.5) * tam * 2.6, y: cy + (r() - 0.5) * 0.1, s: tam * (0.6 + r() * 0.6), asp: 0.45 + r() * 0.2, a: 0.6 + r() * 0.5 });
      }
    }
    return manchas;
  }

  var MASCARAS = {
    nuvem: function (u, v, o, w, h) {
      var s = 0;
      for (var i = 0; i < o.manchas.length; i++) {
        // Tamanho em px a partir da largura, para a nuvem ter a mesma forma em qualquer altura
        var m = o.manchas[i], sx = m.s * w, dx = (u - m.x) * w / sx, dy = (v - m.y) * h / (sx * m.asp);
        s += m.a * Math.exp(-(dx * dx + dy * dy));
      }
      return suave(0.12, 0.95, s);
    },
    // Faixa fina que vai diminuindo para os lados e para as bordas, como a beira de uma nuvem
    onda: function (u, v, o) {
      var centro = 0.5 + 0.16 * Math.sin(u * Math.PI * 2 * 1.5 + o.fase);
      var perto = 1 - suave(0, 1, Math.abs(v - centro) * 2.4);
      var lados = suave(0, 0.3, u) * suave(0, 0.3, 1 - u);
      return perto * lados * (0.75 + 0.25 * Math.sin(u * Math.PI * 7 + o.fase * 2));
    },
    circulo: function (u, v, o, w, h) {
      var dx = (u - o.cx) * w, dy = (v - o.cy) * h;
      return 1 - suave(0, 1, Math.sqrt(dx * dx + dy * dy) / (o.raio * Math.max(w, h)));
    },
    // Forte em cima, sumindo para baixo
    faixa: function (u, v) { return 1 - suave(0, 1, v); }
  };

  function num(el, nome, padrao) { var v = parseFloat(el.getAttribute(nome)); return isNaN(v) ? padrao : v; }

  class HalftoneField extends HTMLElement {
    static get observedAttributes() { return ['density', 'density-mobile', 'dot-color', 'background', 'mask', 'intensity', 'base-color', 'base-size', 'seed', 'origin', 'radius', 'cloud-zone']; }

    connectedCallback() {
      if (!this.canvas) {
        this.canvas = document.createElement('canvas');
        this.canvas.setAttribute('aria-hidden', 'true');
        this.appendChild(this.canvas);
      }
      this.aplicaFundo();
      var self = this, espera;
      this.ro = new ResizeObserver(function () {
        clearTimeout(espera);
        espera = setTimeout(function () { self.desenha(); }, self.tam ? 150 : 0);
      });
      this.ro.observe(this);
    }

    disconnectedCallback() { if (this.ro) this.ro.disconnect(); }

    attributeChangedCallback() { if (this.canvas) { this.aplicaFundo(); this.tam = null; this.desenha(); } }

    // Cor de um atributo; um nome de token (--azul) vira o valor dele, porque o canvas não lê var().
    cor(nome) {
      var v = this.getAttribute(nome);
      return v && v.indexOf('--') === 0 ? getComputedStyle(this).getPropertyValue(v).trim() : v;
    }

    aplicaFundo() { var f = this.getAttribute('background'); if (f) this.style.background = f; }

    desenha() {
      var w = this.clientWidth, h = this.clientHeight;
      if (!w || !h) return;
      var chave = w + 'x' + h;
      if (this.tam === chave) return;
      this.tam = chave;

      var dpr = Math.min(2, window.devicePixelRatio || 1), c = this.canvas, ctx = c.getContext('2d');
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var passo = num(this, 'density', 16);
      if (window.innerWidth < 640) passo = Math.min(passo, num(this, 'density-mobile', 12));
      var rMax = (passo / 2) * Math.min(1, num(this, 'intensity', 0.9));
      var seed = num(this, 'seed', 1);
      var origem = (this.getAttribute('origin') || '100% 0%').split(/\s+/);
      var opc = {
        manchas: criaNuvens(seed, (this.getAttribute('cloud-zone') || '0 0 1 1').split(/\s+/).map(parseFloat)),
        fase: seed * 1.7,
        cx: parseFloat(origem[0]) / 100, cy: parseFloat(origem[1] || origem[0]) / 100,
        raio: num(this, 'radius', 0.75)
      };
      var mascara = MASCARAS[this.getAttribute('mask')] || MASCARAS.nuvem;
      var corBase = this.cor('base-color'), rBase = num(this, 'base-size', 2) / 2;
      var cor = this.cor('dot-color') || '#fff';

      // Grade centrada no elemento, para as bordas ficarem iguais dos dois lados
      var x0 = ((w % passo) + passo) / 2, y0 = ((h % passo) + passo) / 2;
      var grandes = [];
      if (corBase) { ctx.fillStyle = corBase; ctx.beginPath(); }
      for (var y = y0; y < h; y += passo) {
        for (var x = x0; x < w; x += passo) {
          var r = rMax * mascara(x / w, y / h, opc, w, h);
          if (r >= rBase && r > 0.45) grandes.push(x, y, r);
          else if (corBase) { ctx.moveTo(x + rBase, y); ctx.arc(x, y, rBase, 0, Math.PI * 2); }
        }
      }
      if (corBase) ctx.fill();
      ctx.fillStyle = cor; ctx.beginPath();
      for (var i = 0; i < grandes.length; i += 3) {
        ctx.moveTo(grandes[i] + grandes[i + 2], grandes[i + 1]);
        ctx.arc(grandes[i], grandes[i + 1], grandes[i + 2], 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }

  customElements.define('halftone-field', HalftoneField);
})();

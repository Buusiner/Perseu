/* Landing do Perseu (rota /). JS puro, sem dependências. */
(function () {
  'use strict';

  // Textos e moeda num lugar só, para trocar depois por pt-PT e €.
  var COPY = {
    destino: '/comecar',
    erroVazio: 'Cole o link do seu app ou descreva o que ele faz.',
    erroCurto: 'Descreva em pelo menos uma frase o que o app faz.',
    erroLink: 'Isso não parece um link. Exemplo: meuapp.com — ou descreva o app numa frase.',
    relogio: ['Seg 18:30', 'Ter 09:00', 'Ter 12:30', 'Qua 19:00', 'Qui 08:15', 'Sex 20:30'],
    estados: { espera: 'Aguardando seu ok', agendado: 'Agendado', publicado: 'Publicado' }
  };
  var MOEDA = { locale: 'pt-BR', currency: 'BRL' };

  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Observa um elemento; cb(visivel) a cada mudança.
  function aoVer(el, cb, opts) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, opts).observe(el);
  }

  /* Preços */
  var fmt = new Intl.NumberFormat(MOEDA.locale, { style: 'currency', currency: MOEDA.currency, maximumFractionDigits: 0 });
  $$('[data-preco]').forEach(function (el) { el.textContent = fmt.format(+el.dataset.preco).replace(/ /g, ' '); });

  /* Brilho dos botões: só anima os que estão na tela */
  if ('IntersectionObserver' in window) {
    var ioBtn = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('na-tela', e.isIntersecting); });
    });
    $$('.btn').forEach(function (b) { ioBtn.observe(b); });
  } else $$('.btn').forEach(function (b) { b.classList.add('na-tela'); });

  /* Cabeçalho */
  var topo = $('#topo');
  var rolou = function () { topo.classList.toggle('rolou', window.scrollY > 4); };
  window.addEventListener('scroll', rolou, { passive: true });
  rolou();

  /* Parallax bem lento no céu em pontos da hero: desce no máximo 20px enquanto a hero sai da tela */
  var hero = $('.hero');
  if (hero && !reduz) {
    var ceuPend = false;
    var ceu = function () {
      ceuPend = false;
      var p = Math.min(1, Math.max(0, window.scrollY / (hero.offsetHeight || 1)));
      hero.style.setProperty('--ceu-par', (p * 20).toFixed(1) + 'px');
    };
    window.addEventListener('scroll', function () { if (!ceuPend) { ceuPend = true; requestAnimationFrame(ceu); } }, { passive: true });
    ceu();
  }

  /* Parallax no papel de parede da demonstração: ele desce mais devagar que a janela ao rolar */
  var mk = $('.mk');
  if (mk && !reduz) {
    var parPend = false;
    var parallax = function () {
      parPend = false;
      var r = mk.getBoundingClientRect(), vh = window.innerHeight;
      // 0 quando a janela entra por baixo da tela, 1 quando sai por cima
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      mk.style.setProperty('--mk-par', ((p - 0.5) * 0.24 * r.height).toFixed(1) + 'px');
    };
    var pedeParallax = function () { if (!parPend) { parPend = true; requestAnimationFrame(parallax); } };
    window.addEventListener('scroll', pedeParallax, { passive: true });
    window.addEventListener('resize', pedeParallax);
    // A janela entra com animação (deslocada para baixo); recalcula quando ela termina
    mk.addEventListener('animationend', pedeParallax);
    parallax();
  }

  /* Gaveta (mobile) */
  var gaveta = $('#gaveta'), fundo = $('.gaveta-fundo'), abrir = $('.topo .menu-btn');
  function gav(aberta) {
    gaveta.classList.toggle('aberta', aberta);
    fundo.classList.toggle('on', aberta);
    abrir.setAttribute('aria-expanded', String(aberta));
    document.body.style.overflow = aberta ? 'hidden' : '';
    if (aberta) $('a', gaveta).focus(); else abrir.focus({ preventScroll: true });
  }
  abrir.addEventListener('click', function () { gav(true); });
  $$('[data-fechar]').forEach(function (b) { b.addEventListener('click', function () { gav(false); }); });
  $$('a', gaveta).forEach(function (a) { a.addEventListener('click', function () { if (gaveta.classList.contains('aberta')) gav(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && gaveta.classList.contains('aberta')) gav(false); });

  /* Revelar ao rolar */
  $$('.reveal').forEach(function (el) {
    if (el.dataset.delay) el.style.setProperty('--d', el.dataset.delay + 's');
    var io = 'IntersectionObserver' in window && new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { el.classList.add('is-in'); io.disconnect(); }
    }, { rootMargin: '-50px' });
    if (io) io.observe(el); else el.classList.add('is-in');
  });
  var leque = $('[data-leque]');
  if (leque) {
    var lio = 'IntersectionObserver' in window && new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { leque.classList.add('is-in'); lio.disconnect(); }
    }, { rootMargin: '-50px' });
    if (lio) lio.observe(leque); else leque.classList.add('is-in');
  }

  /* Formulário do hero */
  var form = $('#form-app'), campo = $('#campo-app'), erro = $('#campo-erro');
  var LINK = /^([\w-]+\.)+[a-z]{2,}(\/[^\s]*)?$/i;
  var DIGITADO_ERRADO = [/\.combr$/i, /\.comb$/i, /\.com\.(bt|vr|be|nr|b)$/i, /\.co\.br$/i, /\.(con|cmo|ocm|vom|xom|cpm|cim|comm|coom)$/i, /\.(con|cmo|ocm|vom|xom|cpm|cim|comm|coom)\.br$/i, /\.(nett|ner)$/i, /\.(ogr|orgg)$/i];
  var semProtocolo = function (v) { return v.replace(/^\s*https?:\/\//i, '').replace(/^\s+/, ''); };
  function linkOk(v) {
    var s = semProtocolo(v).trim();
    if (!s || !LINK.test(s)) return false;
    var dom = s.split(/[/?#]/)[0].replace(/^www\./i, '').toLowerCase();
    return !DIGITADO_ERRADO.some(function (r) { return r.test(dom); });
  }
  function validar(texto) {
    var t = texto.trim();
    if (!t) return { erro: COPY.erroVazio };
    if (/\s/.test(t)) return t.length >= 20 ? { q: { descricao: t } } : { erro: COPY.erroCurto };
    return linkOk(t) ? { q: { link: 'https://' + semProtocolo(t).trim() } } : { erro: COPY.erroLink };
  }
  function mostrarErro(msg) {
    erro.textContent = msg || '';
    form.classList.toggle('erro', !!msg);
    if (msg) campo.setAttribute('aria-invalid', 'true'); else campo.removeAttribute('aria-invalid');
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var r = validar(campo.value);
    if (r.erro) { mostrarErro(r.erro); campo.focus(); return; }
    mostrarErro('');
    window.location.href = COPY.destino + '?' + new URLSearchParams(r.q).toString();
  });
  campo.addEventListener('input', function () { if (erro.textContent) mostrarErro(''); });

  // Todo "Ver minha semana" fora do hero leva ao campo.
  $$('[data-foco]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      campo.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'center' });
      setTimeout(function () { campo.focus({ preventScroll: true }); }, reduz ? 0 : 450);
    });
  });

  /* FAQ: um aberto por vez */
  var itens = $$('[data-faq] .faq-item');
  itens.forEach(function (it) {
    var b = $('button', it);
    b.addEventListener('click', function () {
      var abrirEste = b.getAttribute('aria-expanded') !== 'true';
      itens.forEach(function (o) { o.classList.remove('aberto'); $('button', o).setAttribute('aria-expanded', 'false'); });
      if (abrirEste) { it.classList.add('aberto'); b.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* Mostra elementos .seq em sequência */
  function sequencia(els, passo, fim) {
    var i = 0;
    (function prox() {
      if (i >= els.length) { if (fim) fim(); return; }
      els[i++].classList.add('on');
      setTimeout(prox, passo);
    })();
  }

  function mostra(el) { el.classList.remove('fora'); void el.offsetWidth; el.classList.add('on'); }

  /* Chat do mockup do hero: usuário digita, Lia "digita", Lia responde. Roda uma vez. */
  var chat = $('[data-chat]');
  if (chat) {
    var p1 = $('[data-passo="1"]', chat), p2 = $('[data-passo="2"]', chat), p3 = $('[data-passo="3"]', chat);
    var alvo = $('[data-digita]', p1), frase = alvo.dataset.digita;
    if (reduz) {
      p2.classList.add('fora'); p1.classList.add('on'); p3.classList.add('on');
    } else {
      p2.classList.add('fora'); p3.classList.add('fora');
      alvo.textContent = '';
      setTimeout(function () {
        p1.classList.add('on');
        var n = 0, t = setInterval(function () {
          alvo.textContent = frase.slice(0, ++n);
          if (n >= frase.length) {
            clearInterval(t);
            setTimeout(function () {
              mostra(p2);
              setTimeout(function () {
                p2.classList.add('fora'); mostra(p3);
              }, 1400);
            }, 350);
          }
        }, 45);
      }, 1800);
    }
  }

  /* Card da Lia: barras com ruído suave + relógio */
  var barras = $('[data-barras]'), relogio = $('[data-relogio]');
  if (barras) {
    var N = 48, spans = [];
    for (var k = 0; k < N; k++) { var s = document.createElement('span'); barras.appendChild(s); spans.push(s); }
    var fase = spans.map(function () { return Math.random() * 6.28; });
    var desenha = function (t) {
      for (var j = 0; j < N; j++) {
        var v = 0.5 + 0.28 * Math.sin(t * 1.3 + j * 0.42 + fase[j] * 0.15) + 0.22 * Math.sin(t * 2.1 - j * 0.23 + fase[j]);
        spans[j].style.height = (8 + Math.max(0, Math.min(1, v)) * 92).toFixed(1) + '%';
      }
    };
    desenha(0);
    if (!reduz) {
      var visivel = false, raf = 0, ultimo = 0, ri = 0, rt = 0;
      var loop = function (now) {
        raf = requestAnimationFrame(loop);
        if (now - ultimo < 33) return;
        ultimo = now; desenha(now / 1000);
      };
      var liga = function () {
        var on = visivel && !document.hidden;
        if (on && !raf) {
          raf = requestAnimationFrame(loop);
          rt = setInterval(function () { relogio.textContent = COPY.relogio[ri = (ri + 1) % COPY.relogio.length]; }, 2400);
        } else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; clearInterval(rt); }
      };
      aoVer(barras, function (v) { visivel = v; liga(); });
      document.addEventListener('visibilitychange', liga);
    }
  }

  /* Card do Téo: bolhas em sequência ao aparecer */
  var bolhas = $('[data-bolhas]');
  if (bolhas) {
    var bs = $$('.seq', bolhas);
    if (reduz) bs.forEach(function (b) { b.classList.add('on'); });
    else {
      var feito = false;
      aoVer(bolhas, function (v) { if (v && !feito) { feito = true; setTimeout(function () { sequencia(bs, 600); }, 500); } }, { rootMargin: '-50px' });
    }
  }

  /* Calendário: um post sai de "Aguardando seu ok" para "Agendado" a cada 3s */
  var fila = $('[data-fila]');
  if (fila && !reduz) {
    var est = $$('.estado', fila), inicial = est.map(function (e) { return e.dataset.e; });
    var setE = function (el, e) { el.dataset.e = e; el.textContent = COPY.estados[e]; };
    var vis = false, timer = 0;
    var passo = function () {
      var prox = est.filter(function (e) { return e.dataset.e === 'espera'; })[0];
      if (prox) setE(prox, 'agendado');
      else est.forEach(function (e, i) { setE(e, inicial[i]); });
    };
    var ctl = function () {
      var on = vis && !document.hidden;
      if (on && !timer) timer = setInterval(passo, 3000);
      else if (!on && timer) { clearInterval(timer); timer = 0; }
    };
    aoVer(fila, function (v) { vis = v; ctl(); });
    document.addEventListener('visibilitychange', ctl);
  }

  /* Peças do CTA final: "pressionam" a cada 4s */
  var pecas = $('[data-pecas]');
  if (pecas && !reduz) {
    var pv = false, pt = 0;
    var aperta = function () {
      pecas.classList.add('aperta');
      setTimeout(function () { pecas.classList.remove('aperta'); }, 150);
    };
    var pc = function () {
      var on = pv && !document.hidden;
      if (on && !pt) pt = setInterval(aperta, 4000);
      else if (!on && pt) { clearInterval(pt); pt = 0; }
    };
    aoVer(pecas, function (v) { pv = v; pecas.classList.toggle('na-tela', v); pc(); });
    document.addEventListener('visibilitychange', pc);
  }
})();

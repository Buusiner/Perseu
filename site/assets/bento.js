/* Perseu — seção "O que é conteúdo UGC" em grade de blocos (bento), preto e azul.
   Monta depois que o React hidrata a seção e esconde a versão antiga (anúncio vs carrossel). */
(function () {
  var reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IMG = '/landing/zemly/';

  var LOGOS = [
    { nome: 'TikTok', pagina: 'TikTok' },
    { nome: 'Instagram', pagina: 'Instagram' },
    { nome: 'YouTube', svg: '<svg viewBox="0 0 24 24"><rect x="1" y="4.5" width="22" height="15" rx="4.5" fill="currentColor"/><path d="M9.75 8.6v6.8L15.6 12z" fill="#0e1014"/></svg>' },
    { nome: 'LinkedIn', svg: '<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="4" fill="currentColor"/><circle cx="7.1" cy="7.1" r="1.75" fill="#0e1014"/><path d="M5.6 9.8h3v8.9h-3zM10.6 9.8h2.9v1.25c.45-.8 1.5-1.5 3-1.5 2.6 0 3.3 1.7 3.3 4v5.15h-3v-4.6c0-1.2-.25-2.1-1.45-2.1-1.3 0-1.75.95-1.75 2.15v4.55h-3z" fill="#0e1014"/></svg>' },
    { nome: 'Facebook', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M13.4 23v-8.1h2.75l.45-3.3h-3.2V9.6c0-.95.3-1.6 1.65-1.6h1.7V5.05c-.3-.05-1.3-.13-2.45-.13-2.45 0-4.1 1.5-4.1 4.2v2.48H7.45v3.3h2.75V23z" fill="#0e1014"/></svg>' }
  ];

  var SLIDES = [
    { img: 'tres-meses.webp', papel: 'O gancho' },
    { img: 'balanca.webp', papel: 'A vida real' },
    { img: 'app-anote-tudo.webp', papel: 'O app, no meio' },
    { img: 'pratos-equilibrados.webp', papel: 'Mais uma dica' }
  ];

  function hidratado(el) {
    return el && Object.keys(el).some(function (k) { return k.indexOf('__reactFiber') === 0; });
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function logoSvg(l) {
    if (l.pagina) {
      var svgs = Array.prototype.slice.call(document.querySelectorAll('.hg-brand-wrap[aria-label="' + l.pagina + '"] svg'));
      var s = svgs.filter(function (x) { return !/dark:hidden/.test(x.getAttribute('class') || ''); })[0] || svgs[0];
      if (s) {
        s = s.cloneNode(true);
        s.removeAttribute('width');
        s.removeAttribute('height');
        s.setAttribute('class', 'pb-logo__svg pb-logo__svg--marca');
        return s;
      }
    }
    if (!l.svg) return null;
    var t = el('span', null, l.svg);
    t.firstChild.setAttribute('class', 'pb-logo__svg');
    return t.firstChild;
  }

  // Bloco 1: plataformas onde o post vai ao ar, em faixas que deslizam devagar.
  function blocoLogos() {
    var b = el('div', 'pb-bloco pb-bloco--logos');
    b.setAttribute('aria-label', 'Publica no TikTok, Instagram, YouTube, LinkedIn e Facebook');
    b.setAttribute('role', 'img');
    for (var f = 0; f < 4; f++) {
      var faixa = el('div', 'pb-faixa' + (f % 2 ? ' pb-faixa--volta' : ''));
      faixa.setAttribute('aria-hidden', 'true');
      faixa.style.setProperty('--pb-vel', (38 + f * 7) + 's');
      var trilho = el('div', 'pb-faixa__trilho');
      for (var rep = 0; rep < 4; rep++) {
        for (var i = 0; i < LOGOS.length; i++) {
          var l = LOGOS[(i + f * 2) % LOGOS.length];
          var item = el('span', 'pb-logo');
          var svg = logoSvg(l);
          if (svg) item.appendChild(svg);
          item.appendChild(document.createTextNode(l.nome));
          trilho.appendChild(item);
        }
      }
      faixa.appendChild(trilho);
      b.appendChild(faixa);
    }
    return b;
  }

  function telefone(conteudo) {
    var painel = el('div', 'pb-painel');
    var fone = el('div', 'pb-fone');
    fone.appendChild(el('span', 'pb-fone__ilha'));
    var tela = el('div', 'pb-fone__tela');
    tela.appendChild(conteudo);
    fone.appendChild(tela);
    painel.appendChild(fone);
    return painel;
  }

  // Bloco grande, azul vivo: o post UGC, com os 4 slides passando na tela do celular.
  function blocoUgc() {
    var b = el('article', 'pb-bloco pb-bloco--ugc');
    b.innerHTML =
      '<h4 class="pb-marca">Conteúdo UGC</h4>' +
      '<p class="pb-texto">Gente comum contando a rotina, dando dica, dando opinião. O app aparece no meio, na tela do celular, e o nome dele nem está no texto.</p>' +
      '<dl class="pb-numeros">' +
      '<div><dt>83%</dt><dd>confiam em indicação de quem conhecem</dd></div>' +
      '<div><dt>66%</dt><dd>confiam em opiniões postadas online</dd></div>' +
      '</dl>';
    var slides = el('div', 'pb-slides');
    SLIDES.forEach(function (s, i) {
      var img = el('img', 'pb-slides__img' + (i === 0 ? ' is-ativo' : ''));
      img.src = IMG + s.img;
      img.alt = '';
      img.decoding = 'async';
      img.loading = 'lazy';
      slides.appendChild(img);
    });
    var contador = el('span', 'pb-slides__contador', '1/4');
    var papel = el('span', 'pb-slides__papel', SLIDES[0].papel);
    slides.appendChild(contador);
    slides.appendChild(papel);
    b.appendChild(telefone(slides));

    if (!reduzir) {
      var atual = 0;
      var imgs = slides.querySelectorAll('.pb-slides__img');
      setInterval(function () {
        if (document.hidden) return;
        imgs[atual].classList.remove('is-ativo');
        atual = (atual + 1) % imgs.length;
        imgs[atual].classList.add('is-ativo');
        contador.textContent = (atual + 1) + '/4';
        papel.textContent = SLIDES[atual].papel;
        papel.classList.toggle('is-app', atual === 2);
      }, 2600);
    }
    return b;
  }

  // Bloco grande, azul escuro: o anúncio, o jeito que o feed pula.
  function blocoAnuncio() {
    var b = el('article', 'pb-bloco pb-bloco--anuncio');
    b.innerHTML =
      '<img class="pb-icone pb-icone--app" src="' + IMG + 'logo.webp" alt="" width="36" height="36">' +
      '<p class="pb-texto"><strong>Anúncio.</strong> Fala do produto e pede o download. O dedo rola antes de terminar de ler, e o post some no feed.</p>' +
      '<dl class="pb-numeros pb-numeros--anuncio">' +
      '<div><dt>1</dt><dd>frase sobre o produto</dd></div>' +
      '<div><dt>0</dt><dd>histórias de quem usa</dd></div>' +
      '</dl>';
    var ad = el('div', 'pb-ad');
    ad.innerHTML =
      '<div class="pb-ad__topo"><img src="' + IMG + 'logo.webp" alt=""><span>Patrocinado</span></div>' +
      '<div class="pb-ad__arte"><p>Seu tratamento com GLP‑1 organizado em um só app.</p><img src="' + IMG + 'paywall.webp" alt="" loading="lazy"></div>' +
      '<div class="pb-ad__botao">Baixar agora <span aria-hidden="true">›</span></div>';
    b.appendChild(telefone(ad));
    return b;
  }

  function blocoPequeno(cls, icone, html) {
    var b = el('article', 'pb-bloco pb-bloco--pequeno ' + cls);
    b.innerHTML = icone + '<p class="pb-texto">' + html + '</p>';
    return b;
  }

  function montar() {
    var ugc = document.querySelector('.lp-ugc');
    if (!ugc || ugc.classList.contains('pb-pronto')) return;

    var bento = el('div', 'pb-bento');
    bento.appendChild(el('h3', 'pb-titulo', 'O que é conteúdo UGC'));
    var grade = el('div', 'pb-grade');

    var logos = blocoLogos();
    logos.classList.add('pb-a');
    var gancho = blocoPequeno('pb-b pb-tom--noite',
      '<img class="pb-icone pb-icone--foto" src="' + IMG + 'tres-meses.webp" alt="">',
      '<strong>O gancho.</strong> “3 meses de mounjaro, o que realmente achei sem romantizar.” Soa como alguém falando, não como marca.');
    var anuncio = blocoAnuncio();
    anuncio.classList.add('pb-c');
    var post = blocoUgc();
    post.classList.add('pb-d');
    var vida = blocoPequeno('pb-e pb-tom--grafite',
      '<img class="pb-icone pb-icone--foto" src="' + IMG + 'balanca.webp" alt="">',
      '<strong>A vida real.</strong> A balança sobe e desce. O post conta a rotina de quem usa, sem prometer nada.');
    var perseu = blocoPequeno('pb-f pb-tom--marinho',
      '<span class="pb-palavra">Perseu</span>',
      'O Perseu escreve posts assim todo dia, com o app no meio da história, e publica em todas as suas contas, cada uma no melhor horário.');
    var dica = blocoPequeno('pb-g pb-tom--ardosia',
      '<img class="pb-icone pb-icone--foto pb-icone--redondo" src="' + IMG + 'pratos-equilibrados.webp" alt="">',
      '<strong>Mais uma dica.</strong> Fecha com algo útil. Quem se interessou pergunta do app nos comentários.');

    [logos, gancho, anuncio, post, vida, perseu, dica].forEach(function (b, i) {
      b.style.setProperty('--pb-atraso', (i * 60) + 'ms');
      grade.appendChild(b);
    });
    bento.appendChild(grade);
    ugc.appendChild(bento);
    ugc.classList.add('pb-pronto');

    // Entrada suave quando a grade chega na tela.
    if ('IntersectionObserver' in window && !reduzir) {
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (e) {
          if (e.isIntersecting) { bento.classList.add('is-visivel'); io.disconnect(); }
        });
      }, { threshold: 0.12 });
      io.observe(bento);
    } else {
      bento.classList.add('is-visivel');
    }
  }

  function esperar(tentativas) {
    var ugc = document.querySelector('.lp-ugc');
    if (hidratado(ugc)) {
      requestAnimationFrame(function () { setTimeout(montar, 0); });
    } else if (tentativas > 0) {
      setTimeout(function () { esperar(tentativas - 1); }, 50);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { esperar(200); });
  } else {
    esperar(200);
  }
})();

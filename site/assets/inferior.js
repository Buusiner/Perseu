/* Perseu — metade de baixo da página (de "Por que isso não parece anúncio" até o fim).
   Mesmo conteúdo e o mesmo raciocínio, com outra cara: preto com azul Egeu, numerais romanos,
   itálico com serifa nos destaques. Monta depois que o React hidrata e esconde as versões antigas.
   Os estilos estão em /assets/inferior.css. */
(function () {
  var IMG = '/landing/zemly/';

  function hidratado(el) {
    return el && Object.keys(el).some(function (k) { return k.indexOf('__reactFiber') === 0; });
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function txt(raiz, sel) {
    var e = raiz.querySelector(sel);
    return e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  // Logos de marca vêm em duas versões (fundo claro e escuro): fica a de fundo escuro.
  function logo(raiz) {
    if (!raiz) return null;
    var svgs = Array.prototype.slice.call(raiz.querySelectorAll('svg'));
    var s = svgs.filter(function (x) { return !/dark:hidden/.test(x.getAttribute('class') || ''); })[0] || svgs[0];
    if (!s) return null;
    s = s.cloneNode(true);
    s.removeAttribute('width');
    s.removeAttribute('height');
    s.setAttribute('class', 'pi-marca');
    s.setAttribute('aria-hidden', 'true');
    return s;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // Cabeçalho de cada bloco: numeral romano + rótulo, título à esquerda, texto à direita.
  function cabecalho(num, rotulo, titulo, texto, nivel) {
    var c = el('header', 'pi-cab');
    c.innerHTML =
      '<p class="pi-sobre"><span class="pi-num">' + num + '</span>' + esc(rotulo) + '</p>' +
      '<' + (nivel || 'h3') + ' class="pi-h">' + titulo + '</' + (nivel || 'h3') + '>' +
      (texto ? '<p class="pi-lead">' + esc(texto) + '</p>' : '');
    return c;
  }

  // Troca o conteúdo de um bloco antigo pelo novo, sem remover o que o React criou.
  function substituir(antigo, novo) {
    antigo.classList.add('pi-trocado');
    antigo.appendChild(novo);
  }

  /* I. A anatomia do post: o post com marcadores, e cada motivo ao lado. */
  function anatomia() {
    var a = document.querySelector('.lp-anatomia');
    if (!a) return;
    var fundo = a.querySelector('[style*="background-image"]');
    var url = fundo ? fundo.style.backgroundImage : '';
    var motivos = Array.prototype.map.call(a.querySelectorAll('[data-slot="split-back"]'), function (b) {
      var spans = b.querySelectorAll('span');
      return {
        kicker: spans[1] ? spans[1].textContent.trim() : '',
        titulo: txt(b, 'h4'),
        texto: txt(b, '[data-slot="split-description"]')
      };
    });
    if (motivos.length !== 3) return;

    var bloco = el('div', 'pi-bloco pi-anat');
    bloco.appendChild(cabecalho('I', 'A anatomia do post', 'Por que isso <em>não parece</em> anúncio',
      'Cada peça do post tem um motivo. O agente pensa em todas antes de escrever.'));

    var corpo = el('div', 'pi-anat__corpo');
    var lista = el('ol', 'pi-anat__lista');
    motivos.forEach(function (m, i) {
      var li = el('li');
      li.innerHTML =
        '<button type="button" class="pi-anat__item' + (i === 0 ? ' is-ativo' : '') + '" data-i="' + i + '" aria-pressed="' + (i === 0) + '">' +
        '<span class="pi-anat__n" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="pi-anat__kicker">' + esc(m.kicker) + '</span>' +
        '<span class="pi-anat__titulo">' + esc(m.titulo) + '</span>' +
        '<span class="pi-anat__texto">' + esc(m.texto) + '</span></button>';
      lista.appendChild(li);
    });

    var post = el('div', 'pi-anat__post');
    post.setAttribute('data-ativo', '0');
    post.setAttribute('role', 'img');
    post.setAttribute('aria-label', 'A capa de um post UGC: pessoa de moletom preto com capuz tira selfie no espelho, com o texto "3 apps que me fizeram parar de pular o treino".');
    post.innerHTML =
      '<span class="pi-anat__atras pi-anat__atras--3" aria-hidden="true"><span class="pi-anat__cont">3/7</span><span class="pi-anat__linhas"><i></i><i></i></span><span class="pi-anat__tela"><i></i><i></i><i></i><b></b></span></span>' +
      '<span class="pi-anat__atras pi-anat__atras--2" aria-hidden="true"><span class="pi-anat__cont">2/7</span></span>' +
      '<div class="pi-anat__capa" aria-hidden="true">' +
      '<span class="pi-anat__foto"></span>' +
      '<span class="pi-anat__cont">1/7</span>' +
      '<p class="pi-anat__gancho">3 apps que me fizeram parar de pular o treino</p>' +
      '<span class="pi-anat__conta">@rafa.treina</span>' +
      '<span class="pi-anat__alvo pi-anat__alvo--0"></span>' +
      '<span class="pi-anat__alvo pi-anat__alvo--1"></span>' +
      '</div>';
    if (url) post.querySelector('.pi-anat__foto').style.backgroundImage = url;
    [0, 1, 2].forEach(function (i) {
      var p = el('button', 'pi-pino pi-pino--' + i + (i === 0 ? ' is-ativo' : ''), String(i + 1));
      p.type = 'button';
      p.setAttribute('data-i', i);
      p.setAttribute('aria-label', 'Ver o motivo ' + (i + 1) + ': ' + motivos[i].kicker);
      post.appendChild(p);
    });

    function ativar(i) {
      post.setAttribute('data-ativo', i);
      bloco.querySelectorAll('.pi-anat__item').forEach(function (b) {
        var on = b.getAttribute('data-i') === String(i);
        b.classList.toggle('is-ativo', on);
        b.setAttribute('aria-pressed', on);
      });
      post.querySelectorAll('.pi-pino').forEach(function (p) {
        p.classList.toggle('is-ativo', p.getAttribute('data-i') === String(i));
      });
    }
    bloco.addEventListener('click', function (e) {
      var alvo = e.target.closest('[data-i]');
      if (alvo && bloco.contains(alvo)) ativar(alvo.getAttribute('data-i'));
    });
    lista.addEventListener('mouseover', function (e) {
      var alvo = e.target.closest('.pi-anat__item');
      if (alvo) ativar(alvo.getAttribute('data-i'));
    });

    corpo.appendChild(lista);
    corpo.appendChild(post);
    bloco.appendChild(corpo);
    substituir(a, bloco);
  }

  /* II. O método: um livro-razão, uma linha por pesquisa. */
  function metodo() {
    var m = document.querySelector('.lp-metodo');
    if (!m) return;
    var estudos = m.querySelectorAll('.lp-estudo');
    if (!estudos.length) return;
    var bloco = el('div', 'pi-bloco pi-metodo');
    bloco.appendChild(cabecalho('II', 'O método', 'Uma metodologia, <em>não um palpite</em>.',
      txt(m, '.lp-bloco__texto')));
    var livro = el('ol', 'pi-livro');
    estudos.forEach(function (e) {
      var li = el('li', 'pi-livro__linha');
      li.innerHTML =
        '<div class="pi-livro__base"><span>' + esc(txt(e, '.lp-estudo__base')) + '</span><strong>' + esc(txt(e, '.lp-estudo__destaque')) + '</strong></div>' +
        '<div class="pi-livro__regra"><h4>' + esc(txt(e, '.lp-estudo__regra')) + '</h4><p>' + esc(txt(e, '.lp-estudo__texto')) + '</p></div>' +
        '<p class="pi-livro__fonte">' + esc(txt(e, '.lp-estudo__fonte')) + '</p>';
      livro.appendChild(li);
    });
    bloco.appendChild(livro);
    substituir(m, bloco);
  }

  /* III. O caminho: um friso de quatro etapas. */
  function jornada() {
    var j = document.querySelector('.lp-jornada');
    if (!j) return;
    var passos = j.querySelectorAll('.lp-passo');
    if (!passos.length) return;
    var romanos = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    var bloco = el('div', 'pi-bloco pi-jornada');
    bloco.appendChild(cabecalho('III', 'O caminho', 'O caminho inteiro, <em>não só o post</em>',
      txt(j, '.lp-bloco__texto')));
    var friso = el('ol', 'pi-friso');
    passos.forEach(function (p, i) {
      var li = el('li', 'pi-friso__passo');
      li.innerHTML =
        '<span class="pi-friso__num" aria-hidden="true">' + romanos[i] + '</span>' +
        '<h4>' + esc(txt(p, '.lp-passo__titulo')) + '</h4>' +
        '<p>' + esc(txt(p, '.lp-passo__texto')) + '</p>';
      friso.appendChild(li);
    });
    bloco.appendChild(friso);
    substituir(j, bloco);
  }

  /* IV. Os ângulos: um índice de conversas e o post que saiu de cada uma. */
  var SLIDE = {
    ninguemConta: ['ninguem-conta', 'O que ninguém te conta sobre a rotina com mounjaro'],
    planejar: ['planejar-refeicoes', 'Planejar suas refeições vai salvar você, porque com pouca fome qualquer besteira vira “tanto faz”'],
    oQueSentiu: ['app-o-que-sentiu', 'É importante anotar o que sentiu no dia: o processo não é sobre “força”, e sim adaptação'],
    aguaSemVontade: ['agua-sem-vontade', 'Você vai ter que beber água mesmo sem vontade, porque a desidratação pega mais rápido do que você imagina'],
    progresso: ['app-progresso', 'Por isso é muito importante anotar e ir acompanhando o seu progresso diariamente'],
    metaDeAgua: ['meta-de-agua', 'Bater a meta de água é um dos mais importantes'],
    proteina: ['proteina', 'Priorize proteína sempre'],
    aguaEProteina: ['app-agua-e-proteina', 'Acompanhar calorias, proteínas, fibra e o consumo de água é fundamental'],
    musculacao: ['musculacao', 'Musculação evita estagnação e ajuda a manter a evolução'],
    cardioObrigacao: ['cardio-obrigacao', 'O cardio vira obrigação, não escolha: o remédio ajuda, mas quem faz o corpo mudar é você'],
    cardioDiario: ['cardio-diario', 'Rotina diária de cardio é fundamental'],
    metaDeCalorias: ['app-meta-de-calorias', 'Controlar a meta de calorias diárias, porque no início você perde muito o apetite'],
    automatico: ['rotina-no-automatico', 'A aplicação vira parte da sua semana e, quando você vê, já está no automático, como quem escova os dentes'],
    balanca: ['balanca', 'A balança sobe e desce, e isso é normal: retenção, ciclo, alimentação… tudo mexe com o número'],
    anoteTudo: ['app-anote-tudo', 'Anote tudo: enjoo, fome, sono, disposição. Isso mostra como seu corpo reage'],
    suplementos: ['app-suplementos', 'Suplementos ajudam bastante!']
  };
  var ANGULOS = [
    { rotulo: 'O que ninguém conta', para: 'Quem acabou de começar e se sente perdido', slides: ['ninguemConta', 'planejar', 'oQueSentiu', 'aguaSemVontade'] },
    { rotulo: 'A balança que não desce', para: 'Quem trava quando o número não muda', slides: ['balanca', 'progresso', 'metaDeAgua'] },
    { rotulo: 'Comer com pouca fome', para: 'Quem perdeu o apetite e está comendo mal', slides: ['proteina', 'planejar', 'aguaEProteina'] },
    { rotulo: 'Enjoo e sintomas', para: 'Quem sente os efeitos e não sabe se é normal', slides: ['anoteTudo', 'oQueSentiu', 'progresso'] },
    { rotulo: 'Água sem vontade', para: 'Quem esquece de beber água no tratamento', slides: ['aguaSemVontade', 'metaDeAgua', 'aguaEProteina'] },
    { rotulo: 'Treino no tratamento', para: 'Quem quer manter o resultado depois', slides: ['musculacao', 'cardioDiario', 'cardioObrigacao'] },
    { rotulo: 'O remédio não faz sozinho', para: 'Quem acha que a caneta resolve tudo', slides: ['cardioObrigacao', 'musculacao', 'metaDeCalorias'] },
    { rotulo: 'Rotina no automático', para: 'Quem desiste da rotina na segunda semana', slides: ['automatico', 'progresso', 'suplementos'] },
    { rotulo: 'Metas do dia', para: 'Quem quer organizar o dia a dia do tratamento', slides: ['suplementos', 'metaDeCalorias', 'proteina'] }
  ];

  function angulos() {
    var r = document.querySelector('.lp-roda');
    if (!r) return;
    var bloco = el('div', 'pi-bloco pi-angulos');
    bloco.appendChild(cabecalho('IV', 'Os ângulos', 'Um app, <em>dezenas de conversas</em>.',
      'O agente parte do seu app e encontra os ângulos em que um usuário real falaria dele: cada dor, cada dúvida, cada rotina. Escolha um ângulo de um app de acompanhamento do tratamento com GLP-1 e veja o post que saiu dele.'));

    var caixa = el('div', 'pi-ang');
    var lista = el('ul', 'pi-ang__lista');
    ANGULOS.forEach(function (a, i) {
      var li = el('li');
      li.innerHTML =
        '<button type="button" class="pi-ang__item' + (i === 0 ? ' is-ativo' : '') + '" data-a="' + i + '" aria-pressed="' + (i === 0) + '">' +
        '<span class="pi-ang__idx">' + (i < 9 ? '0' : '') + (i + 1) + '</span>' +
        '<span class="pi-ang__rotulo">' + esc(a.rotulo) + '</span>' +
        '<span class="pi-ang__seta" aria-hidden="true">→</span></button>';
      lista.appendChild(li);
    });

    var palco = el('div', 'pi-ang__palco');
    palco.innerHTML =
      '<div class="pi-ang__para"><span>Conversa com</span><strong></strong></div>' +
      '<div class="pi-ang__post" role="group" aria-roledescription="carrossel" aria-label="O post deste ângulo">' +
      '<div class="pi-ang__trilho"></div>' +
      '<span class="pi-ang__cont"></span>' +
      '<button type="button" class="pi-ang__nav pi-ang__nav--antes" aria-label="Slide anterior">‹</button>' +
      '<button type="button" class="pi-ang__nav pi-ang__nav--depois" aria-label="Próximo slide">›</button>' +
      '<div class="pi-ang__pontos" aria-hidden="true"></div>' +
      '</div>' +
      '<p class="pi-ang__vivo sr-only" aria-live="polite"></p>';

    var trilho = palco.querySelector('.pi-ang__trilho');
    var cont = palco.querySelector('.pi-ang__cont');
    var pontos = palco.querySelector('.pi-ang__pontos');
    var para = palco.querySelector('.pi-ang__para strong');
    var vivo = palco.querySelector('.pi-ang__vivo');
    var atual = 0, slide = 0;

    function mostrarSlide(n) {
      var total = trilho.children.length;
      slide = Math.max(0, Math.min(total - 1, n));
      trilho.style.transform = 'translateX(' + (-100 * slide) + '%)';
      cont.textContent = (slide + 1) + '/' + total;
      Array.prototype.forEach.call(pontos.children, function (p, i) { p.classList.toggle('is-ativo', i === slide); });
      palco.querySelector('.pi-ang__nav--antes').disabled = slide === 0;
      palco.querySelector('.pi-ang__nav--depois').disabled = slide === total - 1;
      var img = trilho.children[slide];
      if (img) vivo.textContent = 'Slide ' + (slide + 1) + ' de ' + total + ': ' + img.alt;
    }
    function mostrarAngulo(i) {
      atual = i;
      var a = ANGULOS[i];
      para.textContent = a.para;
      trilho.innerHTML = '';
      pontos.innerHTML = '';
      a.slides.forEach(function (k) {
        var s = SLIDE[k];
        var img = el('img', 'pi-ang__img');
        img.src = IMG + s[0] + '.webp';
        img.alt = s[1];
        img.decoding = 'async';
        img.draggable = false;
        trilho.appendChild(img);
        pontos.appendChild(el('i'));
      });
      lista.querySelectorAll('.pi-ang__item').forEach(function (b) {
        var on = b.getAttribute('data-a') === String(i);
        b.classList.toggle('is-ativo', on);
        b.setAttribute('aria-pressed', on);
      });
      mostrarSlide(0);
    }
    lista.addEventListener('click', function (e) {
      var b = e.target.closest('.pi-ang__item');
      if (b) mostrarAngulo(+b.getAttribute('data-a'));
    });
    palco.querySelector('.pi-ang__nav--antes').addEventListener('click', function () { mostrarSlide(slide - 1); });
    palco.querySelector('.pi-ang__nav--depois').addEventListener('click', function () { mostrarSlide(slide + 1); });
    // Arrastar o post com o dedo
    var x0 = null;
    trilho.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    window.addEventListener('pointerup', function (e) {
      if (x0 == null) return;
      var dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) mostrarSlide(slide + (dx < 0 ? 1 : -1));
    });

    caixa.appendChild(lista);
    caixa.appendChild(palco);
    bloco.appendChild(caixa);
    substituir(r, bloco);
    mostrarAngulo(0);
  }

  /* V. A semana: o calendário de verdade continua; só ganha cabeçalho novo (o resto é CSS). */
  function semana() {
    var linha = document.querySelector('.lp-linhas--como .lp-linha');
    if (!linha || linha.querySelector('.pi-sobre')) return;
    var texto = linha.querySelector('.lp-linha__texto');
    if (!texto) return;
    texto.insertBefore(el('p', 'pi-sobre', '<span class="pi-num">V</span>A semana'), texto.firstChild);
  }

  /* Seções com título do próprio site: só recebem o numeral no rótulo. */
  function numerais() {
    var mapa = [
      ['.lp-receita', 'VI'], ['#agentes', 'VII'], ['#integracoes', 'VIII'], ['#fluxo', 'IX'],
      ['section[aria-labelledby="lp-controle-titulo"]', 'X'], ['#perguntas', 'XI']
    ];
    mapa.forEach(function (m) {
      var sec = document.querySelector(m[0]);
      var sobre = sec && sec.querySelector('.lp-eyebrow');
      if (sobre) sobre.setAttribute('data-num', m[1]);
      if (sec) sec.classList.add('pi-secao');
    });
  }

  /* VII. Os agentes: uma parede de rostos no lugar do carrossel. */
  function agentes() {
    var sec = document.querySelector('#agentes');
    var vitrine = sec && sec.querySelector('.lp-agentes__vitrine');
    if (!vitrine) return;
    var cards = vitrine.querySelectorAll('.lp-agente');
    if (!cards.length) return;
    var parede = el('ul', 'pi-parede');
    cards.forEach(function (c) {
      var foto = c.querySelector('.lp-agente__foto');
      var rede = c.querySelector('.lp-agente__rede .hg-brand-wrap');
      var li = el('li');
      var a = el('a', 'pi-rosto');
      a.href = '/comecar';
      var nome = txt(c, '.lp-agente__nome');
      var conta = txt(c, '.lp-agente__conta');
      var estilo = txt(c, '.lp-agente__estilo');
      a.setAttribute('aria-label', nome + ', ' + conta + (rede ? ' no ' + rede.getAttribute('aria-label') : '') + ': ' + estilo + '. Ver a semana');
      a.innerHTML =
        '<img class="pi-rosto__foto" alt="" loading="lazy" decoding="async" src="' + esc(foto ? (foto.currentSrc || foto.src) : '') + '">' +
        '<span class="pi-rosto__base">' +
        '<span class="pi-rosto__nome">' + esc(nome) + '<span class="pi-rosto__rede"></span></span>' +
        '<span class="pi-rosto__conta">' + esc(conta) + '</span>' +
        '<span class="pi-rosto__estilo">' + esc(estilo) + '</span>' +
        '</span>';
      var marca = logo(rede);
      if (marca) a.querySelector('.pi-rosto__rede').appendChild(marca);
      li.appendChild(a);
      parede.appendChild(li);
    });
    var novo = el('li');
    novo.innerHTML =
      '<a class="pi-rosto pi-rosto--novo" href="/comecar">' +
      '<span class="pi-rosto__mais" aria-hidden="true">+</span>' +
      '<span class="pi-rosto__nome">Crie o seu agente</span>' +
      '<span class="pi-rosto__estilo">Quantos quiser, um para cada conta.</span></a>';
    parede.appendChild(novo);
    vitrine.classList.add('pi-trocado');
    vitrine.appendChild(parede);
  }

  /* VIII. Integrações: onde publica, de um lado; com quem conversa, do outro. */
  function integracoes() {
    var sec = document.querySelector('#integracoes');
    var grade = sec && sec.querySelector('.lp-grade-integracoes');
    if (!grade) return;
    var itens = Array.prototype.map.call(grade.querySelectorAll('.lp-integracao'), function (i) {
      return {
        nome: txt(i, '.lp-integracao__nome'),
        rotulo: txt(i, '.lp-integracao__rotulo'),
        texto: txt(i, '.lp-integracao__texto'),
        logo: logo(i.querySelector('.lp-integracao__logo'))
      };
    });
    if (!itens.length) return;
    var publica = itens.filter(function (i) { return /Publica/i.test(i.rotulo); });
    var conversa = itens.filter(function (i) { return !/Publica/i.test(i.rotulo); });

    var caixa = el('div', 'pi-integ');
    var lado1 = el('div', 'pi-integ__publica');
    lado1.appendChild(el('p', 'pi-integ__rot', 'Publica direto nas suas contas'));
    publica.forEach(function (i) {
      var c = el('article', 'pi-rede');
      c.innerHTML =
        '<span class="pi-rede__logo"></span>' +
        '<h3 class="pi-rede__nome">' + esc(i.nome) + '</h3>' +
        '<p class="pi-rede__estado"><i aria-hidden="true"></i>' + esc(i.rotulo) + '</p>' +
        '<p class="pi-rede__texto">' + esc(i.texto) + '</p>';
      if (i.logo) c.querySelector('.pi-rede__logo').appendChild(i.logo);
      lado1.appendChild(c);
    });
    var lado2 = el('div', 'pi-integ__conversa');
    lado2.appendChild(el('p', 'pi-integ__rot', 'Conversa com os agentes de IA que você já usa'));
    var ul = el('ul', 'pi-ferr');
    conversa.forEach(function (i) {
      var li = el('li', 'pi-ferr__item');
      li.innerHTML =
        '<span class="pi-ferr__logo"></span>' +
        '<span class="pi-ferr__txt"><h3 class="pi-ferr__nome">' + esc(i.nome) + '</h3><span class="pi-ferr__texto">' + esc(i.texto) + '</span></span>' +
        '<span class="pi-ferr__via">' + esc(i.rotulo) + '</span>';
      if (i.logo) li.querySelector('.pi-ferr__logo').appendChild(i.logo);
      ul.appendChild(li);
    });
    lado2.appendChild(ul);
    caixa.appendChild(lado1);
    caixa.appendChild(lado2);
    grade.classList.add('pi-trocado');
    grade.parentNode.insertBefore(caixa, grade.nextSibling);
  }

  /* As linhas de guia do fundo somem quando a metade de baixo começa. */
  function guias() {
    var lp = document.querySelector('.lp');
    var marco = document.querySelector('.lp-anatomia');
    if (!lp || !marco) return;
    var pedido = false;
    function ver() {
      pedido = false;
      lp.classList.toggle('pi-baixo', marco.getBoundingClientRect().top < window.innerHeight * 0.6);
    }
    window.addEventListener('scroll', function () {
      if (!pedido) { pedido = true; requestAnimationFrame(ver); }
    }, { passive: true });
    ver();
  }

  function montar() {
    var lp = document.querySelector('.lp');
    if (!lp || lp.classList.contains('pi-pronto')) return;
    [anatomia, metodo, jornada, angulos, semana, numerais, agentes, integracoes, guias].forEach(function (f) {
      try { f(); } catch (e) { if (window.console) console.warn('Perseu: falha ao montar', f.name, e); }
    });
    lp.classList.add('pi-pronto');
  }

  function esperar(tentativas) {
    var alvo = document.querySelector('.lp-anatomia');
    if (hidratado(alvo) || hidratado(document.querySelector('.lp-hero__lead'))) {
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

// Hero animada: dirige a sequência ligando as classes de cena no .hero.
// O relógio só anda com a aba visível e a hero na tela.
(function () {
  'use strict';

  const hero = document.getElementById('hero');
  if (!hero) return;

  const palco = hero.querySelector('.hero-palco');
  const chat = hero.querySelector('.hero-chat');
  const digitado = hero.querySelector('.hero-digitado');
  const enviar = hero.querySelector('.hero-enviar');
  const logo = hero.querySelector('.hero-logo');
  const cards = hero.querySelectorAll('.hero-card');
  const linhas = hero.querySelectorAll('.hero-linha');
  const rever = hero.querySelector('.hero-rever');
  const pausar = hero.querySelector('.hero-pausar');

  const PEDIDO = 'Cria um post para o meu app e publica no TikTok e no Instagram';
  const CENAS = ['is-chat', 'is-enviado', 'is-morph', 'is-cards', 'is-texto'];
  const PULSO_MS = 160;

  // Posição do centro de cada card em relação ao centro da logo, antes da escala.
  const LAYOUTS = {
    desktop: {
      largura: 1160,
      altura: 360,
      origem: null,
      cards: [[-300, -98], [-482, 0], [-300, 98], [300, -98], [482, 0], [300, 98]],
    },
    mobile: {
      largura: 344,
      altura: 372,
      origem: 62,
      cards: [[-116, 139], [0, 139], [116, 139], [-116, 255], [0, 255], [116, 255]],
    },
  };

  // Ritmo humano: 36 a 50ms por letra, um pouco mais nos espaços e uma pausa antes de "e publica".
  const INICIO_DIGITACAO = 900;
  const marcos = [];
  let soma = INICIO_DIGITACAO;
  for (let i = 0; i < PEDIDO.length; i++) {
    soma += 36 + ((i * 37) % 15);
    if (PEDIDO[i] === ' ') soma += 18;
    if (PEDIDO.startsWith(' e publica', i)) soma += 180;
    marcos.push(soma);
  }
  const FIM_DIGITACAO = soma;

  const ETAPAS = [
    [300, () => hero.classList.add('is-chat')],
    [FIM_DIGITACAO + 200, pulsarEnviar],
    [FIM_DIGITACAO + 420, () => hero.classList.add('is-enviado')],
    [FIM_DIGITACAO + 640, () => hero.classList.add('is-morph')],
    [FIM_DIGITACAO + 1500, () => hero.classList.add('is-cards')],
    [FIM_DIGITACAO + 2600, () => hero.classList.add('is-texto')],
    [FIM_DIGITACAO + 3500, terminar],
  ];

  const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const telaPequena = window.matchMedia('(max-width: 720px)');

  let tempo = 0;
  let anterior = null;
  let quadro = 0;
  let etapa = 0;
  let letras = 0;
  let terminado = false;
  let foraDaTela = false;
  let pausadoPeloUsuario = false;

  function passo(agora) {
    if (anterior !== null) tempo += Math.min(agora - anterior, 64);
    anterior = agora;
    digitar();
    while (etapa < ETAPAS.length && tempo >= ETAPAS[etapa][0]) ETAPAS[etapa++][1]();
    quadro = terminado ? 0 : requestAnimationFrame(passo);
  }

  function digitar() {
    let n = letras;
    while (n < marcos.length && tempo >= marcos[n]) n++;
    if (n === letras) return;
    if (letras === 0) chat.classList.add('tem-texto');
    letras = n;
    digitado.textContent = PEDIDO.slice(0, n);
  }

  function pulsarEnviar() {
    enviar.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(0.9)' }, { transform: 'scale(1)' }],
      { duration: PULSO_MS, easing: 'ease-out' }
    );
  }

  function terminar() {
    terminado = true;
    hero.classList.add('is-final');
  }

  function concluir() {
    letras = PEDIDO.length;
    digitado.textContent = PEDIDO;
    chat.classList.add('tem-texto');
    hero.classList.add(...CENAS);
    etapa = ETAPAS.length;
    parar();
    terminar();
  }

  function parar() {
    cancelAnimationFrame(quadro);
    quadro = 0;
    anterior = null;
  }

  function seguir() {
    if (!terminado && !quadro) quadro = requestAnimationFrame(passo);
  }

  function atualizarPausa() {
    const pausado = document.hidden || foraDaTela || pausadoPeloUsuario;
    hero.classList.toggle('is-pausado', pausado);
    if (pausado) parar();
    else seguir();
  }

  function marcarPausa(valor) {
    pausadoPeloUsuario = valor;
    pausar.setAttribute('aria-pressed', String(valor));
  }

  function reiniciar() {
    parar();
    hero.classList.add('sem-transicao');
    hero.classList.remove(...CENAS, 'is-final');
    chat.classList.remove('tem-texto');
    digitado.textContent = '';
    tempo = 0;
    etapa = 0;
    letras = 0;
    terminado = false;
    marcarPausa(false);
    void hero.offsetWidth; // aplica o estado inicial antes de religar as transições
    hero.classList.remove('sem-transicao');
    atualizarPausa();
  }

  // Lê as medidas e grava as variáveis de posição. Só roda ao carregar e ao redimensionar.
  function medir() {
    const layout = telaPequena.matches ? LAYOUTS.mobile : LAYOUTS.desktop;
    const k = Math.min(1, palco.clientWidth / layout.largura);
    const altura = layout.altura * k;
    const origem = layout.origem === null ? altura / 2 : layout.origem * k;
    const logoLado = logo.offsetWidth * k;
    const chatLargura = chat.offsetWidth;
    const chatAltura = chat.offsetHeight;

    palco.style.height = altura + 'px';
    const visivel = Math.min(window.innerHeight, hero.offsetHeight);
    const desce = Math.max(0, visivel / 2 - (palco.offsetTop + altura / 2));

    hero.style.setProperty('--k', k);
    hero.style.setProperty('--origem-y', origem + 'px');
    hero.style.setProperty('--desce', desce + 'px');
    hero.style.setProperty('--morph-dy', origem - altura / 2 + 'px');
    hero.style.setProperty('--sx', logoLado / chatLargura);
    hero.style.setProperty('--sy', logoLado / chatAltura);

    layout.cards.forEach(([x, y], i) => {
      cards[i].style.setProperty('--x', x + 'px');
      cards[i].style.setProperty('--y', y + 'px');
      linhas[i].style.setProperty('--len', Math.hypot(x, y) + 'px');
      linhas[i].style.setProperty('--a', Math.atan2(y, x) + 'rad');
    });
  }

  let quadroMedida = 0;
  function medirNoProximoQuadro() {
    cancelAnimationFrame(quadroMedida);
    quadroMedida = requestAnimationFrame(medir);
  }

  medir();
  window.addEventListener('resize', medirNoProximoQuadro);
  if (document.fonts) document.fonts.ready.then(medirNoProximoQuadro);

  new IntersectionObserver(([entrada]) => {
    foraDaTela = !entrada.isIntersecting;
    atualizarPausa();
  }).observe(hero);
  document.addEventListener('visibilitychange', atualizarPausa);

  // Quem navega pelo teclado não espera a animação: o foco mostra a cena final.
  hero.addEventListener('focusin', (e) => {
    if (!terminado && !e.target.closest('.hero-controles')) concluir();
  });
  rever.addEventListener('click', reiniciar);
  pausar.addEventListener('click', () => {
    marcarPausa(!pausadoPeloUsuario);
    atualizarPausa();
  });

  movimentoReduzido.addEventListener('change', (e) => {
    if (e.matches) concluir();
  });

  if (movimentoReduzido.matches) concluir();
  else atualizarPausa();
})();

// Sequência da hero: o pedido é digitado no chat, o quadro de agendamento sobe e cada conta
// passa de "Agendando" para "Agendado". Um relógio só, que anda apenas com a hero visível, conduz tudo.

import { soltarOnda, pausarEspiral } from './espiral.js?v=1';

const hero = document.querySelector('.hero');
const palco = hero.querySelector('.hero-palco');
const chat = hero.querySelector('.hero-chat');
const digitado = hero.querySelector('.hero-digitado');
const enviar = hero.querySelector('.hero-enviar');
const autor = hero.querySelector('.hero-autor');
const fila = hero.querySelector('.hero-lista-fila');
const feito = hero.querySelector('.hero-lista-feito');
const [contaFila, contaFeito] = hero.querySelectorAll('.hero-conta');
const nomeFila = hero.querySelector('.hero-coluna-nome');
const vazia = hero.querySelector('.hero-coluna-vazia');
const posts = [...hero.querySelectorAll('.hero-post')];
// Os 3 últimos ficam em "Agendando": 4 agendados cabem na coluna sem vazar
const AGENDAR = posts.length - 3;
const botaoPausar = hero.querySelector('.hero-pausar');
const botaoRever = hero.querySelector('.hero-rever');
const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');
const telaEstreita = matchMedia('(max-width: 720px)');

const PEDIDO = 'Posta esse vídeo amanhã às 19h nas minhas 7 contas';
const PAUSA_NA_LETRA = PEDIDO.indexOf(' nas');
const LARGURA_QUADRO = 1060;

// Instante em que cada letra aparece: ritmo humano, um pouco mais lento nos espaços e antes de "nas"
const tempos = [];
let instante = 900;
for (let i = 0; i < PEDIDO.length; i++) {
  instante += 38 + ((i * 37) % 17) + (PEDIDO[i] === ' ' ? 22 : 0) + (i === PAUSA_NA_LETRA ? 220 : 0);
  tempos.push(instante);
}
const FIM_DIGITACAO = instante;

const MIRA = FIM_DIGITACAO + 250;
const CLIQUE = FIM_DIGITACAO + 900;
const ENVIO = CLIQUE + 200;
const QUADRO = ENVIO + 80;
const LISTA = QUADRO + 380;
const ENTRADA = 90;
const PRIMEIRO_AGENDA = LISTA + 1300;
// Maior que o voo: um card só sai depois que o anterior chegou
const INTERVALO_AGENDA = 1300;
const DURACAO_VOO = 1000;
const FIM = PRIMEIRO_AGENDA + INTERVALO_AGENDA * (AGENDAR - 1) + DURACAO_VOO;

const CENAS = [
  [100, 'is-texto'],
  [300, 'is-chat'],
  [MIRA, 'is-mira'],
  [ENVIO, 'is-enviado'],
  [QUADRO, 'is-quadro'],
  [LISTA, 'is-lista'],
  [FIM, 'is-final'],
];

let relogio = 0;
let ultimoQuadro = null;
let quadro = 0;
let letras = 0;
let clicou = false;
let agendados = 0;
let k = 1;
let estreito = telaEstreita.matches;
const voos = new Map();
let naTela = true;
let pausaPedida = false;

function rodando() {
  return !document.hidden && naTela && !pausaPedida && !movimentoReduzido.matches;
}

function passo(agora) {
  quadro = 0;
  const dt = ultimoQuadro === null ? 0 : Math.min(agora - ultimoQuadro, 64);
  ultimoQuadro = agora;
  relogio += dt;
  avancar();
  if (rodando()) quadro = requestAnimationFrame(passo);
}

function escrever(elemento, texto) {
  if (elemento.textContent !== texto) elemento.textContent = texto;
}

function avancar() {
  while (letras < PEDIDO.length && relogio >= tempos[letras]) letras++;
  escrever(digitado, PEDIDO.slice(0, letras));
  chat.classList.toggle('tem-texto', letras > 0);

  for (const [inicio, classe] of CENAS) hero.classList.toggle(classe, relogio >= inicio);

  if (!clicou && relogio >= CLIQUE) {
    clicou = true;
    const aperto = { duration: 160, easing: 'ease-out' };
    enviar.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.88)' }, { transform: 'scale(1)' }], aperto);
    autor.firstElementChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.85)' }, { transform: 'scale(1)' }], aperto);
  }

  while (agendados < AGENDAR && relogio >= PRIMEIRO_AGENDA + agendados * INTERVALO_AGENDA) {
    agendar(posts[agendados]);
    soltarOnda();
    agendados++;
  }

  const entraram = relogio < LISTA ? 0 : Math.min(Math.floor((relogio - LISTA) / ENTRADA) + 1, posts.length);
  escrever(contaFila, String(estreito ? entraram : entraram - agendados));
  escrever(contaFeito, String(agendados));
  escrever(nomeFila, estreito && relogio >= FIM ? 'Agendado' : 'Agendando');

  desenharVoos();
}

// FLIP: mede onde cada card está, muda o card de coluna e anima de onde ele estava até o lugar novo
function agendar(post) {
  post.classList.add('is-feito');
  if (!estreito) mover(() => feito.append(post), [post]);
}

function mover(mudar, sobem) {
  const antes = new Map(posts.map((p) => [p, p.getBoundingClientRect()]));
  const vaziaAntes = vazia.getBoundingClientRect().top;
  mudar();
  // Mesmo tempo e curva do voo dos cards, para a frase não subir antes deles
  deslizarVazia(vaziaAntes, DURACAO_VOO, 'cubic-bezier(0.65, 0, 0.35, 1)');
  for (const p of posts) p.style.transform = '';
  for (const p of posts) {
    const a = antes.get(p);
    const b = p.getBoundingClientRect();
    const dx = (a.left - b.left) / k;
    const dy = (a.top - b.top) / k;
    if (Math.abs(dx) + Math.abs(dy) > 0.5 && !p.classList.contains('is-oculto')) voos.set(p, { dx, dy, inicio: relogio, sobe: sobem.includes(p) });
  }
}

// "Nada mais para agendar" fica logo abaixo da fila e desliza até o lugar novo quando ela muda de tamanho
function deslizarVazia(antes, duration = 450, easing = 'cubic-bezier(0.22, 1, 0.36, 1)') {
  const dy = (antes - vazia.getBoundingClientRect().top) / k;
  if (Math.abs(dy) > 0.5) {
    vazia.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration, easing });
  }
}

function desenharVoos() {
  for (const [post, voo] of voos) {
    const t = Math.min(Math.max((relogio - voo.inicio) / DURACAO_VOO, 0), 1);
    if (t >= 1) {
      post.style.transform = '';
      post.classList.remove('is-voando');
      voos.delete(post);
      continue;
    }
    // Suave na saída e na chegada
    const resto = 1 - (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
    const escala = voo.sobe ? 1 + 0.03 * Math.sin(Math.PI * t) : 1;
    post.classList.toggle('is-voando', voo.sobe);
    post.style.transform =
      `translate(${(voo.dx * resto).toFixed(1)}px, ${(voo.dy * resto).toFixed(1)}px) scale(${escala.toFixed(3)})`;
  }
}

function pararVoos() {
  voos.clear();
  for (const p of posts) {
    p.style.transform = '';
    p.classList.remove('is-voando');
  }
}

// Põe cada card na coluna do seu estado, na ordem das contas
function arrumar() {
  pararVoos();
  for (const p of posts) (p.classList.contains('is-feito') && !estreito ? feito : fila).append(p);
}

function semTransicao(mudar) {
  hero.classList.add('sem-transicao');
  mudar();
  void hero.offsetWidth;
  hero.classList.remove('sem-transicao');
}

function concluir() {
  if (relogio >= FIM) return;
  semTransicao(() => {
    relogio = FIM;
    clicou = true;
    avancar();
    pararVoos();
  });
}

function reiniciar() {
  semTransicao(() => {
    relogio = 0;
    letras = 0;
    clicou = false;
    agendados = 0;
    giro++;
    for (const p of posts) {
      p.classList.remove('is-feito');
      p.style.opacity = '';
      p.classList.remove('is-oculto');
    }
    arrumar();
    avancar();
  });
  pausaPedida = false;
  botaoPausar.setAttribute('aria-pressed', 'false');
  atualizarPausa();
}

function atualizarPausa() {
  const ativo = rodando();
  hero.classList.toggle('is-pausado', !ativo);
  pausarEspiral(pausaPedida);
  if (ativo && !quadro) {
    ultimoQuadro = null;
    quadro = requestAnimationFrame(passo);
  } else if (!ativo && quadro) {
    cancelAnimationFrame(quadro);
    quadro = 0;
  }
}

function medir() {
  if (estreito !== telaEstreita.matches) {
    estreito = telaEstreita.matches;
    arrumar();
    avancar();
  }
  k = estreito ? 1 : Math.min(palco.clientWidth / LARGURA_QUADRO, 1);
  hero.style.setProperty('--k', k.toFixed(3));
  const alvoX = enviar.offsetLeft + enviar.offsetWidth * 0.55;
  const alvoY = enviar.offsetTop + enviar.offsetHeight * 0.55;
  hero.style.setProperty('--mira-x', `${(alvoX - autor.offsetLeft).toFixed(1)}px`);
  hero.style.setProperty('--mira-y', `${(alvoY - autor.offsetTop).toFixed(1)}px`);
}

let medindo = 0;
addEventListener('resize', () => {
  cancelAnimationFrame(medindo);
  medindo = requestAnimationFrame(medir);
});
document.fonts?.ready.then(medir);

document.addEventListener('visibilitychange', atualizarPausa);
new IntersectionObserver(([entrada]) => {
  naTela = entrada.isIntersecting;
  atualizarPausa();
}).observe(hero);

botaoPausar.addEventListener('click', () => {
  pausaPedida = !pausaPedida;
  botaoPausar.setAttribute('aria-pressed', String(pausaPedida));
  atualizarPausa();
});
botaoRever.addEventListener('click', reiniciar);

movimentoReduzido.addEventListener('change', () => {
  if (movimentoReduzido.matches) concluir();
  atualizarPausa();
});

medir();
avancar();
if (movimentoReduzido.matches) concluir();
atualizarPausa();

// Depois do pedido, a cada vídeo novo a agenda gira: os 2 agendados mais antigos somem, os 2 da fila
// ganham o selo, sobem para "Agendado" e 2 posts novos (título sorteado) entram na fila.
const TITULOS = [
  'Lançamento: conheça o app', '3 coisas que o app faz', 'Bastidores do lançamento', 'Tour rápido pelo app',
  'Antes e depois com o app', 'Chegou! Baixe hoje', 'Seu dia mais leve', 'Como começar em 1 minuto',
  'O app que faltava na sua rotina', 'Por que criamos o app', 'Novidade no ar', 'Dica rápida do app',
  'Sua semana organizada', 'Um dia usando o app', 'O que mudou com o app', 'Primeiros passos no app',
];
let giro = 0;

function sortear(post) {
  const usados = posts.map((p) => p.querySelector('.hero-post-titulo').textContent);
  const livres = TITULOS.filter((x) => !usados.includes(x));
  post.querySelector('.hero-post-titulo').textContent = livres[Math.floor(Math.random() * livres.length)];
}

function girarAgenda() {
  if (estreito || relogio < FIM || !rodando()) return;
  const este = ++giro;
  const depois = (ms, f) => setTimeout(() => este === giro && f(), ms);
  const saem = [...feito.children].slice(0, 2);
  const sobem = [...fila.children].filter((p) => p.style.opacity !== '0').slice(0, 2);
  // Um por vez: some o agendado mais antigo, o primeiro da fila ganha o selo e sobe; repete; depois entram os novos
  saem.forEach((sai, n) => {
    const t0 = n * 2800;
    depois(t0, () => sai.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' }));
    depois(t0 + 320, () => {
      sai.style.opacity = '0';
      sai.classList.remove('is-feito');
      sortear(sai);
      mover(() => {
        sai.classList.add('is-oculto');
        fila.append(sai);
      }, []);
      sobem[n].classList.add('is-feito');
    });
    // Só sobe depois que os agendados terminaram de subir (320 + voo), sem interromper o voo deles
    depois(t0 + 320 + DURACAO_VOO + 100, () => mover(() => feito.append(sobem[n]), [sobem[n]]));
    // Entrada: primeiro a frase desce e abre o espaço, depois o card aparece nele
    depois(5500 + n * 1000, () => {
      const antes = vazia.getBoundingClientRect().top;
      sai.classList.remove('is-oculto');
      deslizarVazia(antes);
    });
    depois(5950 + n * 1000, () => {
      sai.style.opacity = '';
      sai.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'ease-out' });
    });
  });
}

// Vídeo da hero: a cada volta da barra, troca a capa e o nome do arquivo.
const videoHero = document.querySelector('.hero-video');
if (videoHero) {
  const capas = [
    ['/landing/hero-capa-1.jpg', 'lancamento.mp4'],
    ['/landing/hero-capa-2.jpg', 'novidade.mp4'],
    ['/landing/hero-capa-3.jpg', 'estreia.mp4'],
    ['/landing/hero-capa-4.jpg', 'teaser.mp4'],
  ];
  const img = videoHero.querySelector('.hero-video-capa');
  const nome = videoHero.querySelector('.hero-video-nome');
  let atual = 0;
  capas.slice(1).forEach(([src]) => { new Image().src = src; });
  videoHero.querySelector('.hero-video-barra').addEventListener('animationiteration', () => {
    atual = (atual + 1) % capas.length;
    girarAgenda();
    troca(...capas[atual]);
  });

  // Cross-fade: a capa nova entra por cima da antiga já decodificada, sem mostrar o fundo entre as duas
  const topo = img.cloneNode();
  topo.style.opacity = '0';
  img.after(topo);
  async function troca(src, texto) {
    topo.src = src;
    await topo.decode().catch(() => {});
    topo.style.opacity = '1';
    nome.textContent = texto;
    setTimeout(async () => {
      img.src = src;
      await img.decode().catch(() => {});
      topo.style.transition = 'none';
      topo.style.opacity = '0';
      void topo.offsetWidth;
      topo.style.transition = '';
    }, 500);
  }
}

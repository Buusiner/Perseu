// Sequência da hero: pedido digitado, a barra se condensa na logo e as janelas entram em órbita 3D.
// Um relógio só, que anda apenas com a hero visível, liga as cenas e move os cards a cada quadro.

const hero = document.querySelector('.hero');
const palco = hero.querySelector('.hero-palco');
const pedido = hero.querySelector('.hero-pedido');
const digitado = hero.querySelector('.hero-digitado');
const enviar = hero.querySelector('.hero-enviar');
const logo = hero.querySelector('.hero-logo');
const cards = [...hero.querySelectorAll('.hero-card')];
const botaoPausar = hero.querySelector('.hero-pausar');
const botaoRever = hero.querySelector('.hero-rever');
const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');
const telaEstreita = matchMedia('(max-width: 720px)');

const PEDIDO = 'Cria um post para o meu app e publica no TikTok e no Instagram';
const PAUSA_NA_LETRA = PEDIDO.indexOf(' e publica');

// Instante em que cada letra aparece: ritmo humano, um pouco mais lento nos espaços e antes de "e publica"
const tempos = [];
let instante = 800;
for (let i = 0; i < PEDIDO.length; i++) {
  instante += 36 + ((i * 37) % 15) + (PEDIDO[i] === ' ' ? 18 : 0) + (i === PAUSA_NA_LETRA ? 180 : 0);
  tempos.push(instante);
}
const FIM_DIGITACAO = instante;

const INICIO_VOO = FIM_DIGITACAO + 1150;
const DURACAO_VOO = 1100;
const INTERVALO_VOO = 95;
const FIM = INICIO_VOO + INTERVALO_VOO * (cards.length - 1) + DURACAO_VOO;
const PULSO = FIM_DIGITACAO + 200;
const TEMPO_FOCO = 2600;
const UMA_VOLTA = 60000;
const ANGULO_INICIAL = (-5 * Math.PI) / 6;

const CENAS = [
  [100, 'is-texto'],
  [300, 'is-pedido'],
  [FIM_DIGITACAO + 420, 'is-enviado'],
  [FIM_DIGITACAO + 640, 'is-condensa'],
  [FIM_DIGITACAO + 960, 'is-logo'],
  [FIM, 'is-final'],
];

// Elipse da órbita em px, antes da escala --k (que vai até maximo): rx e ry no plano da tela, rz na profundidade, cy sobe o anel.
// As janelas inclinam conforme o lado em que estão (inclinaY, inclinaX, inclinaZ, em graus).
const ORBITAS = {
  larga: {
    largura: 600, altura: 400, maximo: 1.3, rx: 223, ry: 122, cy: -35, rz: 116,
    inclinaY: 24, inclinaX: 16, inclinaZ: 6, escala: 0.62, foco: 0.26, avanca: 40,
  },
  estreita: {
    largura: 440, altura: 400, maximo: 1, rx: 155, ry: 118, cy: -20, rz: 90,
    inclinaY: 20, inclinaX: 14, inclinaZ: 5, escala: 0.62, foco: 0.18, avanca: 30,
  },
};

let orbita = ORBITAS.larga;
let relogio = 0;
let ultimoQuadro = null;
let quadro = 0;
let letras = 0;
let pulsou = false;
let focoAtual = -1;
const focos = cards.map(() => 0);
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
  avancar(dt);
  if (rodando()) quadro = requestAnimationFrame(passo);
}

function avancar(dt) {
  while (letras < PEDIDO.length && relogio >= tempos[letras]) letras++;
  if (digitado.textContent.length !== letras) {
    digitado.textContent = PEDIDO.slice(0, letras);
    pedido.classList.toggle('tem-texto', letras > 0);
  }

  for (const [inicio, classe] of CENAS) hero.classList.toggle(classe, relogio >= inicio);

  if (!pulsou && relogio >= PULSO) {
    pulsou = true;
    enviar.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(0.9)' }, { transform: 'scale(1)' }],
      { duration: 160, easing: 'ease-out' },
    );
  }

  atualizarFoco();
  desenharCards(dt);
}

// Depois da entrada, uma janela por vez cresce, ganha a borda de acento e roda a sua micro-animação
function atualizarFoco() {
  const indice = relogio < FIM ? -1 : Math.floor((relogio - FIM) / TEMPO_FOCO) % cards.length;
  if (indice === focoAtual) return;
  focoAtual = indice;
  cards.forEach((card, i) => card.classList.toggle('is-foco', i === indice));
}

function desenharCards(dt) {
  if (relogio < INICIO_VOO) return;
  const parado = movimentoReduzido.matches;
  const giro = parado ? 0 : ((relogio - INICIO_VOO) / UMA_VOLTA) * Math.PI * 2;
  const aproxima = 1 - Math.exp(-dt / 220);

  cards.forEach((card, i) => {
    const progresso = Math.min(Math.max((relogio - INICIO_VOO - i * INTERVALO_VOO) / DURACAO_VOO, 0), 1);
    const voo = 1 - (1 - progresso) ** 4;
    focos[i] += ((i === focoAtual ? 1 : 0) - focos[i]) * aproxima;

    const angulo = ANGULO_INICIAL + giro + (i * Math.PI) / 3;
    const cos = Math.cos(angulo);
    const sen = Math.sin(angulo);
    const flutua = parado ? 0 : Math.sin(relogio / (900 + i * 137)) * 3;

    const x = orbita.rx * cos * voo;
    const y = (orbita.cy + orbita.ry * sen + flutua) * voo;
    const z = (orbita.rz * sen + orbita.avanca * focos[i]) * voo - 200 * (1 - voo);
    const escala = (orbita.escala + orbita.foco * focos[i]) * (0.35 + 0.65 * voo);

    card.style.transform =
      `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) ` +
      `rotateY(${(-orbita.inclinaY * cos).toFixed(2)}deg) rotateX(${(orbita.inclinaX * sen).toFixed(2)}deg) ` +
      `rotateZ(${(-orbita.inclinaZ * cos).toFixed(2)}deg) scale(${escala.toFixed(3)})`;
    card.style.opacity = Math.min(progresso * 2.5, 1).toFixed(3);
  });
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
    pulsou = true;
    avancar(0);
  });
}

function reiniciar() {
  semTransicao(() => {
    relogio = 0;
    letras = 0;
    pulsou = false;
    focoAtual = -1;
    focos.fill(0);
    digitado.textContent = '';
    pedido.classList.remove('tem-texto');
    cards.forEach((card) => {
      card.style.opacity = '0';
      card.classList.remove('is-foco');
    });
    avancar(0);
  });
  pausaPedida = false;
  botaoPausar.setAttribute('aria-pressed', 'false');
  atualizarPausa();
}

function atualizarPausa() {
  const ativo = rodando();
  hero.classList.toggle('is-pausado', !ativo);
  if (ativo && !quadro) {
    ultimoQuadro = null;
    quadro = requestAnimationFrame(passo);
  } else if (!ativo && quadro) {
    cancelAnimationFrame(quadro);
    quadro = 0;
  }
}

function medir() {
  orbita = telaEstreita.matches ? ORBITAS.estreita : ORBITAS.larga;
  const k = Math.min(palco.clientWidth / orbita.largura, palco.clientHeight / orbita.altura, orbita.maximo);
  const inicioLogo = pedido.offsetHeight / (logo.offsetWidth * k);
  hero.style.setProperty('--k', k.toFixed(3));
  hero.style.setProperty('--logo-inicio', inicioLogo.toFixed(3));
  if (!rodando()) desenharCards(0);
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

// Quem navega pelo teclado não espera a sequência: vai direto para a cena final
hero.addEventListener('focusin', (evento) => {
  if (!evento.target.closest('.hero-controles')) concluir();
});

movimentoReduzido.addEventListener('change', () => {
  if (movimentoReduzido.matches) concluir();
  atualizarPausa();
});

medir();
avancar(0);
if (movimentoReduzido.matches) concluir();
atualizarPausa();

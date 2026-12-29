// Peças comuns dos desenhos em pontos (coluna.js, paisagens.js e ondas.js)

export const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const suave = (a, b, v) => { const t = limitar((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function acaso(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function ruido(x, y) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = suave(0, 1, x - i);
  const v = suave(0, 1, y - j);
  const cima = acaso(i, j) * (1 - u) + acaso(i + 1, j) * u;
  const baixo = acaso(i, j + 1) * (1 - u) + acaso(i + 1, j + 1) * u;
  return cima * (1 - v) + baixo * v;
}

// Uma volta do meandro, na ordem em que a linha é traçada, em casas de 2 x 2 pontos
export const VOLTA = 6;
const TRACO = [
  [0, 5], [0, 4], [0, 3], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [3, 3], [2, 3], [2, 2],
  [1, 5], [2, 5], [3, 5], [4, 5], [5, 5],
];

// A faixa de meandro inteira, com o topo em y. A ordem de cada ponto serve para um brilho percorrer a linha
export function tracarMeandro(largura, y, passo) {
  const casa = passo * 2;
  const voltas = Math.ceil(largura / (casa * VOLTA)) + 1;
  const sobra = (largura - voltas * casa * VOLTA) / 2;
  const pontos = [];
  for (let v = 0; v < voltas; v++) {
    TRACO.forEach(([cx, cy], ordem) => {
      for (const [dx, dy] of [[0.5, 0.5], [1.5, 0.5], [0.5, 1.5], [1.5, 1.5]]) {
        pontos.push({ x: sobra + (v * VOLTA + cx) * casa + dx * passo, y: y + cy * casa + dy * passo, ordem: v + ordem / TRACO.length });
      }
    });
  }
  return pontos;
}

const INTERVALO = 48;
const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');

// Mantém um canvas em dia com o seu tamanho e o anima só enquanto está na tela.
// parado é o instante mostrado a quem pediu menos movimento.
export function animar(canvas, { parado, montar, desenhar }) {
  const contexto = canvas.getContext('2d');
  let largura = 0;
  let altura = 0;
  let tempo = 0;
  let ultimo = null;
  let pedido = 0;
  let naTela = false;

  const pintar = () => {
    contexto.clearRect(0, 0, largura, altura);
    desenhar(contexto, movimentoReduzido.matches ? parado : tempo, largura, altura);
  };

  function andar(agora) {
    pedido = requestAnimationFrame(andar);
    if (ultimo !== null && agora - ultimo < INTERVALO) return;
    tempo += ultimo === null ? 0 : Math.min(agora - ultimo, 100) / 1000;
    ultimo = agora;
    pintar();
  }

  function ritmo() {
    cancelAnimationFrame(pedido);
    ultimo = null;
    if (!largura) return;
    if (movimentoReduzido.matches) pintar();
    else if (naTela) pedido = requestAnimationFrame(andar);
  }

  new ResizeObserver(() => {
    largura = canvas.clientWidth;
    altura = canvas.clientHeight;
    if (!largura) return;
    const densidade = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(largura * densidade);
    canvas.height = Math.round(altura * densidade);
    contexto.setTransform(densidade, 0, 0, densidade, 0, 0);
    montar(largura, altura);
    pintar();
    ritmo();
  }).observe(canvas);
  new IntersectionObserver((avisos) => {
    naTela = avisos.at(-1).isIntersecting;
    ritmo();
  }).observe(canvas);
  movimentoReduzido.addEventListener('change', ritmo);
}

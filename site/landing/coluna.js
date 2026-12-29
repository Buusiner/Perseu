// Fundo do login: uma coluna jônica diante do céu e uma faixa de meandro no chão, em pontos.
// O tamanho de cada ponto é a sombra naquele lugar. As nuvens passam, a luz gira em volta da coluna
// e um brilho percorre o meandro.

const canvas = document.querySelector('.login-coluna');
const contexto = canvas.getContext('2d');
const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');
const estilo = getComputedStyle(document.documentElement);
const TONS = ['--azul-ceu', '--azul', '--azul-fundo'].map((nome) => estilo.getPropertyValue(nome).trim());

const PASSO = 5;
const CANELURAS = 7;
const INTERVALO = 32;
const ABERTURA = 1.6;
// Quadro parado de quem pediu menos movimento
const INSTANTE_PARADO = 9;

// Uma volta do meandro, na ordem em que a linha é traçada, em casas de 2 x 2 pontos
const VOLTA = 6;
const TRACO = [
  [0, 5], [0, 4], [0, 3], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [3, 3], [2, 3], [2, 2],
  [1, 5], [2, 5], [3, 5], [4, 5], [5, 5],
];
const CASA = PASSO * 2;
const FIM_DO_TEXTO = 440;

let largura = 0;
let altura = 0;
let ceu = [];
let coluna = [];
let meandro = [];
let tempo = 0;
let ultimo = null;
let pedido = 0;

const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (a, b, v) => { const t = limitar((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function acaso(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function ruido(x, y) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = suave(0, 1, x - i);
  const v = suave(0, 1, y - j);
  const cima = acaso(i, j) * (1 - u) + acaso(i + 1, j) * u;
  const baixo = acaso(i, j + 1) * (1 - u) + acaso(i + 1, j + 1) * u;
  return cima * (1 - v) + baixo * v;
}

// Capitel e base são desenhados numa tela pequena, com um pixel por ponto, e lidos de volta como sombra
function esculpir(eixo, raio, topo, chao) {
  const NITIDEZ = 4;
  const grande = new OffscreenCanvas(Math.ceil(largura / PASSO) * NITIDEZ, Math.ceil(altura / PASSO) * NITIDEZ);
  const c = grande.getContext('2d');
  const k = (raio / PASSO) * NITIDEZ;
  const tinta = (v) => `rgb(0 0 0 / ${v})`;

  c.setTransform(k, 0, 0, k, (eixo / PASSO) * NITIDEZ, (topo / PASSO) * NITIDEZ);
  c.lineCap = 'round';
  c.fillStyle = tinta(0.55);
  c.fillRect(-1.3, 0, 2.6, 0.15);
  c.fillStyle = tinta(0.24);
  c.fillRect(-1.1, 0.2, 2.2, 0.46);
  c.fillStyle = tinta(0.6);
  c.beginPath();
  c.ellipse(0, 0.62, 0.72, 0.36, 0, 0, Math.PI);
  c.fill();
  c.strokeStyle = tinta(0.95);
  c.lineWidth = 0.09;
  c.beginPath();
  c.moveTo(-1.1, 0.2);
  c.lineTo(1.1, 0.2);
  c.stroke();
  for (const lado of [-1, 1]) {
    const x = lado * 1.1;
    c.save();
    c.beginPath();
    c.arc(x, 0.8, 0.62, 0, Math.PI * 2);
    c.clip();
    c.clearRect(x - 0.7, 0, 1.4, 1.6);
    c.fillStyle = tinta(0.12);
    c.fill();
    c.restore();
    c.beginPath();
    for (let i = 0; i <= 90; i++) {
      const p = i / 90;
      const giro = -Math.PI / 2 + lado * p * Math.PI * 4;
      const r = 0.58 * (1 - p) ** 0.9 + 0.04;
      c.lineTo(x + Math.cos(giro) * r, 0.8 + Math.sin(giro) * r);
    }
    c.stroke();
  }
  c.fillStyle = tinta(0.85);
  c.fillRect(-0.86, 1.1, 1.72, 0.09);

  c.setTransform(k, 0, 0, k, (eixo / PASSO) * NITIDEZ, (chao / PASSO) * NITIDEZ);
  const toro = (meia, cima, alto) => {
    const g = c.createLinearGradient(0, cima, 0, cima + alto);
    g.addColorStop(0, tinta(0.25));
    g.addColorStop(1, tinta(0.95));
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(-meia, cima, meia * 2, alto, alto / 2);
    c.fill();
  };
  toro(1.12, -0.78, 0.2);
  c.fillStyle = tinta(0.8);
  c.fillRect(-1.02, -0.57, 2.04, 0.08);
  toro(1.28, -0.48, 0.26);
  c.fillStyle = tinta(0.55);
  c.fillRect(-1.4, -0.21, 2.8, 0.21);

  const pequena = new OffscreenCanvas(grande.width / NITIDEZ, grande.height / NITIDEZ);
  const p = pequena.getContext('2d');
  p.imageSmoothingQuality = 'high';
  p.drawImage(grande, 0, 0, pequena.width, pequena.height);
  return p.getImageData(0, 0, pequena.width, pequena.height);
}

function montar() {
  const faixa = altura - CASA * (VOLTA + 1);
  const raio = limitar(largura * 0.112, 60, 120);
  // Em quadro estreito a coluna vai para a direita, cortada pela borda, e não passa atrás do texto
  const eixo = Math.max(largura * 0.8, FIM_DO_TEXTO + raio);
  const topo = 30;
  const chao = faixa - CASA;
  const fusteTopo = topo + raio * 1.19;
  const fusteChao = chao - raio * 0.78;
  const pecas = esculpir(eixo, raio, topo, chao);

  // O céu usa uma grade duas vezes maior que a da coluna: a diferença dá profundidade
  const meiaFuste = (y) => raio * (0.82 + 0.16 * suave(fusteTopo, fusteChao, y));
  const silhueta = (y) => {
    if (y < topo - PASSO) return -Infinity;
    if (y > fusteChao) return raio * 1.4;
    const d = (y - topo - raio * 0.8) / (raio * 0.66);
    const voluta = Math.abs(d) < 1 ? raio * (1.1 + 0.66 * Math.sqrt(1 - d * d)) : 0;
    return Math.max(y < topo + raio * 0.2 ? raio * 1.3 : meiaFuste(y), voluta);
  };
  // O céu começa depois do texto e fica mais cheio para a direita e para baixo
  const inicio = Math.max(0.46, FIM_DO_TEXTO / largura);
  ceu = [];
  for (let y = CASA / 2; y < faixa - CASA; y += CASA) {
    for (let x = CASA / 2; x < largura; x += CASA) {
      const u = x / largura;
      const v = y / faixa;
      if (Math.abs(x - eixo) < silhueta(y) + PASSO * 1.5) continue;
      const denso = suave(inicio, inicio + 0.42, u + Math.max(0, v - 0.35) * 0.3);
      if (denso > 0) ceu.push({ x, y, denso });
    }
  }

  coluna = [];
  for (let j = 0; j < pecas.height; j++) {
    for (let i = 0; i < pecas.width; i++) {
      const x = (i + 0.5) * PASSO;
      const y = (j + 0.5) * PASSO;
      const sombra = pecas.data[(j * pecas.width + i) * 4 + 3] / 255;
      const u = (x - eixo) / meiaFuste(y);
      if (y > fusteTopo && y < fusteChao && Math.abs(u) <= 1) {
        // Cada canelura é um sulco: a parede dela olha para o lado contrário da curva da coluna
        const angulo = Math.asin(u);
        const sulco = (((angulo / Math.PI) * CANELURAS + CANELURAS + 0.5) % 1) - 0.5;
        coluna.push({ x, y, curva: angulo, angulo: Math.abs(sulco) > 0.4 ? angulo : angulo - sulco * 2.4, sombra: null });
      } else if (sombra > 0.06) {
        coluna.push({ x, y, curva: limitar((x - eixo) / raio, -1.4, 1.4), sombra });
      }
    }
  }

  meandro = [];
  const voltas = Math.ceil(largura / (CASA * VOLTA)) + 1;
  const sobra = (largura - voltas * CASA * VOLTA) / 2;
  for (let v = 0; v < voltas; v++) {
    TRACO.forEach(([cx, cy], ordem) => {
      for (const [dx, dy] of [[0.5, 0.5], [1.5, 0.5], [0.5, 1.5], [1.5, 1.5]]) {
        meandro.push({ x: sobra + (v * VOLTA + cx) * CASA + dx * PASSO, y: faixa + cy * CASA + dy * PASSO, ordem: v + ordem / TRACO.length });
      }
    });
  }
}

function desenhar() {
  const t = movimentoReduzido.matches ? INSTANTE_PARADO : tempo;
  const luz = -0.5 + Math.sin(t * 0.28) * 0.5;
  const nascido = 1 - (1 - limitar(t / ABERTURA)) ** 3;
  const linha = altura * (1 - nascido * 1.25);
  const camadas = TONS.map(() => new Path2D());
  const ponto = (x, y, tinta, passo) => {
    const forca = limitar(tinta) * suave(linha, linha + altura * 0.25, y);
    if (forca < 0.03) return;
    const r = Math.sqrt(forca) * passo * 0.5;
    const camada = camadas[forca < 0.34 ? 0 : forca < 0.7 ? 1 : 2];
    camada.moveTo(x + r, y);
    camada.arc(x, y, r, 0, Math.PI * 2);
  };

  for (const { x, y, denso } of ceu) {
    const nuvem = ruido(x / 210 - t * 0.07, y / 150 + 4) * 0.65 + ruido(x / 80 - t * 0.12, y / 60) * 0.35;
    ponto(x, y, denso * (1.1 - suave(0.35, 0.8, nuvem) * 0.85), CASA);
  }
  for (const { x, y, angulo, curva, sombra } of coluna) {
    const volta = 1 - Math.max(0, Math.cos(curva - luz));
    ponto(x, y, sombra === null ? 0.05 + (1 - Math.max(0, Math.cos(angulo - luz))) * 0.6 + volta * 0.34 : sombra * (0.75 + volta * 0.45), PASSO);
  }
  for (const { x, y, ordem } of meandro) {
    // Um brilho a cada 5 voltas, com cauda, sempre para a direita
    const atraso = (((t * 0.9 - ordem) % 5) + 5) % 5;
    ponto(x, y, 0.42 + 0.58 * Math.exp(-atraso * 1.7), PASSO);
  }

  contexto.clearRect(0, 0, largura, altura);
  camadas.forEach((camada, i) => {
    contexto.fillStyle = TONS[i];
    contexto.fill(camada);
  });
}

function andar(agora) {
  pedido = requestAnimationFrame(andar);
  if (ultimo !== null && agora - ultimo < INTERVALO) return;
  tempo += ultimo === null ? 0 : Math.min(agora - ultimo, 100) / 1000;
  ultimo = agora;
  desenhar();
}

function ritmo() {
  cancelAnimationFrame(pedido);
  ultimo = null;
  if (!largura) return;
  if (movimentoReduzido.matches) desenhar();
  else pedido = requestAnimationFrame(andar);
}

// No celular o quadro fica escondido, com tamanho zero, e nada roda
new ResizeObserver(() => {
  largura = canvas.clientWidth;
  altura = canvas.clientHeight;
  if (largura) {
    const densidade = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(largura * densidade);
    canvas.height = Math.round(altura * densidade);
    contexto.setTransform(densidade, 0, 0, densidade, 0, 0);
    montar();
    desenhar();
  }
  ritmo();
}).observe(canvas);
movimentoReduzido.addEventListener('change', ritmo);

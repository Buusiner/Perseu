// Fundo dos cartões da Lia: nuvens em pontos que sobem do chão e um motivo grego atrás da janela.
// Cada canvas .paisagem diz o seu motivo em data-motivo. O motivo é desenhado uma vez e lido como sombra.

import { limitar, suave, ruido } from '/landing/pontos.js?v=1';

const PASSO = 4;
const CASA = PASSO * 2;
const FOLGA = 10;
const INTERVALO = 48;
const ABERTURA = 1.4;
// Quadro parado de quem pediu menos movimento
const INSTANTE_PARADO = 6;

const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');
const estilo = getComputedStyle(document.documentElement);
const TONS = ['--azul-ceu', '--azul', '--azul-fundo'].map((nome) => estilo.getPropertyValue(nome).trim());
const tinta = (v) => `rgb(0 0 0 / ${v})`;

function forma(c, v, pontos) {
  c.fillStyle = tinta(v);
  c.beginPath();
  pontos.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  c.fill();
}
function risco(c, v, grossura, caminho) {
  c.strokeStyle = tinta(v);
  c.lineWidth = grossura;
  c.beginPath();
  caminho();
  c.stroke();
}
function fuste(c, x, meia, topo, chao, sulcos) {
  const luz = c.createLinearGradient(x - meia, 0, x + meia, 0);
  luz.addColorStop(0, tinta(0.4));
  luz.addColorStop(0.35, tinta(0.08));
  luz.addColorStop(1, tinta(0.75));
  c.fillStyle = luz;
  c.fillRect(x - meia, topo, meia * 2, chao - topo);
  for (let i = 1; i < sulcos; i++) {
    const lado = x + Math.sin((i / sulcos - 0.5) * Math.PI) * meia;
    risco(c, 0.5, 3, () => { c.moveTo(lado, topo); c.lineTo(lado, chao); });
  }
}

// Cada motivo recebe o cartão (largura, altura) e o topo da janela, que esconde o que estiver atrás dela
const MOTIVOS = {
  coluna(c, largura, altura) {
    const x = largura - 66;
    const topo = 212;
    fuste(c, x, 30, topo + 44, altura, 6);
    c.fillStyle = tinta(0.6);
    c.fillRect(x - 50, topo, 100, 7);
    c.fillStyle = tinta(0.2);
    c.fillRect(x - 40, topo + 10, 80, 24);
    c.fillStyle = tinta(0.9);
    c.fillRect(x - 32, topo + 38, 64, 5);
    for (const lado of [-1, 1]) {
      const centro = x + lado * 40;
      c.save();
      c.beginPath();
      c.arc(centro, topo + 29, 22, 0, Math.PI * 2);
      c.clip();
      c.clearRect(centro - 24, topo, 48, 60);
      c.fillStyle = tinta(0.1);
      c.fill();
      c.restore();
      risco(c, 1, 4.5, () => {
        for (let i = 0; i <= 70; i++) {
          const p = i / 70;
          const giro = -Math.PI / 2 + lado * p * Math.PI * 3.4;
          const r = 20 * (1 - p) + 1.5;
          c.lineTo(centro + Math.cos(giro) * r, topo + 29 + Math.sin(giro) * r);
        }
      });
    }
  },

  sol(c, largura, altura, janela) {
    const x = largura * 0.7;
    const y = janela - 14;
    for (let i = 0; i <= 12; i++) {
      const giro = Math.PI + (i / 12) * Math.PI;
      const longe = i % 2 ? 92 : 112;
      const ponta = (r, a) => [x + Math.cos(giro + a) * r, y + Math.sin(giro + a) * r];
      forma(c, i % 2 ? 0.45 : 0.85, [ponta(66, -0.07), ponta(longe, 0), ponta(66, 0.07)]);
    }
    const luz = c.createLinearGradient(x - 54, y - 54, x + 54, y);
    luz.addColorStop(0, tinta(0.12));
    luz.addColorStop(1, tinta(0.85));
    c.fillStyle = luz;
    c.beginPath();
    c.arc(x, y, 55, 0, Math.PI * 2);
    c.fill();
    risco(c, 0.95, 4, () => c.arc(x, y, 55, 0, Math.PI * 2));
  },

  navio(c, largura, altura, janela) {
    const x = largura * 0.66;
    const mar = janela - 16;
    risco(c, 0.95, 4, () => { c.moveTo(x, mar - 24); c.lineTo(x, mar - 124); });
    const vela = c.createLinearGradient(x - 46, 0, x + 46, 0);
    vela.addColorStop(0, tinta(0.08));
    vela.addColorStop(1, tinta(0.5));
    c.fillStyle = vela;
    c.beginPath();
    c.moveTo(x - 44, mar - 112);
    c.lineTo(x + 44, mar - 112);
    c.quadraticCurveTo(x + 60, mar - 74, x + 40, mar - 42);
    c.quadraticCurveTo(x, mar - 54, x - 40, mar - 42);
    c.quadraticCurveTo(x - 28, mar - 74, x - 44, mar - 112);
    c.fill();
    risco(c, 0.95, 4.5, () => { c.moveTo(x - 50, mar - 113); c.lineTo(x + 50, mar - 113); });
    risco(c, 0.7, 5, () => { c.moveTo(x - 33, mar - 80); c.quadraticCurveTo(x + 8, mar - 88, x + 51, mar - 80); });
    c.fillStyle = tinta(0.85);
    c.beginPath();
    c.moveTo(x - 96, mar - 26);
    c.lineTo(x + 74, mar - 26);
    c.quadraticCurveTo(x + 98, mar - 32, x + 92, mar - 66);
    c.quadraticCurveTo(x + 116, mar - 30, x + 82, mar);
    c.lineTo(x - 66, mar);
    c.quadraticCurveTo(x - 82, mar - 6, x - 112, mar - 6);
    c.closePath();
    c.fill();
    for (let i = 0; i < 7; i++) risco(c, 0.6, 3, () => { c.moveTo(x - 58 + i * 21, mar - 12); c.lineTo(x - 72 + i * 21, mar + 20); });
  },

  templo(c, largura, altura, janela) {
    const x = largura * 0.66;
    const chao = janela + 10;
    const topo = janela - 78;
    forma(c, 0.8, [[x - 104, topo], [x, topo - 48], [x + 104, topo]]);
    c.globalCompositeOperation = 'destination-out';
    forma(c, 1, [[x - 72, topo - 7], [x, topo - 39], [x + 72, topo - 7]]);
    c.globalCompositeOperation = 'source-over';
    forma(c, 0.18, [[x - 72, topo - 7], [x, topo - 39], [x + 72, topo - 7]]);
    c.fillStyle = tinta(0.3);
    c.fillRect(x - 98, topo + 2, 196, 11);
    c.fillStyle = tinta(0.95);
    c.fillRect(x - 100, topo + 13, 200, 4);
    for (let i = 0; i < 5; i++) fuste(c, x - 80 + i * 40, 11, topo + 19, chao, 3);
  },

  lira(c, largura, altura, janela) {
    const x = largura * 0.7;
    const y = janela - 134;
    for (let i = -2; i <= 2; i++) risco(c, 0.55, 2.5, () => { c.moveTo(x + i * 9, y + 22); c.lineTo(x + i * 7, y + 118); });
    for (const lado of [-1, 1]) {
      risco(c, 0.9, 9, () => {
        c.moveTo(x + lado * 22, y + 112);
        c.bezierCurveTo(x + lado * 78, y + 82, x + lado * 20, y + 44, x + lado * 50, y + 4);
      });
      risco(c, 0.9, 5, () => c.arc(x + lado * 57, y + 6, 7, 0, Math.PI * 2));
    }
    risco(c, 0.95, 7, () => { c.moveTo(x - 46, y + 22); c.lineTo(x + 46, y + 22); });
    const caixa = c.createLinearGradient(x - 40, 0, x + 40, 0);
    caixa.addColorStop(0, tinta(0.2));
    caixa.addColorStop(1, tinta(0.9));
    c.fillStyle = caixa;
    c.beginPath();
    c.ellipse(x, y + 126, 42, 26, 0, 0, Math.PI * 2);
    c.fill();
  },
};

// Lê uma tela como sombra, com um valor por casa da grade
function ler(tela, passo) {
  const pequena = new OffscreenCanvas(Math.ceil(tela.width / passo), Math.ceil(tela.height / passo));
  const c = pequena.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(tela, 0, 0, tela.width / passo, tela.height / passo);
  const { data, width } = c.getImageData(0, 0, pequena.width, pequena.height);
  return (i, j) => data[(j * width + i) * 4 + 3] / 255;
}

function paisagem(canvas, indice) {
  const contexto = canvas.getContext('2d');
  const janela = canvas.parentElement.querySelector('.cartao-janela');
  let largura = 0;
  let altura = 0;
  let nuvens = [];
  let motivo = [];
  let tempo = 0;
  let ultimo = null;
  let pedido = 0;
  let naTela = false;

  function montar() {
    const { offsetLeft: esquerda, offsetTop: topo, offsetWidth } = janela;
    const atras = (x, y) => y > topo + CASA * 3 && x > esquerda + CASA && x < esquerda + offsetWidth - CASA;

    const desenho = new OffscreenCanvas(largura, altura);
    const c = desenho.getContext('2d');
    c.lineCap = 'round';
    c.lineJoin = 'round';
    MOTIVOS[canvas.dataset.motivo](c, largura, altura, topo);

    // As nuvens param um pouco antes do motivo, e o contorno claro o destaca do azul
    const entorno = new OffscreenCanvas(largura, altura);
    const e = entorno.getContext('2d');
    for (const raio of [FOLGA / 2, FOLGA]) {
      for (let i = 0; i < 12; i++) e.drawImage(desenho, Math.cos((i / 12) * Math.PI * 2) * raio, Math.sin((i / 12) * Math.PI * 2) * raio);
    }

    const ocupado = ler(entorno, CASA);
    nuvens = [];
    for (let j = 0; j * CASA < altura; j++) {
      for (let i = 0; i * CASA < largura; i++) {
        const x = (i + 0.5) * CASA;
        const y = (j + 0.5) * CASA;
        if (y > altura * 0.22 && !atras(x, y) && ocupado(i, j) < 0.12) nuvens.push({ x, y });
      }
    }
    const sombra = ler(desenho, PASSO);
    motivo = [];
    for (let j = 0; j * PASSO < altura; j++) {
      for (let i = 0; i * PASSO < largura; i++) {
        const x = (i + 0.5) * PASSO;
        const y = (j + 0.5) * PASSO;
        if (sombra(i, j) > 0.05 && !atras(x, y)) motivo.push({ x, y, sombra: sombra(i, j) });
      }
    }
  }

  function desenhar() {
    const t = movimentoReduzido.matches ? INSTANTE_PARADO : tempo;
    const nascido = 1 - (1 - limitar(t / ABERTURA)) ** 3;
    const linha = altura * (1 - nascido * 1.25);
    const camadas = TONS.map(() => new Path2D());
    const ponto = (x, y, valor, passo, cheio) => {
      const forca = limitar(valor) * suave(linha, linha + altura * 0.25, y);
      if (forca < 0.03) return;
      const r = Math.sqrt(forca) * passo * cheio;
      const camada = camadas[forca < 0.34 ? 0 : forca < 0.7 ? 1 : 2];
      camada.moveTo(x + r, y);
      camada.arc(x, y, r, 0, Math.PI * 2);
    };
    const semente = indice * 7.3;
    for (const { x, y } of nuvens) {
      const beira = altura * (0.36 + ruido(x / 95 + semente + t * 0.05, t * 0.06 + semente) * 0.3);
      const fiapo = ruido(x / 60 + semente - t * 0.1, y / 22 + semente) - 0.5;
      // No chão os pontos crescem até se encostar e viram azul inteiro
      ponto(x, y, suave(beira - altura * 0.07, beira + altura * 0.2, y + fiapo * altura * 0.2), CASA, 0.72);
    }
    const brilho = ((t * 0.16) % 2) * largura * 1.4;
    for (const { x, y, sombra } of motivo) {
      const luz = Math.exp(-(((x + y * 0.3 - brilho) / 46) ** 2));
      ponto(x, y, sombra * (1 - luz * 0.55), PASSO, 0.56);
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
    montar();
    desenhar();
    ritmo();
  }).observe(canvas);
  new IntersectionObserver((avisos) => {
    naTela = avisos.at(-1).isIntersecting;
    ritmo();
  }).observe(canvas);
  movimentoReduzido.addEventListener('change', ritmo);
}

document.querySelectorAll('.paisagem').forEach(paisagem);

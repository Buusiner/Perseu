// Textura pontilhada: nuvens de azul e cinza em pontos, desenhadas uma vez em cada <canvas class="pontilhado">.
// data-semente muda o desenho; data-tom="claro" deixa mais área azul. Só redesenha quando o tamanho muda.

const raiz = getComputedStyle(document.documentElement);
const token = (nome) => raiz.getPropertyValue(nome).trim();

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const TONS = {
  escuro: [token('--bg-elev'), token('--bg-elev-2'), token('--bg-modal')].map(rgb),
  cinza: [token('--text-3'), token('--text-2'), token('--text')].map(rgb),
  azul: [token('--azul-fundo'), token('--azul'), token('--azul-ceu')].map(rgb),
  brilho: rgb(token('--azul-gelo')),
};

function acaso(x, y, semente) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(semente, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function ruido(x, y, semente) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = acaso(xi, yi, semente);
  const b = acaso(xi + 1, yi, semente);
  const c = acaso(xi, yi + 1, semente);
  const d = acaso(xi + 1, yi + 1, semente);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function camadas(x, y, semente) {
  let soma = 0;
  let peso = 0.5;
  for (let i = 0; i < 4; i++) {
    soma += ruido(x, y, semente + i * 31) * peso;
    x *= 2.03;
    y *= 2.03;
    peso *= 0.5;
  }
  return soma / 0.9375;
}

const faixa = (tons, valor) => tons[Math.min(tons.length - 1, Math.max(0, Math.floor(valor)))];

function desenhar(canvas) {
  const largura = Math.round(canvas.clientWidth);
  const altura = Math.round(canvas.clientHeight);
  if (!largura || !altura) return;
  canvas.width = largura;
  canvas.height = altura;

  const semente = Number(canvas.dataset.semente) || 1;
  const azulExtra = canvas.dataset.tom === 'claro' ? 0.12 : 0;
  const escala = Math.max(largura, altura) / 3.2;
  const contexto = canvas.getContext('2d');
  const imagem = contexto.createImageData(largura, altura);
  const px = imagem.data;

  // O ruído é calculado a cada 2px e reaproveitado; o pontilhado é decidido pixel a pixel
  const passo = 2;
  const colunas = Math.ceil(largura / passo) + 1;
  const campo = new Float32Array(colunas * (Math.ceil(altura / passo) + 1));
  for (let gy = 0; gy * passo <= altura; gy++) {
    for (let gx = 0; gx < colunas; gx++) {
      const u = (gx * passo) / escala;
      const v = (gy * passo) / (escala * 0.6);
      const torce = camadas(u + 3.1, v + 7.7, semente + 99);
      campo[gy * colunas + gx] = camadas(u + torce * 1.4, v + torce * 0.6, semente) + (gy * passo) / altura * 0.22 - 0.06;
    }
  }

  for (let y = 0; y < altura; y++) {
    const listra = y % 3 === 0 ? 0.05 : 0;
    for (let x = 0; x < largura; x++) {
      const n = campo[(y >> 1) * colunas + (x >> 1)] - listra + azulExtra;
      const r = acaso(x, y, semente);
      const borda = (r - 0.5) * 0.14;
      let cor;
      if (n > 0.6 + borda) {
        cor = r > 0.985 ? TONS.brilho : faixa(TONS.azul, (n - 0.6) * 9 + r * 1.2);
      } else if (n > 0.47 + borda) {
        cor = faixa(TONS.cinza, (n - 0.47) * 10 + r * 1.4);
      } else {
        cor = TONS.escuro[r > 0.9 ? 2 : r > 0.55 ? 1 : 0];
      }
      const i = (y * largura + x) * 4;
      px[i] = cor[0];
      px[i + 1] = cor[1];
      px[i + 2] = cor[2];
      px[i + 3] = 255;
    }
  }
  contexto.putImageData(imagem, 0, 0);
}

const tamanhos = new WeakMap();
const esperas = new WeakMap();
const observador = new ResizeObserver((entradas) => {
  for (const { target } of entradas) {
    const tamanho = `${target.clientWidth}x${target.clientHeight}`;
    if (tamanhos.get(target) === tamanho) continue;
    tamanhos.set(target, tamanho);
    clearTimeout(esperas.get(target));
    esperas.set(target, setTimeout(() => desenhar(target), 120));
  }
});
document.querySelectorAll('canvas.pontilhado').forEach((canvas) => observador.observe(canvas));

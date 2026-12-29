// Contas comuns dos desenhos em pontos (coluna.js e paisagens.js)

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

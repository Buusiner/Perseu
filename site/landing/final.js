// Chamada final: nuvens claras sobre o azul, com as bordas de cima e de baixo desfeitas em pontos na cor dos vizinhos.

import { suave, ruido, animar } from '/landing/pontos.js?v=2';

const CASA = 9;
const BORDA = 130;
const canvas = document.querySelector('.final-pontos');
const cor = (elemento, nome) => getComputedStyle(elemento).getPropertyValue(nome).trim();
const FUNDO = cor(document.body, '--bg');
const NUVEM = cor(canvas, '--azul-ceu');

animar(canvas, {
  parado: 4,
  montar() {},
  desenhar(contexto, t, largura, altura) {
    const vizinhos = new Path2D();
    const nuvem = new Path2D();
    const ponto = (camada, x, y, forca) => {
      const r = Math.sqrt(forca) * CASA * 0.74;
      camada.moveTo(x + r, y);
      camada.arc(x, y, r, 0, Math.PI * 2);
    };
    for (let y = CASA / 2; y < altura + CASA; y += CASA) {
      const beirada = Math.min(y, altura - y);
      for (let x = CASA / 2; x < largura + CASA; x += CASA) {
        const onda = ruido(x / 170 + t * 0.05, y / 110 - t * 0.04);
        const fora = 1 - suave(0, BORDA, beirada + (onda - 0.5) * BORDA * 0.9);
        const borda = Math.max(fora, 1 - suave(0, CASA * 2, beirada));
        if (borda > 0.03) ponto(vizinhos, x, y, borda);
        // As nuvens ficam embaixo do botão, para o texto continuar sobre o azul liso
        const forca = suave(0.42, 0.8, ruido(x / 240 - t * 0.05 + y / 160, y / 70 + t * 0.03)) * suave(altura * 0.66, altura * 0.8, y) * (1 - suave(0, 0.35, borda));
        if (forca > 0.04) ponto(nuvem, x, y, forca);
      }
    }
    contexto.fillStyle = NUVEM;
    contexto.fill(nuvem);
    contexto.fillStyle = FUNDO;
    contexto.fill(vizinhos);
  },
});

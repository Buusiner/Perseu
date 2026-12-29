// Fundo do setor "Seu produto no feed": ondas em pontos e, no chão, a faixa de meandro com um brilho que a percorre.

import { limitar, suave, ruido, tracarMeandro, animar } from '/landing/pontos.js?v=2';

const CASA = 7;
const PASSO_MEANDRO = 4;
// O meandro só entra quando sobra chão embaixo das janelas
const ALTURA_COM_MEANDRO = 560;
const CHAO = 76;
const INSTANTE_PARADO = 6;
const estilo = getComputedStyle(document.documentElement);
const TONS = ['--azul-fundo', '--azul', '--azul-ceu'].map((nome) => estilo.getPropertyValue(nome).trim());

let meandro = [];

animar(document.querySelector('.ondas'), {
  parado: INSTANTE_PARADO,

  montar(largura, altura) {
    meandro = altura < ALTURA_COM_MEANDRO ? [] : tracarMeandro(largura, altura - CHAO, PASSO_MEANDRO);
  },

  desenhar(contexto, t, largura, altura) {
    const camadas = TONS.map(() => new Path2D());
    const ponto = (x, y, forca, raio) => {
      if (forca < 0.04) return;
      const r = Math.sqrt(forca) * raio;
      const camada = camadas[forca < 0.45 ? 0 : forca < 0.8 ? 1 : 2];
      camada.moveTo(x + r, y);
      camada.arc(x, y, r, 0, Math.PI * 2);
    };
    const mar = meandro.length ? altura - CHAO : altura + CASA * 4;
    for (let y = CASA / 2; y < mar; y += CASA) {
      const margem = 1 - suave(mar - 60, mar - 8, y);
      for (let x = CASA / 2; x < largura; x += CASA) {
        const curva = ruido(x / 250 + t * 0.05, y / 210 - t * 0.03) * 1.5 + y / 250 - x / 900;
        const crista = Math.sin(curva * Math.PI * 2) * 0.5 + 0.5;
        const espuma = ruido(x / 150 - t * 0.08, y / 70 + 9);
        ponto(x, y, suave(0.5, 1.05, crista) * suave(0.1, 0.75, espuma) * margem, CASA * 0.56);
      }
    }
    const voltas = meandro.length ? meandro.at(-1).ordem : 0;
    const brilho = (t * 1.6) % (voltas + 6);
    for (const { x, y, ordem } of meandro) ponto(x, y, limitar(0.3 + Math.exp(-((ordem - brilho) ** 2)) * 0.6), PASSO_MEANDRO * 0.5);
    camadas.forEach((camada, i) => {
      contexto.fillStyle = TONS[i];
      contexto.fill(camada);
    });
  },
});

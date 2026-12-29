// A virada para os setores claros: os pontos brancos crescem com a rolagem até cobrir o escuro,
// e o menu do topo troca de tema enquanto há um setor claro embaixo dele.

import { suave, ruido, animar } from '/landing/pontos.js?v=2';

const CASA = 10;
const CASA_NUVEM = 8;
const INSTANTE_PARADO = 6;
const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');
const topo = document.querySelector('.lp-topo');
const cor = (elemento, nome) => getComputedStyle(elemento).getPropertyValue(nome).trim();

function pintor(contexto) {
  const camada = new Path2D();
  return {
    ponto(x, y, r) { camada.moveTo(x + r, y); camada.arc(x, y, r, 0, Math.PI * 2); },
    fechar(tom) { contexto.fillStyle = tom; contexto.fill(camada); },
  };
}

const faixa = document.querySelector('.virada');
const BRANCO = cor(document.querySelector('.claro'), '--bg');
const BEIRA = cor(faixa, '--azul');
animar(faixa, {
  parado: INSTANTE_PARADO,
  montar() {},
  desenhar(contexto, t, largura, altura) {
    // De 0, quando a faixa aponta embaixo da tela, a 1, quando chega ao meio dela
    const { top } = faixa.getBoundingClientRect();
    const subida = movimentoReduzido.matches ? 1 : suave(0, 1, (innerHeight - top) / (innerHeight * 0.75));
    const beira = altura * (0.95 - subida * 0.6);
    const branco = pintor(contexto);
    const azul = pintor(contexto);
    for (let y = CASA / 2; y < altura + CASA; y += CASA) {
      for (let x = CASA / 2; x < largura + CASA; x += CASA) {
        const onda = (ruido(x / 190 + t * 0.06, y / 90 - t * 0.05) - 0.5) * altura * 0.75;
        const chao = suave(altura * 0.8, altura, y);
        const forca = Math.max(chao, suave(beira - altura * 0.18, beira + altura * 0.3, y + onda));
        if (forca < 0.02) continue;
        (forca < 0.22 ? azul : branco).ponto(x, y, Math.sqrt(forca) * CASA * 0.74);
      }
    }
    azul.fechar(BEIRA);
    branco.fechar(BRANCO);
  },
});

const nuvem = document.querySelector('.escala-nuvem');
const TOM_NUVEM = cor(nuvem, '--azul-ceu');
animar(nuvem, {
  parado: INSTANTE_PARADO,
  montar() {},
  desenhar(contexto, t, largura, altura) {
    const pontos = pintor(contexto);
    for (let y = CASA_NUVEM / 2; y < altura; y += CASA_NUVEM) {
      for (let x = CASA_NUVEM / 2; x < largura; x += CASA_NUVEM) {
        // Mais densa à esquerda; some antes da curva e nasce aos poucos embaixo da virada
        const perto = suave(0, 0.35, y / altura) * (1 - suave(0.45, 1.05, x / largura * 1.05 + y / altura * 0.6)) * (1 - suave(0.75, 1, y / altura));
        const faixas = ruido(x / 210 - t * 0.05 + y / 130, y / 62 + t * 0.03);
        const forca = suave(0.3, 0.75, faixas) * perto;
        if (forca > 0.04) pontos.ponto(x, y, Math.sqrt(forca) * CASA_NUVEM * 0.6);
      }
    }
    pontos.fechar(TOM_NUVEM);
  },
});

// A linha de troca é a borda de baixo do menu
let vigia;
function vigiarMenu() {
  vigia?.disconnect();
  const linha = topo.offsetHeight;
  const embaixo = new Set();
  vigia = new IntersectionObserver((avisos) => {
    avisos.forEach(({ isIntersecting, target }) => embaixo[isIntersecting ? 'add' : 'delete'](target));
    topo.classList.toggle('ps-claro', embaixo.size > 0);
  }, { rootMargin: `-${linha - 1}px 0px -${innerHeight - linha}px 0px` });
  document.querySelectorAll('.claro, .virada-branco').forEach((parte) => vigia.observe(parte));
}
addEventListener('resize', vigiarMenu);
vigiarMenu();

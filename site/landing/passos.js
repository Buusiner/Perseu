// "Como funciona": a etapa ativa acompanha a rolagem enquanto o texto e a lista ficam presos na tela.

const secao = document.querySelector('.passos');
const itens = [...secao.querySelectorAll('.passos-lista li')];
const cenas = [...secao.querySelectorAll('.passo-cena')];
let atual = 0;
let quadro = 0;

function ativar(indice) {
  if (indice === atual) return;
  itens[atual].classList.remove('is-ativo');
  itens[atual].removeAttribute('aria-current');
  cenas[atual].classList.remove('is-ativo');
  atual = indice;
  itens[atual].classList.add('is-ativo');
  itens[atual].setAttribute('aria-current', 'step');
  cenas[atual].classList.add('is-ativo');
}

function medir() {
  quadro = 0;
  const caixa = secao.getBoundingClientRect();
  const percurso = caixa.height - innerHeight;
  const progresso = percurso > 0 ? Math.min(Math.max(-caixa.top / percurso, 0), 0.999) : 0;
  ativar(Math.floor(progresso * itens.length));
}

addEventListener('scroll', () => {
  if (!quadro) quadro = requestAnimationFrame(medir);
}, { passive: true });
addEventListener('resize', medir);
medir();

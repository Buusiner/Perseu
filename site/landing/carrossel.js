// Cartão da Lia: o carrossel fictício passa de slide sozinho (título, contador e pontos).

const carrossel = document.querySelector('.lp-post-img--carrossel');
const SLIDES = [
  '3 hábitos que o app faz por você',
  '1. Lembra das suas tarefas',
  '2. Organiza a sua semana',
  '3. Mostra o seu progresso',
  'Baixe e comece hoje',
];

if (carrossel && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const titulo = carrossel.querySelector('.lp-carrossel-titulo');
  const contador = carrossel.querySelector('.lp-carrossel-topo span:last-child');
  const pontos = [...carrossel.querySelectorAll('.lp-carrossel-pontos i')];
  let atual = 0;
  setInterval(() => {
    if (document.hidden) return;
    const saida = titulo.animate(
      [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-16px)' }],
      { duration: 220, easing: 'ease-in', fill: 'forwards' },
    );
    saida.onfinish = () => {
      atual = (atual + 1) % SLIDES.length;
      titulo.textContent = SLIDES[atual];
      contador.textContent = `${atual + 1}/${SLIDES.length}`;
      pontos.forEach((p, i) => p.classList.toggle('on', i === atual));
      saida.cancel();
      titulo.animate(
        [{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }],
        { duration: 280, easing: 'ease-out' },
      );
    };
  }, 2400);
}

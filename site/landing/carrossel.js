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

// Cena "Novo post": a cada volta da barra de progresso, a Lia mostra outro vídeo (gancho e duração).
const videoPost = document.querySelector('.lp-post-img--video');
const VIDEOS = [
  ['0:15', 'POV: você achou o app que organiza a sua semana inteira'],
  ['0:22', 'Testei esse app por 7 dias e olha o que mudou'],
  ['0:18', '3 truques do app que ninguém te conta'],
  ['0:12', 'Minha rotina antes e depois desse app'],
];

if (videoPost) {
  const selo = videoPost.querySelector('.lp-post-selo');
  const gancho = videoPost.querySelector('.lp-post-gancho');
  let atualVideo = 0;
  videoPost.querySelector('.lp-post-play i').addEventListener('animationiteration', () => {
    atualVideo = (atualVideo + 1) % VIDEOS.length;
    const [duracao, texto] = VIDEOS[atualVideo];
    const saida = [selo, gancho].map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }));
    saida[1].onfinish = () => {
      selo.textContent = `Vídeo · ${duracao}`;
      gancho.textContent = texto;
      saida.forEach((a) => a.cancel());
      gancho.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
      selo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    };
  });
}

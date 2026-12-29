// "Do vídeo ao feed": a janela e a barra de cada etapa acompanham a rolagem enquanto a seção fica presa na tela.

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
  // Em tela baixa a seção não fica presa: vale a passagem dela pela tela
  const andado = percurso > 0 ? -caixa.top / percurso : (innerHeight - caixa.top) / (innerHeight + caixa.height);
  const progresso = Math.min(Math.max(andado, 0), 0.999) * itens.length;
  itens.forEach((item, i) => item.style.setProperty('--feito', Math.min(Math.max(progresso - i, 0), 1)));
  ativar(Math.floor(progresso));
}

addEventListener('scroll', () => {
  if (!quadro) quadro = requestAnimationFrame(medir);
}, { passive: true });
addEventListener('resize', medir);
medir();

// Cena "Seu vídeo": a cada volta da barra de progresso, aparece outro vídeo da pessoa (gancho e duração).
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

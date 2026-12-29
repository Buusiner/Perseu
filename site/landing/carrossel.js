// Setas do carrossel da Lia: andam um cartão por vez e apagam nas pontas.

const trilho = document.querySelector('.cartoes');
const [volta, vai] = document.querySelectorAll('.cartoes-seta');

function conferir() {
  volta.disabled = trilho.scrollLeft < 2;
  vai.disabled = trilho.scrollLeft > trilho.scrollWidth - trilho.clientWidth - 2;
}
function andar(lado) {
  const [primeiro, segundo] = trilho.children;
  trilho.scrollBy({
    left: lado * (segundo.offsetLeft - primeiro.offsetLeft),
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  });
}

volta.addEventListener('click', () => andar(-1));
vai.addEventListener('click', () => andar(1));
trilho.addEventListener('scroll', conferir, { passive: true });
new ResizeObserver(conferir).observe(trilho);

// "Seu produto no feed": a página segue rolando, e a etapa que cruza a linha de leitura acende e soma a sua janela à cena.

const lista = document.querySelector('.etapas-lista');
const cena = document.querySelector('.etapas-cena');
const itens = [...lista.children];
// No celular a cena fica presa no alto, e a leitura acontece embaixo dela
const estreita = matchMedia('(max-width: 720px)');
let vigia;

function ativar(item) {
  itens.forEach((outro) => {
    outro.classList.toggle('is-ativo', outro === item);
    if (outro === item) outro.setAttribute('aria-current', 'step');
    else outro.removeAttribute('aria-current');
  });
  cena.dataset.etapa = itens.indexOf(item) + 1;
}

function vigiar() {
  vigia?.disconnect();
  const linha = estreita.matches ? 76 : 50;
  vigia = new IntersectionObserver((avisos) => {
    const cruzou = avisos.findLast((aviso) => aviso.isIntersecting);
    if (cruzou) ativar(cruzou.target);
  }, { rootMargin: `-${linha}% 0px -${100 - linha}% 0px` });
  itens.forEach((item) => vigia.observe(item));
}

estreita.addEventListener('change', vigiar);
vigiar();

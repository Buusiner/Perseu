// "Três jeitos de agendar": as abas da janela (clique e setas do teclado) e os pedidos de exemplo do Chat.

const abas = [...document.querySelectorAll('.jeitos [role="tab"]')];
const pedidos = [...document.querySelectorAll('.jeitos-pedidos button')];
const parteDe = (botao) => document.getElementById(botao.getAttribute('aria-controls'));

function abrir(aba) {
  abas.forEach((outra) => {
    const ativa = outra === aba;
    outra.setAttribute('aria-selected', ativa);
    outra.tabIndex = ativa ? 0 : -1;
    parteDe(outra).hidden = !ativa;
  });
}

const PASSO = { ArrowRight: 1, ArrowLeft: -1 };
abas.forEach((aba, i) => {
  aba.addEventListener('click', () => abrir(aba));
  aba.addEventListener('keydown', ({ key }) => {
    if (!PASSO[key]) return;
    const vizinha = abas[(i + PASSO[key] + abas.length) % abas.length];
    abrir(vizinha);
    vizinha.focus();
  });
});

pedidos.forEach((pedido) => pedido.addEventListener('click', () => {
  pedidos.forEach((outro) => {
    outro.setAttribute('aria-pressed', outro === pedido);
    parteDe(outro).hidden = outro !== pedido;
  });
}));

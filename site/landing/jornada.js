// "O Perseu por dentro" e a curva da escala: cada cena espera no estado de antes e acontece uma vez, quando aparece
// na tela. Sem este arquivo, ou para quem pediu menos movimento, a página já mostra o resultado.

const ESPERA = 600;
const DURACAO = 1400;
const total = document.querySelector('.jornada-total b');
const chegada = Number(total.dataset.para);
const partida = Number(total.dataset.de);
const mostrar = (valor) => { total.textContent = Math.round(valor).toLocaleString('pt-BR'); };

function contar() {
  const inicio = performance.now() + ESPERA;
  (function passo(agora) {
    const p = Math.min(1, Math.max(0, (agora - inicio) / DURACAO));
    mostrar(partida + (chegada - partida) * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(passo);
  })(performance.now());
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const vigia = new IntersectionObserver((avisos) => {
    for (const { isIntersecting, target } of avisos) {
      if (!isIntersecting) continue;
      vigia.unobserve(target);
      target.classList.remove('is-espera');
      if (target.contains(total)) contar();
    }
  }, { rootMargin: '0px 0px -40% 0px' });
  document.querySelectorAll('.jornada .cartao, .escala-grafico').forEach((cena) => {
    cena.classList.add('is-espera');
    vigia.observe(cena);
  });
  mostrar(partida);
}

// Preços que o servidor cobra (R$ por mês). O anual custa 10 meses.
// As telas mostram os mesmos valores: painel-planos.js e site/assets/comecar/app.js. Mudou aqui, muda lá.
const PLANOS = {
  basic: { nome: 'Basic', mensal: 27, porConta: true },
  pro: { nome: 'Pro', mensal: 249 },
  plus: { nome: 'Plus', mensal: 449 },
  ultra: { nome: 'Business', mensal: 899 },
};
const MESES_ANUAL = 10, MAX_CONTAS = 50;

// O pedido conferido: { plano, ciclo, contas }, ou null se o plano ou o ciclo não existem. Só o Basic escolhe quantas contas.
function pedidoDe(b) {
  const plano = String((b && b.plano) || ''), ciclo = b && b.ciclo;
  if (!Object.hasOwn(PLANOS, plano) || !['mensal', 'anual'].includes(ciclo)) return null;
  const contas = PLANOS[plano].porConta ? Math.max(1, Math.min(MAX_CONTAS, Math.trunc(Number(b.contas)) || 1)) : 1;
  return { plano, ciclo, contas };
}
const mensalDe = (p) => PLANOS[p.plano].mensal * p.contas;
const valorDe = (p) => mensalDe(p) * (p.ciclo === 'anual' ? MESES_ANUAL : 1);

module.exports = { PLANOS, pedidoDe, mensalDe, valorDe };

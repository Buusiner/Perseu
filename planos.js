// Preços que o servidor cobra (R$ por mês) e o que cada plano permite (limites.js). O anual custa 10 meses.
// As telas mostram os mesmos valores: painel-planos.js e site/assets/comecar/app.js. Mudou aqui, muda lá.
const PLANOS = {
  basic: { nome: 'Basic', mensal: 27, porConta: true, videos: 1, agentes: 1 },
  pro: { nome: 'Pro', mensal: 249, contas: 2, videos: 5, agentes: 3 },
  plus: { nome: 'Plus', mensal: 449, contas: 4, videos: 10, agentes: 6 },
  ultra: { nome: 'Business', mensal: 899, contas: 8, videos: 15, agentes: Infinity },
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
const valorDe = (p, mensal = mensalDe(p)) => mensal * (p.ciclo === 'anual' ? MESES_ANUAL : 1);

// Contas, vídeos por dia e agentes do plano marcado ({ escolhido, basicContas }). Sem plano, vale o mínimo.
function limitesDe(plano) {
  const p = plano || {}, l = Object.hasOwn(PLANOS, String(p.escolhido)) ? PLANOS[p.escolhido] : p.escolhido === 'agency' ? PLANOS.ultra : null;
  if (!l) return { contas: 1, videos: 1, agentes: 1 };
  return { contas: l.contas || Math.max(1, Math.min(MAX_CONTAS, Math.trunc(Number(p.basicContas)) || 1)), videos: l.videos, agentes: l.agentes };
}

module.exports = { limitesDe, PLANOS, pedidoDe, mensalDe, valorDe };

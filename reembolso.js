// Reembolso da assinatura: até 7 dias depois do primeiro pagamento da pessoa. Depois disso, só o cancelamento.
// Ao pedir, nada mais é cobrado, mas o plano continua. Ele termina quando um admin devolve o dinheiro em /admin.
// Uma linha por pedido (supabase/reembolsos.sql): pedido → andamento (o Asaas está devolvendo) → reembolsado.
// O admin também pode negar (negado). Aí a pessoa pode pedir de novo, dentro do prazo.
const { banco } = require('./tiktok');
const { asaas } = require('./asaas');

const PRAZO_DIAS = 7;
const falha = (st, erro) => Object.assign(new Error(erro), { st });
const dia = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(t));

// Último dia (AAAA-MM-DD, em Brasília) para pedir, contado do primeiro pagamento; '' se nunca pagou ou se já passou
function prazo(ls) {
  const pagos = ls.map((l) => l.pago_em).filter(Boolean).map((t) => Date.parse(t));
  if (!pagos.length) return '';
  const ate = new Date(Date.parse(dia(Math.min(...pagos))) + PRAZO_DIAS * 864e5).toISOString().slice(0, 10);
  return ate >= dia(Date.now()) ? ate : '';
}

/* ---------- Banco ---------- */
async function tabela(metodo, filtro, corpo) {
  const r = await banco('/reembolsos' + filtro, { method: metodo, headers: { prefer: 'return=representation' }, ...(corpo && { body: JSON.stringify(corpo) }) });
  if (r.status === 409) return null;
  if (!r.ok || !Array.isArray(r.body)) throw new Error('não usei os reembolsos (falta rodar supabase/reembolsos.sql?): ' + r.status);
  return r.body;
}
// O pedido mais recente da pessoa, para a página Planos
async function doUsuario(uid) {
  const [l] = await tabela('GET', `?user_id=eq.${encodeURIComponent(uid)}&order=pedido_em.desc&limit=1`);
  return l ? { estado: l.estado, valor: Number(l.valor), em: dia(l.reembolsado_em || l.negado_em || l.pedido_em) } : null;
}

/* ---------- Asaas ---------- */
const devolvida = (p) => p.status === 'REFUNDED' || (p.refunds || []).filter((r) => r.status === 'DONE').reduce((s, r) => s + Number(r.value), 0) >= Number(p.value);
const devolvendo = (p) => ['REFUND_REQUESTED', 'REFUND_IN_PROGRESS'].includes(p.status) || (p.refunds || []).some((r) => !['DONE', 'CANCELLED'].includes(r.status));
async function cobranca(id) {
  const r = await asaas('GET', '/payments/' + encodeURIComponent(id));
  if (!r.ok) throw falha(502, 'Não consegui ler a cobrança no Asaas. Tente de novo.');
  return r.body;
}

/* ---------- Pedido ---------- */
// Feito pela pessoa em Planos ou por um admin em nome dela. Devolve a linha do pedido.
async function solicita(user) {
  const { conferidas, cobrancas, naoRenova, PAGOS } = require('./assinatura'); // aqui dentro porque assinatura.js usa este arquivo
  const ls = await conferidas(user.id);
  if (!prazo(ls)) throw falha(409, `O reembolso só pode ser pedido até ${PRAZO_DIAS} dias depois da primeira assinatura. Ainda dá para cancelar.`);
  const pagas = [];
  for (const l of ls.filter((x) => x.pago_em)) pagas.push(...(await cobrancas(l.id, true)).filter((p) => PAGOS.includes(p.status) && !devolvida(p) && !devolvendo(p)));
  if (!pagas.length) throw falha(404, 'Não achei um pagamento para devolver.');

  const dados = { email: user.email || '', valor: Math.round(pagas.reduce((s, p) => s + Number(p.value) * 100, 0)) / 100, cobrancas: pagas.map((p) => p.id), pedido_em: new Date().toISOString() };
  // Já havia um pedido aberto (a tentativa anterior parou no meio, ou a pessoa assinou de novo): ele é atualizado
  const [pedido] = (await tabela('POST', '', { user_id: user.id, ...dados })) || (await tabela('PATCH', `?user_id=eq.${encodeURIComponent(user.id)}&estado=eq.pedido`, dados));
  if (!pedido) throw falha(409, 'Já existe uma devolução em andamento. Espere terminar para pedir outra.');
  await naoRenova(ls);
  return pedido;
}

/* ---------- Admin ---------- */
// Manda o Asaas devolver tudo o que está no pedido. Repetir é seguro: o que já voltou é pulado.
async function devolve(id, admin) {
  const [l] = await tabela('PATCH', `?id=eq.${id}&estado=eq.pedido`, { estado: 'andamento', aprovado_por: admin, erro: '' });
  if (!l) throw falha(409, 'Esse pedido já foi atendido. Atualize a página.');
  try {
    let falta = false;
    for (const c of l.cobrancas) {
      const p = await cobranca(c);
      if (devolvida(p)) continue;
      if (devolvendo(p)) { falta = true; continue; }
      const r = await asaas('POST', `/payments/${encodeURIComponent(c)}/refund`, { description: 'Reembolso pedido no Perseu' });
      if (!r.ok) throw falha(502, 'O Asaas não devolveu: ' + r.erro);
      if (!devolvida(r.body)) falta = true;
    }
    // Só depois de o Asaas aceitar: sem a devolução, a pessoa não perde o plano. O que foi assinado depois do pedido fica.
    if (l.user_id) {
      const { daPessoa, termina } = require('./assinatura');
      await termina((await daPessoa(l.user_id)).filter((x) => Date.parse(x.criado_em) <= Date.parse(l.pedido_em)));
    }
    if (!falta) await conclui(id);
    return { ok: true };
  } catch (e) {
    await tabela('PATCH', '?id=eq.' + id, { estado: 'pedido', erro: e.st ? e.message : 'Não deu certo agora. Tente de novo.' });
    throw e;
  }
}
// Nega o pedido: nada é devolvido e o plano segue até o fim do período pago
async function nega(id, admin) {
  const [l] = await tabela('GET', '?id=eq.' + id);
  if (!l || l.estado !== 'pedido') throw falha(409, 'Esse pedido já foi atendido. Atualize a página.');
  for (const c of l.cobrancas) {
    const p = await cobranca(c);
    if (devolvida(p) || devolvendo(p)) throw falha(409, 'Parte do dinheiro já foi devolvida. Clique em Reembolsar para terminar.');
  }
  const feito = await tabela('PATCH', `?id=eq.${id}&estado=eq.pedido`, { estado: 'negado', erro: '', negado_por: admin, negado_em: new Date().toISOString() });
  if (!feito.length) throw falha(409, 'Esse pedido já foi atendido. Atualize a página.');
  return { ok: true };
}
const conclui = (id) => tabela('PATCH', '?id=eq.' + id, { estado: 'reembolsado', erro: '', reembolsado_em: new Date().toISOString() });

// Pergunta ao Asaas como está a devolução. Se ela foi negada, o pedido volta para a fila.
async function confere(l) {
  const ps = [];
  for (const c of l.cobrancas) ps.push(await cobranca(c));
  if (ps.every(devolvida)) await conclui(l.id);
  else if (l.estado === 'andamento' && ps.some((p) => !devolvida(p) && !devolvendo(p))) await tabela('PATCH', `?id=eq.${l.id}&estado=eq.andamento`, { estado: 'pedido', erro: 'O Asaas ainda não devolveu. Tente de novo.' });
  return { ok: true };
}
async function conferePedido(id) {
  const [l] = await tabela('GET', '?id=eq.' + id);
  if (!l) throw falha(404, 'Não achei esse pedido.');
  return ['pedido', 'andamento'].includes(l.estado) ? confere(l) : { ok: true };
}
// O aviso do Asaas chega por cobrança: acha o pedido aberto dela, se houver
async function avisoDe(uid, cobrancaId) {
  const [l] = await tabela('GET', `?user_id=eq.${encodeURIComponent(uid)}&estado=in.(pedido,andamento)&limit=1`);
  if (l && l.cobrancas.includes(cobrancaId)) await confere(l);
}

module.exports = { prazo, doUsuario, solicita, devolve, nega, conferePedido, avisoDe };

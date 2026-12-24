// Assinaturas pagas pelo Asaas. O Pix é pago no próprio Perseu; o cartão, na fatura do Asaas: ele nunca passa por aqui.
//   GET  /api/auth/assinatura            situação da conta; ?conferir=1 pergunta ao Asaas se o pagamento caiu
//   POST /api/auth/assinatura            { acao: 'assinar', plano, ciclo, contas, forma, nome, documento } → { pix }, { link } ou { agendado }
//                                        { acao: 'fatura' } → { pix } ou { link } da cobrança em aberto · { acao: 'cancelar' } · { acao: 'reembolso' }
//   POST /api/auth/asaas                 webhook do Asaas, com o ASAAS_WEBHOOK_TOKEN no cabeçalho asaas-access-token
// Quem libera o plano é a cobrança lida no Asaas, nunca o navegador nem o corpo do webhook: assim um aviso
// repetido, atrasado ou falso não muda nada.
const crypto = require('crypto');
const { currentUser, readBody, origin } = require('./auth');
const { banco } = require('./tiktok');
const { asaas, configurado } = require('./asaas');
const { pedidoDe, mensalDe, valorDe, PLANOS } = require('./planos');
const { ACESSO_LIVRE } = require('./onboarding');
const reembolso = require('./reembolso');

const PAGOS = ['CONFIRMED', 'RECEIVED', 'RECEIVED_IN_CASH'];
const DEVOLVIDOS = ['REFUNDED', 'REFUND_REQUESTED', 'REFUND_IN_PROGRESS', 'CHARGEBACK_REQUESTED', 'CHARGEBACK_DISPUTE', 'AWAITING_CHARGEBACK_REVERSAL'];
const MINIMO = 5; // R$: menor cobrança do Asaas
const FORMAS = { cartao: 'CREDIT_CARD', pix: 'PIX' }, CICLOS = { mensal: 'MONTHLY', anual: 'YEARLY' };

/* ---------- Datas (AAAA-MM-DD, no fuso de Brasília) ---------- */
const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const dias = (de, ate) => Math.round((Date.parse(ate) - Date.parse(de)) / 864e5);
function proximoVencimento(data, ciclo, dia) {
  const [a, m] = data.split('-').map(Number), mes = m - 1 + (ciclo === 'anual' ? 12 : 1);
  const ultimo = new Date(Date.UTC(a, mes + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, mes, Math.min(dia, ultimo))).toISOString().slice(0, 10);
}

/* ---------- Banco ---------- */
// A troca de plano já paga (proximo.em) passa a valer sozinha quando a data dela chega
function emVigor(l) {
  if (!l.proximo || !l.proximo.em || l.proximo.em > hoje()) return l;
  const { em, ...p } = l.proximo;
  return { ...l, ...p, valor: valorDe(p), proximo: null };
}
async function linhas(filtro) {
  const r = await banco('/assinaturas?' + filtro);
  if (!r.ok || !Array.isArray(r.body)) throw new Error('não li as assinaturas (falta rodar supabase/assinaturas.sql?): ' + r.status);
  return r.body.map(emVigor);
}
async function grava(id, campos) {
  const r = await banco('/assinaturas?id=eq.' + encodeURIComponent(id), {
    method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ ...campos, atualizado_em: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error('não gravei a assinatura: ' + r.status);
}
const daPessoa = (uid) => linhas(`user_id=eq.${encodeURIComponent(uid)}&order=criado_em.desc`);

/* ---------- Acesso ---------- */
const emDia = (l) => ['ativa', 'cancelada'].includes(l.estado) && l.pago_ate && l.pago_ate >= hoje();
// A linha que vale agora: a paga cujo período já começou (a ativa antes da cancelada), ou a cortesia
function vigente(ls) {
  const pagas = ls.filter(emDia).sort((a, b) => (a.estado === 'ativa' ? 0 : 1) - (b.estado === 'ativa' ? 0 : 1));
  return pagas.find((l) => l.pago_de <= hoje()) || pagas[0] || ls.find((l) => l.estado === 'cortesia') || null;
}

function situacao(todas) {
  const ls = todas.map(emVigor);
  const v = vigente(ls), ativa = ls.find((l) => l.estado === 'ativa'), espera = ls.find((l) => l.estado === 'aguardando');
  const l = v || ativa || null, reembolsoAte = v && v.estado !== 'cortesia' ? reembolso.prazo(ls) : '';
  return {
    acesso: !!v,
    ...(l && { plano: l.plano, ciclo: l.ciclo, contas: l.contas, forma: l.forma, estado: v ? l.estado : 'vencida', valor: Number(l.valor), pagoAte: l.pago_ate, proximo: l.proximo }),
    ...(reembolsoAte && { reembolsoAte }),
    ...(espera && { aguardando: { plano: espera.plano, ciclo: espera.ciclo, contas: espera.contas, forma: espera.forma } }),
  };
}
async function situacaoDe(uid) {
  // Sem os reembolsos a página continua: eles só acrescentam o aviso do pedido
  const [ls, pedido] = await Promise.all([daPessoa(uid), reembolso.doUsuario(uid).catch((e) => { console.error('[assinatura]', e.message); return null; })]);
  return { ...situacao(ls), ...(pedido && { reembolso: pedido }) };
}
// true se a conta pode publicar e usar os agentes. Lança erro se o banco não responder: quem chama decide.
const podeUsar = async (uid) => ACESSO_LIVRE || !!vigente(await daPessoa(uid));
const SEM_PLANO = 'Seu plano não está ativo. Escolha um plano ou pague a fatura em aberto na página Planos.';

/* ---------- Cobranças ---------- */
async function encerra(id) {
  const r = await asaas('DELETE', '/subscriptions/' + encodeURIComponent(id));
  if (r.ok || r.status === 404) return;
  const s = await asaas('GET', '/subscriptions/' + encodeURIComponent(id));
  if (!(s.status === 404 || (s.ok && s.body.deleted))) throw new Error('não encerrei a assinatura no Asaas');
}
async function cobrancas(id, precisa = false) {
  const r = await asaas('GET', `/subscriptions/${encodeURIComponent(id)}/payments?limit=100`);
  if (precisa && !r.ok && r.status !== 404) throw new Error('não li as cobranças no Asaas');
  return r.ok && Array.isArray(r.body.data) ? r.body.data.filter((p) => !p.deleted).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1)) : [];
}

// Leva uma cobrança do Asaas para a assinatura dela. Repetir a mesma cobrança dá no mesmo resultado.
async function aplica(l, p) {
  if (DEVOLVIDOS.includes(p.status)) {
    if (p.id !== l.pagamento_id) return;
    await grava(l.id, { estado: 'estornada', pago_ate: null });
    return encerra(l.id);
  }
  if (!PAGOS.includes(p.status) || l.estado === 'substituida') return;
  if (!l.pago_de || p.dueDate > l.pago_de) {
    // O plano agendado entra na primeira cobrança do período novo; paga adiantada, só quando o período começa
    const proximo = l.proximo && !l.proximo.em && l.pago_ate && p.dueDate >= l.pago_ate ? { ...l.proximo, em: p.dueDate } : l.proximo;
    const { plano, ciclo, contas, valor, proximo: falta } = emVigor({ ...l, proximo });
    await grava(l.id, {
      plano, ciclo, contas, valor, proximo: falta || null, estado: l.estado === 'cancelada' ? 'cancelada' : 'ativa', pagamento_id: p.id, pago_de: p.dueDate, pago_em: l.pago_em || new Date().toISOString(),
      pago_ate: proximoVencimento(p.dueDate, falta && falta.em ? falta.ciclo : ciclo, l.dia),
    });
  } else if (p.id !== l.pagamento_id) return;
  // Pagou uma assinatura nova: as mais antigas da mesma pessoa deixam de cobrar. As mais novas ficam: podem ser uma troca em andamento
  for (const o of await daPessoa(l.user_id)) {
    if (o.id === l.id || o.criado_em > l.criado_em || !['ativa', 'aguardando', 'cancelada'].includes(o.estado)) continue;
    // A cancelada vale até o fim do que foi pago, se a nova só começa depois
    if (o.estado === 'cancelada' && p.dueDate > hoje()) continue;
    if (o.estado !== 'cancelada') await encerra(o.id);
    await grava(o.id, { estado: 'substituida' });
  }
}

// O que falta do período pago, em R$, quando a pessoa sobe de plano no meio dele
function credito(l) {
  if (!l || !l.pago_de || !l.pago_ate) return 0;
  const total = dias(l.pago_de, l.pago_ate), resta = Math.min(total, dias(hoje(), l.pago_ate));
  const valor = l.proximo && l.proximo.em ? valorDe(l.proximo) : Number(l.valor); // com a troca já paga, foi por esse preço
  return total > 0 && resta > 0 ? Math.floor((valor * resta * 100) / total) / 100 : 0;
}

const falha = (st, erro) => Object.assign(new Error(erro), { st });
const digitos = (s) => String(s || '').replace(/\D/g, '');
function documentoValido(d) {
  if (/^(\d)\1+$/.test(d) || ![11, 14].includes(d.length)) return false;
  const digito = (n) => {
    let soma = 0, peso = d.length === 11 ? n + 1 : n - 7;
    for (let i = 0; i < n; i++) { soma += d[i] * peso--; if (d.length === 14 && peso < 2) peso = 9; }
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const n = d.length - 2;
  return digito(n) === +d[n] && digito(n + 1) === +d[n + 1];
}

// O cliente no Asaas é achado pelo id da conta e pelo documento, que não fica guardado no Perseu
async function cliente(user, nome, documento) {
  const l = await asaas('GET', `/customers?externalReference=${encodeURIComponent(user.id)}&cpfCnpj=${documento}&limit=1`);
  const achado = l.ok && (l.body.data || []).find((c) => !c.deleted);
  if (achado) return achado.id;
  const r = await asaas('POST', '/customers', { name: nome, cpfCnpj: documento, email: user.email, externalReference: user.id });
  if (!r.ok) throw falha(r.status === 400 ? 400 : 502, r.status === 400 ? r.erro : 'Não deu para abrir o pagamento agora. Tente de novo.');
  return r.body.id;
}

async function assinar(req, user, b) {
  const p = pedidoDe(b), forma = Object.hasOwn(FORMAS, b.forma) ? b.forma : '';
  if (!p || !forma) throw falha(400, 'Escolha o plano e a forma de pagamento.');
  const ls = await conferidas(user.id), v = vigente(ls), paga = v && v.estado !== 'cortesia' ? v : null;
  const sobe = !paga || mensalDe(p) > mensalDe(paga) || (mensalDe(p) === mensalDe(paga) && p.ciclo === 'anual' && paga.ciclo === 'mensal');

  if (paga && paga.estado === 'ativa') {
    const igual = p.plano === paga.plano && p.ciclo === paga.ciclo && p.contas === paga.contas;
    if (igual && !paga.proximo) throw falha(409, 'Esse já é o seu plano.');
    if (!sobe) {
      if (paga.proximo && paga.proximo.em) throw falha(409, 'A troca de plano já foi paga. Depois que ela começar, dá para mudar de novo.');
      // Descer (ou desistir de descer) muda só as próximas cobranças
      const r = await asaas('PUT', '/subscriptions/' + encodeURIComponent(paga.id), {
        value: valorDe(p), cycle: CICLOS[p.ciclo], description: descricao(p), updatePendingPayments: true,
      });
      if (!r.ok) throw falha(502, 'Não deu para trocar de plano agora. Tente de novo.');
      await grava(paga.id, { plano: paga.plano, ciclo: paga.ciclo, contas: paga.contas, valor: igual ? valorDe(p) : paga.valor, proximo: igual ? null : p });
      return { agendado: igual ? null : paga.pago_ate };
    }
  }

  const nome = String(b.nome || '').replace(/\s+/g, ' ').trim().slice(0, 100), documento = digitos(b.documento);
  if (nome.length < 3) throw falha(400, 'Escreva o nome completo.');
  if (!documentoValido(documento)) throw falha(400, 'Confira o CPF ou CNPJ.');

  // Quem sobe paga hoje, com desconto do que não usou; quem cancelou e volta ao mesmo plano (ou menor) paga quando o período acabar
  const desconto = sobe ? credito(paga) : 0, inicio = sobe ? hoje() : paga.pago_ate, valor = valorDe(p);
  if (desconto && valor - desconto < MINIMO) throw falha(409, 'O que você já pagou cobre essa troca. Fale com a gente pela Ajuda para mudar sem pagar de novo.');

  // Tentativas anteriores que não foram pagas saem do Asaas, para não sobrar fatura em aberto
  for (const o of ls.filter((l) => l.estado === 'aguardando')) { await encerra(o.id); await grava(o.id, { estado: 'substituida' }); }

  const site = origin(req);
  const pedido = {
    customer: await cliente(user, nome, documento), billingType: FORMAS[forma], cycle: CICLOS[p.ciclo], value: valor,
    nextDueDate: inicio, description: descricao(p), externalReference: user.id,
  };
  // A volta ao site só é aceita no domínio cadastrado na conta Asaas; sem isso, a fatura funciona, só não volta sozinha
  let r = await asaas('POST', '/subscriptions', { ...pedido, ...(site.startsWith('https:') && { callback: { successUrl: site + '/painel/planos?pago=1', autoRedirect: true } }) });
  if (!r.ok && r.status === 400 && /callback|dom[ií]nio|url/i.test(r.erro)) r = await asaas('POST', '/subscriptions', pedido);
  if (!r.ok) throw falha(502, 'Não deu para abrir o pagamento agora. Tente de novo.');
  const id = r.body.id;
  try {
    let [primeira] = await cobrancas(id);
    for (let i = 0; !primeira && i < 4; i++) { await new Promise((f) => setTimeout(f, 700)); [primeira] = await cobrancas(id); }
    if (!primeira || !primeira.invoiceUrl) throw new Error('a primeira cobrança não apareceu');
    if (desconto) {
      const d = await asaas('PUT', '/payments/' + encodeURIComponent(primeira.id), {
        billingType: FORMAS[forma], dueDate: primeira.dueDate, value: Math.round((valor - desconto) * 100) / 100, description: descricao(p) + ' (com desconto do plano anterior)',
      });
      if (!d.ok) throw new Error('não apliquei o desconto');
      primeira = { ...primeira, value: d.body.value };
    }
    const g = await banco('/assinaturas', {
      method: 'POST', headers: { prefer: 'return=minimal' },
      body: JSON.stringify({ id, user_id: user.id, ...p, valor, forma, dia: Number(inicio.slice(8)) }),
    });
    if (!g.ok) throw new Error('não gravei a assinatura: ' + g.status);
    return comoPagar(primeira);
  } catch (e) {
    // Sem a linha no banco o pagamento não liberaria nada: melhor não deixar a fatura de pé
    await encerra(id).catch((x) => console.error('[assinatura]', id, x.message));
    throw e;
  }
}
const descricao = (p) => `Perseu ${PLANOS[p.plano].nome} ${p.ciclo}${PLANOS[p.plano].porConta ? ` (${p.contas} ${p.contas > 1 ? 'contas' : 'conta'})` : ''}`;

// O Pix volta como QR Code e código, para pagar sem sair do Perseu; sem eles, e no cartão, a fatura do Asaas
async function comoPagar(cobranca) {
  if (cobranca.billingType === FORMAS.pix) {
    const { ok, body } = await asaas('GET', `/payments/${encodeURIComponent(cobranca.id)}/pixQrCode`);
    if (ok && body.payload && body.encodedImage) return { pix: { imagem: body.encodedImage, codigo: body.payload, valor: cobranca.value } };
  }
  return { link: cobranca.invoiceUrl };
}

async function fatura(uid) {
  const ls = await daPessoa(uid);
  for (const l of [ls.find((x) => x.estado === 'aguardando'), ls.find((x) => x.estado === 'ativa')].filter(Boolean)) {
    const aberta = (await cobrancas(l.id)).find((c) => ['PENDING', 'OVERDUE'].includes(c.status));
    if (aberta) return comoPagar(aberta);
  }
  throw falha(404, 'Não há fatura em aberto.');
}

async function cancelar(uid) {
  const abertas = (await conferidas(uid)).filter((x) => ['ativa', 'aguardando'].includes(x.estado));
  if (!abertas.length) throw falha(404, 'Não há assinatura para cancelar.');
  for (const l of abertas) { await encerra(l.id); await grava(l.id, { estado: l.estado === 'ativa' ? 'cancelada' : 'substituida', proximo: null }); }
  return { ok: true };
}

// Termina já, sem esperar o fim do período pago (reembolso)
async function termina(ls) {
  for (const l of ls.filter((x) => ['ativa', 'aguardando', 'cancelada'].includes(x.estado))) {
    if (l.estado !== 'cancelada') await encerra(l.id);
    await grava(l.id, { estado: l.pago_em ? 'estornada' : 'substituida', pago_ate: null, proximo: null });
  }
}

async function api(req, res) {
  const cu = await currentUser(req);
  const json = (st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cu && cu.cookie && { 'set-cookie': cu.cookie }) }); res.end(JSON.stringify(o)); };
  if (!cu) return json(401, { erro: 'Sua sessão expirou. Entre de novo.' });
  if (!['GET', 'POST'].includes(req.method)) return json(405, {});
  if (ACESSO_LIVRE || !configurado()) return json(503, { erro: 'O pagamento ainda não está no ar.' });
  try {
    if (req.method === 'GET') {
      if (new URL(req.url, 'http://x').searchParams.has('conferir')) {
        for (const l of (await daPessoa(cu.user.id)).filter((x) => ['ativa', 'aguardando'].includes(x.estado))) await confere(l);
      }
      return json(200, await situacaoDe(cu.user.id));
    }
    // Só o próprio site pede cobrança (o cookie é SameSite=Lax; o tipo JSON barra formulários de fora)
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(415, {});
    const b = await readBody(req);
    if (b.acao === 'assinar') return json(200, await assinar(req, cu.user, b));
    if (b.acao === 'fatura') return json(200, await fatura(cu.user.id));
    if (b.acao === 'cancelar') return json(200, await cancelar(cu.user.id));
    if (b.acao === 'reembolso') return json(200, await reembolso.solicita(cu.user));
    return json(400, {});
  } catch (e) {
    if (!e.st) console.error('[assinatura]', e.message);
    return json(e.st || 503, { erro: e.st ? e.message : 'Não deu para falar com o pagamento agora. Tente de novo.' });
  }
}

// Aplica todas as cobranças da assinatura, da mais antiga para a mais nova, relendo a linha a cada passo
async function confere(l, precisa) {
  for (const p of await cobrancas(l.id, precisa)) {
    const [atual] = await linhas('id=eq.' + encodeURIComponent(l.id));
    if (atual) await aplica(atual, p);
  }
}

// As assinaturas da pessoa, depois de perguntar ao Asaas se as que esperam pagamento já foram pagas: o aviso pode atrasar
async function conferidas(uid) {
  const ls = await daPessoa(uid), esperam = ls.filter((l) => l.estado === 'aguardando');
  for (const l of esperam) await confere(l, true);
  return esperam.length ? daPessoa(uid) : ls;
}

async function webhook(req, res) {
  const fim = (st) => { res.writeHead(st, { 'content-type': 'application/json' }); res.end('{}'); };
  const certo = Buffer.from((process.env.ASAAS_WEBHOOK_TOKEN || '').trim()), veio = Buffer.from(String(req.headers['asaas-access-token'] || ''));
  if (req.method !== 'POST') return fim(405);
  if (!certo.length || !configurado()) return fim(503);
  if (veio.length !== certo.length || !crypto.timingSafeEqual(veio, certo)) return fim(401);
  const { event, payment } = await readBody(req);
  // A conta Asaas pode ter cobranças que não são do Perseu: essas são aceitas e ignoradas
  if (!payment || !payment.id || !payment.subscription) return fim(200);
  try {
    const [l] = await linhas('id=eq.' + encodeURIComponent(payment.subscription));
    if (!l) return fim(200);
    const p = await asaas('GET', '/payments/' + encodeURIComponent(payment.id));
    if (!p.ok && p.status !== 404) return fim(503); // o Asaas tenta de novo
    if (p.ok && !p.body.deleted && p.body.subscription === l.id) {
      await aplica(l, p.body);
      if (/REFUND/.test(event || '')) await reembolso.avisoDe(l.user_id, payment.id).catch((e) => console.error('[reembolso]', e.message)); // no admin dá para conferir à mão
    }
    fim(200);
  } catch (e) { console.error('[asaas webhook]', e.message); fim(503); }
}

module.exports = { api, webhook, cancelar, conferidas, cobrancas, daPessoa, vigente, termina, PAGOS, emVigor, situacao, situacaoDe, podeUsar, SEM_PLANO, proximoVencimento, documentoValido };

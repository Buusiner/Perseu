// Assinaturas pagas pelo Asaas, com cartão ou Pix, sem a pessoa sair do Perseu.
// O cartão passa por aqui só a caminho do Asaas: nunca vai para o banco, para o log nem para mensagem de erro.
//   GET  /api/auth/assinatura            situação da conta; ?conferir=1 pergunta ao Asaas se o pagamento caiu
//   POST /api/auth/assinatura            { acao: 'assinar', plano, ciclo, contas, forma, nome, documento, cartao } → { pix }, { pago }, { conferir } ou { agendado }
//                                        { acao: 'fatura' } → { pix } ou { cartao: { valor } } da cobrança em aberto
//                                        { acao: 'pagar', nome, documento, cartao } → { pago } ou { conferir } · { acao: 'cancelar' } · { acao: 'reembolso' }
//                                        { acao: 'trocar', plano, ciclo, contas } → { ok }: só administrador, sem pagar
//   POST /api/auth/asaas                 webhook do Asaas, com o ASAAS_WEBHOOK_TOKEN no cabeçalho asaas-access-token
// Quem libera o plano é a cobrança lida no Asaas, nunca o navegador nem o corpo do webhook: assim um aviso
// repetido, atrasado ou falso não muda nada.
const crypto = require('crypto');
const { currentUser, readBody, cookieGravou, ipDe } = require('./auth');
const { banco } = require('./tiktok');
const { asaas, configurado } = require('./asaas');
const { pedidoDe, mensalDe, valorDe, PLANOS } = require('./planos');
const { valor, acessoLivre, precoTeste } = require('./configuracoes');
const reembolso = require('./reembolso');
const meta = require('./meta');

const PAGOS = ['CONFIRMED', 'RECEIVED', 'RECEIVED_IN_CASH'];
const DEVOLVIDOS = ['REFUNDED', 'REFUND_REQUESTED', 'REFUND_IN_PROGRESS', 'CHARGEBACK_REQUESTED', 'CHARGEBACK_DISPUTE', 'AWAITING_CHARGEBACK_REVERSAL'];
const MINIMO = 5; // R$: menor cobrança do Asaas
const TENTATIVAS = 10; // assinaturas no cartão por hora: barra quem usa a página para testar cartões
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
// Devolve se gravou: com um filtro a mais, a linha pode já não estar como se esperava
async function grava(id, campos, filtro = '') {
  const r = await banco('/assinaturas?id=eq.' + encodeURIComponent(id) + filtro + '&select=id', {
    method: 'PATCH', headers: { prefer: 'return=representation' }, body: JSON.stringify({ ...campos, atualizado_em: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error('não gravei a assinatura: ' + r.status);
  return Array.isArray(r.body) && r.body.length > 0;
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
  const compra = meta.compraRecente(ls);
  const l = v || ativa || null, reembolsoAte = v && v.estado !== 'cortesia' ? reembolso.prazo(ls) : '';
  return {
    acesso: !!v,
    ...(l && { plano: l.plano, ciclo: l.ciclo, contas: l.contas, forma: l.forma, estado: v ? l.estado : 'vencida', valor: Number(l.valor), pagoAte: l.pago_ate, proximo: l.proximo }),
    ...(v && v.estado !== 'cortesia' && { credito: credito(v) }),
    ...(reembolsoAte && { reembolsoAte }),
    ...(compra && { compra }),
    ...(espera && { aguardando: { plano: espera.plano, ciclo: espera.ciclo, contas: espera.contas, forma: espera.forma } }),
  };
}
async function situacaoDe(uid) {
  // Sem os reembolsos a página continua: eles só acrescentam o aviso do pedido
  const [ls, pedido] = await Promise.all([daPessoa(uid), reembolso.doUsuario(uid).catch((e) => { console.error('[assinatura]', e.message); return null; })]);
  return { ...situacao(ls), ...(pedido && { reembolso: pedido }) };
}
// true se a conta pode publicar e usar os agentes. Lança erro se o banco não responder: quem chama decide.
const podeUsar = async (uid) => acessoLivre() || !!vigente(await daPessoa(uid));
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
  let primeiroPagamento = false;
  if (!l.pago_de || p.dueDate > l.pago_de) {
    // O plano agendado entra na primeira cobrança do período novo; paga adiantada, só quando o período começa
    const proximo = l.proximo && !l.proximo.em && l.pago_ate && p.dueDate >= l.pago_ate ? { ...l.proximo, em: p.dueDate } : l.proximo;
    const { plano, ciclo, contas, valor, proximo: falta } = emVigor({ ...l, proximo });
    // O aviso do Asaas e a tela de pagar podem chegar juntos: o primeiro pagamento é de quem gravar primeiro
    const gravou = await grava(l.id, {
      plano, ciclo, contas, valor, proximo: falta || null, estado: l.estado === 'cancelada' ? 'cancelada' : 'ativa', pagamento_id: p.id, pago_de: p.dueDate, pago_em: l.pago_em || new Date().toISOString(),
      pago_ate: proximoVencimento(p.dueDate, falta && falta.em ? falta.ciclo : ciclo, l.dia),
    }, l.pago_em ? '' : '&pago_em=is.null');
    primeiroPagamento = gravou && !l.pago_em;
  } else if (p.id !== l.pagamento_id) return;
  // Pagou uma assinatura nova: as mais antigas da mesma pessoa deixam de cobrar. As mais novas ficam: podem ser uma troca em andamento
  const ls = await daPessoa(l.user_id);
  for (const o of ls) {
    if (o.id === l.id || o.criado_em > l.criado_em || !['ativa', 'aguardando', 'cancelada'].includes(o.estado)) continue;
    // A cancelada vale até o fim do que foi pago, se a nova só começa depois
    if (o.estado === 'cancelada' && p.dueDate > hoje()) continue;
    if (o.estado !== 'cancelada') await encerra(o.id);
    await grava(o.id, { estado: 'substituida' });
  }
  if (primeiroPagamento && !ls.some((o) => o.id !== l.id && o.pago_em)) await meta.enviaCompra(l, p);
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

function titular(b) {
  const nome = String(b.nome || '').replace(/\s+/g, ' ').trim().slice(0, 100), documento = digitos(b.documento);
  if (nome.length < 3) throw falha(400, 'Escreva o nome completo.');
  if (!documentoValido(documento)) throw falha(400, 'Confira o CPF ou CNPJ.');
  return { nome, documento };
}
function numeroValido(n) {
  let soma = 0;
  for (let i = 0; i < n.length; i++) { const d = +n[n.length - 1 - i] * (i % 2 ? 2 : 1); soma += d > 9 ? d - 9 : d; }
  return n.length >= 13 && n.length <= 19 && soma % 10 === 0;
}
// O cartão no formato do Asaas, conferido antes de criar qualquer cobrança
function cartaoDe(req, user, { nome, documento }, c) {
  const { numero, validade, cvv, cep, endereco, telefone } = c && typeof c === 'object' ? c : {};
  const n = digitos(numero), v = digitos(validade), ano = '20' + v.slice(2);
  if (!numeroValido(n)) throw falha(400, 'Confira o número do cartão.');
  if (v.length !== 4 || +v.slice(0, 2) < 1 || +v.slice(0, 2) > 12 || `${ano}-${v.slice(0, 2)}` < hoje().slice(0, 7)) throw falha(400, 'Confira a validade do cartão.');
  if (!/^\d{3,4}$/.test(digitos(cvv))) throw falha(400, 'Confira o código de segurança.');
  if (digitos(cep).length !== 8) throw falha(400, 'Confira o CEP.');
  if (!String(endereco || '').trim()) throw falha(400, 'Escreva o número do endereço.');
  if (![10, 11].includes(digitos(telefone).length)) throw falha(400, 'Confira o telefone, com o DDD.');
  return {
    creditCard: { holderName: nome, number: n, expiryMonth: v.slice(0, 2), expiryYear: ano, ccv: digitos(cvv) },
    creditCardHolderInfo: { name: nome, email: user.email, cpfCnpj: documento, postalCode: digitos(cep), addressNumber: String(endereco).trim().slice(0, 20), phone: digitos(telefone) },
    remoteIp: ipDe(req) || '127.0.0.1',
  };
}

// O cliente no Asaas é achado pelo id da conta e pelo documento, que não fica guardado no Perseu.
// Sem os avisos do Asaas: eles levam para a fatura deles e são cobrados à parte
async function cliente(user, nome, documento) {
  const l = await asaas('GET', `/customers?externalReference=${encodeURIComponent(user.id)}&cpfCnpj=${documento}&limit=1`);
  const achado = l.ok && (l.body.data || []).find((c) => !c.deleted);
  if (achado) return achado.id;
  const r = await asaas('POST', '/customers', { name: nome, cpfCnpj: documento, email: user.email, externalReference: user.id, notificationDisabled: true });
  if (!r.ok) throw falha(r.status === 400 ? 400 : 502, r.status === 400 ? r.erro : 'Não deu para abrir o pagamento agora. Tente de novo.');
  return r.body.id;
}

async function assinar(req, user, b) {
  const p = pedidoDe(b), forma = Object.hasOwn(FORMAS, b.forma) ? b.forma : '';
  if (!p || !forma) throw falha(400, 'Escolha o plano e a forma de pagamento.');
  const ls = await conferidas(user.id), v = vigente(ls), paga = v && v.estado !== 'cortesia' ? v : null;
  const sobe = !paga || mensalDe(p) > mensalDe(paga) || (mensalDe(p) === mensalDe(paga) && p.ciclo === 'anual' && paga.ciclo === 'mensal');

  // O desconto da troca sairia de um pagamento que vai ser devolvido
  if (paga && ((await reembolso.doUsuario(user.id)) || {}).estado === 'pedido') throw falha(409, 'O seu reembolso está em andamento. Depois dele, dá para assinar de novo.');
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

  const { nome, documento } = titular(b), cartao = forma === 'cartao' ? cartaoDe(req, user, { nome, documento }, b.cartao) : null;
  if (cartao && ls.filter((l) => Date.now() - Date.parse(l.criado_em) < 36e5).length >= TENTATIVAS) throw falha(429, 'Muitas tentativas seguidas. Espere uma hora ou pague com Pix.');

  // Quem sobe paga hoje, com desconto do que não usou; quem cancelou e volta ao mesmo plano (ou menor) paga quando o período acabar
  const desconto = sobe ? credito(paga) : 0, inicio = sobe ? hoje() : paga.pago_ate, valor = valorDe(p, (p.plano === 'ultra' && precoTeste(user.email)) || undefined);
  if (desconto && valor - desconto < MINIMO) throw falha(409, 'O que você já pagou cobre essa troca. Fale com a gente pela Ajuda para mudar sem pagar de novo.');

  // Tentativas anteriores que não foram pagas saem do Asaas, para não sobrar fatura em aberto
  const abertas = ls.filter((l) => l.estado === 'aguardando');
  for (const o of abertas) if ((await cobrancas(o.id, true)).some((c) => c.status === 'AWAITING_RISK_ANALYSIS')) throw falha(409, 'O pagamento anterior ainda está em análise. Espere a resposta antes de tentar de novo.');
  for (const o of abertas) { await encerra(o.id); await grava(o.id, { estado: 'substituida' }); }

  const pedido = {
    customer: await cliente(user, nome, documento), billingType: FORMAS[forma], cycle: CICLOS[p.ciclo], value: valor,
    nextDueDate: inicio, description: descricao(p), externalReference: user.id,
  };
  const r = await asaas('POST', '/subscriptions', pedido);
  if (!r.ok) throw falha(502, 'Não deu para abrir o pagamento agora. Tente de novo.');
  const id = r.body.id;
  let primeira;
  try {
    [primeira] = await cobrancas(id);
    for (let i = 0; !primeira && i < 4; i++) { await new Promise((f) => setTimeout(f, 700)); [primeira] = await cobrancas(id); }
    if (!primeira) throw new Error('a primeira cobrança não apareceu');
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
  } catch (e) {
    // Sem a linha no banco o pagamento não liberaria nada: melhor não deixar a fatura de pé
    await encerra(id).catch((x) => console.error('[assinatura]', id, x.message));
    throw e;
  }
  await meta.guardaOrigem(req, id);
  if (!cartao) return pixDe(primeira);
  const pago = await cobraCartao(id, primeira.id, cartao);
  if (pago) return pago;
  // Recusado: a assinatura não fica de pé esperando
  await encerra(id); await grava(id, { estado: 'substituida' });
  throw falha(402, RECUSADO);
}
const descricao = (p) => `Perseu ${PLANOS[p.plano].nome} ${p.ciclo}${PLANOS[p.plano].porConta ? ` (${p.contas} ${p.contas > 1 ? 'contas' : 'conta'})` : ''}`;

async function pixDe(cobranca) {
  const { ok, body } = await asaas('GET', `/payments/${encodeURIComponent(cobranca.id)}/pixQrCode`);
  if (!ok || !body.payload || !body.encodedImage) throw falha(502, 'Não deu para gerar o QR Code agora. Tente de novo.');
  return { pix: { imagem: body.encodedImage, codigo: body.payload, valor: cobranca.value } };
}

const RECUSADO = 'O pagamento não foi aprovado. Confira os dados do cartão, o CEP e o telefone, ou use outro cartão.';
// { pago } se passou, { conferir } se o Asaas ainda não sabe dizer (sem resposta ou em análise), null se foi recusado
async function cobraCartao(id, cobranca, { remoteIp, ...cartao }) {
  const r = await asaas('POST', `/payments/${encodeURIComponent(cobranca)}/payWithCreditCard`, cartao, 60e3);
  if (!r.ok && r.status >= 400 && r.status < 500) return null;
  if (!r.ok) return { conferir: true };
  // As próximas cobranças saem do mesmo cartão. Se isto falhar, o plano vale e a renovação pede o cartão de novo
  const token = (r.body.creditCard || {}).creditCardToken;
  await asaas('POST', `/subscriptions/${encodeURIComponent(id)}/updateCreditCard`, { ...(token ? { creditCardToken: token } : cartao), remoteIp });
  const [l] = await linhas('id=eq.' + encodeURIComponent(id));
  if (l) await aplica(l, r.body);
  return PAGOS.includes(r.body.status) ? { pago: true } : { conferir: true };
}

async function emAberto(uid) {
  const ls = await daPessoa(uid);
  for (const l of [ls.find((x) => x.estado === 'aguardando'), ls.find((x) => x.estado === 'ativa')].filter(Boolean)) {
    const cobranca = (await cobrancas(l.id)).find((c) => ['PENDING', 'OVERDUE'].includes(c.status));
    if (cobranca) return { l, cobranca };
  }
  throw falha(404, 'Não há fatura em aberto.');
}
async function fatura(uid) {
  const { cobranca } = await emAberto(uid);
  return cobranca.billingType === FORMAS.pix ? pixDe(cobranca) : { cartao: { valor: cobranca.value } };
}
async function pagar(req, user, b) {
  const cartao = cartaoDe(req, user, titular(b), b.cartao), { l, cobranca } = await emAberto(user.id);
  const pago = await cobraCartao(l.id, cobranca.id, cartao);
  if (!pago) throw falha(402, RECUSADO);
  return pago;
}

// Administrador troca de plano sem pagar, na mesma linha de cortesia que o /admin dá aos outros
async function trocar(user, b) {
  if (!require('./admin').ehAdmin(user.email)) throw falha(403, 'Para mudar de plano, é preciso pagar o plano escolhido.');
  const p = pedidoDe(b);
  if (!p) throw falha(400, 'Escolha o plano.');
  const ls = await conferidas(user.id);
  if (ls.some((l) => l.estado === 'ativa')) throw falha(409, 'Esta conta tem uma assinatura paga. Cancele a assinatura antes, para ela não ser cobrada de novo.');
  const r = await banco('/assinaturas?on_conflict=id', {
    method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ id: 'cortesia-' + user.id, user_id: user.id, ...p, estado: 'cortesia', atualizado_em: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error('não gravei o plano do administrador: ' + r.status);
  // O pagamento em aberto deixa de existir; o período pago de uma assinatura cancelada passaria na frente da cortesia
  await naoRenova(ls);
  for (const l of ls.filter((x) => x.estado === 'cancelada')) await grava(l.id, { estado: 'substituida' });
  return { ok: true };
}

async function cancelar(uid) {
  const abertas = (await conferidas(uid)).filter((x) => ['ativa', 'aguardando'].includes(x.estado));
  if (!abertas.length) throw falha(404, 'Não há assinatura para cancelar.');
  await naoRenova(abertas);
  return { ok: true };
}
// Para de cobrar; o que já foi pago vale até o fim do período
async function naoRenova(ls) {
  for (const l of ls.filter((x) => ['ativa', 'aguardando'].includes(x.estado))) { await encerra(l.id); await grava(l.id, { estado: l.estado === 'ativa' ? 'cancelada' : 'substituida', proximo: null }); }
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
  // Depois de um pedido que pode ter mudado a assinatura, o painel não mostra a que estava guardada (auth.js)
  const mudou = req.method === 'POST' || new URL(req.url, 'http://x').searchParams.has('conferir');
  const json = (st, o) => {
    const cookies = [cu && cu.cookie, cu && mudou && cookieGravou(req)].filter(Boolean);
    res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cookies.length && { 'set-cookie': cookies }), ...(req.method === 'POST' && { 'clear-site-data': '"prefetchCache"' }) });
    res.end(JSON.stringify(o));
  };
  if (!cu) return json(401, { erro: 'Sua sessão expirou. Entre de novo.' });
  if (!['GET', 'POST'].includes(req.method)) return json(405, {});
  if (acessoLivre() || !configurado()) return json(503, { erro: 'O pagamento ainda não está no ar.' });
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
    if (b.acao === 'pagar') return json(200, await pagar(req, cu.user, b));
    if (b.acao === 'trocar') return json(200, await trocar(cu.user, b));
    if (b.acao === 'cancelar') return json(200, await cancelar(cu.user.id));
    if (b.acao === 'reembolso') { await reembolso.solicita(cu.user); return json(200, { ok: true }); }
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
  const certo = Buffer.from(valor('ASAAS_WEBHOOK_TOKEN')), veio = Buffer.from(String(req.headers['asaas-access-token'] || ''));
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

module.exports = { api, webhook, cancelar, conferidas, cobrancas, daPessoa, vigente, termina, naoRenova, PAGOS, emVigor, situacao, situacaoDe, podeUsar, SEM_PLANO, proximoVencimento, documentoValido };

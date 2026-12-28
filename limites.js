// O que cada plano permite: contas do TikTok, vídeos por dia e agentes (os números ficam em planos.js).
// Conta igual na publicação à mão, no horário marcado e no chat: um vídeo que vai para várias contas gasta uma vaga só.
const { banco } = require('./tiktok');
const { limitesDe } = require('./planos');
const { acessoLivre } = require('./configuracoes');

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const TEXTO = {
  videos: (n) => `O seu plano publica até ${plural(n, 'vídeo', 'vídeos')} por dia. Escolha outro dia ou mude de plano na página Planos.`,
  contas: (n) => `O seu plano publica em ${plural(n, 'conta', 'contas')}, e esta passa do limite. Desconecte outra ou mude de plano na página Planos.`,
  agentes: (n) => `O seu plano tem ${plural(n, 'agente', 'agentes')}. Para criar outro, exclua um ou mude de plano na página Planos.`,
};

// Os limites da pessoa. Com a cobrança ligada vale a assinatura; sem ela, o plano marcado no cadastro.
// Lança erro se o banco não responder: quem chama decide.
async function limites(uid) {
  if (!acessoLivre()) {
    const { daPessoa, vigente } = require('./assinatura'); // aqui dentro porque assinatura.js usa tiktok.js, que usa este arquivo
    const l = vigente(await daPessoa(uid));
    return limitesDe(l && { escolhido: l.plano, basicContas: l.contas });
  }
  const r = await banco(`/onboarding?user_id=eq.${encodeURIComponent(uid)}&select=plano:dados->plano`);
  if (!r.ok || !Array.isArray(r.body)) throw new Error('não li o plano: ' + r.status);
  return limitesDe(r.body[0] && r.body[0].plano);
}

/* ---------- Dias, no fuso de Brasília (UTC-3 o ano todo) ---------- */
const diaDe = (t) => new Date(t - 3 * 36e5).toISOString().slice(0, 10);
const inicioDoDia = (t) => new Date(`${diaDe(t)}T00:00:00-03:00`).toISOString();

const ESPERA = 2 * 36e5; // o mesmo atraso que publicacao.js aceita: depois disso o vídeo não sai mais
// Quantos vídeos da lista saem no dia de t, sem contar o vídeo id nem os que falharam. O calendário usa a mesma regra (diaCheio).
const noDia = (lista, t, id) => lista.filter((v) => {
  const quando = v.publicado ? (typeof v.publicado === 'number' ? v.publicado : 0) : !v.erro && (typeof v.publicando === 'number' || v.agendado > Date.now() - ESPERA) ? v.agendado : 0;
  return v.id !== id && quando > 0 && diaDe(quando) === diaDe(t);
}).length;

/* ---------- Fila do dia (tiktok_publicacoes) ---------- */
// Vagas gastas: cada vídeo conta uma vez, ou mais se foi repetido na mesma conta
function gastas(envios) {
  const vezes = {}, porVideo = {};
  for (const e of envios) {
    const k = e.video_id + ' ' + e.open_id;
    vezes[k] = (vezes[k] || 0) + 1;
    porVideo[e.video_id] = Math.max(porVideo[e.video_id] || 0, vezes[k]);
  }
  return Object.values(porVideo).reduce((s, n) => s + n, 0);
}
async function enviosDeHoje(uid) {
  const r = await banco(`/tiktok_publicacoes?user_id=eq.${encodeURIComponent(uid)}&estado=neq.falhou&criado_em=gte.${inicioDoDia(Date.now())}&select=video_id,open_id,agendado&order=criado_em.asc,video_id.asc,open_id.asc`);
  if (!r.ok || !Array.isArray(r.body)) throw new Error('não li os envios de hoje: ' + r.status);
  return r.body;
}
// Antes de entrar na fila: true se ainda cabe este vídeo hoje nessas contas
async function cabe(uid, max, video, contas) {
  return gastas([...(await enviosDeHoje(uid)), ...contas.map((c) => ({ video_id: video, open_id: c }))]) <= max;
}
// Já na fila: true se este envio está entre os que cabem. Só olha os que entraram antes, então dois pedidos juntos não passam os dois.
async function coube(uid, max, { video_id, open_id, agendado }) {
  const l = await enviosDeHoje(uid), i = l.findIndex((e) => e.video_id === video_id && e.open_id === open_id && Number(e.agendado) === Number(agendado));
  return i > -1 && gastas(l.slice(0, i + 1)) <= max;
}

// As contas que o plano cobre: as primeiras conectadas. As outras continuam na lista, mas não publicam.
async function contasCobertas(uid, max) {
  const l = await require('./tiktok').contasDe(uid);
  if (!l) throw new Error('não li as contas');
  return l.slice(0, max).map((c) => c.open_id);
}

module.exports = { limites, diaDe, noDia, cabe, coube, contasCobertas, TEXTO };

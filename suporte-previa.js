// O suporte das prévias (/painel-previa e /admin-previa): os atendimentos ficam na memória até o servidor reiniciar.
const { randomUUID } = require('crypto');
const { pessoa, equipe } = require('./suporte');

const EU = { id: 'previa', email: 'felipe@exemplo.com' };
const pedidos = [], falas = [];
const agora = () => new Date().toISOString();
const loja = {
  pedidos: async (uid) => pedidos.filter((p) => !uid || p.user_id === uid).sort((a, b) => (a.ultima_em < b.ultima_em ? 1 : -1)).map((p) => ({ ...p })),
  pedido: async (id) => { const p = pedidos.find((x) => x.id === id); return p && { ...p }; },
  cria: async (p) => { const novo = { id: randomUUID(), estado: 'aberto', criado_em: agora(), ultima_de: 'pessoa', ultima_em: agora(), visto_pessoa_em: agora(), ...p }; pedidos.push(novo); return { ...novo }; },
  muda: async (id, campos) => { Object.assign(pedidos.find((p) => p.id === id), campos); },
  apaga: async (id) => { pedidos.splice(pedidos.findIndex((p) => p.id === id), 1); },
  mensagens: async (id, desde) => falas.filter((m) => m.pedido_id === id && m.id > desde).map(({ pedido_id, ...m }) => m),
  fala: async (m) => { falas.push({ id: falas.length + 1, criado_em: agora(), ...m }); },
};

const paraJson = (res) => (st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
module.exports = {
  lista: () => loja.pedidos(),
  daPessoa: (req, res, corpo) => pessoa(loja, EU.id, EU.email, req, corpo, paraJson(res)),
  daEquipe: (res, corpo) => equipe(loja, corpo, 'admin@exemplo.com', paraJson(res)),
};

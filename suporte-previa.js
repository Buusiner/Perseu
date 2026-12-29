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
  guardadas: async () => 0,
  envio: async () => { throw Object.assign(new Error('Na prévia não dá para enviar imagens.'), { st: 409 }); },
  links: async () => ({}),
  fala: async (m) => { falas.push({ id: falas.length + 1, criado_em: agora(), ...m }); },
};

// Atendimentos das pessoas de exemplo de /admin-previa, criados na primeira visita
async function exemplos() {
  if (pedidos.some((p) => p.user_id !== EU.id)) return;
  const ha = (min) => new Date(Date.now() - min * 6e4).toISOString();
  const poe = async (user_id, email, assunto, estado, conversa) => {
    const [de, texto, min] = conversa[conversa.length - 1];
    const p = await loja.cria({ user_id, email, assunto, estado, titulo: conversa[0][1], criado_em: ha(conversa[0][2]), ultima: texto, ultima_de: de, ultima_em: ha(min) });
    for (const [quem, t, m] of conversa) await loja.fala({ pedido_id: p.id, de: quem, autor: quem === 'equipe' ? 'admin@exemplo.com' : '', texto: t, criado_em: ha(m) });
  };
  await poe('u2', 'bruno@exemplo.com', 'publicacao', 'aberto', [['pessoa', 'Oi! Meu vídeo não saiu no horário.', 95], ['pessoa', 'Era para as 18h de ontem, na conta principal.', 94], ['equipe', 'Oi, Bruno! Vou olhar o envio e já volto.', 60], ['pessoa', 'Obrigado! Fico no aguardo.', 42]]);
  await poe('u3', 'carla@exemplo.com', 'planos', 'aberto', [['pessoa', 'Consigo trocar o anual pelo mensal?', 1500]]);
  await poe('u4', 'davi@exemplo.com', 'conta', 'aberto', [['pessoa', 'Não consigo entrar na minha conta.', 300], ['equipe', 'Davi, você consegue tentar de novo agora?', 200]]);
  await poe('u1', 'ana@exemplo.com', 'sugestao', 'resolvido', [['pessoa', 'Seria bom poder duplicar um agente.', 9000], ['equipe', 'Boa ideia, Ana. Anotamos aqui!', 8900]]);
}

const paraJson = (res) => (st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
module.exports = {
  lista: async () => { await exemplos(); return loja.pedidos(); },
  daPessoa: (req, res, corpo) => pessoa(loja, EU.id, EU.email, req, corpo, paraJson(res)),
  daEquipe: (res, corpo) => equipe(loja, corpo, 'admin@exemplo.com', paraJson(res)),
};

// Mudanças nos agentes da conta: escolher, excluir, editar ou criar. Só calcula; quem chama lê e grava o cadastro
// (auth.js na conta de verdade, server.js na prévia local).
const { randomUUID } = require('crypto');
const { FORMAS, CORES, agentesDe } = require('./painel');
const { TEXTO } = require('./limites');

const NOME = /^[\p{L}\p{N}]{1,10}$/u;
const valido = (a) => NOME.test(String(a.nome || '').trim()) && !!FORMAS[a.forma] && CORES.some((c) => c[0] === a.cor);

// max: quantos agentes o plano permite (limites.js); os que já existem ficam.
// Devolve null quando o pedido não é sobre agentes; senão { st, corpo } e, se for para gravar, { dados }.
function mudaAgentes(salvos, b, max = Infinity) {
  const agentes = agentesDe(salvos);
  const falha = (st, erro) => ({ st, corpo: { erro } });
  const grava = (extra, corpo = {}) => {
    const dados = { ...(salvos || {}), ...extra };
    if (extra.agentes) delete dados.agente;
    return { st: 200, corpo, dados };
  };
  const posicao = (a) => agentes.findIndex((x) => x.id === String((a && a.id) || ''));

  if (b.agenteAtivo) {
    const i = posicao(b.agenteAtivo);
    return i < 0 ? falha(404, 'agente não encontrado') : grava({ agenteAtivo: agentes[i].id });
  }
  if (b.excluirAgente) {
    const i = posicao(b.excluirAgente);
    if (i < 0) return falha(404, 'agente não encontrado');
    agentes.splice(i, 1);
    return grava({ agentes });
  }
  const pedido = b.agente || b.novoAgente;
  if (!pedido) return null;
  if (!valido(pedido)) return falha(400, 'agente inválido');
  const novo = { nome: String(pedido.nome).trim(), forma: pedido.forma, cor: pedido.cor };
  if (b.novoAgente) {
    if (agentes.length >= max) return falha(409, TEXTO.agentes(max));
    const id = randomUUID().slice(0, 8);
    return grava({ agentes: [...agentes, { id, ...novo }] }, { id });
  }
  const i = posicao(pedido);
  if (i < 0) return falha(404, 'agente não encontrado');
  agentes[i] = { id: agentes[i].id, ...novo };
  return grava({ agentes }, { id: agentes[i].id });
}

// Quem já tem agentes vai de /agentes para a conversa com eles. A página do agente abre com ?a=<id>
// ("Ver agente") e a janela de criar outro, com ?criar=1.
const vaiParaConversa = (dados, busca) => agentesDe(dados).length > 0 && !busca.has('a') && !busca.has('criar');

module.exports = { mudaAgentes, vaiParaConversa };

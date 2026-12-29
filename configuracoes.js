// Chaves e ajustes que se trocam sem publicar de novo: ficam na tabela configuracoes do Supabase (supabase/configuracoes.sql).
// O que estiver nas variáveis de ambiente vale primeiro; em ADMIN_EMAILS, os e-mails dos dois lugares se somam.
const VALE_POR = 60e3; // uma troca na tabela chega ao site em até um minuto

let tabela = {}, lidaEm = 0, lendo = null;
const limpa = (v) => String(v || '').trim().replace(/^(["'])(.*)\1$/, '$2').trim();

async function le() {
  try {
    const { banco } = require('./tiktok'); // aqui dentro porque tiktok.js chega a este arquivo por auth.js
    const r = await banco('/configuracoes?select=nome,valor', { signal: AbortSignal.timeout(5e3) });
    if (!r.ok || !Array.isArray(r.body)) throw new Error('resposta ' + r.status);
    tabela = Object.fromEntries(r.body.map((l) => [l.nome, limpa(l.valor)]));
    lidaEm = Date.now();
  } catch (e) { console.error('[configuracoes] não li a tabela, sigo com o que já tinha:', e.message); }
}
function carrega() {
  if (lidaEm && Date.now() - lidaEm < VALE_POR) return Promise.resolve();
  lendo = lendo || le().finally(() => { lendo = null; });
  return lendo;
}

const valor = (nome) => limpa(process.env[nome]) || tabela[nome] || '';
const adminEmails = () => [process.env.ADMIN_EMAILS, tabela.ADMIN_EMAILS].filter(Boolean).join(',');
// Enquanto COBRAR_PLANOS não é 1, ninguém paga e o plano escolhido vale
const acessoLivre = () => valor('COBRAR_PLANOS') !== '1';

// PRECO_TESTE ("e-mail valor"): o Business por esse valor ao mês, só para esse e-mail. Vazio, todos pagam o normal.
function precoTeste(email) {
  const [, dono, preco] = valor('PRECO_TESTE').match(/^(\S+@\S+)\s+(\d+(?:\.\d{1,2})?)$/) || [];
  return dono && dono.toLowerCase() === String(email || '').toLowerCase() ? Number(preco) : 0;
}

// Embrulha uma função de api/: ela só começa com as configurações lidas.
// semEsperar (o painel): uma leitura de até GUARDADA serve como está e é refeita por trás, para a tela não esperar.
const GUARDADA = 10 * 60e3;
const comConfiguracoes = (fn, { semEsperar = false } = {}) => async (req, res) => {
  const lendoAgora = carrega();
  if (!semEsperar || Date.now() - lidaEm > GUARDADA) await lendoAgora;
  return fn(req, res);
};

module.exports = { valor, adminEmails, acessoLivre, precoTeste, comConfiguracoes };

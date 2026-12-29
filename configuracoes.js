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
  try { return await fn(req, res); } catch (e) {
    if (res.headersSent) throw e;
    console.error('[site] pedido sem resposta:', req.url.split('?')[0], e.message);
    ocupado(req, res);
  }
};

// O banco não respondeu. Quem abriu uma página vê um aviso que tenta de novo sozinho, cada um num momento, para não voltarem todos juntos.
function ocupado(req, res) {
  const pagina = req.method === 'GET' && /text\/html/.test(req.headers.accept || ''), segundos = 4 + Math.floor(Math.random() * 6);
  res.writeHead(503, { 'content-type': pagina ? 'text/html; charset=utf-8' : 'application/json', 'cache-control': 'no-store', 'retry-after': segundos, ...(req.cookieNovo && { 'set-cookie': req.cookieNovo }) });
  res.end(pagina ? `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="refresh" content="${segundos}"><title>Só um instante — Perseu</title><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/landing/perseu-system.css?v=4">
<style>body{display:grid;place-content:center;min-height:100vh;margin:0;padding:var(--s-6);text-align:center;background:var(--bg);color:var(--text);font-family:Inter,system-ui,sans-serif}h1{margin:0;font-size:22px;color:var(--text-forte)}</style></head>
<body><main role="status"><h1>Só um instante</h1><p>O Perseu demorou para responder. Esta página tenta de novo sozinha.</p></main></body></html>`
    : JSON.stringify({ erro: 'O Perseu demorou para responder. Tente de novo em instantes.' }));
}

module.exports = { valor, adminEmails, acessoLivre, precoTeste, comConfiguracoes };

// /painel (via rewrite em vercel.json) — ver auth.js
module.exports = require('../configuracoes').comConfiguracoes(require('../auth').painel, { semEsperar: true });

// /admin (via rewrite em vercel.json) — ver admin.js
module.exports = require('../configuracoes').comConfiguracoes(require('../admin').admin);

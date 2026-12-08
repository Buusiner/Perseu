// /api/auth/google, /session, /senha e /sair numa função só (o plano Hobby da Vercel aceita até 12) — ver auth.js
const auth = require('../../auth');
const ACOES = { google: auth.google, session: auth.session, senha: auth.senha, sair: auth.sair };

module.exports = (req, res) => {
  const acao = new URL(req.url, 'http://x').pathname.split('/').filter(Boolean).pop();
  const fn = Object.prototype.hasOwnProperty.call(ACOES, acao) && ACOES[acao];
  if (!fn) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Não encontrado'); }
  return fn(req, res);
};

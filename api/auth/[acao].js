// /api/auth/google, /session, /senha, /sair e o login do TikTok numa função só (o plano Hobby da Vercel aceita até 12) — ver auth.js
const auth = require('../../auth');
const tt = require('../../tiktok');
const { agendados } = require('../../publicacao');
// tiktok-callback chega de /api/auth/tiktok/callback (rewrite no vercel.json); tiktok-agendados é o job da Vercel (publicacao.js).
const ACOES = { google: auth.google, session: auth.session, senha: auth.senha, sair: auth.sair, tiktok: tt.conectar, 'tiktok-callback': tt.callback, 'tiktok-sair': tt.sair,
  'tiktok-criador': tt.criador, 'tiktok-envio': tt.envio, 'tiktok-publicar': tt.publicar, 'tiktok-status': tt.situacao,
  'tiktok-agendados': agendados };

module.exports = (req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  const acao = /\/tiktok\/callback\/?$/.test(p) ? 'tiktok-callback' : p.split('/').filter(Boolean).pop();
  const fn = Object.prototype.hasOwnProperty.call(ACOES, acao) && ACOES[acao];
  if (!fn) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Não encontrado'); }
  return fn(req, res);
};

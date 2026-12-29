// Tela "Entrando", a volta do login do Google (/auth/callback): grava a sessão, mostra o certo e abre o destino.
// É uma página estática, para aparecer na hora. Depois de mudar algo aqui: node entrando.js
const MASCOTE = require('./painel-mascote');

const css = `
.ent{min-height:100vh;min-height:100dvh;margin:0;display:grid;place-content:center;justify-items:center;gap:var(--s-5);background:var(--bg)}
.ent-roda{position:relative;width:136px;height:136px;display:grid;place-items:center;animation:ent-chega var(--dur-card) var(--ease-entrada) backwards}
.ent-m{width:76px;height:76px}.ent-m .bicho{display:block;width:100%;height:100%}
.ent-anel,.ent-certo{position:absolute;fill:none;stroke-linecap:round;stroke-linejoin:round}
.ent-anel{inset:0;stroke-width:3;animation:ent-gira 1s linear infinite}
.ent-anel circle{stroke:var(--bg-elev-2)}
.ent-anel .arco{stroke:var(--azul);stroke-dasharray:.24 1;transition:stroke-dasharray .35s var(--ease-entrada)}
.ent-certo{right:0;bottom:0;width:44px;height:44px;transform:scale(0);transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
.ent-certo circle{fill:var(--azul-fundo);stroke:var(--bg);stroke-width:4}
.ent-certo path{stroke:#fff;stroke-width:3.5;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .3s var(--ease-entrada) .15s}
.ent p{margin:0;color:var(--text);font-size:16px;line-height:24px}
.certo .arco{stroke-dasharray:1 1}
.certo .ent-certo{transform:none}
.certo .ent-certo path{stroke-dashoffset:0}
.certo .ent-m .m-corpo{animation:mascote-pula .6s cubic-bezier(.3,1.6,.5,1)}
@keyframes ent-chega{from{opacity:0;transform:scale(.9)}}
@keyframes ent-gira{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.ent-roda,.ent-anel,.certo .ent-m .m-corpo{animation:none}.ent-anel .arco,.ent-certo,.ent-certo path{transition:none}}`;

// Roda no navegador
function entra() {
  var h = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search), destino = '/painel';
  if (h.get('error') || q.get('error') || !h.get('access_token')) return location.replace('/login?erro=google');
  try { var u = new URL(q.get('de') || destino, location.origin); if (u.origin === location.origin) destino = u.href; } catch (e) {} // só endereços do próprio site
  history.replaceState(null, '', location.pathname);
  fetch('/api/auth/session', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token') }) }).then(function (r) {
    if (!r.ok) throw r;
    document.body.classList.add('certo');
    document.querySelector('p').textContent = 'Tudo certo';
    setTimeout(function () { location.replace(destino); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 600); // o tempo do certo se desenhar
  }).catch(function () { location.replace('/login?erro=sessao'); });
}

const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1C1C1B">
<title>Entrando — Perseu</title><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/landing/perseu-system.css?v=3">
<style>${MASCOTE.css}${css}</style></head>
<body class="ps ent">${MASCOTE.defs}
<div class="ent-roda" aria-hidden="true">
<svg class="ent-anel" viewBox="0 0 136 136"><circle cx="68" cy="68" r="66"/><circle class="arco" cx="68" cy="68" r="66" pathLength="1"/></svg>
${MASCOTE.avatar('ent-m')}
<svg class="ent-certo" viewBox="0 0 44 44"><circle cx="22" cy="22" r="20"/><path d="M14 22.5l5.5 5.5L30.5 17" pathLength="1"/></svg>
</div>
<p role="status">Entrando…</p>
<script>(${entra})();</script></body></html>
`;

module.exports = { html };
if (require.main === module) require('fs').writeFileSync(require('path').join(__dirname, 'site/auth/callback.html'), html);

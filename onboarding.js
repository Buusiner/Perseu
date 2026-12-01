// Página /comecar (criação de conta). O conteúdo é montado no navegador por /assets/comecar/app.js.
const SIMB = '<img class="pm" src="/assets/mascote/icone.webp" alt="">';

function render({ nome, email, estado, salvaNoServidor }) {
  const ini = JSON.stringify({ nome: nome || '', email: email || '', estado: estado || null, salvaNoServidor: !!salvaNoServidor })
    .replace(/</g, '\\u003c').replace(new RegExp('[\u2028\u2029]', 'g'), '');
  return `<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Criar conta — Perseu</title><link rel="icon" href="/icon.svg">
<link rel="stylesheet" href="/assets/comecar/app.css">
</head><body>
<div class="ob" id="ob">
  <section class="esq">
    <div class="topo" id="topo">
      <div class="marca"><i>${SIMB}</i>Perseu</div>
      <div class="progresso" id="prog"></div>
    </div>
    <button class="agora-nao" id="agora-nao" style="display:none"></button>
    <div class="palco" id="palco"></div>
  </section>
  <aside class="dir" id="dir" aria-hidden="true">
    <canvas id="arte"></canvas><div class="rosa"></div>
    <div class="aba-marca">${SIMB}PERSEU</div>
    <div class="dir-tit" id="dir-tit">Seu Perseu até agora</div>
    <div class="janela" id="janela">
      <div class="barra-j"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></div>
      <div class="j-lado"></div><div class="j-main"></div>
    </div>
  </aside>
</div>
<script>window.__PERSEU__=${ini};</script>
<script src="/assets/comecar/app.js"></script>
<script src="/assets/visita.js" defer></script>
</body></html>`;
}

module.exports = { render };

// Página /comecar (criação de conta). O conteúdo é montado no navegador por /assets/comecar/app.js.
const SIMB = '<svg viewBox="12 6 176 176" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="24"><path d="M142.9,49.2 L108.1,23.9 Q100.0,18.0 95.9,27.1 L71.8,81.4"/><path d="M161.6,125.1 L174.9,84.2 Q178.0,74.7 168.0,73.6 L109.0,67.4"/><path d="M95.2,166.3 L138.2,166.3 Q148.2,166.3 146.1,156.6 L133.8,98.5"/><path d="M35.4,115.9 L48.7,156.8 Q51.8,166.3 60.5,161.3 L111.9,131.6"/><path d="M64.9,43.5 L30.1,68.8 Q22.0,74.7 29.4,81.4 L73.6,121.1"/></svg>';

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
    <div class="aba-marca">PERS${SIMB}EU</div>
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

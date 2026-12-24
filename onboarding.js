// Página /comecar (criação de conta). O conteúdo é montado no navegador por /assets/comecar/app.js.
const SIMB = '<img class="pm" src="/landing/perseu-marca.png" alt="">';

// Enquanto o Perseu não cobra, qualquer conta escolhe um plano e entra sem pagar.
// Para começar a cobrar, defina COBRAR_PLANOS=1 nas variáveis de ambiente (Vercel e .env).
const ACESSO_LIVRE = process.env.COBRAR_PLANOS !== '1';

// Endereço do Instagram do Perseu. Vazio, a tela de planos mostra "Em breve"; preenchido, vira o botão de seguir.
const INSTAGRAM = '';

function render({ nome, email, estado, salvaNoServidor }) {
  const ini = JSON.stringify({ nome: nome || '', email: email || '', estado: estado || null, salvaNoServidor: !!salvaNoServidor, acessoLivre: ACESSO_LIVRE, instagram: INSTAGRAM, termosVersao: require('./auth').TERMOS_VERSAO })
    .replace(/</g, '\\u003c').replace(new RegExp('[\u2028\u2029]', 'g'), '');
  return `<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Criar conta — Perseu</title><link rel="icon" href="/icon.svg?v=perseu3" type="image/svg+xml">
<meta name="theme-color" content="#1C1C1B">
<link rel="preload" href="/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/landing/perseu-system.css?v=3">
<link rel="stylesheet" href="/assets/comecar/app.css?v=28">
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
    <halftone-field class="ceu" mask="circulo" origin="100% 100%" radius=".8" density="14" dot-color="--azul" intensity="1" base-color="--azul-ceu" base-size="2.5"></halftone-field>
    <div class="grecia"></div>
    <div class="dir-topo">
      <div><p class="dir-tit">Seu painel toma forma</p><p class="dir-sub">Cada resposta acende uma estrela de Perseu.</p></div>
      <svg class="constelacao" id="constelacao" viewBox="0 0 370 200" aria-hidden="true"></svg>
    </div>
    <div class="janela" id="janela"><div class="j-lado"></div><div class="j-main"></div></div>
  </aside>
</div>
<script>window.__PERSEU__=${ini};</script>
<script src="/assets/comecar/constelacao.js?v=1"></script>
<script src="/assets/comecar/app.js?v=44"></script>
<script src="/landing/halftone.js?v=3" defer></script>
<script src="/assets/visita.js" defer></script>
</body></html>`;
}

module.exports = { render, ACESSO_LIVRE };

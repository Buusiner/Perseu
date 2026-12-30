// Página /comecar (criação de conta). O conteúdo é montado no navegador por /assets/comecar/app.js.
const SIMB = '<img class="pm" src="/landing/perseu-marca.png" alt="">';

// Enquanto o Perseu não cobra, qualquer conta escolhe um plano e entra sem pagar.
// Para começar a cobrar, COBRAR_PLANOS passa a 1 (ver configuracoes.js).
const { acessoLivre, precoTeste } = require('./configuracoes');
const mascote = require('./painel-mascote');
const previa = require('./onboarding-previa');

// Endereço do Instagram do Perseu. Vazio, a tela de planos mostra "Em breve"; preenchido, vira o botão de seguir.
const INSTAGRAM = '';

function render({ nome, email, estado, salvaNoServidor, admin, planoAtivo, assinatura }) {
  // O administrador troca de plano sem pagar, e quem já tem plano segue para o painel
  const paga = !acessoLivre() && !admin && !planoAtivo;
  const ini = JSON.stringify({ nome: nome || '', email: email || '', estado: estado || null, salvaNoServidor: !!salvaNoServidor, acessoLivre: acessoLivre(), admin: !!admin, planoAtivo: planoAtivo || null, instagram: INSTAGRAM, termosVersao: require('./auth').TERMOS_VERSAO })
    .replace(/</g, '\\u003c').replace(new RegExp('[\u2028\u2029]', 'g'), '');
  return `<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Criar conta — Perseu</title><link rel="icon" href="/icon.svg?v=perseu3" type="image/svg+xml">
<meta name="theme-color" content="#1C1C1B">
<link rel="preload" href="/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/landing/perseu-system.css?v=3">
<link rel="stylesheet" href="/assets/comecar/app.css?v=37">
<link rel="stylesheet" href="/assets/comecar/cenas.css?v=1">
<style>${mascote.css}</style>
</head><body>
${mascote.defs}<template id="mascote">${mascote.avatar('fone-av')}</template>
<div class="ob" id="ob">
  <section class="esq">
    <div class="topo" id="topo">
      <div class="marca"><i>${SIMB}</i>Perseu</div>
      <div class="progresso" id="prog"><span></span><i></i></div>
    </div>
    <div class="palco" id="palco"></div>
  </section>
  <aside class="dir" id="dir" aria-hidden="true">
    <div class="templo"></div>
    <div class="grecia"></div>
    <div class="dir-topo">
      <div><p class="dir-tit">Seu painel toma forma</p><p class="dir-sub">Cada resposta acende uma estrela de Perseu.</p></div>
      <svg class="constelacao" id="constelacao" viewBox="0 0 370 200" aria-hidden="true"></svg>
    </div>
    <div class="janela" id="janela" inert>${previa.html}</div>
  </aside>
</div>
<script>window.__PERSEU__=${ini};</script>
<script src="/assets/comecar/constelacao.js?v=4"></script>
<script src="/assets/comecar/cenas.js?v=1"></script>
<script src="/assets/comecar/app.js?v=58"></script>${paga ? require('./painel-pagamento').noCadastro({ nome: nome === email ? '' : nome, email, logo: require('./painel-planos').logoPerseu(9), assinatura, precoTeste: precoTeste(email) }) : ''}
<script src="/assets/visita.js" defer></script>
${require('./meta').tagPixel(assinatura && assinatura.compra)}
</body></html>`;
}

module.exports = { render };

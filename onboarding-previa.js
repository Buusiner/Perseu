// A prévia do painel na criação de conta: a barra lateral, o cartão "Primeiros passos" e o Início do próprio painel, em tamanho menor.
// Fica num shadow root para o CSS do painel não encontrar o do cadastro. As respostas entram por previa(), em site/assets/comecar/app.js.
const { cssEscuro } = require('./painel-escuro');
const LATERAL = require('./painel-lateral');
const PASSOS = require('./painel-passos');
const MASCOTE = require('./painel-mascote');
const { paginaNovo } = require('./painel-novo');

const base = '/painel';
const semIcone = () => '';

// As regras gerais que no painel ficam em painel.js, e o Início com o resumo do dia ao lado mesmo com pouca largura
const css = `
*{box-sizing:border-box}
.app{display:grid;grid-template-columns:var(--lado) minmax(0,1fr);grid-template-rows:minmax(0,1fr);height:100%;zoom:.7;font-size:14px;color:var(--text)}
a{color:inherit;text-decoration:none}button{padding:0;border:0;background:none;font:inherit;color:inherit}
.topo-conta summary{list-style:none}.topo-conta summary::-webkit-details-marker{display:none}
.topo-logo{display:grid;place-items:center;flex:none;overflow:hidden}
.topo-logo img{width:100%;height:100%;object-fit:cover}.topo-logo .pm{object-fit:contain;filter:brightness(0) invert(1)}
.ag-av{display:grid;place-items:center;flex:none}.ag-av .bicho{display:block;width:100%;height:100%}
.app .lado-corpo,.principal{overflow:hidden}.app .cartao-lista{max-height:none}
/* Uma tarefa a menos que no painel, para a conversa do Perseu caber */
.app .cartao li:nth-child(n+5){display:none}
.principal{display:flex;background:var(--bg)}
.app .ln-meio{grid-template-columns:minmax(0,1fr) minmax(0,650px) minmax(24px,1fr) 216px;grid-template-rows:auto auto 1fr;padding:56px 24px 0}
.app :is(.ln-bloco,.ln-corpo){grid-column:2}.app .ln-tit{grid-column:2/-1}
.app .ln-dia{grid-column:4;grid-row:2/4;margin:0}
@container ln (max-width:620px){.app .ln-meio{grid-template-columns:0 minmax(0,1fr)}.app .ln-dia{display:none}}
.cartao-arco{transition:stroke-dasharray .6s var(--ease)}
@media (prefers-reduced-motion:reduce){.cartao-arco{transition:none}}`;

const lateral = LATERAL.lateral({
  base, links: {}, pagina: 'novo', ws: 'Seu projeto', email: '', plano: '', agentes: [], admin: false, icl: semIcone,
  logo: '<img class="pm" src="/landing/perseu-marca.png" alt="">',
  rodape: PASSOS.cartao(PASSOS.tarefasDe({}, base, '/comecar')),
});
const inicio = paginaNovo({ icl: semIcone, ags: [], formatos: [], nome: '', email: '', base });

const html = `<template shadowrootmode="open"><style>${cssEscuro(LATERAL.css + MASCOTE.css + PASSOS.css + inicio.css)}${css}</style>${MASCOTE.defs}
<div class="app">${lateral}<main class="principal">${inicio.html}</main></div></template>`;

module.exports = { html };

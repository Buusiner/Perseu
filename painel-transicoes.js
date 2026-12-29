// Movimento do painel: o destaque desliza entre as opções do menu e entre as abas de cada página,
// a lateral e a moldura ficam paradas e só o conteúdo entra.
const GRUPOS = ':is(.mt-seg,.pn-ciclo,.ct-abas,.cal-vis,.agv-abas)';
// O que troca embaixo de cada grupo de abas e entra suave junto com o destaque
const CONTEUDO = { '.ln-abas': '#ln-lista', '.ct-abas': '#ct-ints', '.cal-vis': '.cal-corpo', '.agv-abas': '.agv-aba.on' };
const PAGINA = '.principal>:is(.ln,.mt,.at,.pn,.am,.vid,.ct,.duo,.cal)';
const ESCOLHIDO = ':is([aria-pressed=true],[aria-selected=true])';

const css = `
:root{--troca:.16s}
.nav.ativo,.nav.ativo:hover{background:none}
.nav.ativo::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:color-mix(in srgb,var(--text-forte) 7%,transparent);view-transition-name:marca}
/* Clicada, enquanto a página não chega */
.lado .nav.indo{background:var(--bg-elev);color:var(--text-forte);transition:none}
.lado .nav .ic{transition:color var(--dur-botao) var(--ease-botao)}

${GRUPOS}{--marca:var(--bg-elev-2);position:relative;isolation:isolate}
.pn-ciclo{--marca:var(--noite)}
.agv-abas{--marca:var(--acento-bg)}
${GRUPOS} button{position:relative}
${GRUPOS} button${ESCOLHIDO}{background:none}
${GRUPOS} button${ESCOLHIDO}::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:var(--marca)}

@view-transition{navigation:auto}
.lado{view-transition-name:lado}.principal{view-transition-name:principal}
::view-transition-old(root),::view-transition-new(root),::view-transition-old(principal){animation:none}
/* A página continua clicável durante a troca */
::view-transition{pointer-events:none}
::view-transition-group(*){animation-duration:var(--troca);animation-timing-function:var(--ease-entrada)}
/* A lateral encolhe ou abre entre as páginas: a borda dela e a da moldura andam juntas, sem esticar o que há dentro */
::view-transition-group(lado),::view-transition-group(principal),::view-transition-group(marca),::view-transition-old(lado),::view-transition-new(lado){animation-duration:.2s}
::view-transition-group(lado),::view-transition-group(principal){overflow:clip}
::view-transition-group(principal){border-radius:18px}
::view-transition-old(lado),::view-transition-new(lado),::view-transition-old(principal),::view-transition-new(principal){width:100%;height:100%;object-fit:none;object-position:0 0}
::view-transition-old(principal),::view-transition-new(principal){object-position:100% 0}
::view-transition-group(marca){border-radius:8px;background:color-mix(in srgb,var(--text-forte) 7%,transparent)}::view-transition-image-pair(marca){display:none}
/* A página nova cobre a antiga, que segue opaca (a moldura não pisca), e o conteúdo entra logo em seguida: os textos não se misturam */
::view-transition-new(principal){animation:tr-surge .08s linear both}
${PAGINA}{animation:tr-sobe-pag var(--troca) var(--ease-entrada) backwards}
/* Conexão lenta: a página atual esmaece para mostrar que o clique valeu */
.saindo ${PAGINA}{opacity:.5;transition:opacity .2s .3s}
@keyframes tr-surge{from{opacity:0}}
@keyframes tr-sobe-pag{from{opacity:0;transform:translateY(4px)}}
@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}${PAGINA}{animation:none}.saindo ${PAGINA},.lado .nav .ic{transition:none}}
`;

// A página só aparece depois de lida até o fim, para a transição já partir do menu completo;
// e o navegador já busca a próxima quando o mouse passa pela opção, antes do clique.
const cabeca = `<link rel="expect" href="#fim" blocking="render">
<script type="speculationrules">{"prefetch":[{"where":{"selector_matches":".lado a.nav"},"eagerness":"eager"}]}</script>`;

const script = `
(function(){
  var raiz=document.documentElement,corpo=document.querySelector('.lado-corpo'),ROLAGEM='perseu:lado-rolagem',SUAVE='cubic-bezier(.22,1,.36,1)';
  var calmo=matchMedia('(prefers-reduced-motion:reduce)');
  function desliza(de,para,dur){
    if(calmo.matches||!de||!para||de===para)return;
    var a=de.getBoundingClientRect(),b=para.getBoundingClientRect();
    if(!a.width||!b.width)return;
    return para.animate([{transform:'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px)',width:a.width+'px'},{transform:'none',width:b.width+'px'}],
      {duration:dur||300,easing:SUAVE,pseudoElement:'::before'});
  }

  // Abas de dentro das páginas
  var CONTEUDO=${JSON.stringify(CONTEUDO)};
  function entraConteudo(g){
    var s=Object.keys(CONTEUDO).filter(function(k){return g.matches(k)})[0],c=s&&document.querySelector(CONTEUDO[s]);
    if(c&&!calmo.matches)c.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:300,easing:SUAVE});
  }
  document.querySelectorAll(${JSON.stringify(GRUPOS + ',.ln-abas')}).forEach(function(g){
    function escolhido(){return g.querySelector(${JSON.stringify('button' + ESCOLHIDO)});}
    var antes=escolhido();
    new MutationObserver(function(){var agora=escolhido();if(!agora||agora===antes)return;if(antes){if(!g.matches('.ln-abas'))desliza(antes,agora);entraConteudo(g);}antes=agora;})
      .observe(g,{subtree:true,attributes:true,attributeFilter:['aria-pressed','aria-selected']});
  });

  // Menu: no clique a opção acende e a página nova é pedida. Quando a nova chega, o navegador congela a antiga até
  // trocar: um destaque a caminho pararia no meio. Por isso quem o leva é a transição entre as páginas, num movimento só.
  // Se a página demora mais que ESPERA, ele vai antes, na página antiga, e termina na hora da troca.
  var inicial=document.querySelector('.nav.ativo'),ESPERA=120,indo=0,andando=null;
  function itens(){return Array.prototype.slice.call(document.querySelectorAll('.lado a.nav'));}
  function acende(item){itens().forEach(function(i){i.classList.toggle('indo',i===item)});}
  function marca(item){
    var de=document.querySelector('.nav.ativo');
    if(de===item)return;
    if(de)de.classList.remove('ativo');
    if(item)item.classList.add('ativo');
    andando=desliza(de,item,160);
  }
  addEventListener('click',function(e){
    if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var a=e.target.closest&&e.target.closest('a[href]');
    if(!a||a.target==='_blank'||a.hasAttribute('download')||a.origin!==location.origin)return;
    var destino=a.pathname+a.search;
    if(destino===location.pathname+location.search)return;
    var item=itens().filter(function(i){return !i.hash&&i.getAttribute('href')!=='#'&&i.pathname+i.search===destino})[0];
    raiz.classList.add('saindo');clearTimeout(indo);acende(item);
    if(item)indo=setTimeout(function(){marca(item)},ESPERA);
  });
  addEventListener('pageswap',function(){clearTimeout(indo);if(andando)andando.finish();});
  // Voltar no navegador pode trazer a página como ela estava no clique
  addEventListener('pageshow',function(e){if(e.persisted){clearTimeout(indo);raiz.classList.remove('saindo');acende();marca(inicial);}});

  // A rolagem da lateral continua onde estava
  try{corpo.scrollTop=+sessionStorage.getItem(ROLAGEM)||0}catch(e){}
  addEventListener('pagehide',function(){try{sessionStorage.setItem(ROLAGEM,corpo.scrollTop)}catch(e){}});
})();`;

module.exports = { css, cabeca, script };

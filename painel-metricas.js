// Métricas (/painel/metricas): os números dos vídeos das contas do TikTok da pessoa e o que deu certo em cada uma.
// Tudo vem de /api/auth/metricas (metricas.js), que guarda as leituras no banco; a regra do que deu certo está em metricas-regra.js.
// Na prévia local (/painel-previa) os números são de exemplo, sempre com o aviso. O site no ar nunca mostra exemplo.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const svg = (d) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  atualiza: svg('<path d="M20 11.5a8 8 0 1 0-2.3 6.2"/><path d="M20.5 5.5v6h-6"/>'),
  video: svg('<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="m10 9 5 3-5 3z"/>'),
  sobe: svg('<path d="M4 5v12a3 3 0 0 0 3 3h13"/><path d="m8.5 14.5 3.5-4 3 2.5L20 7"/><path d="M15.8 7H20v4.2"/>'),
  desce: svg('<path d="M4 5v12a3 3 0 0 0 3 3h13"/><path d="m8.5 7 3.5 4 3-2.5 5 6"/><path d="M15.8 14.5H20v-4.2"/>'),
  destaque: svg('<path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>'),
  conta: svg('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>'),
  repetido: svg('<rect x="3.5" y="7.5" width="11" height="13" rx="2.5"/><path d="M8.5 4.5h8.5a3 3 0 0 1 3 3v9.5"/>'),
  relogio: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  agenda: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8 2.8V6.5M16 2.8V6.5"/>'),
};
const PERIODOS = [7, 28, 90];
const MEDIDAS = [['curtidas', 'Curtidas'], ['comentarios', 'Comentários'], ['envios', 'Compartilhamentos'], ['media', 'Visualizações por vídeo']];

function paginaMetricas({ base, ws }) {
  const previa = base !== '/painel';
  const html = `
    <div class="mt" id="mt">
      <div class="mt-meio">
        <header class="mt-cab">
          <div><p><span data-ws>${ws}</span> · TikTok<span class="mt-lido" id="mt-lido" role="status"></span></p><h1>Métricas${previa ? '<span class="mt-previa">Dados de exemplo</span>' : ''}</h1><p class="mt-prox" id="mt-prox" hidden>${IC.relogio}<span></span></p></div>
          <div class="mt-filtros">
            <label class="sr" for="mt-conta">Conta</label><select class="mt-conta" id="mt-conta" hidden></select>
            <div class="mt-periodo"><p>${IC.agenda}<span id="mt-datas"></span></p><div class="mt-seg" role="group" aria-label="Período">${PERIODOS.map((n) => `<button type="button" data-dias="${n}" aria-label="Últimos ${n} dias" aria-pressed="${n === 28}">${n}d</button>`).join('')}</div></div>
            <button class="mt-bt" id="mt-atualiza" type="button" hidden>${IC.atualiza}<span>Atualizar</span></button>
            <a class="mt-acao" id="mt-conectar" href="${esc(base)}/contas#tiktok" target="_top" hidden>Conectar conta</a>
          </div>
        </header>
        <div class="mt-aviso mt-card" id="mt-aviso" role="status" hidden></div>
        <div class="mt-dados" id="mt-dados" hidden>
          <section class="mt-card mt-certo" aria-labelledby="mt-certo-t">
            <h2 id="mt-certo-t">O que deu certo</h2>
            <p id="mt-certo-nada" hidden></p>
            <ul class="mt-fatos" id="mt-certo"></ul>
            <p class="mt-regra" id="mt-regra"></p>
          </section>
          <section class="mt-card" aria-labelledby="mt-views-t">
            <h2 id="mt-views-t">Visualizações por vídeo</h2>
            <div class="mt-linha"><p class="mt-total"><b id="mt-total"></b><span id="mt-nota"></span></p><span class="mt-compara" id="mt-compara" hidden></span></div>
            <ul class="mt-barras" id="mt-top"></ul>
            <p class="mt-legenda"><span><i></i>Acima da média</span><span><i class="cinza"></i>Abaixo da média</span><span id="mt-media"></span></p>
          </section>
          <section class="mt-card" aria-labelledby="mt-eng-t">
            <h2 id="mt-eng-t">Engajamento</h2>
            <div class="mt-linha"><p class="mt-total"><b id="mt-taxa"></b><span><strong id="mt-inter"></strong><br>a cada 100 visualizações</span></p></div>
            <div class="mt-partes" id="mt-partes" aria-hidden="true"></div>
            <p class="mt-legenda" id="mt-partes-l"></p>
            <ul class="mt-fatos" id="mt-fatos"></ul>
          </section>
          <section class="mt-card" aria-labelledby="mt-med-t">
            <header><h2 id="mt-med-t">Interações</h2><span id="mt-med-n"></span></header>
            <div class="mt-medidas">${MEDIDAS.map(([id, t]) => `<div data-m="${id}"><h3>${t}</h3><b></b><div class="mt-meta" aria-hidden="true"><i class="mt-cheia"></i><i class="mt-marca"></i></div><p><span></span><em></em></p></div>`).join('')}</div>
          </section>
          <section class="mt-card" aria-labelledby="mt-contas-t">
            <header><h2 id="mt-contas-t">Visualizações por conta</h2><span id="mt-seguidores"></span></header>
            <ul class="mt-barras mt-contas" id="mt-contas"></ul>
          </section>
          <section class="mt-card mt-videos" aria-labelledby="mt-videos-t">
            <header><h2 id="mt-videos-t">Vídeos do período</h2>
              <div class="mt-seg" role="group" aria-label="Ordem dos vídeos"><button type="button" data-ordem="views" aria-pressed="true">Mais vistos</button><button type="button" data-ordem="em" aria-pressed="false">Mais recentes</button></div></header>
            <div class="mt-rola"><table><thead><tr><th scope="col">Vídeo</th><th scope="col">Visualizações</th><th scope="col">Curtidas</th><th scope="col">Comentários</th><th scope="col">Compart.</th></tr></thead><tbody id="mt-linhas"></tbody></table></div>
          </section>
        </div>
      </div>
    </div>`;

  const css = `
.mt{--cartao:var(--bg-modal);--trilho:color-mix(in srgb,var(--text-forte) 6%,transparent);--atencao:#E39A7C;
  --risco:repeating-linear-gradient(-45deg,color-mix(in srgb,var(--bg-fundo) 20%,transparent) 0 1.5px,transparent 1.5px 6px);
  flex:1;min-height:0;overflow:auto;container:mt/inline-size;color:var(--text)}
.mt [hidden]{display:none!important}
.mt .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.mt-meio{max-width:1320px;margin:0 auto;padding:18px 24px 40px}
/* Telas de PC (sem Retina) mostram tudo maior: a página fica 10% menor nelas. No Mac Retina não muda. */
@media (max-resolution:1.5dppx){.mt-meio{zoom:.9}}
.mt :is(h1,h2,h3,p,ul){margin:0}.mt ul{padding:0;list-style:none}
.mt-cab{display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:14px 24px;margin-bottom:20px;padding:0 4px}
.mt-cab p{font-size:14px;line-height:20px;color:var(--text-3)}
.mt-cab h1{font-size:30px;font-weight:450;line-height:38px;letter-spacing:-.03em;color:var(--text-forte);display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px}
.mt-filtros{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
.mt-periodo{display:flex;align-items:center;border-radius:var(--r-card);background:var(--cartao)}
.mt-periodo p{display:flex;align-items:center;gap:9px;padding:0 10px 0 14px;font-size:13px;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--text)}.mt-periodo .ic{width:16px;height:16px;color:var(--text-3)}
.mt-seg{display:flex;gap:2px;padding:4px;border-radius:var(--r-card);background:var(--cartao)}
/* Pílula do escolhido (painel-transicoes.js), mais clara que o cartão */
.mt .mt-seg{--marca:color-mix(in srgb,var(--text-forte) 16%,var(--bg-fundo))}
.mt-seg button{height:32px;padding:0 12px;border-radius:var(--r-selo);font-size:13px;font-weight:500;color:var(--text-3);transition:color .15s}
.mt-seg button:hover,.mt-seg button[aria-pressed=true]{color:var(--text-forte)}
.mt-conta,.mt-bt,.mt-acao{height:40px;padding:0 16px;border:0;border-radius:var(--r-card);background:var(--cartao);font:500 13px/1 var(--font);color:var(--text)}
.mt-conta{max-width:200px}
.mt-bt,.mt-acao{display:inline-flex;align-items:center;gap:7px;transition:background .15s}.mt-bt .ic{width:15px;height:15px;color:var(--text-3)}
.mt-acao{background:var(--azul);font-weight:600;color:var(--bg)}.mt-acao:hover{background:var(--azul-ceu)}
/* Sem a barra lateral (celular), o caminho para o chat fica no topo */
.mt-chat{display:none}@media (max-width:800px){.mt-chat{display:inline-flex}.mg-barra .mg-item,.mg-barra .mg-item+.mg-sep{display:none}}
.mt-bt:hover:not(:disabled){background:var(--bg-elev-2)}.mt-bt:disabled{color:var(--text-3);cursor:default}
.mt-bt:disabled .ic{animation:mt-gira 1.1s linear infinite}
@keyframes mt-gira{to{transform:rotate(360deg)}}
.mt-cab .mt-lido:not(:empty)::before{content:" · "}
.mt-barras .mt-lido{font-size:13px;line-height:18px;color:var(--text-3)}
.mt-cab .mt-prox{display:flex;align-items:center;gap:6px;margin-top:4px;color:var(--text-2);font-variant-numeric:tabular-nums}.mt-cab .mt-prox[hidden]{display:none}.mt-prox .ic{width:16px;height:16px;flex:none}
.mt-previa{padding:4px 9px;border-radius:var(--r-botao);background:var(--grad-acento-soft);font-size:12px;font-weight:500;line-height:16px;letter-spacing:0;color:var(--azul-ceu)}
.mt :is(button,select,a):focus-visible{outline:0;box-shadow:var(--anel-foco)}

.mt-dados{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:14px;transition:opacity .2s}.mt-dados.lendo{opacity:.5}
.mt-card{min-width:0;padding:22px;border-radius:var(--r-moldura);background:var(--cartao)}
.mt-card h2{font-size:18px;font-weight:500;line-height:26px;letter-spacing:-.015em;color:var(--text-forte)}
.mt-card>header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 16px;margin-bottom:18px}
.mt-card>header>span{font-size:13px;line-height:18px;color:var(--text-3)}
.mt-linha{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px 16px;margin:14px 0 20px}
.mt-total{display:flex;align-items:flex-end;gap:12px;font-size:14px;line-height:20px;color:var(--text-3)}
.mt-total b{font-size:64px;font-weight:400;line-height:60px;letter-spacing:-.055em;white-space:nowrap;color:var(--text-forte)}
.mt-total strong{font-weight:500;color:var(--text)}
.mt-compara{display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 12px 0 10px;border-radius:var(--r-chip);background:color-mix(in srgb,var(--c) 14%,transparent);font-size:13px;font-weight:500;color:var(--c)}
.mt-compara .ic{width:15px;height:15px}
.mt .sobe{--c:var(--verde)}.mt .desce{--c:var(--atencao)}.mt .igual{--c:var(--text-3)}

/* Barra em pílula: o valor fica dentro da ponta; nas curtas, logo depois dela */
.mt-barras{display:grid;gap:8px}
.mt-barras li{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr);align-items:center;gap:16px}
.mt-nome{min-width:0;font-size:14px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text)}
a.mt-nome{border-radius:4px}a.mt-nome:hover{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.2em}
.mt-trilho{display:flex;align-items:center;height:31px;border-radius:var(--r-chip);background:var(--trilho)}
.mt-trilho i{flex:none;display:flex;align-items:center;justify-content:flex-end;width:var(--w);min-width:31px;height:100%;padding-right:4px;border-radius:inherit;background:var(--risco),var(--azul);transform-origin:left;animation:mt-cresce .6s var(--ease-entrada) backwards}
.cinza{--azul:var(--text-3)}
.mt-trilho em{display:grid;place-items:center;height:23px;padding:0 10px;border-radius:var(--r-chip);background:var(--bg-fundo);font-size:12px;font-style:normal;font-weight:500;line-height:1;white-space:nowrap;color:var(--text-forte)}
.mt-trilho i+em{margin-left:4px}
@keyframes mt-cresce{from{clip-path:inset(0 100% 0 0 round 99px)}to{clip-path:inset(0 0 0 0 round 99px)}}
.mt-legenda{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:16px!important;font-size:13px;line-height:18px;color:var(--text-3)}
.mt-legenda span{display:inline-flex;align-items:center;gap:7px}.mt-legenda i{width:8px;height:8px;border-radius:50%;background:var(--azul)}
#mt-media{margin-left:auto}

.mt-partes{display:flex;gap:2px;height:22px;border-radius:var(--r-chip);overflow:hidden;animation:mt-cresce .6s var(--ease-entrada) backwards}
.mt-partes i{flex:var(--n) 0 4px;background:var(--risco),var(--azul)}
.mt .tom-1{--azul:var(--azul-gelo)}.mt .tom-2{--azul:var(--text-3)}
.mt-fatos{display:grid;gap:8px;margin-top:18px!important}
.mt-fatos li{display:flex;align-items:center;gap:13px;padding:13px 14px;border-radius:var(--r-modal);background:var(--bg)}
.mt-fatos li>span{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:50%;background:var(--grad-acento-soft);color:var(--azul)}.mt-fatos .ic{width:18px;height:18px}
.mt-fatos div{min-width:0}.mt-fatos b{display:block;font-size:14px;font-weight:500;line-height:20px;color:var(--text-forte)}
.mt-fatos small{display:block;font-size:13px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text-3)}

.mt-certo{grid-column:1/-1}
.mt-certo .mt-fatos{grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr))}
.mt-certo :is(b,small){white-space:normal;overflow-wrap:anywhere;text-wrap:pretty}
.mt-fatos a{border-radius:4px}.mt-fatos a:hover{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.2em}
#mt-certo-nada{margin-top:8px;font-size:14px;line-height:20px;color:var(--text)}
.mt-regra{margin-top:16px!important;font-size:13px;line-height:18px;text-wrap:pretty;color:var(--text-3)}

.mt-medidas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.mt-medidas>div{min-width:0;padding:15px 16px 14px;border-radius:var(--r-modal);background:var(--bg)}
.mt-medidas h3{font-size:14px;font-weight:400;line-height:20px;color:var(--text-3)}
.mt-medidas b{display:block;margin:14px 0 18px;font-size:40px;font-weight:400;line-height:42px;letter-spacing:-.045em;color:var(--text-forte)}
.mt-meta{position:relative;height:14px;border-radius:var(--r-chip);background:var(--trilho)}
.mt-cheia{display:block;width:var(--w);min-width:14px;height:100%;border-radius:inherit;background:var(--risco),var(--c,var(--azul));animation:mt-cresce .6s var(--ease-entrada) backwards}
.mt-marca{position:absolute;top:-4px;bottom:-4px;left:clamp(0px,calc(var(--a) - 1px),calc(100% - 2px));width:2px;border-radius:1px;background:var(--text-forte);box-shadow:0 0 0 2px var(--bg)}
.mt-medidas p{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:24px;margin-top:16px;font-size:13px;line-height:18px;color:var(--text-3)}
.mt-medidas em{display:inline-flex;align-items:center;gap:7px;height:24px;padding:0 10px;border-radius:var(--r-chip);background:var(--cartao);font-style:normal;font-weight:500;white-space:nowrap;color:var(--text)}
.mt-medidas em::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--c)}

.mt-contas{gap:14px}.mt-contas li{grid-template-columns:minmax(0,175px) minmax(0,1fr)}
.mt-pessoa{display:flex;align-items:center;gap:11px;min-width:0}
.mt-foto{display:grid;place-items:center;flex:none;width:34px;height:34px;border-radius:50%;overflow:hidden;background:var(--bg);font-size:13px;font-weight:600;color:var(--text)}
.mt-foto img{width:100%;height:100%;object-fit:cover}
.mt-pessoa>span:last-child{min-width:0}.mt-pessoa .mt-nome{display:block;color:var(--text-forte)}
.mt-pessoa small{display:block;font-size:12px;line-height:16px;white-space:nowrap;color:var(--text-3)}

.mt-videos{grid-column:1/-1;padding:18px 0 8px;overflow:hidden}
.mt-videos>header{margin-bottom:10px;padding:0 18px 0 22px}
.mt-videos .mt-seg{background:var(--bg)}
.mt-rola{overflow-x:auto}
.mt table{width:100%;border-collapse:collapse;font-size:14px;line-height:20px}
.mt th{padding:0 12px 9px;font-size:12px;font-weight:500;line-height:16px;text-align:right;white-space:nowrap;color:var(--text-3)}
.mt td{padding:9px 12px;text-align:right;font-variant-numeric:tabular-nums;color:var(--text)}
.mt tbody tr{transition:background .15s}.mt tbody tr:hover{background:var(--trilho)}
.mt :is(th,td):first-child{width:100%;padding-left:22px;text-align:left}.mt :is(th,td):last-child{padding-right:22px}
.mt td:nth-child(2){font-weight:600;color:var(--text-forte)}
.mt-v{display:flex;align-items:center;gap:12px;min-width:220px;border-radius:8px}
.mt-capa{display:grid;place-items:center;flex:none;width:36px;height:48px;border-radius:9px;overflow:hidden;background:var(--bg);color:var(--text-3)}
.mt-capa img{width:100%;height:100%;object-fit:cover}
.mt-v>span:last-child{display:grid;min-width:0}
.mt-v b{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;font-weight:500;color:var(--text-forte);word-break:break-word}
.mt-v small{font-size:13px;line-height:18px;color:var(--text-3)}.mt-v em{font-style:normal;color:var(--verde)}
a.mt-v:hover b{text-decoration:underline;text-underline-offset:.2em;text-decoration-thickness:1px}

.mt-aviso{display:grid;place-content:center;justify-items:center;gap:4px;min-height:340px;text-align:center}
.mt-aviso b{font-size:18px;font-weight:500;line-height:26px;color:var(--text-forte)}
.mt-aviso p{max-width:390px;font-size:14px;line-height:20px;color:var(--text-3);text-wrap:balance}
.mt-aviso .mt-acao{margin-top:14px}
@container mt (max-width:980px){.mt-dados{grid-template-columns:minmax(0,1fr)}}
@container mt (max-width:560px){
  .mt-filtros,.mt-periodo{width:100%}.mt-periodo{justify-content:space-between}.mt-filtros>.mt-acao{flex:1;justify-content:center}
  .mt-meio{padding:8px 12px 32px}
  .mt-card{padding:18px 16px}.mt-videos{padding:16px 0 6px}
  .mt-total{flex-wrap:wrap;gap:8px 12px}.mt-total b{font-size:54px;line-height:52px}
  .mt-barras{gap:14px}.mt-barras li{grid-template-columns:minmax(0,1fr);gap:6px}
  .mt-medidas{grid-template-columns:minmax(0,1fr)}
  #mt-media{margin-left:0}
}
@media (prefers-reduced-motion:reduce){.mt-trilho i,.mt-partes,.mt-cheia,.mt-bt:disabled .ic{animation:none}.mt-dados,.mt tbody tr{transition:none}}`;

  const js = `<script>
(function(){
  var $=function(s){return document.querySelector(s)},$$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
  var PREVIA=${J(previa)},API=PREVIA?'/api/metricas-previa':'/api/auth/metricas',CONTAS=${J(base + '/contas#tiktok')},IC=${J(IC)},DIA=864e5;
  var TOP=5,dias=28,ordem='views',conta='',D=null,falha='',nota='',lendo={},tentadas={},espera;
  function cria(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
  function poe(e,filhos){e.replaceChildren.apply(e,filhos);return e;}
  function arroba(f){return f.user?'@'+f.user:f.nome;}
  function emLeitura(f){return !!lendo[f.open_id]||f.estado==='lendo';}

  var curto=new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:1}),cheio=new Intl.NumberFormat('pt-BR'),uma=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
  function num(n){return n<1e4?cheio.format(n):curto.format(n);}
  function plural(n,um,varios){return cheio.format(n)+' '+(n===1?um:varios);}
  function meia(t){return new Date(t).setHours(0,0,0,0);}
  // Soma dias pelo calendário, para não errar quando o relógio muda
  function maisDias(t,n){var d=new Date(t);d.setDate(d.getDate()+n);return d.getTime();}
  function dia(t){return new Date(t).toLocaleDateString('pt-BR',{day:'numeric',month:'short'}).replace('.','').replace(' de ',' ');}
  function hora(t){var n=Math.round((meia(Date.now())-meia(t))/DIA);return (n===0?'hoje':n===1?'ontem':dia(t))+', '+new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});}
  function tempo(t){var m=Math.max(1,Math.ceil(t/6e4)),h=Math.floor(m/60);return h?h+' h'+(m%60?' '+m%60+' min':''):m+' min';}
  function soma(l,k){return l.reduce(function(t,p){return t+p[k]},0);}

  function dados(){var ini=maisDias(meia(Date.now()),1-dias),antes=maisDias(ini,-dias),r={ini:ini,posts:[],antes:[],em:Infinity,desde:0,compara:true};
    r.fs=D.contas.filter(function(f){return !conta||f.open_id===conta});
    r.lidas=r.fs.filter(function(f){return f.lidaEm});
    r.lidas.forEach(function(f){r.em=Math.min(r.em,f.lidaEm);
      f.atual=f.posts.filter(function(p){return p.em>=ini});
      // f.desde: a leitura tem todos os vídeos da conta a partir daí. Se não cobre o período anterior inteiro, não há comparação
      if(f.desde>ini)r.desde=Math.max(r.desde,f.desde);
      if(f.desde>antes)r.compara=false;
      r.posts=r.posts.concat(f.atual.map(function(p){return Object.assign({f:f},p)}));
      r.antes=r.antes.concat(f.posts.filter(function(p){return p.em>=antes&&p.em<ini}));});
    if(!soma(r.antes,'views'))r.compara=false;
    return r;}

  // Diferença em relação ao período anterior: { cls, txt }
  function diferenca(n,antes){if(n&&!antes)return {cls:'sobe',txt:'Subiu de zero'};
    var p=antes?Math.round((n/antes-1)*100):0;
    return p>0?{cls:'sobe',txt:p+'% acima'}:p<0?{cls:'desce',txt:-p+'% abaixo'}:{cls:'igual',txt:'Igual'};}

  function barra(v,max,cinza){var t=cria('span','mt-trilho'),i=cria('i',cinza?'cinza':''),e=cria('em','',num(v)),p=max?v/max*100:0;
    i.style.setProperty('--w',p.toFixed(1)+'%');t.title=plural(v,'visualização','visualizações');t.appendChild(i);(p<34?t:i).appendChild(e);return t;}
  function nome(p,txt){var a=cria(p.url?'a':'span','mt-nome',txt);a.title=txt;if(p.url){a.href=p.url;a.target='_blank';a.rel='noopener noreferrer';}return a;}
  function legenda(p){return p.texto||'Vídeo sem legenda';}

  function pintaViews(d,v){var media=v/d.posts.length,top=d.posts.slice().sort(function(a,b){return b.views-a.views}).slice(0,TOP),c=$('#mt-compara');
    $('#mt-total').textContent=num(v);$('#mt-total').title=cheio.format(v);
    $('#mt-nota').textContent='em '+plural(d.posts.length,'vídeo','vídeos')+(d.desde?' (lidos desde '+dia(d.desde)+')':'');
    c.hidden=!d.compara;
    if(d.compara){var x=diferenca(v,soma(d.antes,'views'));c.className='mt-compara '+x.cls;c.innerHTML=x.cls==='desce'?IC.desce:IC.sobe;c.appendChild(cria('span','',(x.cls==='igual'?'Igual aos ':x.txt+' dos ')+dias+' dias anteriores'));}
    poe($('#mt-top'),top.map(function(p){var li=cria('li');li.appendChild(nome(p,legenda(p)));li.appendChild(barra(p.views,top[0].views,p.views<media));return li;}));
    $('#mt-media').textContent='Média de '+num(Math.round(media))+' por vídeo';}

  function pintaEngajamento(d,v){var l=[['curtidas','curtidas'],['envios','compartilhamentos'],['comentarios','comentários']].map(function(k){return [k[1],soma(d.posts,k[0])]}),t=l.reduce(function(s,x){return s+x[1]},0);
    $('#mt-taxa').textContent=v?uma.format(t/v*100):'–';$('#mt-inter').textContent=plural(t,'interação','interações');
    poe($('#mt-partes'),l.map(function(x,i){var e=cria('i','tom-'+i);e.style.setProperty('--n',x[1]);return e;}));
    poe($('#mt-partes-l'),l.map(function(x,i){var s=cria('span','',(t?Math.round(x[1]/t*100):0)+'% '+x[0]);s.prepend(cria('i','tom-'+i));return s;}));
    var melhor=d.posts.slice().sort(function(a,b){return b.views-a.views})[0],fs=[];
    if(v&&d.posts.length>1)fs.push([IC.destaque,'Um vídeo trouxe '+Math.round(melhor.views/v*100)+'% das visualizações',legenda(melhor)+' · '+dia(melhor.em)]);
    // Maior intervalo sem publicar, contando de hoje para trás
    var em=d.posts.map(function(p){return meia(p.em)}).concat(meia(Date.now())).sort(function(a,b){return a-b}),vao=0,de=0;
    for(var i=1;i<em.length;i++){var n=Math.round((em[i]-em[i-1])/864e5);if(n>vao){vao=n;de=em[i-1];}}
    if(vao>1)fs.push([IC.agenda,'Maior intervalo entre vídeos: '+vao+' dias','De '+dia(de)+' a '+dia(maisDias(de,vao))]);
    poe($('#mt-fatos'),fs.map(fato));}

  // Um fato: [ícone, frase, detalhe, link do vídeo]
  function fato(f){var li=cria('li'),ic=cria('span'),t=cria('div'),b=cria('b'),x=f[3]?b.appendChild(cria('a')):b;ic.innerHTML=f[0];x.textContent=f[1];
    if(f[3]){x.href=f[3];x.target='_blank';x.rel='noopener noreferrer';}
    t.appendChild(b);t.appendChild(cria('small','',f[2]));t.lastChild.title=f[2];li.appendChild(ic);li.appendChild(t);return li;}

  // Conta o que deu certo. Cada vídeo já chega comparado com os outros da mesma conta (p.certo, p.acima, p.outros)
  function entre(l){return l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l[l.length-1];}
  function titulo(p){var t=legenda(p);return '“'+(t.length>60?t.slice(0,57).trim()+'…':t)+'”';}
  function pintaCerto(d){var R=D.regra,fs=[],g={},prontas=d.lidas.filter(function(f){return f.base.n>=R.minVideos}).sort(function(a,b){return b.base.media-a.base.media}),poucas=d.lidas.filter(function(f){return f.base.n<R.minVideos});
    if(prontas.length>1){var a=prontas[0],b=prontas[1],x=Math.round((a.base.media/Math.max(b.base.media,1)-1)*100);
      if(b.base.media&&x>=20)fs.push([IC.conta,arroba(a)+' é a conta que funciona melhor: '+num(a.base.media)+' visualizações por vídeo','É '+cheio.format(x)+'% mais que '+arroba(b)+', a segunda, com '+num(b.base.media)+'. Média dos últimos '+R.dias+' dias.']);}
    d.posts.filter(function(p){return p.certo}).sort(function(a,b){return b.acima-a.acima}).slice(0,3).forEach(function(p){
      fs.push([IC.destaque,titulo(p)+(p.acima>=200?' teve '+uma.format(p.acima/100+1)+' vezes a média de '+arroba(p.f):' ficou '+p.acima+'% acima da média de '+arroba(p.f)),plural(p.views,'visualização','visualizações')+'. A média dos outros vídeos da conta é '+num(p.outros)+'.',p.url]);});
    // O mesmo vídeo em contas diferentes: vale o melhor post de cada conta, e só com diferença clara
    d.posts.forEach(function(p){if(p.grupo&&p.maduro){var m=g[p.grupo]=g[p.grupo]||{},k=p.f.open_id;if(!m[k]||p.views>m[k].views)m[k]=p;}});
    Object.keys(g).map(function(k){return Object.keys(g[k]).map(function(c){return g[k][c]}).sort(function(a,b){return b.views-a.views})})
      .filter(function(l){return l.length>1&&l[0].views>=R.minViews&&l[0].views>=l[1].views*1.1}).sort(function(a,b){return b[0].views-a[0].views}).slice(0,3).forEach(function(l){
        fs.push([IC.repetido,titulo(l[0])+' funcionou melhor em '+arroba(l[0].f),num(l[0].views)+' visualizações, contra '+entre(l.slice(1,4).map(function(p){return num(p.views)+' em '+arroba(p.f)}))+'.',l[0].url]);});
    var falta=entre(poucas.map(function(f){return arroba(f)+' ('+f.base.n+' de '+R.minVideos+')'})),nada=$('#mt-certo-nada');
    poe($('#mt-certo'),fs.map(fato));$('#mt-certo').hidden=!fs.length;nada.hidden=!!fs.length;
    nada.textContent=prontas.length?'Nenhum vídeo deste período passou de '+R.acima+'% acima da média da própria conta.':'Ainda há poucos vídeos para dizer o que deu certo.';
    $('#mt-regra').textContent='Deu certo o vídeo com pelo menos '+R.noAr+' dias no ar e '+R.acima+'% mais visualizações que a média dos outros vídeos da mesma conta nos últimos '+R.dias+' dias.'+(falta?' A comparação começa com '+R.minVideos+' vídeos assim por conta. Ainda faltam em '+falta+'.':'');}

  function pintaMedidas(d){$('#mt-med-n').textContent=d.compara?'O risco marca os '+dias+' dias anteriores':'Ainda sem período anterior para comparar';
    $$('[data-m]').forEach(function(e){var k=e.dataset.m,val=function(l){return k==='media'?l.length?Math.round(soma(l,'views')/l.length):0:soma(l,k)},n=val(d.posts),a=val(d.antes),x=diferenca(n,a),max=Math.max(n,a,1);
      e.className=d.compara?x.cls:'';
      var b=e.querySelector('b');b.textContent=num(n);b.title=cheio.format(n);
      e.querySelector('.mt-meta').hidden=e.querySelector('p').hidden=!d.compara;
      e.style.setProperty('--w',n/max*100+'%');e.style.setProperty('--a',a/max*100+'%');
      e.querySelector('p span').textContent='Antes: '+num(a);e.querySelector('em').textContent=x.txt;});}

  function semLeitura(f){return emLeitura(f)?'Lendo agora':f.estado==='reconectar'?'Conecte de novo':f.erro?'Não consegui ler':'Ainda não lida';}
  function pintaContas(d){var l=d.fs.map(function(f){return {f:f,v:soma(f.atual||[],'views')}}).sort(function(a,b){return b.v-a.v}),max=l[0].v,com=d.fs.filter(function(f){return f.seguidores!=null});
    $('#mt-seguidores').textContent=com.length?plural(soma(com,'seguidores'),'seguidor','seguidores')+(com.length>1?' no total':''):'';
    poe($('#mt-contas'),l.map(function(x){var li=cria('li'),q=cria('span','mt-pessoa'),nomeC=arroba(x.f),ft=cria('span','mt-foto',(nomeC.match(/[a-z0-9]/i)||['?'])[0].toUpperCase()),t=cria('span');
      if(x.f.foto){var im=new Image();im.alt='';im.onload=function(){ft.replaceChildren(im)};im.src=x.f.foto;}
      t.appendChild(nome({},nomeC));if(x.f.seguidores!=null)t.appendChild(cria('small','',plural(x.f.seguidores,'seguidor','seguidores')));
      q.appendChild(ft);q.appendChild(t);li.appendChild(q);li.appendChild(x.f.lidaEm?barra(x.v,max):cria('small','mt-lido',semLeitura(x.f)));return li;}));}

  function linha(p,varias){var tr=cria('tr'),td=cria('td'),a=cria(p.url?'a':'span','mt-v'),c=cria('span','mt-capa'),t=cria('span');
    if(p.url){a.href=p.url;a.target='_blank';a.rel='noopener noreferrer';}
    c.innerHTML=IC.video;
    // O link da capa vence em poucos dias: se não abrir, fica o ícone
    if(p.capa){var im=new Image();im.alt='';im.referrerPolicy='no-referrer';im.onload=function(){c.replaceChildren(im)};im.src=p.capa;}
    var sm=cria('small','',dia(p.em)+(varias?' · '+arroba(p.f):'')+(p.f.lidaEm-p.lido>DIA?' · números de '+dia(p.lido):''));
    if(p.certo){sm.append(' · ');sm.appendChild(cria('em','','deu certo'));}
    t.appendChild(cria('b','',legenda(p)));t.appendChild(sm);
    a.appendChild(c);a.appendChild(t);td.appendChild(a);tr.appendChild(td);
    ['views','curtidas','comentarios','envios'].forEach(function(k){var x=cria('td','',num(p[k]));x.title=cheio.format(p[k]);tr.appendChild(x);});return tr;}
  function pintaTabela(d){poe($('#mt-linhas'),d.posts.slice().sort(function(a,b){return b[ordem]-a[ordem]}).map(function(p){return linha(p,d.fs.length>1)}));}

  function botao(txt,faz){var b=cria(typeof faz==='string'?'a':'button','mt-acao',txt);if(typeof faz==='string'){b.href=faz;b.target='_top';}else{b.type='button';b.onclick=faz;}return b;}
  function mostraAviso(t,txt,bt){$('#mt-dados').hidden=true;$('#mt-aviso').hidden=false;poe($('#mt-aviso'),[cria('b','',t),cria('p','',txt)].concat(bt||[]));}

  // Por que não há nenhum vídeo para mostrar
  function explica(d){var f=d.fs,algum=function(e){return f.some(function(x){return x.estado===e})},n=f.reduce(function(t,x){return t+(x.publicados||0)},0),
    ja=n?'O Perseu já publicou '+plural(n,'vídeo','vídeos')+(f.length>1?' nessas contas. ':' nessa conta. '):'';
    if(!f.length)return mostraAviso('Nenhuma conta do TikTok conectada','Entre com o TikTok na página Contas para ver aqui os números dos seus vídeos. Conta adicionada só pelo @ não entra.',botao('Conectar conta',CONTAS));
    if(d.lidas.length)return d.lidas.some(function(x){return x.posts.length})?mostraAviso('Nenhum vídeo nesse período','Escolha um período maior para ver vídeos mais antigos.')
      :n?mostraAviso('Os seus vídeos não vieram na última leitura',ja+'Confira se estão públicos no TikTok e toque em Atualizar.')
      :mostraAviso('Nenhum vídeo público ainda','Quando '+(f.length>1?'as contas publicarem':'a conta publicar')+', os números aparecem aqui.');
    if(f.some(emLeitura))return mostraAviso('Lendo os seus vídeos','Isso pode levar uns 30 segundos. Pode deixar a página aberta.');
    if(algum('reconectar'))return mostraAviso('Conecte de novo com o TikTok',ja+'Falta a sua permissão para ler os números. Entre com a mesma conta.',botao('Conectar de novo','/api/auth/tiktok'));
    if(algum('desligada'))return mostraAviso('Os números ainda não estão disponíveis',ja+'Visualizações, curtidas e comentários aparecem aqui quando a leitura do TikTok for ligada.');
    var c=f.filter(function(x){return x.erro})[0];mostraAviso('Ainda não consegui ler os vídeos',falha||(c&&c.erro)||'Tente de novo em instantes.',botao('Tentar de novo',atualiza));}

  // A linha ao lado do título: o que está acontecendo ou a hora da última leitura
  function situacao(d){var n=d.fs.filter(emLeitura).length,ruim=d.fs.filter(function(f){return f.erro||f.estado==='reconectar'})[0],hs=d.lidas.length?hora(d.em):'';
    if(n)return d.lidas.length?'Lendo o TikTok. Números de '+hs:'';
    if(PREVIA||!hs)return '';
    if(falha)return falha+' Números de '+hs;
    if(ruim)return arroba(ruim)+': '+(ruim.erro||'conecte de novo em Contas para atualizar.')+' Números de '+hs;
    return nota||(Date.now()-d.em>DIA?'Números desatualizados, de '+hs:'Última leitura: '+hs);}

  function pinta(){var sel=$('#mt-conta'),bt=$('#mt-atualiza');
    relogio();$('#mt-datas').textContent=dia(maisDias(meia(Date.now()),1-dias))+' – '+dia(Date.now());
    if(!D){if(falha)mostraAviso('Não consegui abrir as métricas',falha,botao('Tentar de novo',carrega));else mostraAviso('Abrindo as suas métricas','Só um instante.');return;}
    var cs=D.contas;if(conta&&!cs.some(function(c){return c.open_id===conta}))conta='';
    sel.hidden=cs.length<2;poe(sel,[new Option('Todas as contas','')].concat(cs.map(function(c){return new Option(arroba(c),c.open_id)})));sel.value=conta;
    var d=dados(),n=d.fs.some(emLeitura),mostra=d.posts.length>0;
    $('#mt-conectar').hidden=PREVIA||cs.length>0;
    bt.hidden=PREVIA||!d.fs.some(function(f){return f.estado!=='desligada'&&f.estado!=='reconectar'});bt.disabled=n;bt.querySelector('span').textContent=n?'Lendo…':'Atualizar';
    $('#mt-lido').textContent=situacao(d);$('#mt-dados').classList.toggle('lendo',n);
    if(!mostra)return explica(d);
    $('#mt-dados').hidden=false;$('#mt-aviso').hidden=true;
    var v=soma(d.posts,'views');pintaCerto(d);pintaViews(d,v);pintaEngajamento(d,v);pintaMedidas(d);pintaContas(d);pintaTabela(d);}

  function pede(opts){return fetch(API,opts).then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.erro||'Não consegui ler as métricas agora. Tente de novo.');return j;});},
    function(){throw new Error(navigator.onLine===false?'Você está sem internet.':'Não consegui falar com o Perseu agora. Tente de novo.');});}
  // Quanto falta: para a leitura em andamento terminar (costuma levar até 35 segundos) ou para a próxima começar sozinha
  function relogio(){var p=$('#mt-prox'),fs=D?D.contas.filter(function(f){return !conta||f.open_id===conta}):[],agora=Date.now(),txt='';
    var l=fs.filter(emLeitura),ini=Math.max.apply(null,[0].concat(l.map(function(f){return lendo[f.open_id]||0}))),s=Math.ceil((ini+35e3-agora)/5e3)*5;
    var f=fs.filter(function(x){return x.alvo&&x.estado!=='reconectar'}).sort(function(a,b){return a.alvo-b.alvo})[0];
    if(l.length)txt='Lendo agora. '+(!ini?'Leva uns 30 segundos':s>0?'Faltam uns '+s+' segundos':'Quase pronto');
    else if(f)txt=(f.erro?'Nova tentativa em ':'Próxima leitura em ')+tempo(f.alvo-agora);
    p.hidden=!txt;if(p.lastChild.textContent!==txt)p.lastChild.textContent=txt;
    // Chegou a hora com a página aberta: confere de novo, e a conta pode ser lida outra vez nesta visita
    var hora=D&&!document.hidden?D.contas.filter(function(x){return x.alvo&&x.alvo<=agora}):[];
    if(hora.length){hora.forEach(function(x){x.alvo=0;delete tentadas[x.open_id]});carrega();}}
  // Pega o que está guardado e, em seguida, lê no TikTok as contas vencidas (uma vez por visita)
  function carrega(){clearTimeout(espera);
    return pede().then(function(j){D=j;falha='';j.contas.forEach(function(c){c.alvo=c.falta>0?Date.now()+c.falta:0});
      j.contas.filter(function(c){return c.ler&&!lendo[c.open_id]&&!tentadas[c.open_id]}).forEach(function(c){tentadas[c.open_id]=1;leConta(c.open_id);});
      // Leitura começada em outra aba: confere de novo até acabar
      if(j.contas.some(function(c){return c.estado==='lendo'&&!lendo[c.open_id]}))espera=setTimeout(carrega,8000);
    },function(e){falha=e.message;}).then(pinta);}
  function leConta(id){lendo[id]=Date.now();var erro='';
    return pede({method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({open_id:id})})
      .then(function(j){if(j.recente)nota='Os números já são recentes. Última leitura: '+hora(D.contas.filter(function(c){return c.open_id===id})[0].lidaEm);},function(e){erro=e.message;})
      .then(function(){delete lendo[id];return carrega();}).then(function(){if(erro){falha=erro;pinta();}});}
  function atualiza(){falha=nota='';dados().fs.filter(function(f){return !emLeitura(f)&&f.estado!=='desligada'&&f.estado!=='reconectar'}).forEach(function(f){leConta(f.open_id)});pinta();}

  $('#mt-atualiza').onclick=atualiza;
  $('#mt-conta').onchange=function(){conta=this.value;pinta();};
  function grupo(attr,faz){$$('[data-'+attr+']').forEach(function(b){b.onclick=function(){faz(b.dataset[attr]);$$('[data-'+attr+']').forEach(function(x){x.setAttribute('aria-pressed',x===b)});pinta();};});}
  grupo('dias',function(v){dias=+v;});grupo('ordem',function(v){ordem=v;});
  pinta();carrega();setInterval(relogio,1000);
})();
</script>`;

  return { html, css, js };
}

module.exports = { paginaMetricas };

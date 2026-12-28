// Métricas (/painel/metricas): visualizações, curtidas, comentários e compartilhamentos dos vídeos do TikTok.
// Só entra número lido do perfil público (/api/tiktok?posts=1, ver tiktok.js), das contas do login oficial e das digitadas. Cada leitura leva uns 30 s e gasta
// créditos, então ela fica guardada neste navegador e só se repete quando a pessoa pede.
// Sem nenhuma conta conectada, a página mostra uma prévia com os números de EXEMPLO, sempre com o aviso de que são exemplo.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const svg = (d) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  atualiza: svg('<path d="M20 11.5a8 8 0 1 0-2.3 6.2"/><path d="M20.5 5.5v6h-6"/>'),
  video: svg('<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="m10 9 5 3-5 3z"/>'),
  sobe: svg('<path d="M4 5v12a3 3 0 0 0 3 3h13"/><path d="m8.5 14.5 3.5-4 3 2.5L20 7"/><path d="M15.8 7H20v4.2"/>'),
  desce: svg('<path d="M4 5v12a3 3 0 0 0 3 3h13"/><path d="m8.5 7 3.5 4 3-2.5 5 6"/><path d="M15.8 14.5H20v-4.2"/>'),
  destaque: svg('<path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>'),
  agenda: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8 2.8V6.5M16 2.8V6.5"/>'),
};
const PERIODOS = [7, 28, 90];
const MEDIDAS = [['curtidas', 'Curtidas'], ['comentarios', 'Comentários'], ['envios', 'Compartilhamentos'], ['media', 'Visualizações por vídeo']];

// posts: [dias atrás, conta, visualizações, curtidas, comentários, compartilhamentos, legenda]
const EXEMPLO = {
  contas: [['suamarca', 2480], ['suamarca.dicas', 1260], ['suamarca.br', 940], ['suamarca.bastidores', 610]],
  posts: [
    [1, 0, 4200, 318, 24, 41, 'O que muda na sua rotina em uma semana'],
    [3, 1, 12800, 1140, 86, 152, 'Testei por 7 dias e anotei tudo'],
    [5, 2, 6900, 512, 37, 64, '3 jeitos de fazer isso mais rápido'],
    [8, 3, 3100, 204, 15, 22, 'Respondendo a pergunta que mais chega'],
    [10, 0, 18400, 1730, 141, 268, 'Ninguém me contou isso antes'],
    [13, 1, 7600, 588, 42, 73, 'Antes e depois, sem edição'],
    [16, 2, 5200, 371, 29, 38, 'Um erro comum e como evitar'],
    [19, 0, 9800, 842, 61, 117, 'Passo a passo em 30 segundos'],
    [23, 3, 4700, 336, 21, 34, 'Bastidores de um dia de trabalho'],
    [26, 1, 3600, 247, 18, 27, 'Vale a pena? Minha opinião sincera'],
    [30, 0, 14200, 1105, 118, 161, 'Três dúvidas em um minuto'],
    [33, 2, 9100, 690, 71, 94, 'Como eu organizo a semana'],
    [37, 1, 6400, 471, 52, 58, 'O detalhe que quase todo mundo ignora'],
    [41, 0, 12300, 968, 109, 139, 'Refiz do zero e mostrei o resultado'],
    [44, 3, 6100, 447, 47, 56, 'Uma manhã inteira em 20 segundos'],
    [52, 2, 11200, 876, 109, 124, 'Comparando as duas opções'],
    [60, 0, 5400, 381, 36, 44, 'Se eu começasse hoje, faria assim'],
    [67, 1, 4800, 352, 26, 39, 'Primeira semana: o que aprendi'],
    [75, 2, 3600, 243, 21, 27, 'O que eu faria diferente'],
    [83, 3, 2900, 188, 17, 22, 'Mostrando como funciona por dentro'],
    [95, 0, 21600, 1820, 204, 247, 'A dica que mais me pediram'],
    [108, 1, 17300, 1390, 163, 198, 'Fiz o teste na frente da câmera'],
    [121, 0, 24900, 2060, 231, 290, 'Isso economiza uma hora por dia'],
    [137, 2, 15800, 1240, 149, 171, 'Pequena mudança, grande diferença'],
    [152, 1, 19200, 1510, 177, 203, 'Cinco coisas que eu queria saber antes'],
    [168, 0, 13700, 1080, 122, 146, 'Primeiro vídeo da conta'],
  ],
};

function paginaMetricas({ email, base, ws, tiktok }) {
  const html = `
    <div class="mt" id="mt">
      <div class="mt-meio">
        <header class="mt-cab">
          <div><p>${ws} · TikTok<span class="mt-lido" id="mt-lido" role="status"></span></p><h1>Métricas<span class="mt-previa" id="mt-previa" hidden>Dados de exemplo</span></h1></div>
          <div class="mt-filtros">
            <label class="sr" for="mt-conta">Conta</label><select class="mt-conta" id="mt-conta" hidden></select>
            <div class="mt-periodo"><p>${IC.agenda}<span id="mt-datas"></span></p><div class="mt-seg" role="group" aria-label="Período">${PERIODOS.map((n) => `<button type="button" data-dias="${n}" aria-label="Últimos ${n} dias" aria-pressed="${n === 28}">${n}d</button>`).join('')}</div></div>
            <button class="mt-bt" id="mt-atualiza" type="button" hidden>${IC.atualiza}<span>Atualizar</span></button>
            <a class="mt-acao" id="mt-conectar" href="${esc(base)}/contas#tiktok" target="_top" hidden>Conectar conta</a>
          </div>
        </header>
        <div class="mt-aviso mt-card" id="mt-aviso" hidden></div>
        <div class="mt-dados" id="mt-dados">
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
.mt-v small{font-size:13px;line-height:18px;color:var(--text-3)}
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
  var DONO=${J(String(email || ''))},KC='perseu:contas-destino:'+DONO,KM='perseu:metricas:'+DONO,EXEMPLO=${J(EXEMPLO)},API=${J(base === '/painel' ? '/api/tiktok' : '/api/tiktok-previa')},OAUTH=${J((tiktok || []).map((c) => ({ rede: 'tiktok', oauth: c.open_id, perfil: { nome: c.nome, foto: c.foto } })))};
  var MAX=30,FIXADOS=3,TOP=5,dias=28,ordem='views',conta='',lendo=0,erro='',IC=${J(IC)};
  function le(k,v){try{return JSON.parse(localStorage.getItem(k))||v}catch(e){return v}}
  function grava(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function cria(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
  function poe(e,filhos){e.replaceChildren.apply(e,filhos);return e;}
  function user(c){return String(c.user||'').replace(/^@+/,'').toLowerCase();}
  // Chave da conta nas leituras guardadas. O @ de uma conta do login oficial só é conhecido depois da primeira leitura.
  function id(c){return c.oauth?'oauth:'+c.oauth:user(c);}
  function lidoDe(c){return c.oauth?String((le(KM,{})[id(c)]||{}).user||''):user(c);}
  function rotulo(c){var u=lidoDe(c);return u?'@'+u:c.perfil.nome;}
  // Contas do TikTok já conectadas na página Contas: as do login oficial e as digitadas, sem repetir
  function contas(){var l=le(KC,[]),of=OAUTH.map(lidoDe);return OAUTH.concat((Array.isArray(l)?l:[]).filter(function(c){return c&&c.rede==='tiktok'&&c.perfil&&user(c)&&of.indexOf(user(c))<0}));}

  var curto=new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:1}),cheio=new Intl.NumberFormat('pt-BR'),uma=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
  function num(n){return n<1e4?cheio.format(n):curto.format(n);}
  function plural(n,um,varios){return cheio.format(n)+' '+(n===1?um:varios);}
  function meia(t){return new Date(t).setHours(0,0,0,0);}
  // Soma dias pelo calendário, para não errar quando o relógio muda
  function maisDias(t,n){var d=new Date(t);d.setDate(d.getDate()+n);return d.getTime();}
  function dia(t){return new Date(t).toLocaleDateString('pt-BR',{day:'numeric',month:'short'}).replace('.','').replace(' de ',' ');}
  function ha(t){var m=Math.round((Date.now()-t)/6e4);if(m<1)return 'agora';if(m<60)return 'há '+m+' min';var h=Math.round(m/60);if(h<24)return 'há '+h+' h';return 'há '+plural(Math.round(h/24),'dia','dias');}
  function soma(l,k){return l.reduce(function(t,p){return t+p[k]},0);}

  // Cada conta com os vídeos que foram lidos dela. Sem conta conectada, as de exemplo.
  function fontes(){
    if(!contas().length)return EXEMPLO.contas.map(function(c,i){return {user:'@'+c[0],seguidores:c[1],lida:true,em:Date.now(),
      posts:EXEMPLO.posts.filter(function(p){return p[1]===i}).map(function(p){return {em:maisDias(Date.now(),-p[0]),views:p[2],curtidas:p[3],comentarios:p[4],envios:p[5],texto:p[6]}})}});
    var M=le(KM,{});
    return contas().filter(function(c){return !conta||id(c)===conta}).map(function(c){var m=M[id(c)],ok=!!(m&&m.posts);
      return {user:rotulo(c),foto:c.perfil.foto,seguidores:ok?m.seguidores:+c.perfil.seguidores||0,lida:ok,em:ok?m.em:0,posts:ok?m.posts:[]};});}
  function dados(){var ini=maisDias(meia(Date.now()),1-dias),antes=maisDias(ini,-dias),r={ini:ini,fs:fontes(),posts:[],antes:[],em:Infinity,cortada:false,compara:true};
    r.lidas=r.fs.filter(function(f){return f.lida});
    r.lidas.forEach(function(f){r.em=Math.min(r.em,f.em);
      f.atual=f.posts.filter(function(p){return p.em>=ini});
      // A leitura traz só os últimos vídeos, e alguns fixados que podem ser bem antigos: o quarto mais antigo mostra até onde ela vai
      var cheia=f.posts.length>=MAX,ate=cheia?f.posts.map(function(p){return p.em}).sort(function(a,b){return a-b})[FIXADOS]:0;
      if(ate>ini)r.cortada=true;
      if(ate>antes)r.compara=false;
      r.posts=r.posts.concat(f.atual.map(function(p){return Object.assign({user:f.user},p)}));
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
    $('#mt-nota').textContent='em '+plural(d.posts.length,'vídeo','vídeos')+(d.cortada?' (os '+MAX+' mais recentes de cada conta)':'');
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
    poe($('#mt-fatos'),fs.map(function(f){var li=cria('li'),ic=cria('span'),t=cria('div');ic.innerHTML=f[0];t.appendChild(cria('b','',f[1]));t.appendChild(cria('small','',f[2]));t.lastChild.title=f[2];li.appendChild(ic);li.appendChild(t);return li;}));}

  function pintaMedidas(d){$('#mt-med-n').textContent=d.compara?'O risco marca os '+dias+' dias anteriores':'Ainda sem período anterior para comparar';
    $$('[data-m]').forEach(function(e){var k=e.dataset.m,val=function(l){return k==='media'?l.length?Math.round(soma(l,'views')/l.length):0:soma(l,k)},n=val(d.posts),a=val(d.antes),x=diferenca(n,a),max=Math.max(n,a,1);
      e.className=d.compara?x.cls:'';
      var b=e.querySelector('b');b.textContent=num(n);b.title=cheio.format(n);
      e.querySelector('.mt-meta').hidden=e.querySelector('p').hidden=!d.compara;
      e.style.setProperty('--w',n/max*100+'%');e.style.setProperty('--a',a/max*100+'%');
      e.querySelector('p span').textContent='Antes: '+num(a);e.querySelector('em').textContent=x.txt;});}

  function pintaContas(d){var l=d.fs.map(function(f){return {f:f,v:soma(f.atual||[],'views')}}).sort(function(a,b){return b.v-a.v}),max=l[0].v;
    $('#mt-seguidores').textContent=plural(soma(d.fs,'seguidores'),'seguidor','seguidores')+(l.length>1?' no total':'');
    poe($('#mt-contas'),l.map(function(x){var li=cria('li'),q=cria('span','mt-pessoa'),ft=cria('span','mt-foto',(x.f.user.match(/[a-z0-9]/i)||['?'])[0].toUpperCase()),t=cria('span');
      if(x.f.foto){var im=new Image();im.alt='';im.onload=function(){ft.replaceChildren(im)};im.src=x.f.foto;}
      t.appendChild(nome({},x.f.user));t.appendChild(cria('small','',plural(x.f.seguidores,'seguidor','seguidores')));
      q.appendChild(ft);q.appendChild(t);li.appendChild(q);li.appendChild(x.f.lida?barra(x.v,max):cria('small','mt-lido','Ainda não lida'));return li;}));}

  function linha(p,varias){var tr=cria('tr'),td=cria('td'),a=cria(p.url?'a':'span','mt-v'),c=cria('span','mt-capa'),t=cria('span');
    if(p.url){a.href=p.url;a.target='_blank';a.rel='noopener noreferrer';}
    c.innerHTML=IC.video;
    // O link da capa vence em poucos dias: se não abrir, fica o ícone
    if(p.capa){var im=new Image();im.alt='';im.referrerPolicy='no-referrer';im.onload=function(){c.replaceChildren(im)};im.src=p.capa;}
    t.appendChild(cria('b','',legenda(p)));t.appendChild(cria('small','',dia(p.em)+(varias?' · '+p.user:'')));
    a.appendChild(c);a.appendChild(t);td.appendChild(a);tr.appendChild(td);
    ['views','curtidas','comentarios','envios'].forEach(function(k){var x=cria('td','',num(p[k]));x.title=cheio.format(p[k]);tr.appendChild(x);});return tr;}
  function pintaTabela(d){poe($('#mt-linhas'),d.posts.slice().sort(function(a,b){return b[ordem]-a[ordem]}).map(function(p){return linha(p,d.fs.length>1)}));}

  function aviso(t,txt,bt){var l=[cria('b','',t),cria('p','',txt)];if(bt)l.push(bt);poe($('#mt-aviso'),l);}

  function pinta(){var cs=contas(),sel=$('#mt-conta'),previa=!cs.length,bt=$('#mt-atualiza');
    if(conta&&!cs.some(function(c){return id(c)===conta}))conta='';
    sel.hidden=cs.length<2;
    poe(sel,[new Option('Todas as contas','')].concat(cs.map(function(c){return new Option(rotulo(c),id(c))})));sel.value=conta;
    $('#mt-previa').hidden=$('#mt-conectar').hidden=!previa;$('#mt-videos-t').textContent=previa?'Vídeos de exemplo':'Vídeos do período';
    bt.hidden=previa;bt.disabled=!!lendo;bt.querySelector('span').textContent=lendo?'Lendo…':'Atualizar';
    var d=dados(),tem=d.lidas.length>0,mostra=d.posts.length>0;
    $('#mt-datas').textContent=dia(d.ini)+' – '+dia(Date.now());
    $('#mt-lido').textContent=lendo?'Lendo o TikTok. Leva uns 30 segundos.':erro&&tem?erro:tem&&!previa?'Atualizado '+ha(d.em):'';
    $('#mt-dados').classList.toggle('lendo',!!lendo);$('#mt-dados').hidden=!mostra;$('#mt-aviso').hidden=mostra;
    if(mostra){var v=soma(d.posts,'views');pintaViews(d,v);pintaEngajamento(d,v);pintaMedidas(d);pintaContas(d);pintaTabela(d);return;}
    if(tem)return aviso('Nenhum vídeo nesse período','Escolha um período maior para ver vídeos mais antigos.');
    if(lendo)return aviso('Lendo os seus vídeos','Isso leva uns 30 segundos. Pode deixar a página aberta.');
    var a=cria('button','mt-acao','Tentar de novo');a.type='button';a.onclick=atualiza;aviso('Ainda não consegui ler os vídeos',erro||'Tente de novo em instantes.',a);}

  // Lê as contas escolhidas, uma chamada por conta. Se uma falhar, as outras valem e a leitura antiga dela continua.
  function leConta(c){var u=id(c);return fetch(API+'?posts=1&'+(c.oauth?'conta='+encodeURIComponent(c.oauth):'user='+encodeURIComponent(u)),{headers:{accept:'application/json'}})
    .then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok||!Array.isArray(j.posts))throw new Error(j.erro||'Não consegui ler o TikTok agora. Tente de novo.');return j;});},
      function(){throw new Error(navigator.onLine===false?'Você está sem internet.':'Não consegui falar com o TikTok agora. Tente de novo.');})
    .then(function(j){var M=le(KM,{});M[u]={em:Date.parse(j.lidoEm)||Date.now(),user:j.user,seguidores:j.seguidores,posts:j.posts};grava(KM,M);},
      function(e){erro=rotulo(c)+': '+e.message;var M=le(KM,{});M[u]=Object.assign(M[u]||{},{falha:Date.now()});grava(KM,M);})
    .then(function(){lendo--;pinta();});}
  function busca(l){if(lendo||!l.length)return;erro='';lendo=l.length;pinta();l.forEach(leConta);}
  function atualiza(){busca(contas().filter(function(c){return !conta||id(c)===conta}));}

  $('#mt-atualiza').onclick=atualiza;
  $('#mt-conta').onchange=function(){conta=this.value;pinta();};
  function grupo(attr,faz){$$('[data-'+attr+']').forEach(function(b){b.onclick=function(){faz(b.dataset[attr]);$$('[data-'+attr+']').forEach(function(x){x.setAttribute('aria-pressed',x===b)});pinta();};});}
  grupo('dias',function(v){dias=+v;});grupo('ordem',function(v){ordem=v;});
  addEventListener('storage',function(e){if(e.key===KC||e.key===KM)pinta();});
  pinta();
  // Conta que nunca foi lida: lê sozinha uma vez (se falhou há menos de uma hora, espera a pessoa pedir)
  var M0=le(KM,{});busca(contas().filter(function(c){var m=M0[id(c)];return !m||!m.posts&&!(m.falha>Date.now()-36e5)}));
})();
</script>`;

  return { html, css, js };
}

module.exports = { paginaMetricas };

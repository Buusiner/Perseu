// Conteúdos postados (/painel/conteudos): linha do tempo com cada post e cada passo dos agentes, dia a dia.
// Os posts vêm dos vídeos guardados neste navegador (window.perseuPosts, de painel-avisos.js) e os passos dos agentes,
// das conversas do chat. A página se atualiza sozinha. Sem nada para mostrar, entra um dia de EXEMPLO, com o aviso.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const svg = (d) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  grade: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>'),
  busca: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  mais: svg('<path d="M12 5v14M5 12h14"/>'),
  sino: svg('<path d="M6 10a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10Z"/><path d="M10 19.8a2.2 2.2 0 0 0 4 0"/>'),
  sobe: svg('<path d="m6 14 6-6 6 6"/>'),
};
const FILTROS = [['tudo', 'Tudo'], ['publicado', 'Publicados'], ['agendado', 'Agendados'], ['erro', 'Com erro']];

// dias: quantos dias a partir de hoje. Nos de hoje, "h" é a fração do que já passou (negativa) ou do que falta do dia.
const ERRO = 'A sessão da conta expirou. Conecte a conta de novo e reagende o vídeo.';
const EXEMPLO = [
  [-1, '09:00', 'publicado', 'O que muda na sua rotina em uma semana', ['suamarca']],
  [-1, '12:30', 'agente', 'Téo respondeu 12 comentários'],
  [-1, '15:00', 'parcial', 'Vale a pena? Minha opinião sincera', ['suamarca', 'suamarca.dicas'], ERRO],
  [-1, '19:00', 'publicado', 'Um erro comum e como evitar', ['suamarca.br']],
  [0, -0.8, 'agente', 'Lia preparou 3 vídeos para hoje'],
  [0, -0.62, 'publicado', 'Testei por 7 dias e anotei tudo', ['suamarca']],
  [0, -0.46, 'publicado', '3 jeitos de fazer isso mais rápido', ['suamarca', 'suamarca.br']],
  [0, -0.3, 'agente', 'Téo respondeu 8 comentários'],
  [0, -0.16, 'erro', 'Respondendo a pergunta que mais chega', ['suamarca.dicas'], ERRO],
  [0, 0, 'publicando', 'Ninguém me contou isso antes', ['suamarca']],
  [0, 0.4, 'agendado', 'Antes e depois, sem edição', ['suamarca.br']],
  [0, 0.75, 'agendado', 'Bastidores de um dia de trabalho', ['suamarca', 'suamarca.dicas']],
  [1, '09:00', 'agendado', 'Passo a passo em 30 segundos', ['suamarca']],
  [1, '12:00', 'agendado', 'Três dúvidas em um minuto', ['suamarca.dicas']],
  [1, '15:30', 'agendado', 'Como eu organizo a semana', ['suamarca.br']],
  [1, '19:00', 'agendado', 'O detalhe que quase todo mundo ignora', ['suamarca']],
  [2, '10:00', 'agendado', 'Refiz do zero e mostrei o resultado', ['suamarca']],
  [2, '14:00', 'agendado', 'Comparando as duas opções', ['suamarca.dicas']],
  [2, '18:30', 'agendado', 'Se eu começasse hoje, faria assim', ['suamarca.br']],
  [3, '11:30', 'agendado', 'Primeira semana: o que aprendi', ['suamarca']],
  [3, '18:00', 'agendado', 'Uma manhã inteira em 20 segundos', ['suamarca', 'suamarca.br']],
  [5, '10:00', 'agendado', 'A dica que mais me pediram', ['suamarca.dicas']],
];

function paginaPostados({ email, base }) {
  const html = `
    <div class="at" id="at">
      <div class="at-meio">
        <header class="at-cab">
          <div><h1>Conteúdos postados<span class="at-exemplo" id="at-exemplo" hidden>Dados de exemplo</span></h1><p>O que os agentes fizeram, o que está saindo agora e o que vem depois.</p></div>
          <div class="at-acoes">
            <div class="mt-seg" role="group" aria-label="Mostrar">${FILTROS.map(([id, t]) => `<button type="button" data-filtro="${id}" aria-pressed="${id === 'tudo'}">${t}</button>`).join('')}</div>
            <button class="at-avisos" id="at-avisos" type="button">${IC.sino}<span></span></button>
          </div>
        </header>
        <div class="at-quadro" id="at-quadro">
          <button class="at-antes" id="at-antes" type="button" hidden>${IC.sobe}<span></span></button>
          <div class="at-mes" aria-hidden="true"><span id="at-mes"></span></div>
          <svg class="at-onda" id="at-onda" aria-hidden="true"><defs><linearGradient id="at-cores" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#E5484D"/><stop offset=".22" stop-color="#8E7BEF"/><stop offset=".45" stop-color="#4E9CF6"/><stop offset=".62" stop-color="#F08A4B"/><stop offset=".78" stop-color="#E5484D"/><stop offset="1" stop-color="#4E9CF6"/></linearGradient></defs><path fill="none" stroke="url(#at-cores)" stroke-width="2" stroke-linecap="round"/></svg>
          <div id="at-dias"></div>
          <p class="at-vazio" id="at-vazio" hidden></p>
          <div class="at-pe">
            <div class="at-pilula"><a href="${esc(base)}/calendario" target="_top" aria-label="Abrir o calendário" title="Calendário">${IC.grade}</a><button id="at-busca-bt" type="button" aria-label="Buscar" aria-expanded="false" title="Buscar">${IC.busca}</button><input id="at-busca" type="search" placeholder="Buscar pelo nome" aria-label="Buscar pelo nome" autocomplete="off" hidden></div>
            <a class="at-mais" href="${esc(base)}/videos" target="_top" aria-label="Enviar um vídeo" title="Enviar vídeo">${IC.mais}</a>
          </div>
        </div>
      </div>
    </div>`;

  const css = `
.at{--trilho-x:104px;--roxo:#8E7BEF;--alerta:#E39A7C;flex:1;min-height:0;overflow:auto;container:at/inline-size;color:var(--text)}
.at [hidden]{display:none!important}
.at :is(h1,h2,p,ul,dl,dd){margin:0}.at ul{padding:0;list-style:none}
.at-meio{max-width:980px;margin:0 auto;padding:18px 24px 24px}
.at-cab{display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:14px 24px;margin-bottom:20px;padding:0 4px}
.at-cab h1{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px;font-size:30px;font-weight:450;line-height:38px;letter-spacing:-.03em;color:var(--text-forte)}
.at-cab p{margin-top:2px;font-size:14px;line-height:20px;color:var(--text-3)}
.at-exemplo{padding:4px 9px;border-radius:var(--r-botao);background:var(--grad-acento-soft);font-size:12px;font-weight:500;line-height:16px;letter-spacing:0;color:var(--azul-ceu)}
.at-acoes{display:flex;flex-wrap:wrap;gap:10px;min-width:0}
.at .mt-seg{--marca:color-mix(in srgb,var(--text-forte) 16%,var(--bg-fundo));display:flex;gap:2px;max-width:100%;padding:4px;border-radius:var(--r-card);background:var(--bg-modal);overflow-x:auto;scrollbar-width:none}
.at .mt-seg button{flex:none;height:32px;padding:0 12px;border-radius:var(--r-selo);font-size:13px;font-weight:500;color:var(--text-3);transition:color .15s}
.at .mt-seg button:is(:hover,[aria-pressed=true]){color:var(--text-forte)}
.at-avisos{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 15px 0 13px;border-radius:var(--r-card);background:var(--bg-modal);font-size:13px;font-weight:500;color:var(--text);transition:background .15s}
.at-avisos:hover:not(:disabled){background:var(--bg-elev-2)}.at-avisos:disabled{color:var(--text-3);cursor:default}.at-avisos .ic{width:16px;height:16px;color:var(--text-3)}.at-avisos.ligado .ic{color:var(--verde)}
.at :is(a,button,summary,input):focus-visible{outline:0;box-shadow:var(--anel-foco)}

/* Quadro: mês na vertical, dia, trilho e as linhas */
.at-quadro{position:relative;border-radius:var(--r-moldura);background:var(--bg-modal)}
.at-quadro::before{content:"";position:absolute;inset:0 auto 0 0;width:var(--trilho-x);border-radius:var(--r-moldura) 0 0 var(--r-moldura);background:var(--bg-elev)}
.at-mes{position:absolute;inset:0 auto 78px 0;width:26px;pointer-events:none}
.at-mes span{position:sticky;top:calc(100% - 230px);display:block;margin:30px 0 0 10px;font-size:10px;font-weight:500;line-height:12px;letter-spacing:.28em;text-transform:uppercase;writing-mode:vertical-rl;transform:rotate(180deg);color:var(--text-3)}
.at-dia{position:relative;display:grid;grid-template-columns:var(--trilho-x) minmax(0,1fr);min-height:112px}
.at-dia+.at-dia::before{content:"";position:absolute;inset:-1px 0 auto;height:1px;background:var(--line)}
.at-dia.hoje::after{content:"";position:absolute;inset:0 0 0 var(--trilho-x);z-index:0;background:color-mix(in srgb,var(--text-forte) 4%,transparent);pointer-events:none}
.at-dia.hoje:first-child{border-radius:var(--r-moldura)}.at-dia.hoje:first-child::after{border-top-right-radius:var(--r-moldura)}
.at-data{position:sticky;top:14px;align-self:start;justify-self:center;display:grid;justify-items:center;gap:3px;width:54px;margin:20px 0 20px 12px;padding:9px 0 10px;border-radius:var(--r-card);font-size:20px;font-weight:450;line-height:24px;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--text-forte)}
.at-data small{font-size:10px;font-weight:500;line-height:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--text-3)}
.hoje .at-data{background:var(--text-forte);color:var(--bg)}.hoje .at-data small{color:inherit}
.at-lista{position:relative;z-index:1;min-width:0;padding:24px 18px 24px 34px!important}

/* Trilho: onda colorida até agora, pontilhado daqui para a frente */
.at-quadro{--agora:0px}
.at-quadro>.at-onda{position:absolute;top:0;left:calc(var(--trilho-x) - 9px);z-index:1;width:30px;height:var(--agora);overflow:visible;pointer-events:none}
.at-quadro::after{content:"";position:absolute;top:calc(var(--agora) + 12px);bottom:0;left:calc(var(--trilho-x) + 5px);width:2px;background:radial-gradient(circle,var(--text-3) .9px,transparent 1.2px) 0 0/2px 6px;opacity:.75;pointer-events:none}
.at-quadro.so-depois>.at-onda{display:none}

.at-ev summary{display:grid;grid-template-columns:44px 14px minmax(0,1fr) auto;align-items:center;gap:0 10px;min-height:34px;margin:0 -8px;padding:4px 8px;border-radius:var(--r-selo);list-style:none;cursor:pointer;transition:background .15s}
.at-ev summary::-webkit-details-marker{display:none}
.at-ev summary:hover,.at-ev[open] summary{background:color-mix(in srgb,var(--text-forte) 5%,transparent)}
.at-ev time,.at-agora time{font-size:12px;font-weight:450;line-height:18px;text-align:right;font-variant-numeric:tabular-nums;color:var(--text-3)}
.at-ev i,.at-agora i{justify-self:center;width:7px;height:7px;border-radius:50%;background:var(--c,var(--azul))}
.at-nome{display:flex;align-items:baseline;gap:9px;min-width:0;font-size:15px;line-height:22px;color:var(--text-forte)}
.at-nome span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.at-nome small{flex:none;font-size:13px;color:var(--text-3)}
.at-st{font-size:13px;line-height:18px;white-space:nowrap;color:var(--text-3)}
.at-ev.feito{--c:var(--text-3)}.at-ev.feito .at-nome span{color:var(--text-3);text-decoration:line-through;text-decoration-thickness:1px}
.at-ev.publicado .at-st{color:var(--verde)}
.at-ev:is(.erro,.parcial,.perdido){--c:var(--alerta)}.at-ev:is(.erro,.parcial,.perdido) .at-st{color:var(--alerta)}
.at-ev:is(.agente,.envio){--c:var(--roxo)}
.at-mais-dia{margin:4px 0 0 60px;padding:4px 8px;border-radius:var(--r-botao);font-size:13px;line-height:18px;color:var(--text-3)}.at-mais-dia:hover{color:var(--text-forte)}

/* Agora */
.at-agora{display:grid;grid-template-columns:44px 14px minmax(0,auto) auto minmax(24px,1fr);align-items:center;gap:0 10px;min-height:38px;margin:2px 0}
.at-agora time{font-weight:650;color:var(--text-forte)}
.at-agora i{--c:var(--text-forte);position:relative}
.at-agora i::before{content:"";position:absolute;inset:-5px;border-radius:50%;background:color-mix(in srgb,var(--text-forte) 26%,transparent);animation:at-pulsa 2s var(--ease-entrada) infinite}
.at-agora b{font-size:15px;font-weight:500;line-height:22px;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--roxo)}
.at-agora::after{content:"";height:1px;background:linear-gradient(90deg,color-mix(in srgb,var(--text-forte) 40%,transparent),transparent)}
@keyframes at-pulsa{0%{transform:scale(.5)}60%,100%{transform:scale(1.25);opacity:0}}

/* Detalhe de um post */
.at-det{display:grid;gap:12px;margin:6px 0 14px 60px;padding:16px;border-radius:var(--r-card);background:var(--bg)}
.at-det dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:7px 20px;font-size:13px;line-height:19px}.at-det dt{color:var(--text-3)}.at-det dd{overflow-wrap:anywhere;color:var(--text)}
.at-det p{font-size:13px;line-height:19px;color:var(--alerta);text-wrap:pretty}
.at-det a{justify-self:start;display:inline-flex;align-items:center;height:32px;padding:0 13px;border-radius:var(--r-selo);background:var(--bg-elev-2);font-size:13px;font-weight:500;color:var(--text-forte)}.at-det a:hover{background:color-mix(in srgb,var(--text-forte) 18%,var(--bg))}

.at-antes{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;gap:7px;width:100%;height:42px;padding-left:var(--trilho-x);border-radius:var(--r-moldura) var(--r-moldura) 0 0;font-size:13px;font-weight:500;color:var(--text-3);transition:color .15s}.at-antes:hover{color:var(--text-forte)}
.at-antes .ic{width:15px;height:15px}.at-antes[aria-expanded=true] .ic{transform:rotate(180deg)}
.at-vazio{position:relative;padding:70px 24px 60px calc(var(--trilho-x) + 24px)!important;font-size:14px;line-height:20px;text-align:center;color:var(--text-3)}
.at-pe{position:sticky;bottom:16px;z-index:4;display:flex;justify-content:space-between;padding:14px 14px 16px;pointer-events:none}.at-pe>*{pointer-events:auto}
.at-pilula{display:flex;align-items:center;gap:2px;height:44px;padding:0 5px;border-radius:var(--r-chip);background:var(--bg-elev-2);box-shadow:0 8px 24px rgba(0,0,0,.35)}
.at-pilula :is(a,button){display:grid;place-items:center;width:40px;height:34px;border-radius:var(--r-chip);color:var(--text-forte)}.at-pilula :is(a,button):hover{background:color-mix(in srgb,var(--text-forte) 10%,transparent)}
.at-pe .ic{width:18px;height:18px}
.at-pilula input{width:190px;height:34px;margin-right:6px;padding:0 10px;border:0;border-radius:var(--r-chip);background:none;font:400 14px/20px var(--font);color:var(--text-forte)}.at-pilula input::placeholder{color:var(--text-3)}
.at-mais{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:var(--text-forte);color:var(--bg);box-shadow:0 8px 24px rgba(0,0,0,.35);transition:background .15s}.at-mais:hover{background:var(--text)}

@container at (max-width:640px){
  .at{--x:0}.at-meio{padding:8px 12px 20px}.at-acoes{width:100%}.at-avisos{flex:1;justify-content:center}
  .at-quadro{--trilho-x:74px}.at-mes{display:none}.at-data{width:48px;margin-left:4px}
  .at-lista{padding:20px 10px 20px 26px!important}
  .at-ev summary{grid-template-columns:38px 10px minmax(0,1fr);gap:0 8px;padding-block:6px}.at-st{grid-column:3}.at-nome small{display:none}
  .at-agora{grid-template-columns:38px 10px minmax(0,1fr) auto;gap:0 8px}.at-agora::after{display:none}
  .at-det{margin-left:0}.at-mais-dia{margin-left:48px}
}
@media (prefers-reduced-motion:reduce){.at-agora i::before{animation:none;transform:none}.at-ev summary{transition:none}}`;

  const js = `<script>
(function(){
  var $=function(s){return document.querySelector(s)},$$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
  var KC='perseu:chats:'+${J(String(email || ''))},BASE=${J(base)},EXEMPLO=${J(EXEMPLO)},CABEM=6,DIA=864e5;
  var ST={publicado:'Publicado',parcial:'Saiu em parte das contas',erro:'Erro ao publicar',perdido:'Não foi publicado',espera:'Aguardando publicar',publicando:'Publicando',agente:'Feito',envio:'Recebido',pedido:'Sem resposta'};
  var GRUPO={publicado:'publicado',parcial:'erro',erro:'erro',perdido:'erro',agendado:'agendado',espera:'agendado',publicando:'agendado'};
  var FEITO={publicado:1,agente:1,envio:1},vids=null,filtro='tudo',q='',antes=false,abertos={},inteiros={},marca='';
  function cria(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
  function meia(t){return new Date(t).setHours(0,0,0,0);}
  function maisDias(t,n){var d=new Date(t);d.setDate(d.getDate()+n);return d.getTime();}
  function hora(t){return new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});}
  function data(t){return new Date(t).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+', '+hora(t);}
  function falta(ms){var m=Math.max(1,Math.ceil(ms/6e4)),h=Math.floor(m/60);return m<60?m+' min':h<24?h+' h'+(m%60?' '+m%60+' min':''):Math.round(h/24)+(h<36?' dia':' dias');}
  function simples(s){return String(s).normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();}

  // Cada evento: {id, em, tipo, t (título), contas, motivo, marcado, pct}
  function doVideo(v){var e=perseuPosts.estado(v),pub=typeof v.publicado==='number'?v.publicado:0;
    if(e==='sem-data')return null;
    return {id:'p'+v.id,tipo:e,t:perseuPosts.nome(v),em:pub||(e==='publicando'?Date.now():e==='erro'&&v.erroEm||v.agendado||v.criado),marcado:v.agendado,pub:pub,pct:v.publicando,motivo:perseuPosts.motivo(v),
      contas:(v.publicadoEm&&v.publicadoEm.length?v.publicadoEm:v.agendadoEm||[]).filter(function(c){return c&&c.user})};}
  // Vídeos enviados juntos viram uma linha só
  function envios(l){var g={};l.forEach(function(v){if(v.criado){var k=Math.floor(v.criado/6e4);(g[k]=g[k]||[]).push(v);}});
    return Object.keys(g).map(function(k){var x=g[k];return {id:'e'+k,em:x[0].criado,tipo:'envio',t:x.length>1?x.length+' vídeos enviados':'Vídeo enviado: '+perseuPosts.nome(x[0])};});}
  function conversas(){return perseuChats.lista().map(function(c){var m=c.msgs[c.msgs.length-1],ok=m.p!=='u',ag=perseuChats.dono(c.id).nome,t=String(m.t||'').replace(/[*#\`_]/g,'').replace(/\\s+/g,' ').trim();
      if(t.length>60)t=t.slice(0,57)+'…';
      return {id:'c'+c.id,em:c.em,tipo:ok?'agente':'pedido',t:(ok?ag+' respondeu no chat':'Pedido para '+ag)+(t?': '+t:''),href:BASE+'/chat?c='+encodeURIComponent(c.id)};});}
  function deExemplo(){var hoje=meia(Date.now()),agora=Date.now(),fim=maisDias(hoje,1);
    return EXEMPLO.map(function(x,i){var h=x[1],em;
      if(typeof h==='string'){h=h.split(':');em=new Date(maisDias(hoje,x[0])).setHours(+h[0],+h[1]);}
      else em=!h?agora:Math.floor((h<0?agora+(agora-hoje)*h:agora+(fim-agora)*h)/3e5)*3e5;
      return {id:'x'+i,em:em,tipo:x[2],t:x[3],marcado:x[4]&&em,pub:x[2]==='publicado'||x[2]==='parcial'?em:0,pct:84,motivo:x[5],
        contas:(x[4]||[]).map(function(u,n){return {rede:'tiktok',user:u,erro:x[2]==='parcial'&&n?x[5]:''}})};});}

  function contas(e){var l=e.contas||[];return !l.length?'':l.length===1?'@'+String(l[0].user).replace(/^@/,''):l.length+' contas';}
  function estadoTxt(e){return e.tipo!=='agendado'?ST[e.tipo]:meia(e.em)===meia(Date.now())?'Em '+falta(e.em-Date.now()):'Agendado';}
  function detalhe(e){var d=cria('div','at-det'),dl=cria('dl'),a;
    function l(k,v){if(v){dl.appendChild(cria('dt','',k));dl.appendChild(cria('dd','',v));}}
    if(e.tipo==='agente'||e.tipo==='envio'||e.tipo==='pedido')l('Quando',data(e.em));
    else{l('Marcado para',e.marcado&&data(e.marcado));l('Publicado em',e.pub&&data(e.pub));
      l('Contas',(e.contas||[]).map(function(c){return '@'+String(c.user).replace(/^@/,'')+' ('+(c.rede==='instagram'?'Instagram':'TikTok')+(c.erro?', não saiu':'')+')'}).join(', ')||'Todas as contas');}
    l('Situação',estadoTxt(e));d.appendChild(dl);
    if(e.motivo)d.appendChild(cria('p','',e.motivo));
    var url=(e.contas||[]).map(function(c){return c.url}).filter(function(u){return /^https:\\/\\//.test(u||'')})[0];
    if(url){a=cria('a','','Ver o post');a.href=url;a.target='_blank';a.rel='noopener noreferrer';}
    else if(e.href){a=cria('a','','Abrir a conversa');a.href=e.href;}
    else if(GRUPO[e.tipo]==='erro'||GRUPO[e.tipo]==='agendado'){a=cria('a','',GRUPO[e.tipo]==='erro'?'Reagendar':'Mudar o horário');a.href=BASE+'/calendario';}
    if(a)d.appendChild(a);return d;}
  function linha(e){var li=cria('li'),d=cria('details','at-ev '+e.tipo+(FEITO[e.tipo]?' feito':'')),s=cria('summary'),h=cria('time','',hora(e.em)),n=cria('span','at-nome'),t=cria('span','',e.t),c=contas(e);
    h.dateTime=new Date(e.em).toISOString();t.title=e.t;n.appendChild(t);if(c)n.appendChild(cria('small','',c));
    [h,cria('i'),n,cria('span','at-st',estadoTxt(e))].forEach(function(x){s.appendChild(x)});d.appendChild(s);d.appendChild(detalhe(e));
    d.open=!!abertos[e.id];d.ontoggle=function(){abertos[e.id]=d.open;mede();};li.appendChild(d);return li;}
  // A linha de agora: o que está sendo publicado ou quanto falta para o próximo post
  function linhaAgora(ev){var li=cria('li','at-agora'),h=cria('time','',hora(Date.now())),saindo=ev.filter(function(e){return e.tipo==='publicando'})[0],
      prox=ev.filter(function(e){return e.tipo==='agendado'}).sort(function(a,b){return a.em-b.em})[0],n=cria('span','at-nome');
    n.appendChild(cria('span','',saindo?'Publicando: '+saindo.t:prox?'Próximo post em':'Nenhum post marcado'));
    [h,cria('i'),n,cria('b','',saindo?Math.round(saindo.pct||0)+'%':prox?falta(prox.em-Date.now()):'')].forEach(function(x){li.appendChild(x)});return li;}

  var PESO={erro:0,parcial:0,perdido:0,espera:1,publicando:1,agendado:2,publicado:2,pedido:3,agente:4,envio:5};
  function dia(t,l,ev,hoje){var s=cria('section','at-dia'+(t===hoje?' hoje':'')),d=cria('h2','at-data'),ul=cria('ul','at-lista'),D=new Date(t);
    s.dataset.dia=t;s.setAttribute('aria-label',D.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}));
    d.appendChild(cria('small','',t===hoje?'Hoje':D.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')));d.appendChild(cria('span','',D.getDate()));
    var cabe=t===hoje?CABEM+2:CABEM,sobra=inteiros[t]||l.length<=cabe+1?0:l.length-cabe;
    if(sobra)l=l.slice().sort(function(a,b){return PESO[a.tipo]-PESO[b.tipo]||Math.abs(a.em-Date.now())-Math.abs(b.em-Date.now())}).slice(0,cabe);
    l.sort(function(a,b){return a.em-b.em});
    var pos=t!==hoje||filtro!=='tudo'||q;
    l.forEach(function(e){if(!pos&&(e.em>Date.now()||e.tipo==='publicando')){ul.appendChild(linhaAgora(ev));pos=true;}
      if(e.tipo!=='publicando'||filtro!=='tudo'||q)ul.appendChild(linha(e));});
    if(!pos)ul.appendChild(linhaAgora(ev));
    if(sobra){var li=cria('li'),b=cria('button','at-mais-dia','+ '+sobra+(sobra===1?' outro':' outros'));b.type='button';b.onclick=function(){inteiros[t]=1;pinta(true);};li.appendChild(b);ul.appendChild(li);}
    s.appendChild(d);s.appendChild(ul);return s;}

  function pinta(forca){if(!vids)return;var hoje=meia(Date.now()),ev=vids.map(doVideo).filter(Boolean).concat(envios(vids),conversas()),ex=!ev.length;
    if(ex)ev=deExemplo();
    // Só redesenha quando algo mudou ou o minuto virou
    var m=JSON.stringify([ev.map(function(e){return [e.id,e.tipo,Math.floor(e.em/6e4),e.t,e.pct,e.motivo]}),Math.floor(Date.now()/6e4)]);
    if(!forca&&m===marca)return;marca=m;
    $('#at-exemplo').hidden=!ex;
    var l=ev.filter(function(e){return (filtro==='tudo'||GRUPO[e.tipo]===filtro)&&(!q||simples(e.t+' '+contas(e)).indexOf(q)>-1)}),dias={};
    if(filtro==='tudo'&&!q)dias[hoje]=[];
    l.forEach(function(e){var k=meia(e.em);(dias[k]=dias[k]||[]).push(e);});
    var ks=Object.keys(dias).map(Number).sort(function(a,b){return a-b}),velhos=ks.filter(function(k){return k<hoje}),junta=filtro==='tudo'&&!q,bt=$('#at-antes');
    bt.hidden=!junta||!velhos.length;bt.setAttribute('aria-expanded',antes);
    if(!bt.hidden){var erros=velhos.reduce(function(n,k){return n+dias[k].filter(function(e){return GRUPO[e.tipo]==='erro'}).length},0);
      bt.querySelector('span').textContent=antes?'Esconder os dias anteriores':(velhos.length===1?'Ver o dia anterior':'Ver '+velhos.length+' dias anteriores')+(erros?' · '+erros+' com erro':'');}
    if(junta&&!antes)ks=ks.filter(function(k){return k>=hoje});
    $('#at-dias').replaceChildren.apply($('#at-dias'),ks.map(function(k){return dia(k,dias[k],ev,hoje)}));
    $('#at-vazio').hidden=!!ks.length;
    $('#at-vazio').textContent=q?'Nada encontrado com esse nome.':filtro==='erro'?'Nenhum erro por aqui.':filtro==='publicado'?'Nenhum post publicado ainda.':'Nenhum post marcado.';
    mede();mes();}

  // Desenha a onda até a linha de agora (ou até o fim do último dia que já passou)
  function mede(){var Q=$('#at-quadro'),topo=Q.getBoundingClientRect().top,a=$('.at-agora'),passou=$$('.at-dia').filter(function(s){return +s.dataset.dia<=Date.now()}).pop(),y=0;
    if(a){var r=a.getBoundingClientRect();y=r.top+r.height/2-topo;}else if(passou)y=passou.getBoundingClientRect().bottom-topo-20;
    Q.style.setProperty('--agora',y+'px');Q.classList.toggle('so-depois',!y);
    var d='M15 0';for(var i=4;i<=y;i+=4){var f=Math.min(1,(y-i)/40);d+='L'+(15+f*(Math.sin(i/31)*4.2+Math.sin(i/13+1)*1.5)).toFixed(1)+' '+i;}
    $('#at-onda path').setAttribute('d',y?d+'L15 '+y:'');}
  function mes(){var t=$('#at').getBoundingClientRect().top+80,s=$$('.at-dia').filter(function(x){return x.getBoundingClientRect().bottom>t})[0];
    $('#at-mes').textContent=new Date(s?+s.dataset.dia:Date.now()).toLocaleDateString('pt-BR',{month:'long',year:'numeric'}).replace(' de ',' ');}

  function avisos(){var b=$('#at-avisos'),p='Notification' in window?Notification.permission:'sem',sim=p==='granted'&&perseuPosts.ajustes().navegador;b.hidden=p==='sem';b.classList.toggle('ligado',sim);b.disabled=p!=='default';
    b.querySelector('span').textContent=sim?'Avisos ligados':p==='granted'?'Avisos desligados':p==='denied'?'Avisos bloqueados':'Ligar avisos';
    b.title=p==='denied'?'Libere as notificações do Perseu nas configurações do navegador.':p==='granted'&&!sim?'Você desligou os avisos do navegador em Configurações.':'Avisa quando um vídeo sai ou dá erro, com o painel aberto em alguma aba.';}
  $('#at-avisos').onclick=function(){Notification.requestPermission().then(avisos);};addEventListener('perseu:avisos',avisos);avisos();

  $$('[data-filtro]').forEach(function(b){b.onclick=function(){filtro=b.dataset.filtro;$$('[data-filtro]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});pinta(true);};});
  $('#at-antes').onclick=function(){antes=!antes;pinta(true);};
  var campo=$('#at-busca'),lupa=$('#at-busca-bt');
  function busca(abre){campo.hidden=!abre;lupa.setAttribute('aria-expanded',abre);if(abre)campo.focus();else if(q){campo.value=q='';pinta(true);}}
  lupa.onclick=function(){busca(campo.hidden);};
  campo.oninput=function(){q=simples(campo.value.trim());pinta(true);};
  campo.onkeydown=function(e){if(e.key==='Escape'){busca(false);lupa.focus();}};
  $('#at').addEventListener('scroll',mes,{passive:true});
  new ResizeObserver(mede).observe($('#at-dias'));
  addEventListener('perseu:posts',function(e){vids=e.detail;pinta();});
  addEventListener('storage',function(e){if(e.key===KC)pinta();});
  setInterval(pinta,5000);
})();
</script>`;

  return { html, css, js };
}

module.exports = { paginaPostados };

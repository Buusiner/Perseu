// Novo chat: saudação, caixa de pedido ao Perseu (ou a um agente escolhido no menu), lista do que precisa de atenção e o resumo do dia.
// Tudo o que aparece vem da conta: tarefas do cartão da lateral, vídeos guardados neste navegador e conversas.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const IC = {
  mais: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  mic: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  sobe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  fechar: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  check: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  ferramentas: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437 1.745-1.437m6.615 8.206L15.75 15.75"/></svg>',
  arquivo: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 2.5h7.5V8a1.5 1.5 0 0 0 1.5 1.5h5V20a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V4A1.5 1.5 0 0 1 6 2.5Z" opacity=".55"/><path d="m15 2.5 5 5.2h-4a1 1 0 0 1-1-1Z"/></svg>',
  aviao: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.5 2.5 10.6 13.4"/><path d="M21.5 2.5 15 21l-4.4-7.6L3 9z"/><path d="M6.5 17.5 3 21M9 20l-1.5 1.5M4 15l-1.5 1.5"/></svg>',
};
const ABAS = [['tudo', 'Tudo'], ['voce', 'Precisa de você'], ['rodando', 'Em andamento'], ['chat', 'Conversas']];
// O chat principal é com o Perseu; os agentes da pessoa entram pelo menu da caixa.
const MASCOTE = require('./painel-mascote');
const IMG = require('./painel-chat-imagens');
const PERSEU = { id: '', nome: 'Perseu', av: MASCOTE.avatar('pl-av') };

function paginaNovo({ icl, ags, formatos, nome, email, base }) {
  // O primeiro modo é a postagem automática dos seus vídeos. "Vídeo UGC" fica fora: ainda não criamos vídeos com IA.
  const FMT = [{ nome: 'Postagem automática', ic: IC.aviao }].concat(formatos.filter((f) => f !== '-' && f[1] !== 'Vídeo UGC').map(([ic, n]) => ({ nome: n, ic: icl(ic) })));
  const fmt0 = FMT[0];
  // Primeiro nome; conta sem nome chega com o e-mail no lugar, e aí vale o que foi escrito em Configurações
  const pnome = String(nome || '').includes('@') ? '' : String(nome || '').trim().split(/\s+/)[0];

  const html = `
    <section class="bv ln" id="boas-vindas" aria-labelledby="ln-tit">
      <div class="ln-pontos" aria-hidden="true"><canvas id="ln-brilho"></canvas></div>
      <div class="ln-meio">
        <h1 class="ln-tit" id="ln-tit"><span id="ln-oi">Olá${pnome ? esc(', ' + pnome) : ''}.</span><span class="ln-chega" id="ln-prox"></span></h1>
        <div class="ln-bloco" id="ln-bloco">
          <form class="ln-caixa" id="ln-form" autocomplete="off">
            <div class="ch-anexos" hidden></div>
            <label class="sr" for="ln-txt">Seu pedido</label>
            <textarea id="ln-txt" rows="2" maxlength="4000"></textarea>
            <div class="ln-barra">
              <button class="ln-bt" type="button" id="ln-img" title="Adicionar imagens" aria-label="Adicionar imagens">${IC.mais}</button>
              <button class="ln-bt" type="button" id="ln-quem" data-menu="ag" title="Quem responde" aria-label="Quem responde: Perseu" aria-haspopup="menu" aria-expanded="false">${PERSEU.av}</button>
              <span class="ln-fmt" id="ln-fmt"></span>
              <button class="ln-bt ln-mic" type="button" id="ln-mic" title="Falar o pedido" aria-label="Falar o pedido" aria-pressed="false" hidden>${IC.mic}</button>
              <button class="ln-bt" type="button" data-menu="fmt" title="Vídeos e formatos" aria-label="Vídeos e formatos" aria-haspopup="menu" aria-expanded="false">${IC.ferramentas}</button>
              <button class="ln-env" type="submit" aria-label="Enviar pedido">${IC.sobe}</button>
            </div>
          </form>
          <div class="ln-pop" id="ln-pop-ag" role="menu" hidden>
            <p>Quem responde</p>
            <button type="button" role="menuitemradio" data-ag="" aria-checked="true">${PERSEU.av}<span>Perseu</span><i>${IC.check}</i></button>
            ${ags.length ? `<hr><p>Seus agentes</p>${ags.map((a) => `<button type="button" role="menuitemradio" data-ag="${esc(a.id)}" aria-checked="false">${a.av}<span>${esc(a.nome)}</span><i>${IC.check}</i></button>`).join('')}` : ''}
            <hr><a role="menuitem" href="${base}/agentes?criar=1" target="_top">${IC.mais}<span>Novo agente</span></a>
          </div>
          <div class="ln-pop" id="ln-pop-fmt" role="menu" hidden>
            <a role="menuitem" href="${base}/videos" target="_top">${IC.mais}<span>Adicionar vídeos</span></a>
            <hr><p>Formato</p>
            ${FMT.map((f) => `<button type="button" role="menuitemradio" data-fmt="${esc(f.nome)}" aria-checked="${f === fmt0}">${f.ic}<span>${esc(f.nome)}</span><i>${IC.check}</i></button>`).join('')}
          </div>
          <p class="ln-ok" id="ln-ok" role="status"></p>
        </div>
        <div class="ln-corpo">
          <div class="ln-abas" role="group" aria-label="Filtrar a lista">${ABAS.map(([id, t], i) => `<button type="button" data-aba="${id}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
          <ul class="ln-lista ln-chega" id="ln-lista"></ul>
        </div>
        <aside class="ln-dia ln-chega" aria-labelledby="ln-dia-t"><h2 id="ln-dia-t"></h2><div id="ln-avisos"></div></aside>
      </div>
    </section>`;

  const css = `
/* Coluna principal (saudação, caixa, abas e lista) e o resumo do dia à direita */
.ln{--serifa:ui-serif,"New York",Charter,"Source Serif 4",Georgia,serif;--fio:color-mix(in srgb,var(--text-3) 45%,transparent);position:relative;flex:1 0 auto;display:flex;flex-direction:column;min-height:100%;overflow:hidden;container:ln/inline-size}
.ln[hidden]{display:none}
.ln-pontos canvas{position:absolute;inset:0;width:100%;height:100%}
.ln-pontos{position:absolute;inset:0 0 auto;height:260px;pointer-events:none;background-image:radial-gradient(circle,#D4D7DD 1px,transparent 1.3px);background-size:7px 7px;
  -webkit-mask-image:linear-gradient(#000 0%,rgba(0,0,0,.5) 50%,transparent 100%);mask-image:linear-gradient(#000 0%,rgba(0,0,0,.5) 50%,transparent 100%);opacity:.55}
.ln-meio{position:relative;display:grid;grid-template-columns:minmax(24px,2.3fr) minmax(0,650px) minmax(48px,1fr) 232px;grid-template-rows:auto auto 1fr;width:100%;max-width:1400px;margin:0 auto;box-sizing:border-box;padding:clamp(56px,10vh,120px) 23px 72px 0}
.ln-chega{opacity:0}.ln.pronto .ln-chega{opacity:1;transition:opacity .2s}
.ln-tit{margin:0 0 26px;font-family:var(--serifa);font-size:28px;font-weight:400;line-height:36px;letter-spacing:-.02em;color:var(--text-forte)}
.ln-tit>span{display:block;min-height:36px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ln-oi{color:var(--text-3)}
.ln-tit a,.ln-dia p a{font-weight:inherit;color:inherit;text-decoration:underline;text-decoration-color:var(--fio);text-decoration-thickness:1px;text-underline-offset:.22em}
.ln-tit .ln-nome{color:var(--text-3)}
:is(.ln-tit,.ln-dia p) a{transition:text-decoration-color .15s}:is(.ln-tit,.ln-dia p) a:hover{text-decoration-color:var(--text-forte)}
.ln-bloco,.ln-tit,.ln-corpo{grid-column:2;min-width:0}
.ln-bloco{position:relative}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
/* Caixa */
.ln-caixa{display:flex;flex-direction:column;min-height:130px;box-sizing:border-box;border-radius:var(--r-card);background:var(--bg-elev-2)}
.ln-caixa textarea{flex:1;width:100%;box-sizing:border-box;min-height:74px;max-height:260px;padding:16px 17px 0;border:0;outline:0;resize:none;background:none;font:inherit;font-size:14px;line-height:20px;color:var(--text-forte)}
.ln-caixa textarea::placeholder{color:var(--text-3);opacity:1}
.ln-barra{display:flex;align-items:center;gap:4px;padding:8px 13px 12px 10px}
.ln-bt{display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:var(--r-botao);color:var(--text-2);transition:background .15s,color .15s}
.ln-bt[hidden]{display:none}
.ln-bt:hover,.ln-bt[aria-expanded=true]{background:var(--line-strong);color:var(--text-forte)}
.ln-bt .ic{width:18px;height:18px}.ln-bt img{width:18px;height:18px;object-fit:contain}
.ln-fmt{flex:1;min-width:0;font-size:13px;color:var(--text-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ln-mic[aria-pressed=true]{color:var(--azul);background:rgba(78,156,246,.16);animation:ln-pulsa 1.4s ease-in-out infinite}
@keyframes ln-pulsa{50%{opacity:.55}}
.ln-env{display:grid;place-items:center;flex:none;width:30px;height:30px;margin-left:8px;border-radius:50%;background:var(--azul);color:var(--bg);transition:background .15s,transform .15s}
.ln-env svg{width:16px;height:16px}
.ln-env:hover{background:var(--azul-ceu)}.ln-env:active{transform:scale(.94)}
${IMG.css}.ln-caixa .ch-anexos{box-sizing:border-box;padding:var(--s-3) var(--s-3) 0}
/* Menus */
.ln-pop{position:absolute;top:0;left:0;z-index:30;min-width:240px;max-width:320px;padding:6px;border:1px solid #E4E4E7;border-radius:14px;background:#fff;box-shadow:0 12px 32px -8px rgba(16,24,40,.18),0 2px 6px rgba(16,24,40,.06);animation:ln-abre .16s cubic-bezier(.22,1,.36,1)}
.ln-pop[hidden]{display:none}
@keyframes ln-abre{from{opacity:0;transform:translateY(-4px) scale(.98)}}
.ln-pop p{margin:0;padding:6px 10px 4px;font-size:11.5px;font-weight:500;color:#A1A1AA}
.ln-pop hr{height:1px;margin:6px 4px;border:0;background:#F0F0F2}
.ln-pop :is(a,button){display:flex;align-items:center;gap:10px;width:100%;min-height:36px;padding:0 10px;border-radius:9px;font-size:13.5px;font-weight:450;color:#18181B;text-align:left;text-decoration:none;box-sizing:border-box}
.ln-pop :is(a,button):hover,.ln-pop :is(a,button):focus-visible{background:#F4F4F5;outline:0}
.ln-pop :is(a,button)>.ic{width:17px;height:17px;color:#71717A;flex:none}
.ln-pop :is(a,button) span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ln-pop :is(a,button) .pl-av{flex:none}
.ln-pop i{display:none;color:#2563EB}.ln-pop i .ic{width:16px;height:16px}
.ln-pop [aria-checked=true] i{display:grid}
.ln-ok{position:absolute;top:100%;left:0;margin:8px 0 0;font-size:13px;line-height:18px;color:var(--text-2);opacity:0;pointer-events:none;transition:opacity .2s}
.ln-ok.on{opacity:1}
/* Abas e lista */
.ln-abas{display:flex;gap:26px;margin:33px 0 3px;overflow-x:auto;scrollbar-width:none}.ln-abas::-webkit-scrollbar{display:none}
.ln-abas button{flex:none;height:20px;border-radius:4px;font-size:14px;line-height:20px;color:var(--text-3);transition:color .15s}
.ln-abas button:hover{color:var(--text)}
.ln-abas button[aria-pressed=true]{color:var(--text-forte)}
.ln-lista{margin:0;padding:0;list-style:none}
.ln-item{position:relative;display:grid;grid-template-columns:17px minmax(0,1fr) 26px;column-gap:10px;padding:26px 0 24px}
.ln-item+.ln-item::before{content:"";position:absolute;top:0;left:27px;right:0;border-top:1px solid var(--line)}
.ln-cx{position:relative;display:grid;place-items:center;box-sizing:border-box;width:17px;height:17px;margin-top:2.5px;border:1px solid var(--fio);border-radius:5px;color:var(--bg);transition:border-color .15s,background .15s}
.ln-cx::after{content:"";position:absolute;inset:-8px}
.ln-cx .ic{width:13px;height:13px;opacity:0}
.ln-cx:hover{border-color:var(--text-forte)}
.ln-cx[aria-checked=true]{border-color:var(--azul);background:var(--azul)}.ln-cx[aria-checked=true] .ic{opacity:1}
.ln-link{min-width:0;color:inherit;text-decoration:none;border-radius:4px}
.ln-link b{display:block;font-size:14px;font-weight:450;line-height:22px;color:var(--text-forte);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ln-link>span{display:block;font-size:13px;line-height:22px;color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ln-link:hover b{text-decoration:underline;text-decoration-color:var(--fio);text-underline-offset:.2em}
.ln-item.feita b{color:var(--text-3);text-decoration:line-through}
.ln-link .ln-arq{display:flex;align-items:center;gap:9px;box-sizing:border-box;width:fit-content;min-width:156px;max-width:min(220px,100%);height:54px;margin-top:10px;padding:4px 12px 4px 4px;border-radius:var(--r-campo);background:var(--bg-elev-2)}
.ln-capa{flex:none;display:grid;place-items:center;width:46px;height:46px;overflow:hidden;border-radius:7px;background:var(--bg);color:var(--text-3)}
.ln-capa img{width:100%;height:100%;object-fit:cover}.ln-capa svg{width:28px;height:28px}
.ln-arq-t{min-width:0;font-size:13px;font-weight:450;line-height:20px;color:var(--text-2)}
.ln-arq-t em{display:block;overflow:hidden;text-overflow:ellipsis;font-style:normal}.ln-arq-t small{display:block;font-size:12px;font-weight:400;color:var(--text-3)}
.ln-item>:last-child{margin-top:-1px}
.ln .pl-av{width:26px;height:26px;margin:0;box-shadow:none;background:var(--text-forte)}.ln .pl-av .bicho{width:18px;height:18px}
.ln-nada{padding:26px 0;font-size:14px;line-height:20px;color:var(--text-3)}
/* Resumo do dia: perto da borda direita, com o topo na altura da caixa */
.ln-dia{grid-column:4;grid-row:2/4;align-self:start;box-sizing:border-box;padding:15px 15px 18px;border:1px solid var(--line);border-radius:var(--r-campo);background:var(--bg)}
.ln-dia h2{margin:0;font-family:var(--serifa);max-width:180px;text-wrap:balance;font-size:15px;font-weight:400;line-height:19px;letter-spacing:-.02em;color:var(--text-3)}
.ln-dia h2 span{display:block}
.ln-dia p{margin:22px 0 7px;font-size:13px;font-weight:450;line-height:17.5px;color:var(--text-forte)}
.ln-dia p a{text-underline-offset:.32em}
.ln-dia .ln-vai{display:inline-flex;align-items:center;height:24px;padding:0 8px;border-radius:var(--r-chip);background:var(--bg-elev-2);font-size:12px;color:var(--text-3);text-decoration:none;transition:color .15s}
.ln-dia .ln-vai:hover{color:var(--text-forte)}
.ln :is(a,button):focus-visible{outline:0;box-shadow:var(--anel-foco)}
@container ln (max-width:860px){
  .ln-meio{grid-template-columns:minmax(0,650px);grid-template-rows:none;justify-content:center;padding-inline:24px}
  .ln-bloco,.ln-tit,.ln-corpo,.ln-dia{grid-column:1}
  .ln-dia{grid-row:auto;margin-top:28px}
  .ln-dia :is(h2,p){max-width:none}
}
@container ln (max-width:520px){
  .ln-meio{padding:56px 16px 48px}
  .ln-tit{font-size:22px;line-height:29px}.ln-tit>span{min-height:29px;white-space:normal}
  .ln-caixa textarea{font-size:16px}
  .ln-bt,.ln-env{width:36px;height:36px}
  .ln-abas{gap:20px}
}
@media (prefers-reduced-motion:reduce){.ln-pop,.ln-mic[aria-pressed=true]{animation:none}.ln.pronto .ln-chega,.ln-env{transition:none}}
`;

  const js = `
<script>
(function(){
  var raiz=document.getElementById('boas-vindas');if(!raiz)return;
  var $=function(s){return raiz.querySelector(s)},$$=function(s){return Array.prototype.slice.call(raiz.querySelectorAll(s))};
  var DONO=${J(String(email || ''))},BASE=${J(base)},PNOME=${J(pnome)},KN='perseu:nome:'+${J(String(email || ''))},IC=${J({ check: IC.check, arquivo: IC.arquivo, fechar: IC.fechar })},IM=(${IMG.imagens.toString()})();
  var CH='perseu:pedidos:'+DONO,KC='perseu:chats:'+DONO,KF='perseu:ln-feitas:'+DONO;
  var PERSEU=${J(PERSEU)},AGS=[PERSEU].concat(${J(ags.map((a) => ({ id: a.id, nome: a.nome, av: a.av })))});
  var FMT0=${J(fmt0.nome)},fmt=FMT0,ag='',ta=$('#ln-txt'),calma=matchMedia('(prefers-reduced-motion: reduce)');
  function le(k){try{var l=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(l)?l:[]}catch(e){return []}}
  function grava(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}

  // ---------- Caixa de pedido ----------
  // Toda visita começa no Perseu; um agente escolhido no menu vale só para os pedidos desta visita.
  function agAtual(){return AGS.filter(function(a){return a.id===ag})[0]||PERSEU;}
  function poeAg(id){ag=id;var a=agAtual(),bt=$('#ln-quem');ta.placeholder=a.id?'Peça qualquer coisa para '+a.nome:'Peça qualquer coisa ao Perseu';
    bt.innerHTML=a.av;bt.setAttribute('aria-label','Quem responde: '+a.nome);
    $$('[data-ag]').forEach(function(b){b.setAttribute('aria-checked',b.dataset.ag===id)});}
  function poeFmt(n){fmt=n;$('#ln-fmt').textContent=n===FMT0?'':n;
    $$('[data-fmt]').forEach(function(b){b.setAttribute('aria-checked',b.dataset.fmt===n)});}
  poeAg('');
  function ajusta(){ta.style.height='auto';ta.style.height=ta.scrollHeight+'px';}
  var anexos=(${IMG.anexos.toString()})(IM,{form:$('#ln-form'),ta:ta,area:$('.ch-anexos'),botao:$('#ln-img'),zona:$('#ln-bloco'),fechar:IC.fechar,mudou:ajusta});
  ta.addEventListener('input',ajusta);
  ta.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();envia();}});
  $('#ln-form').addEventListener('submit',function(e){e.preventDefault();envia();});
  var tOk;function avisa(t){var ok=$('#ln-ok');ok.textContent=t;ok.classList.add('on');clearTimeout(tOk);tOk=setTimeout(function(){ok.classList.remove('on')},4200);}
  // Enviar abre a página do chat: a conversa nasce aqui (guardada neste navegador) e o chat pede a resposta.
  // Conversa com ag vazio é com o Perseu: a página do chat e a lateral mostram a marca dele.
  // O pedido também entra na lista de pedidos (a mesma do pipeline).
  var indo=false;
  function envia(){var t=ta.value.trim();if(!t&&!anexos.tem())return ta.focus();if(indo||!anexos.prontos())return;
    indo=true;(anexos.tem()?IM.guarda(anexos.esvazia()):Promise.resolve([])).then(function(imgs){nasce(t,imgs);},function(){indo=false;avisa('Não consegui guardar a imagem: o navegador está sem espaço.');});}
  function nasce(t,imgs){
    var a=agAtual(),em=Date.now(),id=em.toString(36)+Math.random().toString(36).slice(2,7),tt=t.replace(/\\s+/g,' ')||'Imagem',msg={p:'u',t:t};if(imgs.length)msg.imgs=imgs;
    if(t)grava(CH,le(CH).concat({t:t,f:fmt,ag:a.nome,em:em}).slice(-50));
    if(!grava(KC,le(KC).concat({id:id,titulo:tt.length>60?tt.slice(0,57).replace(/\\s+\\S*$/,'')+'…':tt,ag:a.id?a.nome:'',f:fmt,msgs:[msg],em:em}).filter(function(c,i,l){return String(c.id).indexOf('ag-')===0||i>=l.length-40})))
      {indo=false;return avisa('Não consegui abrir a conversa: o navegador está sem espaço.');}
    location.href=BASE+'/chat?c='+encodeURIComponent(id);}
  // Quem abre um chat novo quer escrever: o cursor já fica na caixa (no celular não, para o teclado não subir sozinho)
  if(!location.hash&&matchMedia('(hover:hover)').matches)ta.focus();

  // Menus de agente e de formato
  var aberto=null;
  function fecha(){if(!aberto)return;aberto.pop.hidden=true;aberto.bt.setAttribute('aria-expanded','false');aberto=null;}
  function abre(bt){fecha();var pop=$('#ln-pop-'+bt.dataset.menu);pop.hidden=false;
    var r=bt.getBoundingClientRect(),c=$('#ln-bloco').getBoundingClientRect();
    pop.style.top=(r.bottom-c.top+8)+'px';pop.style.left=Math.max(0,Math.min(c.width-pop.offsetWidth,r.left-c.left))+'px';
    bt.setAttribute('aria-expanded','true');aberto={bt:bt,pop:pop};
    (pop.querySelector('[aria-checked=true]')||pop.querySelector('a,button')).focus();}
  $$('[data-menu]').forEach(function(b){b.onclick=function(e){e.stopPropagation();if(aberto&&aberto.bt===b)fecha();else abre(b);};});
  $$('[data-fmt]').forEach(function(b){b.onclick=function(){poeFmt(b.dataset.fmt);fecha();ta.focus();}});
  $$('[data-ag]').forEach(function(b){b.onclick=function(){poeAg(b.dataset.ag);fecha();ta.focus();}});
  document.addEventListener('click',function(e){if(aberto&&!aberto.pop.contains(e.target))fecha();});
  raiz.addEventListener('keydown',function(e){if(!aberto)return;var it=Array.prototype.slice.call(aberto.pop.querySelectorAll('a,button'));
    if(e.key==='Escape'){var b=aberto.bt;fecha();b.focus();}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();var i=it.indexOf(document.activeElement);it[(i+(e.key==='ArrowDown'?1:-1)+it.length)%it.length].focus();}});
  // Ditado por voz, quando o navegador tem
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition,mic=$('#ln-mic');
  if(SR){mic.hidden=false;var rec=null,base='';
    mic.onclick=function(){if(rec){rec.stop();return;}
      rec=new SR();rec.lang='pt-BR';rec.interimResults=true;rec.continuous=true;base=ta.value?ta.value.replace(/\\s*$/,' '):'';
      rec.onresult=function(e){var t='';for(var i=0;i<e.results.length;i++)t+=e.results[i][0].transcript;ta.value=base+t;ajusta();};
      rec.onend=rec.onerror=function(){rec=null;mic.setAttribute('aria-pressed','false');ta.focus();};
      try{rec.start();mic.setAttribute('aria-pressed','true');}catch(e){rec=null;}};}
  ajusta();

  // ---------- Saudação, lista e resumo do dia ----------
  var DIA=864e5,aba='tudo',vids=[],capas={};
  function cria(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e;}
  function liga(href,cls,txt){var a=cria('a',cls,txt);a.href=href;return a;}
  function meia(t){return new Date(t).setHours(0,0,0,0);}
  function quando(t){var n=Math.round((meia(t)-meia(Date.now()))/DIA),d=new Date(t);
    return (n===0?'hoje':n===1?'amanhã':n===-1?'ontem':d.toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'}).replace(/\\./g,''))+' às '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});}
  function nomeVideo(v){return v.titulo||String(v.nome||'').replace(/\\.[^.]+$/,'').trim()||'Vídeo sem nome';}
  function capa(v){return v.capa?(capas[v.id]||(capas[v.id]=URL.createObjectURL(v.capa))):'';}
  // As tarefas do cartão "Primeiros passos" que ainda faltam
  function tarefas(){return Array.prototype.map.call(document.querySelectorAll('#lado-passos li:not(.feito)'),function(li){var a=li.querySelector('a');
    return {id:li.dataset.passo,t:a.textContent.trim(),sub:a.title,href:a.getAttribute('href'),g:'voce',av:PERSEU.av};});}
  function video(v,atraso){return {id:v.id,t:nomeVideo(v),sub:atraso?'Era para '+quando(v.agendado)+' e não foi publicado.':'Agendado para '+quando(v.agendado)+'.',href:BASE+'/calendario',g:atraso?'voce':'rodando',av:PERSEU.av,video:v};}
  function conversa(c,feitas){var m=c.msgs[c.msgs.length-1],a=c.ag&&AGS.filter(function(x){return x.id&&x.nome===c.ag})[0]||PERSEU;
    return {id:c.id,t:c.titulo||'Conversa',sub:String(m.t||(m.imgs&&m.imgs.length?'Imagem':'')).replace(/[*#\`_]/g,'').replace(/\\s+/g,' ').slice(0,160),href:BASE+'/chat?c='+encodeURIComponent(c.id),g:'chat',av:a.av,feita:feitas.indexOf(c.id)>-1};}

  function dados(){var agora=Date.now(),feitas=le(KF),marcados=vids.filter(function(v){return v.agendado&&!v.publicado}).sort(function(a,b){return a.agendado-b.agendado});
    return {tarefas:tarefas(),atrasados:marcados.filter(function(v){return v.agendado<=agora}),proximos:marcados.filter(function(v){return v.agendado>agora}),
      semData:vids.filter(function(v){return !v.agendado&&!v.publicado}),
      chats:le(KC).filter(function(c){return c&&c.id&&c.msgs&&c.msgs.length}).reverse().map(function(c){return conversa(c,feitas)}).sort(function(a,b){return a.feita-b.feita})};}

  // Só conversas têm caixinha de marcar: tarefa e post se resolvem de verdade na página deles, então a caixinha leva para lá.
  function linha(x){var li=cria('li','ln-item'+(x.feita?' feita':'')),cx,a=liga(x.href,'ln-link');
    if(x.g==='chat'){cx=cria('button','ln-cx');cx.type='button';cx.setAttribute('role','checkbox');cx.setAttribute('aria-checked',!!x.feita);cx.setAttribute('aria-label','Concluir a conversa '+x.t);cx.innerHTML=IC.check;
      cx.onclick=function(){x.feita=!x.feita;li.classList.toggle('feita',x.feita);cx.setAttribute('aria-checked',x.feita);
        grava(KF,le(KF).filter(function(i){return i!==x.id}).concat(x.feita?x.id:[]).slice(-40));};}
    else{cx=liga(x.href,'ln-cx');cx.tabIndex=-1;cx.setAttribute('aria-hidden','true');}
    a.appendChild(cria('b','',x.t));a.appendChild(cria('span','',x.sub));
    if(x.video){var v=x.video,arq=cria('span','ln-arq'),c=cria('span','ln-capa'),tx=cria('span','ln-arq-t'),u=capa(v),ext=/\\.([a-z0-9]+)$/i.exec(v.nome||'');
      if(u){var im=cria('img');im.src=u;im.alt='';c.appendChild(im);}else c.innerHTML=IC.arquivo;
      tx.appendChild(cria('em','',nomeVideo(v)));tx.appendChild(cria('small','',ext?ext[1].toUpperCase():'Vídeo'));arq.appendChild(c);arq.appendChild(tx);a.appendChild(arq);}
    var av=cria('span');av.setAttribute('aria-hidden','true');av.innerHTML=x.av;
    li.appendChild(cx);li.appendChild(a);li.appendChild(av);return li;}

  var VAZIO={tudo:'Nada por aqui ainda. Escreva um pedido na caixa acima.',voce:'Nada esperando por você.',rodando:'Nenhum post agendado.',chat:'Nenhuma conversa ainda. Escreva um pedido na caixa acima.'};
  function pintaLista(d){var voce=d.atrasados.map(function(v){return video(v,true)}).concat(d.tarefas),rodando=d.proximos.map(function(v){return video(v)});
    var l={voce:voce,rodando:rodando,chat:d.chats,tudo:rodando.slice(0,2).concat(voce.slice(0,3),d.chats).slice(0,8)}[aba],ul=$('#ln-lista');
    ul.replaceChildren.apply(ul,l.length?l.map(linha):[cria('li','ln-nada',VAZIO[aba])]);}

  // A segunda linha fala sempre do próximo post: o que já tem data, o que passou da hora, o que falta agendar ou o primeiro
  function pintaTitulo(d){var h=new Date().getHours(),p=$('#ln-prox'),cal=BASE+'/calendario',v=d.proximos[0],a=d.atrasados[0],n=d.semData.length;
    var oi=h<5||h>17?'Boa noite':h<12?'Bom dia':'Boa tarde',quem=PNOME;try{quem=(PNOME||localStorage.getItem(KN)||'').trim().split(/\\s+/)[0]}catch(e){}
    if(quem)$('#ln-oi').textContent=oi+', '+quem.charAt(0).toUpperCase()+quem.slice(1)+'.';
    else $('#ln-oi').replaceChildren(oi+'. ',liga(BASE+'/configuracoes#cfg-nome','ln-nome','Adicionar seu nome'));
    var f=v?['Seu próximo post é ',nomeVideo(v),cal]:a?['Falta reagendar ',nomeVideo(a),cal]:n?['Falta agendar ',n===1?nomeVideo(d.semData[0]):n+' vídeos',cal]:
      ['Vamos preparar ',vids.length?'o próximo post':'o seu primeiro post',BASE+'/videos'];
    p.replaceChildren(f[0],liga(f[2],'',f[1]));}

  var NUM=['','uma','duas','três','quatro','cinco','seis','sete','oito','nove','dez'];
  function pintaDia(d){var hoje=d.proximos.filter(function(v){return meia(v.agendado)===meia(Date.now())}).length,n=d.atrasados.length+d.tarefas.length,av=[];
    $('#ln-dia-t').replaceChildren(cria('span','',(hoje===0?'Nada na agenda hoje':hoje===1?'Um post na agenda hoje':hoje+' posts na agenda hoje')+' –'),
      n===0?' e nada esperando por você':n===1?' mas uma coisa espera por você':' mas '+(NUM[n]||n)+' coisas esperam por você');
    var rede=d.tarefas.filter(function(t){return t.id==='rede'})[0];
    if(d.atrasados.length)av.push([nomeVideo(d.atrasados[0]),' era para '+quando(d.atrasados[0].agendado)+' e ainda não foi publicado.','Reagendar',BASE+'/calendario']);
    if(rede)av.push(['Sua conta do TikTok',' ainda não está conectada. Os vídeos esperam por ela.','Conectar conta',rede.href]);
    if(d.semData.length)av.push([d.semData.length===1?'Um vídeo':d.semData.length+' vídeos',d.semData.length===1?' espera uma data no calendário.':' esperam uma data no calendário.','Agendar',BASE+'/calendario']);
    else if(!d.proximos.some(function(v){return v.agendado<Date.now()+7*DIA}))av.push(['A agenda da semana',' está vazia. Envie um vídeo e escolha o horário.','Enviar vídeo',BASE+'/videos']);
    var box=$('#ln-avisos');box.replaceChildren();
    av.slice(0,2).forEach(function(a){var p=cria('p');p.appendChild(liga(a[3],'',a[0]));p.appendChild(document.createTextNode(a[1]));box.appendChild(p);box.appendChild(liga(a[3],'ln-vai',a[2]));});}

  function pinta(){var d=dados();pintaTitulo(d);pintaLista(d);pintaDia(d);raiz.classList.add('pronto');}
  // Vídeos: os mesmos das páginas Vídeos e Calendário, guardados no IndexedDB deste navegador
  function carrega(){if(!window.indexedDB)return pinta();var r=indexedDB.open('perseu-videos',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('videos',{keyPath:'id'});};
    r.onerror=pinta;
    r.onsuccess=function(){var b=r.result,q=b.transaction('videos').objectStore('videos').getAll();
      q.onsuccess=function(){vids=q.result.filter(function(v){return v&&v.dono===DONO&&(v.arquivo||v.remoto)});b.close();pinta();};
      q.onerror=function(){b.close();pinta();};};}
  $$('[data-aba]').forEach(function(b){b.onclick=function(){aba=b.dataset.aba;$$('[data-aba]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});pintaLista(dados());};});
  carrega();
  addEventListener('perseu:videos',carrega);
  addEventListener('perseu:passos-prontos',pinta);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)carrega();});
  // Voltando pelo botão "voltar" do navegador, a página pode vir da memória: limpa a caixa e relê tudo.
  addEventListener('pageshow',function(e){if(e.persisted){indo=false;ta.value='';ajusta();carrega();}});

  // Onda azul na textura do topo: uma faixa de luz suave atravessa a grade na diagonal, da esquerda para a direita,
  // a cada 7 s. Cada pontinho acende conforme a distância até a faixa (curva gaussiana), sem nada sorteado.
  var cv=$('#ln-brilho');
  if(cv&&cv.getContext&&!calma.matches){
    var cx=cv.getContext('2d'),P=7,W=0,H=0,quadro=0,CICLO=7000,PASSA=4200,LARG=70,INCL=.55;
    function mede(){var r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cx.setTransform(d,0,0,d,0,0);}
    function suave(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
    function desenha(t){quadro=requestAnimationFrame(desenha);if(document.hidden||!W)return;
      cx.clearRect(0,0,W,H);
      var f=(t%CICLO)/PASSA;if(f>1)return;
      // posição da frente da onda: entra antes da borda esquerda e sai depois da direita
      var ini=-LARG*3-H*INCL,fim=W+LARG*3,frente=ini+(fim-ini)*suave(f),forca=Math.sin(Math.PI*f);
      var c0=Math.max(0,Math.floor((frente-LARG*3)/P)),c1=Math.min(Math.ceil(W/P),Math.ceil((frente+LARG*3+H*INCL)/P));
      for(var l=0,rows=Math.ceil(H/P);l<rows;l++){var y=l*P+3.5,queda=1-y/H;
        for(var c=c0;c<=c1;c++){var x=c*P+3.5,d=(x-y*INCL)-frente,a=Math.exp(-(d*d)/(2*LARG*LARG))*forca*queda;
          if(a<.03)continue;cx.fillStyle='rgba(78,156,246,'+(a*.95).toFixed(3)+')';cx.beginPath();cx.arc(x,y,1.1+a*.7,0,6.2832);cx.fill();}}}
    mede();addEventListener('resize',mede);quadro=requestAnimationFrame(desenha);
    addEventListener('pagehide',function(){cancelAnimationFrame(quadro);});
  }
})();
</script>`;

  return { html, css, js };
}

module.exports = { paginaNovo };

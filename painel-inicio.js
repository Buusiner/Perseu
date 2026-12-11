// Início: título, uma caixa grande para pedir algo ao agente e três atalhos.

function paginaInicio({ icl, ags, ativo, formatos, email, base }) {
  const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LINK = { videos: base + '/videos', contas: base + '/contas' };
  const agentes = ags.length ? ags : [{ id: '', nome: 'Lia', av: '' }];
  const ag0 = agentes.find((a) => a.id === ativo) || agentes[0];
  // O primeiro modo é a postagem automática dos seus vídeos. "Vídeo UGC" fica fora: ainda não criamos vídeos com IA.
  const NOVO = 'Postagem automática';
  const aviao = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.5 2.5 10.6 13.4"/><path d="M21.5 2.5 15 21l-4.4-7.6L3 9z"/><path d="M6.5 17.5 3 21M9 20l-1.5 1.5M4 15l-1.5 1.5"/></svg>';
  const FMT = [{ nome: NOVO, ic: aviao }].concat(formatos.filter((f) => f !== '-' && f[1] !== 'Vídeo UGC').map(([ic, nome]) => ({ nome, ic: icl(ic) })));
  const fmt0 = FMT[0];

  const IC = {
    mais: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    lupa: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>',
    relogio: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l-2.5 2"/></svg>',
    pontos: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/></svg>',
    fechar: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>',
    apps: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><path d="M17 14v6M14 17h6"/></svg>',
    chev: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>',
    mic: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
    sobe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    check: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    criar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>',
    achar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V6a3 3 0 0 1 3-3h2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2"/><circle cx="11.5" cy="11.5" r="3.5"/><path d="m14 14 2.5 2.5"/></svg>',
    publicar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.9 11A9 9 0 1 0 11 20.95"/><path d="M3.2 9h17.6M3.2 15H11"/><path d="M12 3a14 14 0 0 0-2 9 14 14 0 0 0 1 6M12 3a14 14 0 0 1 3.3 7"/><path d="m14 14 7 2.5-3 1.4-1.4 3Z"/></svg>',
  };

  const CHIPS = FMT.slice(0, 3);
  // Silhueta de perfil usada na arte do aviso
  const perfil = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="15" r="6.5"/><path d="M8 33c1.6-6.2 6.3-9.5 12-9.5S30.4 26.8 32 33"/></svg>';

  const html = `
    <section class="bv ln" id="boas-vindas" aria-labelledby="ln-tit">
      <div class="ln-pontos" aria-hidden="true"><canvas id="ln-brilho"></canvas></div>
      <div class="ln-meio">
        <h1 class="ln-tit" id="ln-tit"><img src="/assets/perseu-simbolo-azul.png" alt="">Perseu</h1>
        <div class="ln-bloco" id="ln-bloco">
          <form class="ln-caixa" id="ln-form" autocomplete="off"><span class="ln-moldura" aria-hidden="true"></span>
            <span class="ln-lupa">${IC.lupa}</span>
            <label class="sr" for="ln-txt">Pedido para o agente</label>
            <textarea id="ln-txt" rows="2" maxlength="4000" placeholder="Peça qualquer coisa para ${esc(ag0.nome)}..."></textarea>
            <div class="ln-barra">
              <a class="ln-anexo" href="${LINK.videos}" target="_top" title="Enviar vídeos">${IC.mais}<span>Adicionar vídeos ou arquivos</span></a>
              <span class="ln-dir">
                <button class="ln-mic" type="button" id="ln-mic" title="Falar o pedido" aria-label="Falar o pedido" aria-pressed="false" hidden>${IC.mic}</button>
                <button class="ln-env" type="submit" id="ln-env" aria-label="Enviar pedido" disabled>${IC.sobe}</button>
              </span>
            </div>
          </form>
          <div class="ln-atalhos" role="group" aria-label="Atalhos">
            <button class="ln-hist" type="button" data-menu="hist" title="Conversas recentes" aria-label="Conversas recentes" aria-haspopup="menu" aria-expanded="false">${IC.relogio}</button>
            ${CHIPS.map((f) => `<button class="ln-chip" type="button" data-chip="${esc(f.nome)}" aria-pressed="${f === fmt0}"><i>/</i>${esc(f.nome)}</button>`).join('')}
            <a class="ln-chip ln-chip-novo" href="${base}/agentes" target="_top">${IC.mais}Novo agente</a>
            <button class="ln-mais" type="button" data-menu="mais" title="Mais opções" aria-label="Agente e formatos" aria-haspopup="menu" aria-expanded="false">${IC.pontos}</button>
          </div>
          <div class="ln-pop" id="ln-pop-hist" role="menu" hidden><p>Conversas recentes</p><div id="ln-hist-lista"></div></div>
          <div class="ln-pop" id="ln-pop-mais" role="menu" hidden>
            <p>Agente</p>
            ${agentes.map((a) => `<button type="button" role="menuitemradio" data-ag="${esc(a.id)}" aria-checked="${a === ag0}">${a.av}<span>${esc(a.nome)}</span><i>${IC.check}</i></button>`).join('')}
            <hr>
            <p>Formato</p>
            ${FMT.map((f) => `<button type="button" role="menuitemradio" data-fmt="${esc(f.nome)}" aria-checked="${f === fmt0}">${f.ic}<span>${esc(f.nome)}</span>${f.nome === NOVO ? '<em>Novo</em>' : ''}<i>${IC.check}</i></button>`).join('')}
          </div>
        </div>
        <p class="ln-ok" id="ln-ok" role="status"></p>
        <div class="ln-aviso" id="ln-aviso">
          <a class="ln-aviso-corpo" href="${LINK.videos}" target="_top">
            <span class="ln-aviso-txt"><b>Postagem automática chegou!</b><span>Envie seus vídeos e o agente publica no TikTok e no Instagram.</span></span>
            <span class="ln-aviso-arte" aria-hidden="true"><i class="ln-carta c1">${perfil}</i><i class="ln-carta c2">${perfil}</i></span>
          </a>
          <button class="ln-aviso-x" type="button" id="ln-aviso-x" aria-label="Fechar aviso">${IC.fechar}</button>
        </div>
      </div>
    </section>`;

  const css = `
/* Início: título, caixa de pedido no estilo da referência (busca + anexar + microfone + enviar),
   atalhos em linha e um aviso com arte laranja */
.ln{position:relative;flex:1;display:flex;flex-direction:column;min-height:100%;overflow:hidden}
.ln[hidden]{display:none}
.ln-pontos canvas{position:absolute;inset:0;width:100%;height:100%}
.ln-pontos{position:absolute;inset:0 0 auto;height:260px;pointer-events:none;background-image:radial-gradient(circle,#D4D7DD 1px,transparent 1.3px);background-size:7px 7px;
  -webkit-mask-image:linear-gradient(#000 0%,rgba(0,0,0,.5) 50%,transparent 100%);mask-image:linear-gradient(#000 0%,rgba(0,0,0,.5) 50%,transparent 100%);opacity:.55}
.ln-meio{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;max-width:720px;margin:0 auto;padding:64px 24px 84px}
.ln-tit{display:flex;align-items:center;gap:12px;margin:0 0 28px;font-size:27px;font-weight:400;letter-spacing:-.02em;color:#111827}
.ln-tit img{width:27px;height:27px;object-fit:contain}
.ln-bloco{position:relative;width:100%}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
/* Caixa */
.ln-caixa{position:relative;isolation:isolate;width:100%;display:flex;flex-wrap:wrap;align-items:flex-start;border:1px solid transparent}
.ln-moldura{position:absolute;left:-1px;top:-1px;z-index:-1;box-sizing:border-box;width:calc(100% + 2px);height:calc(100% + 2px);pointer-events:none;border:1px solid #E4E4E7;border-radius:20px;background:#fff;box-shadow:0 1px 2px rgba(16,24,40,.04),0 10px 30px -14px rgba(16,24,40,.1);transition:border-color .2s,box-shadow .2s}
.ln-caixa:focus-within>.ln-moldura{border-color:#D4D4D8;box-shadow:0 1px 2px rgba(16,24,40,.05),0 14px 36px -14px rgba(16,24,40,.14)}
.ln-lupa{display:grid;place-items:center;flex:none;width:20px;height:26px;margin:18px 0 0 20px;color:#71717A}
.ln-lupa .ic{width:19px;height:19px}
.ln-caixa textarea{flex:1;min-width:0;min-height:52px;max-height:220px;padding:18px 20px 0 11px;border:0;outline:0;resize:none;background:none;font:inherit;font-size:16.5px;line-height:26px;color:#18181B}
.ln-caixa textarea::placeholder{color:#A1A1AA}
.ln-barra{display:flex;align-items:center;gap:6px;box-sizing:border-box;width:100%;padding:5px 11px 11px 14px}
.ln-anexo{display:inline-flex;align-items:center;gap:9px;height:38px;padding:0 11px 0 6px;border-radius:11px;font-size:15.5px;color:#A1A1AA;text-decoration:none;white-space:nowrap;transition:background .15s,color .15s}
.ln-anexo:hover{color:#3F3F46;background:#F4F4F5}
.ln-anexo .ic{width:20px;height:20px;flex:none}
.ln-dir{display:flex;align-items:center;gap:8px;margin-left:auto}
.ln-mic{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;color:#A1A1AA;transition:background .15s,color .15s}
.ln-mic[hidden]{display:none}
.ln-mic:hover{background:#F4F4F5;color:#3F3F46}
.ln-mic .ic{width:20px;height:20px}
.ln-mic[aria-pressed=true]{background:#FEE2E2;color:#DC2626;animation:ln-pulsa 1.4s ease-in-out infinite}
@keyframes ln-pulsa{50%{box-shadow:0 0 0 5px rgba(220,38,38,.12)}}
.ln-env{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#0A84FF;color:#fff;transition:background .2s,color .2s,transform .15s}
.ln-env svg{width:19px;height:19px}
.ln-env:hover:not(:disabled){background:#0070E0}
.ln-env:active:not(:disabled){transform:scale(.94)}
.ln-env:disabled{background:#F4F4F5;color:#A1A1AA;cursor:default}
/* Atalhos abaixo da caixa */
.ln-atalhos{display:flex;align-items:center;gap:9px;width:100%;margin-top:19px;padding:0 4px 0 12px}
.ln-hist,.ln-mais{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:9px;color:#A1A1AA;transition:background .15s,color .15s}
.ln-hist:hover,.ln-hist[aria-expanded=true],.ln-mais:hover,.ln-mais[aria-expanded=true]{background:#F4F4F5;color:#3F3F46}
.ln-hist .ic{width:19px;height:19px}.ln-mais .ic{width:20px;height:20px}
.ln-hist{margin-right:4px}
.ln-mais{margin-left:auto}
.ln-chip{display:inline-flex;align-items:center;gap:7px;flex:none;height:36px;padding:0 13px 0 12px;border-radius:9px;background:#F4F4F5;font-size:15px;color:#52525B;white-space:nowrap;text-decoration:none;transition:background .15s,color .15s}
.ln-chip i{font-style:normal;color:#A1A1AA;font-size:16.5px;transition:color .15s}
.ln-chip:hover{background:#EBEBED;color:#18181B}
.ln-chip[aria-pressed=true]{background:#EAF2FF;color:#1D4ED8}.ln-chip[aria-pressed=true] i{color:#60A5FA}
.ln-chip-novo .ic{width:17.5px;height:17.5px;color:#A1A1AA;margin-left:-2px}
/* Menus */
.ln-pop{position:absolute;top:0;left:0;z-index:30;min-width:240px;max-width:320px;padding:6px;border:1px solid #E4E4E7;border-radius:14px;background:#fff;box-shadow:0 12px 32px -8px rgba(16,24,40,.18),0 2px 6px rgba(16,24,40,.06);animation:ln-abre .16s cubic-bezier(.22,1,.36,1)}
.ln-pop[hidden]{display:none}
@keyframes ln-abre{from{opacity:0;transform:translateY(-4px) scale(.98)}}
.ln-pop p{margin:0;padding:6px 10px 4px;font-size:11.5px;font-weight:500;color:#A1A1AA}
.ln-pop hr{height:1px;margin:6px 4px;border:0;background:#F0F0F2}
.ln-pop button{display:flex;align-items:center;gap:10px;width:100%;min-height:36px;padding:0 10px;border-radius:9px;font-size:13.5px;font-weight:450;color:#18181B;text-align:left}
.ln-pop button:hover,.ln-pop button:focus-visible{background:#F4F4F5;outline:0}
.ln-pop button>.ic{width:17px;height:17px;color:#71717A;flex:none}
.ln-pop button span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ln-pop button .pl-av{flex:none}
.ln-pop em{padding:2px 7px;border-radius:7px;background:#E3EDFF;color:#1D63E8;font-style:normal;font-size:12px;font-weight:500}
.ln-pop i{display:none;color:#2563EB}.ln-pop i .ic{width:16px;height:16px}
.ln-pop [aria-checked=true] i{display:grid}
.ln-pop .ln-vazio{padding:8px 10px 10px;font-size:13px;color:#A1A1AA}
.ln .pl-av{width:24px;height:24px;box-shadow:none;margin:0}.ln .pl-av .bicho{width:17px;height:17px}
.ln-ok{min-height:20px;margin:10px 0 0;font-size:13px;color:#16A34A;opacity:0;transition:opacity .2s}
.ln-ok.on{opacity:1}
/* Aviso com arte azul (referência) */
.ln-aviso{position:relative;width:70%;min-width:410px;margin-top:20px}
.ln-aviso[hidden]{display:none}
.ln-aviso-corpo{display:flex;align-items:stretch;overflow:hidden;border-radius:15px;background:#F4F4F5;color:#18181B;text-decoration:none;transition:background .2s}
.ln-aviso-corpo:hover{background:#EFEFF1}
.ln-aviso-txt{display:flex;flex-direction:column;justify-content:center;gap:5px;flex:1;min-width:0;padding:19px 0 19px 22px}
.ln-aviso-txt b{font-size:16px;font-weight:600;letter-spacing:-.01em}
.ln-aviso-txt span{font-size:14.5px;line-height:1.45;color:#71717A}
.ln-aviso-arte{position:relative;flex:none;width:190px;background:linear-gradient(90deg,rgba(59,130,246,0) 0%,rgba(59,130,246,.42) 45%,#0A84FF 100%)}
.ln-carta{position:absolute;display:grid;place-items:end center;width:66px;height:84px;border-radius:11px;background:linear-gradient(160deg,rgba(255,255,255,.55),rgba(255,255,255,.18));border:1px solid rgba(255,255,255,.55);box-shadow:0 6px 16px -6px rgba(23,37,84,.35);backdrop-filter:blur(2px);transition:transform .35s cubic-bezier(.22,1,.36,1)}
.ln-carta svg{width:41px;height:41px;margin-bottom:11px;fill:none;stroke:rgba(255,255,255,.9);stroke-width:2.2}
.ln-carta.c1{left:60px;top:13px;transform:rotate(-7deg)}
.ln-carta.c2{left:101px;top:31px;transform:rotate(6deg);background:linear-gradient(160deg,rgba(255,255,255,.6),rgba(255,255,255,.22))}
.ln-aviso-corpo:hover .c1{transform:rotate(-10deg) translate(-3px,-2px)}
.ln-aviso-corpo:hover .c2{transform:rotate(9deg) translate(3px,1px)}
.ln-aviso-x{position:absolute;top:-11px;right:-11px;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#fff;border:1px solid #E4E4E7;color:#52525B;box-shadow:0 2px 6px rgba(16,24,40,.1);transition:background .15s,color .15s}
.ln-aviso-x:hover{background:#F4F4F5;color:#18181B}
.ln-aviso-x .ic{width:14px;height:14px}
/* Digitando: a caixa encolhe numa barra de uma linha, com o mesmo contorno neutro */
.ln-caixa.compacta{flex-wrap:nowrap;align-items:center;gap:2px;padding:7px 7px 7px 9px}
.compacta>.ln-moldura{border-radius:30px}
.compacta .ln-barra,.compacta .ln-dir{display:contents}
.compacta .ln-lupa{order:1;margin:0 0 0 8px;height:38px}
.ln-caixa.compacta textarea{order:2;min-height:26px;max-height:150px;padding:0 8px 0 11px}
.compacta .ln-anexo{order:3;padding:0;width:38px;justify-content:center;border-radius:50%}
.compacta .ln-anexo span{display:none}
.compacta .ln-mic{order:4}
.compacta .ln-env{order:5}
@media (max-width:700px){
  .ln-meio{padding:48px 16px 56px;justify-content:flex-start}
  .ln-tit{font-size:23px;margin-bottom:22px}.ln-tit img{width:23px;height:23px}
  .ln-lupa{margin:14px 0 0 14px}
  .ln-caixa textarea{padding:14px 14px 0 8px;font-size:16px}
  .ln-barra{padding:4px 8px 8px 10px}
  .ln-anexo{min-width:0;font-size:14px}.ln-anexo span{overflow:hidden;text-overflow:ellipsis}
  .ln-atalhos{gap:8px;padding:0;overflow-x:auto;scrollbar-width:none}.ln-atalhos::-webkit-scrollbar{display:none}
  .ln-hist{margin-right:0}
  .ln-chip{font-size:14px;height:33px;padding:0 11px}
  .ln-mais{position:sticky;right:0;background:#fff}
  .ln-aviso{width:100%;min-width:0}
  .ln-aviso-arte{width:120px}
  .ln-carta{width:48px;height:62px}.ln-carta svg{width:28px;height:28px;margin-bottom:8px}
  .ln-carta.c1{left:22px;top:16px}.ln-carta.c2{left:54px;top:30px}
  .ln-pop{max-width:calc(100vw - 32px)}
}
@media (prefers-reduced-motion:reduce){.ln-caixa,.ln-pop,.ln-mic[aria-pressed=true]{animation:none}.ln-carta{transition:none}}
`;

  const js = `
<script>
(function(){
  var raiz=document.getElementById('boas-vindas');if(!raiz||!raiz.classList.contains('ln'))return;
  var $=function(s){return raiz.querySelector(s)},$$=function(s){return Array.prototype.slice.call(raiz.querySelectorAll(s))};
  var CH=${J('perseu:pedidos:' + String(email || ''))},KA=${J('perseu:ln-agente:' + String(email || ''))},KC=${J('perseu:chats:' + String(email || ''))},BASE=${J(base)};
  var AGS=${J(agentes.map((a) => ({ id: a.id, nome: a.nome, av: a.av })))},FMT=${J(FMT)};
  var ta=$('#ln-txt'),env=$('#ln-env'),fmt=${J(fmt0.nome)},ag=${J(ag0.id)};
  // Agente lembrado neste navegador
  try{var g=localStorage.getItem(KA);if(g&&AGS.some(function(a){return a.id===g}))poeAg(g);}catch(e){}
  function agAtual(){return AGS.filter(function(a){return a.id===ag})[0]||AGS[0];}
  function poeAg(id){ag=id;var a=agAtual();ta.placeholder='Peça qualquer coisa para '+a.nome+'...';
    $$('[data-ag]').forEach(function(b){b.setAttribute('aria-checked',b.dataset.ag===id?'true':'false')});}
  function poeFmt(n){fmt=n;
    $$('[data-fmt]').forEach(function(b){b.setAttribute('aria-checked',b.dataset.fmt===n?'true':'false')});
    $$('[data-chip]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.chip===n?'true':'false')});}
  // Caixa: cresce com o texto; Enter envia, Shift+Enter quebra a linha
  var form=$('#ln-form'),compacta=false,calma=matchMedia('(prefers-reduced-motion: reduce)');
  function ajusta(){ta.style.height='auto';ta.style.height=(compacta?Math.min(160,Math.max(28,ta.scrollHeight)):Math.min(240,Math.max(56,ta.scrollHeight)))+'px';env.disabled=!ta.value.trim();}
  // Ao digitar, a caixa encolhe numa barra de uma linha; ao esvaziar, volta a crescer.
  var FORA=['.ln-tit','.ln-atalhos','#ln-ok','#ln-aviso'].map(function(q){return raiz.querySelector(q)}),
      DENTRO=['.ln-lupa','textarea','.ln-anexo','.ln-mic','.ln-env'].map(function(q){return form.querySelector(q)});
  function caixa(el){var r=el.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};}
  var mold=form.querySelector('.ln-moldura'),
      SOMEM=['.ln-anexo span'].map(function(q){return form.querySelector(q)});
  // Ponto onde o texto começa (dentro do padding), para o texto digitado deslizar sem pular.
  function texto(el){var b=caixa(el),cs=getComputedStyle(el);return {x:b.x+parseFloat(cs.paddingLeft),y:b.y+parseFloat(cs.paddingTop)+(parseFloat(cs.lineHeight)||0)/2};}
  // Cópia parada de um elemento que vai sumir, no lugar onde estava, para ele se apagar devagar em vez de sumir de uma vez.
  function fantasma(el){var r=caixa(el);if(!r.w)return null;var cs=getComputedStyle(el),g=el.cloneNode(true);g.removeAttribute('id');g.setAttribute('aria-hidden','true');
    for(var k=0;k<cs.length;k++)g.style.setProperty(cs[k],cs.getPropertyValue(cs[k]));
    g.classList.add('ln-fantasma');g.style.position='absolute';g.style.margin='0';g.style.width=r.w+'px';g.style.height=r.h+'px';g.style.pointerEvents='none';g.style.transform='none';g.style.order='99';
    return {g:g,r:r};}
  function troca(c){if(c===compacta)return;
    var anima=!calma.matches&&form.animate,b0,f0,d0,t0,r0,gs=[];
    if(anima){b0=caixa(form);f0=FORA.map(caixa);d0=DENTRO.map(caixa);t0=texto(ta);r0=getComputedStyle(mold).borderRadius;
      [mold,ta].concat(FORA,DENTRO,SOMEM).forEach(function(el){if(el)el.getAnimations().forEach(function(a){a.cancel()})});
      raiz.querySelectorAll('.ln-fantasma').forEach(function(g){g.remove()});
      SOMEM.forEach(function(el){var f=el&&fantasma(el);if(f)gs.push(f)});}
    compacta=c;form.classList.toggle('compacta',c);ta.rows=c?1:2;fecha();ajusta();
    if(!anima)return;
    var b1=caixa(form),E={duration:480,easing:'cubic-bezier(.45,0,.2,1)'},r1=getComputedStyle(mold).borderRadius;
    // A moldura (borda e fundo) muda de tamanho sozinha; os botões ficam no lugar final e só deslizam (transform).
    mold.animate([{transform:'translate('+(b0.x-b1.x)+'px,'+(b0.y-b1.y)+'px)',width:(b0.w)+'px',height:(b0.h)+'px',borderRadius:r0},
                  {transform:'none',width:b1.w+'px',height:b1.h+'px',borderRadius:r1}],E);
    FORA.forEach(function(el,i){if(!el)return;var a=f0[i],n=caixa(el),dy=a.y-n.y;if(Math.abs(dy)>.5)el.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],E);});
    DENTRO.forEach(function(el,i){if(!el)return;var a=d0[i],n=caixa(el);
      if(!n.w)return;
      if(!a.w)return el.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1}],E);
      var dx,dy;
      if(el===ta){var t1=texto(ta);dx=t0.x-t1.x;dy=t0.y-t1.y;}else{dx=a.x-n.x;dy=a.y-n.y;}
      el.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],E);});
    // Quem sumiu se apaga devagar no lugar onde estava, acompanhando a moldura
    gs.forEach(function(f){var el=f.g;el.style.left=(f.r.x-b1.x-1)+'px';el.style.top=(f.r.y-b1.y-1)+'px';form.appendChild(el);
      var a=el.animate([{opacity:1,transform:'translate('+(b0.x-b1.x)+'px,0)'},{opacity:0,transform:'translate('+(b0.x-b1.x)+'px,0)'}],{duration:200,easing:'ease-out',fill:'forwards'});
      a.onfinish=a.oncancel=function(){el.remove()};});
  }
  ta.addEventListener('input',function(){var c=ta.value.length>0;if(c!==compacta)troca(c);else ajusta();});
  ta.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(ta.value.trim())envia();}});
  var tOk;function avisa(t){var ok=$('#ln-ok');ok.textContent=t;ok.classList.add('on');clearTimeout(tOk);tOk=setTimeout(function(){ok.classList.remove('on')},4200);}
  // Enviar abre a página do chat: a conversa nasce aqui (guardada neste navegador) e o chat pede a resposta ao Perseu.
  // O pedido também entra na lista de pedidos (a mesma do pipeline).
  function conversas(){try{var l=JSON.parse(localStorage.getItem(KC)||'[]');return Array.isArray(l)?l:[]}catch(e){return []}}
  var indo=false;
  function envia(){var t=ta.value.trim();if(!t||indo)return;var l;try{l=JSON.parse(localStorage.getItem(CH)||'[]')}catch(e){l=[]}
    var a=agAtual();l.push({t:t,f:fmt,ag:a.nome,em:Date.now()});try{localStorage.setItem(CH,JSON.stringify(l.slice(-50)))}catch(e){}
    var id=Date.now().toString(36)+Math.random().toString(36).slice(2,7),tt=t.replace(/\\s+/g,' ');
    var cs=conversas();cs.push({id:id,titulo:tt.length>60?tt.slice(0,57).replace(/\\s+\\S*$/,'')+'…':tt,ag:a.nome,f:fmt,msgs:[{p:'u',t:t}],em:Date.now()});
    try{localStorage.setItem(KC,JSON.stringify(cs.slice(-40)))}catch(e){avisa('Não consegui abrir a conversa: o navegador está sem espaço.');return;}
    indo=true;env.disabled=true;location.href=BASE+'/chat?c='+encodeURIComponent(id);}
  // Voltando pelo botão "voltar" do navegador, a página pode vir da memória: limpa a caixa.
  addEventListener('pageshow',function(e){if(e.persisted){indo=false;ta.value='';troca(false);ajusta();}});
  $('#ln-form').addEventListener('submit',function(e){e.preventDefault();envia();});
  // Menus de formato e de agente
  var aberto=null;
  function fecha(){if(!aberto)return;aberto.pop.hidden=true;$$('[data-menu="'+aberto.k+'"]').forEach(function(b){b.setAttribute('aria-expanded','false')});aberto=null;}
  function abre(k,bt){fecha();var pop=$('#ln-pop-'+k);if(k==='hist')listaHist();pop.hidden=false;
    var r=bt.getBoundingClientRect(),c=$('#ln-bloco').getBoundingClientRect(),w=pop.offsetWidth;
    pop.style.top=(r.bottom-c.top+8)+'px';pop.style.left=Math.max(0,Math.min(c.width-w,k==='mais'?r.right-c.left-w:r.left-c.left))+'px';
    $$('[data-menu="'+k+'"]').forEach(function(b){b.setAttribute('aria-expanded','true')});aberto={k:k,pop:pop};
    var fo=pop.querySelector('[aria-checked=true]')||pop.querySelector('button');if(fo)fo.focus();}
  $$('[data-menu]').forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();var k=b.dataset.menu;if(aberto&&aberto.k===k)return fecha();abre(k,b);});});
  $$('[data-fmt]').forEach(function(b){b.onclick=function(){poeFmt(b.dataset.fmt);fecha();ta.focus();}});
  $$('[data-chip]').forEach(function(b){b.onclick=function(){poeFmt(b.dataset.chip);ta.focus();}});
  // Conversas recentes (relógio): as últimas guardadas neste navegador; clicar abre a conversa no chat
  function listaHist(){var l=conversas().filter(function(c){return c&&c.id&&c.msgs&&c.msgs.length}).slice(-6).reverse();
    var box=$('#ln-hist-lista');box.replaceChildren();
    if(!l.length){var v=document.createElement('div');v.className='ln-vazio';v.textContent='Nenhuma conversa ainda.';box.appendChild(v);return;}
    l.forEach(function(c){var b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');
      var t=document.createElement('span');t.textContent=c.titulo||'Conversa';b.title=c.titulo||'';b.appendChild(t);
      b.onclick=function(){fecha();location.href=BASE+'/chat?c='+encodeURIComponent(c.id);};box.appendChild(b);});}
  // Aviso: fecha e fica fechado neste navegador
  var KV='perseu:ln-aviso:'+${J(String(email || ''))},aviso=$('#ln-aviso');
  try{if(localStorage.getItem(KV)==='fechado')aviso.hidden=true}catch(e){}
  $('#ln-aviso-x').onclick=function(){aviso.hidden=true;try{localStorage.setItem(KV,'fechado')}catch(e){}};
  $$('[data-ag]').forEach(function(b){b.onclick=function(){poeAg(b.dataset.ag);try{localStorage.setItem(KA,b.dataset.ag)}catch(e){}fecha();ta.focus();}});
  document.addEventListener('click',function(e){if(aberto&&!aberto.pop.contains(e.target))fecha();});
  raiz.addEventListener('keydown',function(e){if(!aberto)return;var it=Array.prototype.slice.call(aberto.pop.querySelectorAll('button'));if(!it.length&&e.key!=='Escape')return;
    if(e.key==='Escape'){var k=aberto.k;fecha();var b=$('[data-menu="'+k+'"]');if(b)b.focus();}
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
          if(a<.03)continue;cx.fillStyle='rgba(37,99,235,'+(a*.95).toFixed(3)+')';cx.beginPath();cx.arc(x,y,1.1+a*.7,0,6.2832);cx.fill();}}}
    mede();addEventListener('resize',mede);quadro=requestAnimationFrame(desenha);
    addEventListener('pagehide',function(){cancelAnimationFrame(quadro);});
  }
})();
</script>`;

  return { html, css, js };
}

module.exports = { paginaInicio };

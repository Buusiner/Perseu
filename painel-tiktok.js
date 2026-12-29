// Janela "Publicar no TikTok" da página Vídeos e, no Calendário, "Agendar no TikTok": as mesmas escolhas, feitas na hora
// de agendar e guardadas em v.publicar, para o job de publicacao.js publicar no horário sem perguntar de novo. Segue as regras de UX do TikTok para a Content Posting API:
// conta e apelido vindos do creator_info, legenda editável, privacidade escolhida pela pessoa (sem padrão),
// comentários/Duet/Stitch desligados por padrão, divulgação de conteúdo comercial, aviso da Confirmação de
// uso de música e acompanhamento do status. O servidor fica em tiktok.js (/api/auth/tiktok-*).
const J = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const { FALHAS } = require('./tiktok');

function publicarTikTok({ contas = [], contasUrl = '/painel/contas' }) {
  const lista = contas.map((c) => ({ id: c.open_id, nome: c.nome || 'TikTok', foto: /^data:image\//.test(c.foto || '') ? c.foto : '' }));
  const html = `
<dialog class="tk" id="tk" aria-labelledby="tk-tit">
  <form method="dialog" class="tk-caixa" id="tk-form" novalidate>
    <header class="tk-cab">
      <span class="tk-marca" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z"/></svg></span>
      <div><b id="tk-tit"></b><small id="tk-sub"></small></div>
      <button type="button" class="tk-x" id="tk-x" aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    </header>
    <div class="tk-corpo">
      <div class="tk-ver">
        <div class="tk-cel">
          <video id="tk-video" playsinline muted loop preload="metadata" aria-label="Prévia do vídeo"></video>
          <button type="button" class="tk-play" id="tk-play" aria-label="Tocar a prévia"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.1-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z"/></svg></button>
          <div class="tk-sobre" aria-hidden="true"><b id="tk-pv-user"></b><p id="tk-pv-leg"></p></div>
        </div>
        <span class="tk-pv-rot">Prévia do que vai para o TikTok</span>
      </div>
      <div class="tk-lado" id="tk-lado"></div>
    </div>
  </form>
</dialog>`;
  const css = `<style>
.tk{--bg:#1C1C1B;--elev:#212120;--elev2:#2B2B2B;--linha:rgba(255,255,255,.07);--linha2:rgba(255,255,255,.12);--t1:#F4F4F4;--t2:#D8D7D7;--t3:#B9B6B6;--t4:#999595;--azul:#4E9CF6;--gelo:#B0E2FD;--grad:linear-gradient(165deg,#3A7AEC 0%,#4E9CF6 100%);--grad-soft:linear-gradient(165deg,rgba(58,122,236,.18),rgba(78,156,246,.12));--sombra-az:inset 0 1px 0 rgba(255,255,255,.22),0 14px 3px rgba(24,74,184,.04),0 8px 3px rgba(24,74,184,.14),0 3px 3px rgba(24,74,184,.3),0 1px 1px rgba(24,74,184,.4);--ease:cubic-bezier(.22,.8,.24,1);
  border:0;padding:0;background:none;max-width:none;max-height:none;color:var(--t2);font-family:Inter,system-ui,sans-serif;color-scheme:dark}
.tk::backdrop{background:rgba(10,10,10,.62);backdrop-filter:blur(6px)}
.tk[open] .tk-caixa{animation:tk-entra .38s var(--ease) both}
@keyframes tk-entra{from{opacity:0;transform:translateY(12px) scale(.985)}to{opacity:1;transform:none}}
.tk-caixa{position:relative;width:min(920px,calc(100vw - 32px));max-height:calc(100vh - 40px);display:flex;flex-direction:column;background:radial-gradient(90% 60% at 18% 110%,rgba(58,122,236,.28) 0,rgba(58,122,236,.06) 45%,transparent 70%),var(--bg);border:1px solid var(--linha2);border-radius:20px;box-shadow:0 40px 90px -30px rgba(0,0,0,.85),0 0 0 1px rgba(0,0,0,.4);overflow:hidden;font-size:13.5px;line-height:1.45}
.tk-cab{display:flex;align-items:center;gap:12px;padding:16px 18px 16px 20px;border-bottom:1px solid var(--linha)}
.tk-cab>div{flex:1;min-width:0}.tk-cab b{display:block;font-size:15.5px;font-weight:600;color:var(--t1);letter-spacing:-.01em}.tk-cab small{display:block;color:var(--t4);font-size:12.5px;margin-top:1px}
.tk-marca{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--elev2);color:var(--t1);box-shadow:inset 0 1px 0 rgba(255,255,255,.06);flex:none}.tk-marca svg{width:17px;height:17px}
.tk-x{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:var(--t4);background:none;border:0;cursor:pointer;transition:background .15s,color .15s}.tk-x svg{width:17px;height:17px}.tk-x:hover{background:var(--elev2);color:var(--t1)}
.tk-corpo{flex:1;min-height:0;display:grid;grid-template-columns:256px 1fr;gap:28px;padding:22px 22px 0 22px;overflow:auto;scrollbar-width:none}.tk-corpo::-webkit-scrollbar{display:none}
.tk-ver{position:sticky;top:0;align-self:start;display:flex;flex-direction:column;align-items:center;gap:10px;padding-bottom:22px}
.tk-cel{position:relative;width:100%;aspect-ratio:9/16;border-radius:22px;padding:6px;background:#0B0B0C;box-shadow:inset 0 0 0 1px #2C2C31,0 0 0 1px rgba(255,255,255,.06),0 30px 50px -24px rgba(58,122,236,.55)}
.tk-cel video{width:100%;height:100%;object-fit:cover;border-radius:17px;background:#000;display:block}
.tk-play{position:absolute;inset:6px;border-radius:17px;border:0;background:radial-gradient(circle at 50% 50%,rgba(0,0,0,.25),transparent 60%);color:#fff;cursor:pointer;display:grid;place-items:center;transition:opacity .2s}
.tk-play svg{width:46px;height:46px;padding:13px 11px 13px 15px;border-radius:50%;background:rgba(255,255,255,.16);backdrop-filter:blur(8px);box-shadow:0 0 0 1px rgba(255,255,255,.2)}
.tk-cel.toca .tk-play{opacity:0}.tk-cel.toca .tk-play:focus-visible{opacity:1}
.tk-sobre{position:absolute;left:6px;right:6px;bottom:6px;padding:40px 14px 14px;border-radius:0 0 17px 17px;background:linear-gradient(transparent,rgba(0,0,0,.72));color:#fff;pointer-events:none}
.tk-sobre b{display:block;font-size:13px;font-weight:600}.tk-sobre p{margin:3px 0 0;font-size:12px;line-height:1.35;color:rgba(255,255,255,.88);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line;word-break:break-word}
.tk-pv-rot{font-size:11.5px;color:var(--t4)}
.tk-lado{display:flex;flex-direction:column;gap:18px;min-width:0;padding-bottom:0}
.tk-rot{display:block;font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--t4);margin:0 0 9px}
.tk-quem{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:var(--elev);border:1px solid var(--linha)}
.tk-quem img,.tk-quem i{width:38px;height:38px;border-radius:50%;flex:none;object-fit:cover;background:var(--grad);display:grid;place-items:center;font-style:normal;font-weight:600;color:#fff;box-shadow:0 0 0 2px var(--bg),0 0 0 3px rgba(78,156,246,.5)}
.tk-quem div{flex:1;min-width:0}.tk-quem b{color:var(--t1);font-weight:600}.tk-quem small{display:block;color:var(--t4);font-size:12.5px}
.tk select,.tk textarea{width:100%;font:inherit;color:var(--t1);background:var(--elev);border:1px solid var(--linha2);border-radius:12px;padding:11px 13px;outline:none;transition:border-color .15s,box-shadow .15s}
.tk select{appearance:none;-webkit-appearance:none;padding-right:38px;cursor:pointer;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23999595' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;background-size:16px}
.tk select:invalid,.tk select.vazio{color:var(--t4)}.tk option{color:var(--t1);background:#262626}
.tk textarea{min-height:92px;resize:vertical;line-height:1.5}.tk textarea::placeholder{color:var(--t4)}
.tk select:hover,.tk textarea:hover{border-color:rgba(255,255,255,.2)}
.tk select:focus-visible,.tk textarea:focus{border-color:rgba(78,156,246,.6);box-shadow:0 0 0 4px rgba(78,156,246,.16)}
.tk-conta select{margin-top:8px}
/* Lista aberta no estilo do painel. Navegador sem base-select mostra a lista padrão, com os mesmos textos. */
@supports (appearance:base-select){
.tk select,.tk select::picker(select){appearance:base-select}
.tk select{display:flex;align-items:center;min-height:44px}.tk select::picker-icon{display:none}
.tk select>button{all:unset;flex:1;min-width:0}.tk selectedcontent small{display:none}
.tk select::picker(select){margin:6px 0;padding:6px;border:1px solid var(--linha2);border-radius:14px;background:var(--elev);box-shadow:0 24px 50px -16px rgba(0,0,0,.8),inset 0 1px 0 rgba(255,255,255,.05)}
.tk select:open{border-color:rgba(78,156,246,.6);box-shadow:0 0 0 4px rgba(78,156,246,.16)}
.tk option{display:flex;align-items:center;gap:10px;min-height:40px;padding:8px 12px;border-radius:9px;background:none;outline:none;cursor:pointer}
.tk option[hidden],.tk-sep{display:none}
.tk option:not(:disabled):is(:hover,:focus-visible){background:var(--elev2)}
.tk option:checked{background:var(--grad-soft)}
.tk option::checkmark{order:1;margin-left:auto;color:var(--azul)}
.tk option:disabled{color:var(--t4);cursor:not-allowed}
.tk option small{margin-left:auto;padding:3px 10px;border-radius:999px;background:rgba(78,156,246,.1);color:var(--gelo);font-size:12px}
.tk option:disabled::checkmark{display:none}
}
.tk-cta{display:grid;gap:14px;padding:12px 14px;border-radius:14px;background:var(--elev);border:1px solid var(--linha)}.tk-cta+.tk-cta{margin-top:8px}
.tk-cta .tk-quem{padding:0;border:0;background:none}.tk-cta .tk-sw{padding:0}.tk-cta .tk-sw .tk-quem{flex:1;min-width:0}.tk-cta select{background-color:var(--bg)}.tk-cta .tk-chip{background-color:var(--bg)}
.tk-leg+.tk-leg{margin-top:12px}.tk-leg b{display:block;margin-bottom:6px;color:var(--t1);font-weight:500;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tk-cont{display:block;text-align:right;color:var(--t4);font-size:11.5px;margin-top:5px;font-variant-numeric:tabular-nums}
.tk-modo{position:relative;display:grid;grid-template-columns:1fr 1fr;padding:4px;border-radius:12px;background:var(--elev);border:1px solid var(--linha)}
.tk-modo::before{content:"";position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:9px;background:var(--elev2);box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 2px 6px rgba(0,0,0,.35);transition:transform .32s var(--ease)}
.tk-modo.rasc::before{transform:translateX(100%)}
.tk-modo button{position:relative;height:36px;border:0;background:none;color:var(--t4);font:inherit;font-weight:500;cursor:pointer;border-radius:9px;transition:color .2s}
.tk-modo button[aria-pressed=true]{color:var(--t1)}
.tk-checks{display:flex;flex-wrap:wrap;gap:8px}
.tk-chip{position:relative;display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 14px 0 11px;border-radius:999px;border:1px solid var(--linha2);background:var(--elev);color:var(--t3);cursor:pointer;user-select:none;transition:background .18s,border-color .18s,color .18s}
.tk-chip input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.tk-chip i{width:16px;height:16px;border-radius:50%;border:1.5px solid #5a5858;display:grid;place-items:center;transition:background .18s,border-color .18s}
.tk-chip i svg{width:10px;height:10px;opacity:0;transform:scale(.6);transition:opacity .15s,transform .2s var(--ease)}
.tk-chip:hover{border-color:rgba(255,255,255,.22);color:var(--t1)}
.tk-chip:has(input:checked){background:var(--grad-soft);border-color:rgba(78,156,246,.55);color:var(--t1)}
.tk-chip:has(input:checked) i{background:var(--grad);border-color:transparent}.tk-chip:has(input:checked) i svg{opacity:1;transform:none}
.tk-chip:has(input:focus-visible){outline:2px solid var(--gelo);outline-offset:2px}
.tk-chip.off{opacity:.4;cursor:not-allowed}.tk-chip.off:hover{border-color:var(--linha2);color:var(--t3)}
.tk-nota{color:var(--t4);font-size:12.5px;line-height:1.5;margin:8px 0 0}
.tk-com{border-radius:14px;background:var(--elev);border:1px solid var(--linha);overflow:hidden}
.tk-sw{position:relative;display:flex;align-items:center;gap:14px;padding:14px 16px;cursor:pointer}
.tk-sw>span{flex:1;min-width:0}.tk-sw b{display:block;color:var(--t1);font-weight:500}.tk-sw small{display:block;color:var(--t4);font-size:12.5px;margin-top:2px;line-height:1.45}
.tk-sw input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.tk-sw>i{position:relative;width:38px;height:22px;flex:none;border-radius:999px;background:#3a3a39;transition:background .2s}
.tk-sw>i::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#F4F4F4;box-shadow:0 1px 3px rgba(0,0,0,.4);transition:transform .25s var(--ease)}
.tk-sw:has(input:checked)>i{background:var(--grad);box-shadow:var(--sombra-az)}.tk-sw:has(input:checked)>i::after{transform:translateX(16px)}
.tk-sw:has(input:focus-visible)>i{outline:2px solid var(--gelo);outline-offset:2px}
.tk-com-op{display:grid;gap:8px;padding:0 12px 12px;animation:tk-abre .3s var(--ease) both}
@keyframes tk-abre{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.tk-op{position:relative;display:flex;gap:12px;padding:12px 14px;border-radius:12px;border:1px solid var(--linha2);background:var(--bg);cursor:pointer;transition:border-color .18s,background .18s}
.tk-op input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.tk-op i{width:18px;height:18px;margin-top:1px;flex:none;border-radius:6px;border:1.5px solid #5a5858;display:grid;place-items:center;transition:background .18s,border-color .18s}
.tk-op i svg{width:11px;height:11px;opacity:0;transition:opacity .15s}
.tk-op b{display:block;color:var(--t1);font-weight:500}.tk-op small{display:block;color:var(--t4);font-size:12.5px;line-height:1.45;margin-top:1px}
.tk-op:hover{border-color:rgba(255,255,255,.22)}
.tk-op:has(input:checked){border-color:rgba(78,156,246,.55);background:var(--grad-soft)}
.tk-op:has(input:checked) i{background:var(--grad);border-color:transparent}.tk-op:has(input:checked) i svg{opacity:1}
.tk-op:has(input:focus-visible){outline:2px solid var(--gelo);outline-offset:2px}
.tk-selo{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:10px;background:rgba(78,156,246,.1);color:var(--gelo);font-size:12.5px}
.tk-selo::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--azul);box-shadow:0 0 0 3px rgba(78,156,246,.25);flex:none}
.tk-erro{display:flex;gap:8px;align-items:flex-start;color:#FCA5A5;font-size:12.5px;margin:0;padding:10px 12px;border-radius:10px;background:rgba(239,68,68,.1)}
.tk-pe{position:sticky;bottom:0;z-index:2;margin:4px -22px 0 0;padding:14px 22px 18px 0;background:var(--bg);border-top:1px solid var(--linha);display:flex;flex-direction:column;gap:12px}
.tk-decl{color:var(--t3);font-size:12.5px;line-height:1.5;margin:0}.tk-decl a{color:var(--azul);text-decoration:underline;text-decoration-color:rgba(78,156,246,.4);text-underline-offset:2px}.tk-decl a:hover{color:var(--gelo)}
.tk-agua{color:var(--t4);font-size:12px;margin:0}
.tk-bts{display:flex;justify-content:flex-end;gap:10px}
.tk-bt,.tk-bt2{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 20px;border-radius:10px;border:0;font:inherit;font-size:14px;font-weight:500;cursor:pointer;text-decoration:none;white-space:nowrap;transition:transform .2s var(--ease),filter .2s,box-shadow .2s,background .2s,color .2s}
.tk-bt{background:var(--grad);color:#fff;box-shadow:var(--sombra-az)}
.tk-bt:not(:disabled):hover{transform:translateY(-1px);filter:brightness(1.08)}
.tk-bt:disabled{background:#2E2E2D;color:#7d7979;box-shadow:inset 0 0 0 1px var(--linha2);cursor:not-allowed}
.tk-bt svg{width:16px;height:16px}
.tk-bt2{background:linear-gradient(180deg,rgba(39,39,39,.22),rgba(104,104,104,.22));color:var(--t2);box-shadow:0 4px 5px rgba(22,22,22,.35),0 1px 2px rgba(22,22,22,.5)}
.tk-bt2:hover{transform:translateY(-1px);color:var(--t1)}
.tk-bt:focus-visible,.tk-bt2:focus-visible,.tk-x:focus-visible,.tk-modo button:focus-visible,.tk-play:focus-visible,.tk-decl a:focus-visible{outline:2px solid var(--gelo);outline-offset:2px}
.tk-st{display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px;padding:40px 24px 28px}
.tk-st-ic{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;margin-bottom:4px}
.tk-st-ic svg{width:28px;height:28px}
.tk-st-ic.ok{background:var(--grad);color:#fff;box-shadow:var(--sombra-az),0 0 0 8px rgba(78,156,246,.1),0 0 40px rgba(78,156,246,.35);animation:tk-pop .5s var(--ease) both}
.tk-st-ic.ruim{background:rgba(239,68,68,.12);color:#FCA5A5;box-shadow:0 0 0 8px rgba(239,68,68,.06)}
.tk-st-ic.vai{border:3px solid rgba(78,156,246,.16);border-top-color:var(--azul);animation:tk-gira .9s linear infinite}
@keyframes tk-pop{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}
.tk-st b{font-size:18px;font-weight:600;color:var(--t1);letter-spacing:-.01em}.tk-st p{margin:0;color:var(--t3);line-height:1.55;max-width:380px}
.tk-barra{width:min(320px,100%);height:6px;border-radius:999px;background:var(--elev2);overflow:hidden;margin-top:4px}.tk-barra i{display:block;height:100%;width:0;border-radius:inherit;background:var(--grad);box-shadow:0 0 12px rgba(78,156,246,.6);transition:width .3s var(--ease)}
.tk-pct{font-size:12px;color:var(--t4);font-variant-numeric:tabular-nums}
.tk-st .tk-bts{justify-content:center;margin-top:10px}
.tk-gira{width:14px;height:14px;border-radius:50%;border:2px solid rgba(78,156,246,.2);border-top-color:var(--azul);animation:tk-gira .8s linear infinite;display:inline-block;vertical-align:-2px;margin-right:6px}
@keyframes tk-gira{to{transform:rotate(360deg)}}
@media (max-width:720px){.tk-caixa{width:100vw;max-height:100dvh;height:100dvh;border-radius:0;border:0}.tk-corpo{grid-template-columns:1fr;gap:18px;padding:16px 16px 0}.tk-ver{position:static;padding-bottom:0}.tk-cel{width:150px}.tk-pe{margin:4px -16px 0;padding:12px 16px 16px}.tk-bts>*{flex:1;padding:0 12px}.tk-bts>.tk-bt{flex:1.6}.tk-pe{gap:8px}.tk:not(.agenda) .tk-cab small{display:none}}
@media (prefers-reduced-motion:reduce){.tk *,.tk *::before,.tk *::after{animation:none!important;transition:none!important}}
</style>`;
  const script = `<script>
(function(){
  var CONTAS=${J(lista)},CONTAS_URL=${J(contasUrl)};
  var dlg=document.getElementById('tk');if(!dlg)return;
  var $=function(s){return dlg.querySelector(s)},lado=$('#tk-lado'),vid=$('#tk-video');
  var PRIV={PUBLIC_TO_EVERYONE:'Todos',MUTUAL_FOLLOW_FRIENDS:'Amigos (quem você segue e te segue)',FOLLOWER_OF_CREATOR:'Seguidores',SELF_ONLY:'Só eu'};
  var MUSICA='https://www.tiktok.com/legal/page/global/music-usage-confirmation/en',MARCA='https://www.tiktok.com/legal/page/global/bc-policy/en';
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var S,video,aoFim,urlVid;
  function post(acao,b){return fetch('/api/auth/tiktok-'+acao,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.erro||'Não deu certo agora. Tente de novo.');return j;});});}
  function fecha(){if(S&&S.enviando&&!confirm('O envio ainda está em andamento. Fechar mesmo assim?'))return;dlg.close();}
  $('#tk-x').onclick=fecha;
  var cel=$('.tk-cel');function toca(){if(vid.paused){vid.play().catch(function(){});}else vid.pause();}
  $('#tk-play').onclick=toca;vid.onclick=toca;vid.onplay=function(){cel.classList.add('toca')};vid.onpause=function(){cel.classList.remove('toca')};dlg.addEventListener('cancel',function(e){e.preventDefault();fecha();});
  dlg.addEventListener('close',function(){vid.pause();if(urlVid){URL.revokeObjectURL(urlVid);urlVid='';}if(S)S.fechado=true;});
  function mostra(v){video=v;if(urlVid)URL.revokeObjectURL(urlVid);urlVid=v.arquivo?URL.createObjectURL(v.arquivo):'';vid.src=urlVid||perseuNuvem.url(v);}
  function cabeca(tit,sub,agenda){$('#tk-tit').textContent=tit;$('#tk-sub').textContent=sub;dlg.classList.toggle('agenda',!!agenda);}
  window.PerseuTikTok={abre:function(v,fim){
    if(!v||!v.arquivo)return;aoFim=fim;mostra(v);cabeca('Publicar no TikTok','Revise tudo antes de enviar. Nada sai daqui sem o seu clique.');
    S={conta:CONTAS[0]&&CONTAS[0].id,info:null,erro:'',modo:'publicar',legenda:String(v.titulo||'').slice(0,2200),priv:'',com:false,duet:false,stitch:false,divulga:false,propria:false,parceria:false,enviando:false,fim:null};
    dlg.showModal();pinta();if(S.conta)carrega();},
  // Agendar: pede as escolhas de um ou mais vídeos. quando é o texto do horário; fim({ id: v.publicar }) só é chamado no "Agendar".
  // O que a pessoa já tinha escolhido para o primeiro vídeo volta marcado.
  agenda:function(l,quando,fim){
    if(!l.length||!CONTAS.length)return;aoFim=fim;mostra(l[0]);var a=l[0].publicar,tinha=a&&a.contas.some(function(c){return CONTAS.some(function(x){return x.id===c.open_id})});
    cabeca('Agendar no TikTok',quando+'. O Perseu publica sozinho, até 15 minutos depois do horário.',true);
    S={vids:l,contas:{},divulga:!!a&&(a.marcaPropria||a.marcaParceria),propria:!!a&&a.marcaPropria,parceria:!!a&&a.marcaParceria};
    l.forEach(function(v){v.legendaTk=String((v.publicar&&v.publicar.legenda)||v.legenda||v.titulo||'').slice(0,2200);});
    CONTAS.forEach(function(c){var e=a&&a.contas.filter(function(x){return x.open_id===c.id})[0]||{};
      S.contas[c.id]={on:!tinha||!!e.open_id,info:null,erro:'',priv:e.privacidade||'',com:!!e.comentarios,duet:!!e.duet,stitch:!!e.stitch};});
    dlg.showModal();CONTAS.forEach(function(c){leConta(c.id);});}};
  function leConta(id){var J0=S,s=S.contas[id];s.info=null;s.erro='';pinta();
    post('criador',{open_id:id}).then(function(i){s.info=i;if((i.privacidades||[]).indexOf(s.priv)<0)s.priv='';},function(e){s.erro=e.message;}).then(function(){if(S===J0&&!S.fechado)pinta();});}
  function carrega(){S.info=null;S.erro='';S.priv='';pinta();var c=S.conta;
    post('criador',{open_id:c}).then(function(i){if(S.conta!==c)return;S.info=i;pinta();},function(e){if(S.conta!==c)return;S.erro=e.message;pinta();});}
  function dur(){return video.duracao||vid.duration||0;}
  function problemas(){var p=[];if(!S.info)return ['carregando'];
    if(S.info.maxSegundos&&dur()>S.info.maxSegundos)p.push('Esse vídeo tem '+Math.round(dur())+' s, e essa conta só aceita vídeos de até '+S.info.maxSegundos+' s.');
    if(video.arquivo.size>50*1048576)p.push('O vídeo precisa ter até 50 MB.');
    if(S.modo==='publicar'){if(!S.priv)p.push('');if(S.divulga&&!S.propria&&!S.parceria)p.push('Você precisa indicar se o conteúdo promove você mesmo, um terceiro ou os dois.');}
    return p;}
  var BT='<button type="button"><selectedcontent></selectedcontent></button>';
  var OK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7"/></svg>';
  var IC={ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7"/></svg>',
    ruim:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 7v6M12 17h.01"/><circle cx="12" cy="12" r="9.5"/></svg>',
    envia:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    caixa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z"/></svg>'};
  function st(ic,tit,txt,extra){return '<div class="tk-st">'+(ic?'<span class="tk-st-ic '+ic+'">'+(ic==='vai'?'':IC[ic])+'</span>':'')+'<b>'+tit+'</b>'+(txt?'<p>'+txt+'</p>':'')+(extra||'')+'</div>';}
  function previa(){if(S.vids){var k=CONTAS.filter(function(x){return S.contas[x.id].on})[0]||CONTAS[0],u=S.contas[k.id].info;
      $('#tk-pv-user').textContent=u&&u.usuario?'@'+u.usuario:k.nome;$('#tk-pv-leg').textContent=video.legendaTk;return;}
    var i=S&&S.info,c=CONTAS.filter(function(x){return S&&x.id===S.conta})[0];
    $('#tk-pv-user').textContent=i&&i.usuario?'@'+i.usuario:c?c.nome:'';
    $('#tk-pv-leg').textContent=S&&S.modo==='publicar'&&!S.fim?S.legenda:'';}
  function comercial(){return '<div class="tk-com"><label class="tk-sw"><span><b>Divulgar conteúdo comercial</b><small>Ligue se este vídeo promove você, a sua marca, um produto ou serviço, ou outra marca.</small></span><input type="checkbox" role="switch" id="tk-divulga"'+(S.divulga?' checked':'')+'><i aria-hidden="true"></i></label>'+
    (S.divulga?'<div class="tk-com-op">'+op('tk-propria',S.propria,'Sua marca','Você está promovendo você mesmo ou o seu próprio negócio.')+op('tk-parceria',S.parceria,'Conteúdo de marca','Você está promovendo outra marca ou um terceiro.')+
      (S.parceria?'<span class="tk-selo">O vídeo será marcado como "Parceria paga"</span>':S.propria?'<span class="tk-selo">O vídeo será marcado como "Conteúdo promocional"</span>':'')+'</div>':'')+'</div>';}
  // Quem pode ver e o que os outros podem fazer, numa conta. i: o que ela aceita; s: o escolhido; n: a posição dela na lista.
  // O TikTok só oferece "Todos" para conta pública; aparece apagado para explicar por que falta.
  function alcance(i,s,n){var ps=i.privacidades||[],semTodos=ps.indexOf('PUBLIC_TO_EVERYONE')<0,privada=semTodos&&ps.indexOf('FOLLOWER_OF_CREATOR')>=0;
    var ops=(semTodos?['PUBLIC_TO_EVERYONE'].concat(ps):ps).map(function(p){
      var aviso=p==='PUBLIC_TO_EVERYONE'&&semTodos?(privada?'Sua conta está privada':'Indisponível nesta conta'):S.parceria&&p==='SELF_ONLY'?'Indisponível para conteúdo de marca':'';
      return '<option value="'+p+'"'+(s.priv===p?' selected':'')+(aviso?' disabled':'')+'>'+esc(PRIV[p]||p)+(aviso?'<small><span class="tk-sep"> · </span>'+aviso+'</small>':'')+'</option>'}).join('');
    return '<div><label class="tk-rot" for="tk-priv'+n+'">Quem pode ver este vídeo</label><select id="tk-priv'+n+'" data-priv="'+n+'"'+(s.priv?'':' class="vazio"')+'>'+BT+'<option value=""'+(s.priv?'':' selected')+' disabled hidden>Escolha quem pode ver</option>'+ops+'</select></div>'+
      '<div><span class="tk-rot">Permitir que outras pessoas</span><div class="tk-checks">'+ck(s,n,'com','Comentem',i.semComentario)+ck(s,n,'duet','Façam Duet',i.semDuet)+ck(s,n,'stitch','Façam Stitch',i.semStitch)+'</div>'+
        (i.semComentario||i.semDuet||i.semStitch?'<p class="tk-nota">As opções apagadas estão desligadas nas configurações de privacidade da sua conta no TikTok.</p>':'')+'</div>';}
  function decl(ao){return '<p class="tk-decl">Ao '+ao+', você concorda com '+(S.parceria?'a <a href="'+MARCA+'" target="_blank" rel="noopener">Política de conteúdo de marca</a> e ':'')+'a <a href="'+MUSICA+'" target="_blank" rel="noopener">Confirmação de uso de música</a> do TikTok.</p>';}
  function quem(c,i,sub){return '<div class="tk-quem">'+(i&&i.foto?'<img src="'+esc(i.foto)+'" alt="">':c.foto?'<img src="'+esc(c.foto)+'" alt="">':'<i>'+esc(c.nome.charAt(0).toUpperCase())+'</i>')+
    '<div><b>'+esc(i?i.apelido||c.nome:c.nome)+'</b><small>'+sub+'</small></div></div>';}
  var LENDO='<span class="tk-gira"></span>Lendo a conta no TikTok…';
  // As escolhas que valem agora: a da janela de publicar ou a de cada conta ao agendar
  function escolhas(){return S.vids?CONTAS.map(function(c){return S.contas[c.id]}):[S];}
  // O que falta para agendar, em texto, ou ''
  function falta(){var on=CONTAS.filter(function(c){return S.contas[c.id].on}),i,s,longo;if(!on.length)return 'Escolha pelo menos uma conta.';
    for(i=0;i<on.length;i++){s=S.contas[on[i].id];if(s.erro)return on.length>1||CONTAS.length>1?'Tente ler de novo ou desligue a conta com erro.':'Tente ler a conta de novo.';if(!s.info)return 'Lendo as contas no TikTok…';
      longo=S.vids.filter(function(v){return s.info.maxSegundos&&v.duracao>s.info.maxSegundos})[0];if(longo)return on[i].nome+' só aceita vídeos de até '+s.info.maxSegundos+' s, e '+(S.vids.length>1?'“'+longo.titulo+'”':'esse')+' tem '+Math.round(longo.duracao)+' s.';
      if(!s.priv)return 'Escolha quem pode ver'+(on.length>1?' em '+on[i].nome:' o vídeo')+'.';}
    return S.divulga&&!S.propria&&!S.parceria?'Indique se o conteúdo promove você mesmo, um terceiro ou os dois.':'';}
  function pintaAgenda(){var n=S.vids.length,f=falta(),h='<div><span class="tk-rot">Publicar em</span>';
    CONTAS.forEach(function(c,k){var s=S.contas[c.id],i=s.info,q=quem(c,i,i?(i.usuario?'@'+esc(i.usuario):'Conta do TikTok'):s.erro?'Não deu para ler esta conta':LENDO);
      h+='<div class="tk-cta">'+(CONTAS.length>1?'<label class="tk-sw">'+q+'<input type="checkbox" role="switch" id="tk-on'+k+'" data-on="'+k+'" aria-label="Publicar em '+esc(c.nome)+'"'+(s.on?' checked':'')+'><i aria-hidden="true"></i></label>':q)+
        (!s.on?'':s.erro?'<p class="tk-erro">'+esc(s.erro)+'</p><button type="button" class="tk-bt2" id="tk-le'+k+'" data-le="'+k+'">Tentar de novo</button>':i?alcance(i,s,k):'')+'</div>';});
    h+='</div><div><span class="tk-rot">'+(n>1?'Legendas':'Legenda')+'</span>'+S.vids.map(function(v,k){return '<div class="tk-leg">'+(n>1?'<b>'+esc(v.titulo)+'</b>':'')+
      '<textarea id="tk-leg'+k+'" data-leg="'+k+'" maxlength="2200" placeholder="Escreva a legenda do vídeo" aria-label="Legenda'+(n>1?' de '+esc(v.titulo):'')+'">'+esc(v.legendaTk)+'</textarea><span class="tk-cont">'+v.legendaTk.length+'/2200</span></div>';}).join('')+'</div>'+comercial()+
      '<div class="tk-pe">'+decl('agendar')+'<p class="tk-agua" role="status">'+(f?esc(f):'Tudo certo. Na hora marcada, nada mais vai ser perguntado.')+'</p>'+
      '<div class="tk-bts"><button type="button" class="tk-bt2" data-tk="fecha">Cancelar</button><button type="button" class="tk-bt" id="tk-ok"'+(f?' disabled':'')+'>'+IC.ok+(n>1?'Agendar '+n+' vídeos':'Agendar')+'</button></div></div>';
    // As contas chegam uma a uma: quem está escrevendo não perde o lugar
    var foco=lado.contains(document.activeElement)&&document.activeElement,id=foco&&foco.id,pos=foco&&foco.tagName==='TEXTAREA'?[foco.selectionStart,foco.selectionEnd]:null;
    lado.innerHTML=h;liga();previa();var novo=id&&document.getElementById(id);if(novo){novo.focus({preventScroll:true});if(pos)novo.setSelectionRange(pos[0],pos[1]);}}
  function confirma(){if(falta())return;var r={},on=CONTAS.filter(function(c){return S.contas[c.id].on});
    S.vids.forEach(function(v){r[v.id]={legenda:v.legendaTk,marcaPropria:S.divulga&&S.propria,marcaParceria:S.divulga&&S.parceria,aceitoEm:Date.now(),
      contas:on.map(function(c){var s=S.contas[c.id],i=s.info;return {open_id:c.id,nome:i.usuario||c.nome,privacidade:s.priv,comentarios:s.com&&!i.semComentario,duet:s.duet&&!i.semDuet,stitch:s.stitch&&!i.semStitch};})};});
    dlg.close();aoFim(r);}
  function pinta(){
    if(S.vids)return pintaAgenda();
    if(S.fim||S.enviando){pintaStatus();previa();return;}
    var h='';
    if(/-previa(\\/|$)/.test(location.pathname)){lado.innerHTML=st('ruim','Na prévia não dá para publicar','A prévia local não tem login nem conta do TikTok. Para publicar de verdade, use o site: www.perseu.dev/painel/videos.');return;}
    if(!CONTAS.length){lado.innerHTML=st('caixa','Nenhuma conta do TikTok conectada','Conecte uma conta para publicar os seus vídeos nela.','<div class="tk-bts"><a class="tk-bt" href="'+CONTAS_URL+'#tiktok">Conectar o TikTok</a></div>');return;}
    var conta=CONTAS.filter(function(c){return c.id===S.conta})[0]||CONTAS[0],i=S.info;
    h+='<div class="tk-conta"><span class="tk-rot">Publicar em</span>'+quem(conta,i,i?(i.usuario?'@'+esc(i.usuario):'Conta do TikTok'):S.erro?'':LENDO)+
      (CONTAS.length>1?'<select id="tk-conta" aria-label="Conta do TikTok">'+BT+CONTAS.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===S.conta?' selected':'')+'>'+esc(c.nome)+'</option>'}).join('')+'</select>':'')+'</div>';
    if(S.erro){lado.innerHTML=h+'<p class="tk-erro">'+esc(S.erro)+'</p><div class="tk-pe"><div class="tk-bts"><button type="button" class="tk-bt2" data-tk="fecha">Cancelar</button><button type="button" class="tk-bt" data-tk="tenta">Tentar de novo</button></div></div>';liga();previa();return;}
    h+='<div><span class="tk-rot">Como enviar</span><div class="tk-modo'+(S.modo==='rascunho'?' rasc':'')+'" role="group" aria-label="Como enviar"><button type="button" data-modo="publicar" aria-pressed="'+(S.modo==='publicar')+'">Publicar agora</button><button type="button" data-modo="rascunho" aria-pressed="'+(S.modo==='rascunho')+'">Enviar como rascunho</button></div></div>';
    if(S.modo==='rascunho'){
      h+='<p class="tk-nota" style="margin-top:-6px">O vídeo vai para a caixa de entrada do app do TikTok. Lá você escreve a legenda, escolhe quem pode ver e publica.</p>';
    }else if(i){
      h+='<div><label class="tk-rot" for="tk-leg">Legenda</label><textarea id="tk-leg" maxlength="2200" placeholder="Escreva a legenda do vídeo">'+esc(S.legenda)+'</textarea><span class="tk-cont" id="tk-cont">'+S.legenda.length+'/2200</span></div>'+
        alcance(i,S,0)+comercial();
    }
    var pr=problemas().filter(function(x){return x&&x!=='carregando'});
    if(pr.length)h+='<p class="tk-erro">'+esc(pr[0])+'</p>';
    h+='<div class="tk-pe">';
    if(S.modo==='publicar')h+=decl('publicar');
    h+='<p class="tk-agua">O Perseu envia o seu vídeo como ele está, sem marca d’água nem edição.</p>';
    h+='<div class="tk-bts"><button type="button" class="tk-bt2" data-tk="fecha">Cancelar</button><button type="button" class="tk-bt" id="tk-ok"'+(problemas().length?' disabled title="'+esc(dica())+'"':'')+'>'+(S.modo==='rascunho'?IC.caixa+'Enviar como rascunho':IC.envia+'Publicar no TikTok')+'</button></div></div>';
    lado.innerHTML=h;liga();previa();}
  function dica(){if(!S.info)return 'Carregando a conta do TikTok.';if(S.modo==='publicar'&&S.divulga&&!S.propria&&!S.parceria)return 'Você precisa indicar se o conteúdo promove você mesmo, um terceiro ou os dois.';if(S.modo==='publicar'&&!S.priv)return 'Escolha quem pode ver o vídeo.';return problemas().filter(Boolean)[0]||'';}
  function ck(s,n,id,txt,off){return '<label class="tk-chip'+(off?' off':'')+'"><input type="checkbox" id="tk-'+id+n+'" data-ck="'+id+'" data-n="'+n+'"'+(s[id]&&!off?' checked':'')+(off?' disabled':'')+'><i aria-hidden="true">'+OK+'</i>'+txt+'</label>';}
  function op(id,on,tit,txt){return '<label class="tk-op"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'><i aria-hidden="true">'+OK+'</i><span><b>'+tit+'</b><small>'+txt+'</small></span></label>';}
  function liga(){
    var e;
    if((e=$('#tk-conta')))e.onchange=function(){S.conta=this.value;carrega();};
    lado.querySelectorAll('[data-modo]').forEach(function(b){b.onclick=function(){S.modo=b.dataset.modo;pinta();var n=lado.querySelector('[data-modo="'+S.modo+'"]');if(n)n.focus();};});
    if((e=$('#tk-leg')))e.oninput=function(){S.legenda=this.value;$('#tk-cont').textContent=this.value.length+'/2200';previa();};
    lado.querySelectorAll('[data-priv]').forEach(function(s){s.onchange=function(){escolhas()[s.dataset.priv].priv=s.value;pinta();var n=document.getElementById(s.id);if(n)n.focus();};});
    lado.querySelectorAll('[data-ck]').forEach(function(c){c.onchange=function(){escolhas()[c.dataset.n][c.dataset.ck]=c.checked;};});
    lado.querySelectorAll('[data-on]').forEach(function(c){c.onchange=function(){escolhas()[c.dataset.on].on=c.checked;pinta();};});
    lado.querySelectorAll('[data-le]').forEach(function(b){b.onclick=function(){leConta(CONTAS[b.dataset.le].id);};});
    lado.querySelectorAll('[data-leg]').forEach(function(t){var v=S.vids[t.dataset.leg];
      t.oninput=function(){v.legendaTk=t.value;t.nextSibling.textContent=t.value.length+'/2200';previa();};
      t.onfocus=function(){if(video!==v){mostra(v);previa();}};});
    if((e=$('#tk-divulga')))e.onchange=function(){S.divulga=this.checked;if(!S.divulga){S.propria=S.parceria=false;}pinta();$('#tk-divulga').focus();};
    if((e=$('#tk-propria')))e.onchange=function(){S.propria=this.checked;pinta();$('#tk-propria').focus();};
    if((e=$('#tk-parceria')))e.onchange=function(){S.parceria=this.checked;if(S.parceria)escolhas().forEach(function(s){if(s.priv==='SELF_ONLY')s.priv='';});pinta();$('#tk-parceria').focus();};
    lado.querySelectorAll('[data-tk]').forEach(function(b){b.onclick=function(){if(b.dataset.tk==='tenta')carrega();else if(b.dataset.tk==='fecha')fecha();else if(b.dataset.tk==='fechar-fim'){dlg.close();}else if(b.dataset.tk==='outra'){S.fim=null;S.passo='';pinta();}};});
    if((e=$('#tk-ok')))e.onclick=S.vids?confirma:envia;}
  function pintaStatus(){var f=S.fim,h;
    if(f&&f.ok)h=st('ok',f.rascunho?'Enviado para o TikTok':'Publicado no TikTok',f.rascunho?'Abra o app do TikTok: o vídeo está na caixa de entrada (notificações). Lá você termina e publica.':'Pode levar alguns minutos para o vídeo aparecer no seu perfil do TikTok.','<div class="tk-bts"><button type="button" class="tk-bt" data-tk="fechar-fim">Fechar</button></div>');
    else if(f)h=st('ruim','Não deu para enviar',esc(f.erro),'<div class="tk-bts"><button type="button" class="tk-bt2" data-tk="outra">Voltar</button><button type="button" class="tk-bt" data-tk="fechar-fim">Fechar</button></div>');
    else h=st('vai',esc(S.passo),'Não feche esta janela até o envio terminar.',S.pct!=null?'<span class="tk-barra" role="progressbar" aria-label="Envio do vídeo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+S.pct+'"><i style="width:'+S.pct+'%"></i></span><span class="tk-pct" id="tk-pct">'+S.pct+'%</span>':'');
    lado.innerHTML=h;liga();}
  function sobe(url,arq){return new Promise(function(ok,falha){var x=new XMLHttpRequest();x.open('PUT',url);x.setRequestHeader('content-type',arq.type||'video/mp4');
    x.upload.onprogress=function(e){if(e.lengthComputable){S.pct=Math.round(e.loaded/e.total*100);var b=lado.querySelector('.tk-barra'),p=lado.querySelector('#tk-pct');if(b){b.firstChild.style.width=S.pct+'%';b.setAttribute('aria-valuenow',S.pct);}if(p)p.textContent=S.pct+'%';}};
    x.onload=function(){x.status<300?ok():falha(new Error('O envio do vídeo falhou. Tente de novo.'));};x.onerror=function(){falha(new Error('O envio do vídeo falhou. Confira a internet.'));};x.send(arq);});}
  function espera(ms){return new Promise(function(r){setTimeout(r,ms)});}
  function envia(){if(problemas().length)return;
    var arq=video.arquivo,rasc=S.modo==='rascunho',conta=S.conta,caminho,pid;
    S.enviando=true;S.passo='Conferindo a conta no TikTok…';S.pct=null;pinta();
    // Regra do TikTok: ler o creator_info de novo logo antes de cada post.
    post('criador',{open_id:conta}).then(function(i){S.info=i;
      if(i.maxSegundos&&dur()>i.maxSegundos)throw new Error('Esse vídeo é mais longo do que essa conta aceita ('+i.maxSegundos+' s).');
      if(!rasc&&(i.privacidades||[]).indexOf(S.priv)<0)throw new Error('Essa opção de privacidade não está mais disponível para a conta. Escolha de novo.');
      S.passo='Enviando o vídeo…';S.pct=0;pinta();
      return post('envio',{tamanho:arq.size,tipo:arq.type||'video/mp4'});})
    .then(function(e){caminho=e.caminho;return sobe(e.envio,arq);})
    .then(function(){S.passo='Entregando ao TikTok…';S.pct=null;pinta();
      return post('publicar',{open_id:conta,caminho:caminho,video:video.id,modo:rasc?'rascunho':'publicar',legenda:S.legenda,privacidade:S.priv,comentarios:S.com&&!S.info.semComentario,duet:S.duet&&!S.info.semDuet,stitch:S.stitch&&!S.info.semStitch,marcaPropria:S.divulga&&S.propria,marcaParceria:S.divulga&&S.parceria});})
    .then(function(r){pid=r.publish_id;S.passo='O TikTok está processando o vídeo…';pinta();return confere(0);})
    .catch(function(e){S.enviando=false;S.fim={ok:false,erro:e.message};pinta();});
    function confere(n){return espera(n?4000:2500).then(function(){return post('status',{open_id:conta,publish_id:pid,caminho:caminho});}).then(function(r){
      if(r.status==='PUBLISH_COMPLETE'||r.status==='SEND_TO_USER_INBOX'){S.enviando=false;S.fim={ok:true,rascunho:rasc||r.status==='SEND_TO_USER_INBOX'};pinta();
        var c=CONTAS.filter(function(x){return x.id===conta})[0]||{};if(aoFim)aoFim({rascunho:S.fim.rascunho,user:S.info&&S.info.usuario||c.nome,foto:S.info&&S.info.foto||c.foto});return;}
      if(r.status==='FAILED')throw new Error(motivo(r.motivo));
      if(n>=60){S.enviando=false;S.fim={ok:true,rascunho:rasc};pinta();return;}
      return confere(n+1);});}}
  var FALHAS=${J(FALHAS)};
  function motivo(m){return FALHAS[m]||'O TikTok não conseguiu publicar o vídeo'+(m?' ('+m+')':'')+'.';}
})();
</script>`;
  return { html, css, script };
}

module.exports = { publicarTikTok };

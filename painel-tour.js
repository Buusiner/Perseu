// Primeiro vídeo: modal de boas-vindas e um tour curto pela página Vídeos.
// Aparece uma vez por conta neste navegador, logo depois que a pessoa envia o primeiro vídeo.
// Para ver de novo (testes): /painel/videos?boas-vindas

const css = `
.tr-fundo{position:fixed;inset:0;z-index:120;display:grid;place-items:center;padding:20px;background:rgba(9,11,16,.52);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);animation:tr-fade .25s ease both}
.tr-modal{position:relative;width:min(500px,100%);overflow:hidden;border-radius:22px;background:#111214;color:#F4F4F5;box-shadow:0 30px 80px -20px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.06);animation:tr-sobe .45s cubic-bezier(.22,.8,.24,1) both}
.tr-arte{position:relative;height:236px;overflow:hidden;background:radial-gradient(120% 90% at 50% 0%,#3B82F6 0%,#1D4ED8 42%,#0B1E4F 100%)}
.tr-arte::before{content:"";position:absolute;inset:0;background-image:radial-gradient(circle,rgba(255,255,255,.22) 1px,transparent 1.4px);background-size:8px 8px;-webkit-mask-image:linear-gradient(180deg,#000,transparent 85%);mask-image:linear-gradient(180deg,#000,transparent 85%)}
.tr-arte::after{content:"";position:absolute;inset:auto 0 0;height:60px;background:linear-gradient(180deg,rgba(17,18,20,0),#111214)}
.tr-cel{position:absolute;left:50%;top:26px;z-index:2;width:104px;height:184px;margin-left:-52px;overflow:hidden;border-radius:18px;background:#0B0C0E;border:3px solid #0B0C0E;box-shadow:0 18px 40px -12px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.16);animation:tr-cel .6s cubic-bezier(.22,.8,.24,1) .1s both}
.tr-cel img{width:100%;height:100%;object-fit:cover;display:block}
.tr-cel.sem{background:linear-gradient(160deg,#27272A,#0B0C0E)}
.tr-cel i{position:absolute;left:50%;top:50%;display:grid;place-items:center;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(255,255,255,.88);color:#111}
.tr-cel i svg{width:14px;height:14px;margin-left:2px}
.tr-conta{position:absolute;z-index:1;display:flex;align-items:center;gap:7px;height:30px;padding:0 11px 0 5px;border-radius:999px;background:rgba(255,255,255,.94);color:#111827;font-size:12px;font-weight:600;white-space:nowrap;box-shadow:0 8px 20px -8px rgba(0,0,0,.45);animation:tr-conta .5s cubic-bezier(.22,.8,.24,1) both}
.tr-conta b{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#111;color:#fff}
.tr-conta b svg{width:11px;height:11px}
.tr-conta.c1{left:30px;top:44px;animation-delay:.28s}.tr-conta.c2{left:14px;top:104px;animation-delay:.36s}.tr-conta.c3{left:42px;top:164px;animation-delay:.44s}
.tr-conta.c4{right:30px;top:66px;animation-delay:.32s}.tr-conta.c5{right:20px;top:136px;animation-delay:.4s}
.tr-corpo{position:relative;padding:20px 36px 32px}
.tr-corpo small{display:inline-block;margin-bottom:10px;padding:3px 9px;border-radius:999px;background:rgba(59,130,246,.16);color:#93C5FD;font-size:12px;font-weight:600}
.tr-corpo h2{margin:0 0 10px;font-size:24px;font-weight:650;letter-spacing:-.02em;color:#fff}
.tr-corpo p{margin:0 0 26px;font-size:15px;line-height:1.6;color:#A1A1AA}
.tr-bts{display:flex;align-items:center;gap:10px}
.tr-bt{height:42px;padding:0 18px;border:0;border-radius:11px;font:inherit;font-size:14.5px;font-weight:600;cursor:pointer;transition:background .15s,transform .12s}
.tr-bt:active{transform:scale(.98)}
.tr-bt1{background:#2F80FF;color:#fff}.tr-bt1:hover{background:#4A90FF}
.tr-bt2{background:transparent;color:#A1A1AA}.tr-bt2:hover{background:rgba(255,255,255,.06);color:#E4E4E7}
.tr-x{position:absolute;top:14px;right:14px;z-index:3;display:grid;place-items:center;width:30px;height:30px;border:0;border-radius:50%;background:rgba(0,0,0,.28);color:#fff;cursor:pointer}
.tr-x:hover{background:rgba(0,0,0,.45)}.tr-x svg{width:14px;height:14px}
.tr-foco{position:fixed;z-index:110;border-radius:12px;pointer-events:none;box-shadow:0 0 0 2px #2F80FF,0 0 0 9999px rgba(9,11,16,.5);transition:left .35s cubic-bezier(.22,.8,.24,1),top .35s cubic-bezier(.22,.8,.24,1),width .35s cubic-bezier(.22,.8,.24,1),height .35s cubic-bezier(.22,.8,.24,1)}
.tr-dica{position:fixed;z-index:121;width:300px;padding:16px 16px 14px;border-radius:14px;background:#111214;color:#F4F4F5;box-shadow:0 20px 50px -16px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.06);transition:left .35s cubic-bezier(.22,.8,.24,1),top .35s cubic-bezier(.22,.8,.24,1)}
.tr-dica small{display:block;margin-bottom:6px;color:#71717A;font-size:12px;font-weight:600}
.tr-dica b{display:block;margin-bottom:5px;font-size:15px;font-weight:650;color:#fff}
.tr-dica p{margin:0 0 14px;font-size:13.5px;line-height:1.55;color:#A1A1AA}
.tr-dica .tr-bts{justify-content:flex-end;gap:6px}
.tr-dica .tr-bt{height:34px;padding:0 13px;border-radius:9px;font-size:13px}
.tr-dica .tr-fim{margin-right:auto}
@keyframes tr-fade{from{opacity:0}}
@keyframes tr-sobe{from{opacity:0;transform:translateY(14px) scale(.97)}}
@keyframes tr-cel{from{opacity:0;transform:translateY(16px) scale(.94)}}
@keyframes tr-conta{from{opacity:0;transform:scale(.8)}}
@media (max-width:560px){.tr-corpo{padding:18px 22px 24px}.tr-corpo h2{font-size:21px}.tr-dica{width:calc(100vw - 24px)}
  .tr-conta{width:34px;height:34px;padding:0;justify-content:center;font-size:0;gap:0}.tr-conta b{width:24px;height:24px}.tr-conta b svg{width:13px;height:13px}
  .tr-conta.c1{left:26px;top:40px}.tr-conta.c2{left:14px;top:104px}.tr-conta.c3{left:44px;top:166px}.tr-conta.c4{right:26px;top:58px}.tr-conta.c5{right:18px;top:132px}}
@media (prefers-reduced-motion:reduce){.tr-fundo,.tr-modal,.tr-cel,.tr-conta{animation:none}.tr-foco,.tr-dica{transition:none}}`;

// iconeTiktok e iconeFechar: SVGs do painel (icl). dono: e-mail da conta, para lembrar que já viu.
function js({ iconeTiktok, iconeFechar, dono }) {
  const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  return `<script>
(function(){
  var DONO=${J(String(dono || ''))},TT=${J(iconeTiktok)},X=${J(iconeFechar)},CHAVE='perseu:boas-vindas-video:'+DONO;
  var PLAY='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.2 2.6v6.8L9.6 6z" fill="currentColor"/></svg>';
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function viu(){try{return localStorage.getItem(CHAVE)==='1'}catch(e){return false}}
  function marca(){try{localStorage.setItem(CHAVE,'1')}catch(e){}}
  var antes=null;

  function modal(id,capa){
    antes=document.activeElement;marca();
    var f=document.createElement('div');f.className='tr-fundo';
    var contas=['@sua.marca','@marca.oficial','@marca.dicas','@marca.br','@marca.extra'].map(function(u,i){return '<span class="tr-conta c'+(i+1)+'"><b>'+TT+'</b>'+u+'</span>'}).join('');
    f.innerHTML='<div class="tr-modal" role="dialog" aria-modal="true" aria-labelledby="tr-tit">'+
      '<button type="button" class="tr-x" aria-label="Fechar">'+X+'</button>'+
      '<div class="tr-arte" aria-hidden="true">'+contas+'<div class="tr-cel'+(capa?'':' sem')+'">'+(capa?'<img src="'+esc(capa)+'" alt="">':'')+'<i>'+PLAY+'</i></div></div>'+
      '<div class="tr-corpo"><small>Primeiro vídeo</small><h2 id="tr-tit">Seu vídeo chegou no Perseu</h2>'+
      '<p>Aqui um vídeo vira até 5 posts: você escolhe as contas do TikTok e o Perseu publica o mesmo vídeo em todas. Veja em 30 segundos como funciona.</p>'+
      '<div class="tr-bts"><button type="button" class="tr-bt tr-bt1" data-tour>Fazer o tour</button><button type="button" class="tr-bt tr-bt2" data-fecha>Agora não</button></div></div></div>';
    document.body.appendChild(f);
    function fecha(){f.remove();removeEventListener('keydown',tecla,true);}
    function tecla(e){if(e.key==='Escape'){e.stopPropagation();fecha();if(antes&&antes.focus)antes.focus();}}
    addEventListener('keydown',tecla,true);
    f.addEventListener('click',function(e){
      if(e.target.closest('[data-tour]')){fecha();tour(id);return;}
      if(e.target===f||e.target.closest('[data-fecha]')||e.target.closest('.tr-x')){fecha();if(antes&&antes.focus)antes.focus();}
    });
    f.querySelector('[data-tour]').focus();
  }

  // Passos do tour: alvo na página, título e texto. abre: garante que o painel do vídeo está aberto.
  function passos(id){
    var linha='.vx-linha[data-abre="'+id+'"]';
    return [
      {alvo:linha,t:'Seu vídeo',d:'Todo vídeo que você envia entra nesta lista, separado por dia. Clique nele para abrir.'},
      {alvo:linha+' .vx-st',t:'O status',d:'"Falta conta" quer dizer que ainda falta escolher para onde ele vai. Quando estiver tudo certo, o status muda aqui.'},
      {alvo:'#vx-det-sec',abre:1,t:'Para quais contas?',d:'Escreva o @ de cada conta do TikTok e clique em Adicionar. Marque até 5: o mesmo vídeo vai para todas.'},
      {alvo:'#vx-det-salva',abre:1,t:'Salvar contas',d:'Salve, e o Perseu cuida da postagem em todas as contas marcadas.'},
      {alvo:'.vx-enviar',t:'Próximos vídeos',d:'Para mandar mais, use este botão ou arraste o arquivo para qualquer lugar da tela.'}
    ];
  }

  function tour(id){
    var ps=passos(id),i=0,foco=document.createElement('div'),dica=document.createElement('div');
    foco.className='tr-foco';dica.className='tr-dica';dica.setAttribute('role','dialog');dica.setAttribute('aria-live','polite');
    document.body.appendChild(foco);document.body.appendChild(dica);
    function abrePainel(){if(document.querySelector('#vx-det-sec'))return;var b=document.querySelector('[data-contas="'+id+'"]');if(b)b.click();}
    function alvo(){var p=ps[i];if(p.abre)abrePainel();return document.querySelector(p.alvo);}
    function posiciona(){
      var el=alvo();if(!el){return pula();}
      var r=el.getBoundingClientRect(),m=6;
      foco.style.left=(r.left-m)+'px';foco.style.top=(r.top-m)+'px';foco.style.width=(r.width+m*2)+'px';foco.style.height=(r.height+m*2)+'px';
      var w=dica.offsetWidth,h=dica.offsetHeight,W=innerWidth,H=innerHeight,x,y;
      if(r.left>W*.55&&r.left-w-16>8){x=r.left-w-16;y=r.top;}            // painel da direita: dica à esquerda
      else if(r.bottom+14+h<H-8){x=r.left;y=r.bottom+14;}                  // embaixo
      else{x=r.left;y=r.top-h-14;}                                         // em cima
      dica.style.left=Math.max(12,Math.min(x,W-w-12))+'px';dica.style.top=Math.max(12,Math.min(y,H-h-12))+'px';
    }
    function pula(){if(i<ps.length-1){i++;pinta();}else fim();}
    function pinta(){
      var p=ps[i],ult=i===ps.length-1;
      dica.innerHTML='<small>'+(i+1)+' de '+ps.length+'</small><b>'+esc(p.t)+'</b><p>'+esc(p.d)+'</p>'+
        '<div class="tr-bts">'+(ult?'':'<button type="button" class="tr-bt tr-bt2 tr-fim" data-fim>Pular</button>')+
        (i?'<button type="button" class="tr-bt tr-bt2" data-volta>Voltar</button>':'')+
        '<button type="button" class="tr-bt tr-bt1" data-segue>'+(ult?'Começar':'Próximo')+'</button></div>';
      var el=alvo();if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest'});
      requestAnimationFrame(posiciona);dica.querySelector('[data-segue]').focus();
    }
    function fim(){foco.remove();dica.remove();removeEventListener('resize',posiciona);removeEventListener('scroll',posiciona,true);removeEventListener('keydown',tecla,true);
      var s=document.querySelector('#vx-det-sec input');if(s)s.focus();}
    function tecla(e){if(e.key==='Escape'){e.stopPropagation();fim();}else if(e.key==='ArrowRight'){pula();}else if(e.key==='ArrowLeft'&&i){i--;pinta();}}
    dica.addEventListener('click',function(e){
      if(e.target.closest('[data-segue]'))return pula();
      if(e.target.closest('[data-volta]')){i--;return pinta();}
      if(e.target.closest('[data-fim]'))return fim();
    });
    addEventListener('resize',posiciona);addEventListener('scroll',posiciona,true);addEventListener('keydown',tecla,true);
    pinta();
  }

  // Chamado pela página Vídeos depois do envio. primeira: a pessoa ainda não tinha nenhum vídeo.
  window.PerseuTour={primeiroVideo:function(id,capa,primeira){if(primeira&&!viu())setTimeout(function(){modal(id,capa)},650);},
    forca:function(id,capa){modal(id,capa)}};
})();
</script>`;
}

module.exports = { css, js };

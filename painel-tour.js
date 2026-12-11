// Primeiro vídeo: modal de boas-vindas em 4 telas e um tour curto pela página Vídeos.
// Aparece uma vez por conta neste navegador, logo depois que a pessoa envia o primeiro vídeo.
// Para ver de novo (testes): /painel/videos?boas-vindas

const css = `
.tr-fundo{position:fixed;inset:0;z-index:120;display:grid;place-items:center;padding:20px;background:rgba(15,23,42,.38);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:tr-fade .25s ease both}
.tr-modal{position:relative;width:min(500px,100%);padding:10px;border-radius:30px;background:#fff;color:#0F172A;box-shadow:0 40px 90px -30px rgba(15,23,42,.45),0 2px 6px rgba(15,23,42,.06);animation:tr-sobe .45s cubic-bezier(.22,.8,.24,1) both}
/* Arte: painel azul com formas suaves e ícones em fileira, o do meio maior */
.tr-arte{position:relative;height:250px;overflow:hidden;border-radius:22px;isolation:isolate;
  background:radial-gradient(60% 80% at 12% 18%,#9FD4FF 0%,rgba(159,212,255,0) 60%),radial-gradient(55% 70% at 92% 85%,#7CC8FF 0%,rgba(124,200,255,0) 60%),
  radial-gradient(70% 90% at 70% 10%,#3D8BFF 0%,rgba(61,139,255,0) 65%),linear-gradient(160deg,#2F7BFF 0%,#1D4ED8 55%,#1E40AF 100%)}
.tr-arte::before{content:"";position:absolute;inset:0;z-index:-1;background-image:radial-gradient(circle,rgba(255,255,255,.28) 1px,transparent 1.4px);background-size:8px 8px;
  -webkit-mask-image:radial-gradient(70% 70% at 50% 45%,transparent 30%,#000 100%);mask-image:radial-gradient(70% 70% at 50% 45%,transparent 30%,#000 100%)}
.tr-onda{position:absolute;z-index:-1;border-radius:50%;filter:blur(2px);opacity:.55}
.tr-onda.o1{width:340px;height:340px;left:-120px;bottom:-210px;background:radial-gradient(circle at 60% 30%,#BFE3FF,rgba(191,227,255,0) 70%)}
.tr-onda.o2{width:300px;height:300px;right:-110px;top:-170px;background:radial-gradient(circle at 40% 70%,#60A5FA,rgba(96,165,250,0) 70%)}
.tr-fila{position:absolute;left:50%;top:44%;display:flex;align-items:center;transform:translate(-50%,-50%)}
.tr-it{position:relative;display:grid;place-items:center;flex:none;overflow:hidden;border-radius:24%;background:rgba(255,255,255,.94);border:1px solid rgba(255,255,255,.8);
  box-shadow:0 14px 30px -12px rgba(15,35,90,.45),inset 0 1px 0 #fff;animation:tr-it .5s cubic-bezier(.22,.8,.24,1) both}
.tr-it.t0,.tr-it.t4{width:62px;height:62px;margin:0 -12px;z-index:1;opacity:.92}
.tr-it.t1,.tr-it.t3{width:86px;height:86px;margin:0 -10px;z-index:2}
.tr-it.t2{width:118px;height:118px;z-index:3;box-shadow:0 22px 44px -14px rgba(15,35,90,.55),inset 0 1px 0 #fff}
.tr-it.t0{animation-delay:.14s}.tr-it.t1{animation-delay:.08s}.tr-it.t2{animation-delay:0s}.tr-it.t3{animation-delay:.08s}.tr-it.t4{animation-delay:.14s}
.tr-it img{position:absolute;inset:7px;width:calc(100% - 14px);height:calc(100% - 14px);object-fit:cover;border-radius:20%}
.tr-it .tr-play{position:absolute;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.9);color:#0F172A;box-shadow:0 4px 10px rgba(0,0,0,.2)}
.tr-it .tr-play svg{width:13px;height:13px;margin-left:2px}
.tr-av{position:relative;display:grid;place-items:center;width:62%;height:62%;border-radius:50%;color:#fff;font-weight:700;font-size:15px;letter-spacing:-.01em}
.t2 .tr-av{font-size:26px}.t0 .tr-av,.t4 .tr-av{font-size:12px}
.tr-av i{position:absolute;right:-6%;bottom:-6%;display:grid;place-items:center;width:44%;height:44%;border-radius:50%;background:#0F0F10;border:2px solid #fff;color:#fff}
.tr-av i svg{width:62%;height:62%}
.tr-av.ok i{background:#16A34A}
.tr-ic{display:grid;place-items:center;width:58%;height:58%;border-radius:30%;color:#fff;background:linear-gradient(160deg,#4C9AFF,#1D4ED8);box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}
.tr-ic svg{width:52%;height:52%}
.tr-mini{position:absolute;inset:10%;border-radius:18%;overflow:hidden;background:linear-gradient(160deg,var(--a),var(--b))}
.tr-mini::after{content:"";position:absolute;left:50%;top:50%;width:0;height:0;margin:-6px 0 0 -3px;border-style:solid;border-width:6px 0 6px 10px;border-color:transparent transparent transparent rgba(255,255,255,.95)}
.tr-pilula{position:absolute;left:50%;top:calc(44% + 76px);padding:6px 12px;border-radius:999px;background:#111827;color:#fff;font-size:12.5px;font-weight:600;white-space:nowrap;transform:translateX(-50%);box-shadow:0 6px 14px -6px rgba(0,0,0,.5);animation:tr-pil .45s cubic-bezier(.22,.8,.24,1) .18s both}
.tr-x{position:absolute;top:20px;right:20px;z-index:4;display:grid;place-items:center;width:30px;height:30px;border:0;border-radius:50%;background:rgba(255,255,255,.22);color:#fff;cursor:pointer;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:background .15s}
.tr-x:hover{background:rgba(255,255,255,.34)}.tr-x svg{width:14px;height:14px}
/* Texto */
.tr-corpo{padding:22px 16px 0}
.tr-corpo h2{margin:0 0 8px;font-size:22px;font-weight:700;letter-spacing:-.02em;color:#0F172A}
.tr-corpo p{min-height:48px;margin:0;font-size:15px;line-height:1.6;color:#64748B}
.tr-txt{animation:tr-txt .35s ease both}
.tr-link{display:flex;align-items:center;gap:10px;width:100%;height:48px;margin:18px 0 20px;padding:0 14px;border:0;border-radius:12px;background:#F3F6FA;color:#1D6FE8;font:inherit;font-size:15px;font-weight:500;text-align:left;cursor:pointer;transition:background .15s}
.tr-link:hover{background:#EAF1FB}.tr-link svg{width:18px;height:18px;flex:none}.tr-link span{flex:1}.tr-link .tr-seta{width:16px;height:16px;color:#64748B}
.tr-pe{display:flex;align-items:center;gap:12px;margin:0 -10px -10px;padding:18px 26px 20px;border-top:1px solid #EEF1F4}
.tr-bt{height:46px;padding:0 20px;border-radius:12px;font:inherit;font-size:15.5px;font-weight:600;cursor:pointer;transition:background .15s,border-color .15s,transform .12s}
.tr-bt:active{transform:scale(.98)}
.tr-bt1{border:0;background:#2F80FF;color:#fff;box-shadow:0 6px 14px -6px rgba(47,128,255,.6)}.tr-bt1:hover{background:#1F6FF0}
.tr-bt2{border:1px solid #E2E5EA;background:#fff;color:#0F172A}.tr-bt2:hover{background:#F8FAFC;border-color:#D4D8DE}
.tr-pontos{display:flex;gap:6px;margin:0 auto}
.tr-pontos button{width:7px;height:7px;padding:0;border:0;border-radius:50%;background:#D7DCE3;cursor:pointer;transition:background .2s,width .25s}
.tr-pontos button[aria-current=true]{width:18px;border-radius:999px;background:#2F80FF}
/* Tour na tela: destaque e balão claro */
.tr-foco{position:fixed;z-index:110;border-radius:12px;pointer-events:none;box-shadow:0 0 0 2px #2F80FF,0 0 0 6px rgba(47,128,255,.18),0 0 0 9999px rgba(15,23,42,.42);transition:left .35s cubic-bezier(.22,.8,.24,1),top .35s cubic-bezier(.22,.8,.24,1),width .35s cubic-bezier(.22,.8,.24,1),height .35s cubic-bezier(.22,.8,.24,1)}
.tr-dica{position:fixed;z-index:121;width:310px;padding:16px 16px 14px;border-radius:18px;background:#fff;color:#0F172A;box-shadow:0 24px 60px -20px rgba(15,23,42,.45),0 0 0 1px rgba(15,23,42,.05);transition:left .35s cubic-bezier(.22,.8,.24,1),top .35s cubic-bezier(.22,.8,.24,1)}
.tr-dica small{display:block;margin-bottom:6px;color:#94A3B8;font-size:12px;font-weight:600}
.tr-dica b{display:block;margin-bottom:5px;font-size:15.5px;font-weight:700}
.tr-dica p{margin:0 0 14px;font-size:13.5px;line-height:1.55;color:#64748B}
.tr-dica .tr-bts{display:flex;align-items:center;justify-content:flex-end;gap:6px}
.tr-dica .tr-bt{height:36px;padding:0 14px;border-radius:10px;font-size:13.5px}
.tr-dica .tr-fim{margin-right:auto;border-color:transparent;color:#64748B}
@keyframes tr-fade{from{opacity:0}}
@keyframes tr-sobe{from{opacity:0;transform:translateY(16px) scale(.97)}}
@keyframes tr-it{from{opacity:0;transform:translateY(12px) scale(.86)}}
@keyframes tr-pil{from{opacity:0;transform:translate(-50%,6px)}}
@keyframes tr-txt{from{opacity:0;transform:translateY(4px)}}
@media (max-width:560px){.tr-arte{height:210px}.tr-fila{transform:translate(-50%,-50%) scale(.82)}.tr-pilula{top:calc(44% + 62px)}
  .tr-corpo{padding:18px 8px 0}.tr-corpo h2{font-size:20px}.tr-link{font-size:14px}.tr-link span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tr-pe{padding:16px 18px 18px}.tr-bt{padding:0 16px}.tr-dica{width:calc(100vw - 24px)}}
@media (prefers-reduced-motion:reduce){.tr-fundo,.tr-modal,.tr-it,.tr-pilula,.tr-txt{animation:none}.tr-foco,.tr-dica{transition:none}}`;

// ic: SVGs do painel (icl) usados na arte e nos botões. dono: e-mail da conta, para lembrar que já viu.
function js({ ic, dono }) {
  const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  return `<script>
(function(){
  var DONO=${J(String(dono || ''))},IC=${J(ic)},CHAVE='perseu:boas-vindas-video:v2:'+DONO;
  var PLAY='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.2 2.6v6.8L9.6 6z" fill="currentColor"/></svg>';
  var SETA='<svg class="tr-seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function viu(){try{return localStorage.getItem(CHAVE)==='1'}catch(e){return false}}
  function marca(){try{localStorage.setItem(CHAVE,'1')}catch(e){}}
  var antes=null;

  // Peças da arte
  var CORES=[['#F43F5E','#FB7185'],['#8B5CF6','#A78BFA'],['#F59E0B','#FBBF24'],['#10B981','#34D399'],['#0EA5E9','#38BDF8']];
  function conta(i,letra,ok){var c=CORES[i%5];return '<span class="tr-av'+(ok?' ok':'')+'" style="background:linear-gradient(160deg,'+c[1]+','+c[0]+')">'+letra+'<i>'+(ok?IC.check:IC.tiktok)+'</i></span>';}
  function mini(i){var c=CORES[i%5];return '<span class="tr-mini" style="--a:'+c[1]+';--b:'+c[0]+'"></span>';}
  function icone(n){return '<span class="tr-ic">'+IC[n]+'</span>';}
  function fila(itens){return '<div class="tr-fila">'+itens.map(function(h,i){return '<span class="tr-it t'+i+'">'+h+'</span>'}).join('')+'</div>';}

  function telas(capa){
    var video=capa?'<img src="'+esc(capa)+'" alt=""><span class="tr-play">'+PLAY+'</span>':'<span class="tr-mini" style="--a:#334155;--b:#0F172A"></span>';
    return [
      {fila:[conta(0,'M'),conta(1,'O'),video,conta(3,'D'),conta(4,'B')],pil:'Seu vídeo',
       t:'Seu vídeo chegou',d:'Ele já está na sua lista. Agora falta só dizer para quais contas do TikTok ele vai.'},
      {fila:[conta(1,'O'),conta(2,'D'),conta(0,'M'),conta(3,'B'),conta(4,'E')],pil:'@sua.marca',
       t:'Escolha até 5 contas',d:'Adicione o @ de cada conta do TikTok e marque as que vão receber este vídeo.'},
      {fila:[conta(1,'O',1),conta(2,'D',1),icone('enviar'),conta(3,'B',1),conta(4,'E',1)],pil:'Postando em 5 contas',
       t:'O Perseu posta em todas',d:'Salve, e o mesmo vídeo é publicado em todas as contas marcadas. Sem postar um por um.'},
      {fila:[mini(0),mini(1),icone('subir'),mini(3),mini(4)],pil:'Arraste para a tela',
       t:'Mande os próximos',d:'Cada vídeo mostra se ainda falta conta ou se está tudo certo. Para enviar mais, arraste o arquivo para a tela.'}
    ];
  }

  function modal(id,capa){
    antes=document.activeElement;marca();
    var T=telas(capa),n=0,f=document.createElement('div');f.className='tr-fundo';
    f.innerHTML='<div class="tr-modal" role="dialog" aria-modal="true" aria-labelledby="tr-tit">'+
      '<button type="button" class="tr-x" aria-label="Fechar">'+IC.fechar+'</button>'+
      '<div class="tr-arte" aria-hidden="true"><span class="tr-onda o1"></span><span class="tr-onda o2"></span><div class="tr-palco"></div></div>'+
      '<div class="tr-corpo"><div class="tr-txt"><h2 id="tr-tit"></h2><p></p></div>'+
      '<button type="button" class="tr-link" data-tour>'+IC.alvo+'<span>Me mostre na tela como funciona</span>'+SETA+'</button></div>'+
      '<div class="tr-pe"><button type="button" class="tr-bt tr-bt2" data-volta></button>'+
      '<div class="tr-pontos" role="tablist" aria-label="Telas">'+T.map(function(_,i){return '<button type="button" data-ir="'+i+'" aria-label="Tela '+(i+1)+' de '+T.length+'"></button>'}).join('')+'</div>'+
      '<button type="button" class="tr-bt tr-bt1" data-segue></button></div></div>';
    document.body.appendChild(f);
    var palco=f.querySelector('.tr-palco'),txt=f.querySelector('.tr-txt');
    function mostra(i){
      n=i;var t=T[n],ult=n===T.length-1;
      palco.innerHTML=fila(t.fila)+'<span class="tr-pilula">'+esc(t.pil)+'</span>';
      txt.querySelector('h2').textContent=t.t;txt.querySelector('p').textContent=t.d;
      txt.classList.remove('tr-txt');void txt.offsetWidth;txt.classList.add('tr-txt');
      f.querySelector('[data-volta]').textContent=n?'Voltar':'Agora não';
      f.querySelector('[data-segue]').textContent=ult?'Começar':'Continuar';
      f.querySelectorAll('[data-ir]').forEach(function(b,j){b.setAttribute('aria-current',j===n?'true':'false')});
    }
    function fecha(depois){f.remove();removeEventListener('keydown',tecla,true);if(depois)depois();else if(antes&&antes.focus)antes.focus();}
    function comeca(){fecha(function(){abrePainel(id);var s=document.querySelector('#vx-det-sec input');if(s)s.focus();});}
    function tecla(e){
      if(e.key==='Escape'){e.stopPropagation();fecha();}
      else if(e.key==='ArrowRight'){n<T.length-1?mostra(n+1):0;}
      else if(e.key==='ArrowLeft'){n?mostra(n-1):0;}
    }
    addEventListener('keydown',tecla,true);
    f.addEventListener('click',function(e){var b;
      if(e.target.closest('[data-tour]'))return fecha(function(){tour(id)});
      if(e.target.closest('[data-segue]'))return n<T.length-1?mostra(n+1):comeca();
      if(e.target.closest('[data-volta]'))return n?mostra(n-1):fecha();
      if((b=e.target.closest('[data-ir]')))return mostra(+b.dataset.ir);
      if(e.target===f||e.target.closest('.tr-x'))fecha();
    });
    mostra(0);f.querySelector('[data-segue]').focus();
  }

  function abrePainel(id){if(document.querySelector('#vx-det-sec'))return;var b=document.querySelector('[data-contas="'+id+'"]');if(b)b.click();}

  // Tour na tela: destaca cada parte da página com um balão.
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
    function alvo(){var p=ps[i];if(p.abre)abrePainel(id);return document.querySelector(p.alvo);}
    function posiciona(){
      var el=alvo();if(!el){return pula();}
      var r=el.getBoundingClientRect(),m=6;
      foco.style.left=(r.left-m)+'px';foco.style.top=(r.top-m)+'px';foco.style.width=(r.width+m*2)+'px';foco.style.height=(r.height+m*2)+'px';
      var w=dica.offsetWidth,h=dica.offsetHeight,W=innerWidth,H=innerHeight,x,y;
      if(r.left>W*.55&&r.left-w-16>8){x=r.left-w-16;y=r.top;}            // painel da direita: balão à esquerda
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
      abrePainel(id);var s=document.querySelector('#vx-det-sec input');if(s)s.focus();}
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

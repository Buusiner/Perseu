// Primeiro vídeo: modal de boas-vindas em 4 telas e um tour curto pela página Vídeos.
// Aparece logo depois que a pessoa envia um vídeo com a lista vazia (por enquanto, toda vez; ver SEMPRE).
// Para ver de novo (testes): /painel/videos?boas-vindas

const css = `
.tr-fundo{position:fixed;inset:0;z-index:120;display:grid;place-items:center;padding:20px;background:rgba(15,23,42,.36);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);animation:tr-fade .25s ease both}
.tr-modal{position:relative;width:min(560px,100%);padding:8px;border-radius:24px;background:#fff;color:#0F172A;box-shadow:0 36px 80px -28px rgba(15,23,42,.42),0 2px 6px rgba(15,23,42,.06);animation:tr-sobe .4s cubic-bezier(.22,.8,.24,1) both}
.tr-x{position:absolute;top:16px;right:16px;z-index:4;display:grid;place-items:center;width:28px;height:28px;border:0;border-radius:50%;background:rgba(255,255,255,.92);color:#475569;cursor:pointer;box-shadow:0 1px 3px rgba(15,23,42,.12);transition:background .15s,color .15s}
.tr-x:hover{background:#fff;color:#0F172A}.tr-x svg{width:13px;height:13px}
/* Arte: mini telas do Perseu sobre fundo azul bem claro */
.tr-arte{position:relative;height:236px;overflow:hidden;border-radius:17px;background:#2F7BE0 url(/landing/ceu-pontos-1920.png) 50% 45%/cover no-repeat;background:#2F7BE0 image-set(url(/landing/ceu-pontos-1920.webp) type("image/webp"),url(/landing/ceu-pontos-1920.png) type("image/png")) 50% 45%/cover no-repeat}
/* Véu azul leve no meio, para as mini telas brancas se destacarem das nuvens */
.tr-arte::before{content:"";position:absolute;inset:0;background:radial-gradient(70% 75% at 50% 50%,rgba(29,78,216,.28),rgba(29,78,216,0) 75%)}
.tr-cena{position:absolute;left:calc(50% - 12px);top:50%;width:300px;height:160px;transform:translate(-50%,-50%) scale(1.15)}
/* 1 vídeo ligado a 5 contas */
.tr-vid{position:absolute;left:0;top:14px;width:80px;height:132px;overflow:hidden;border-radius:13px;background:linear-gradient(160deg,#334155,#0F172A);border:3px solid #fff;box-shadow:0 12px 26px -10px rgba(15,35,90,.4);animation:tr-pop .45s cubic-bezier(.22,.8,.24,1) both}
.tr-vid img{width:100%;height:100%;object-fit:cover;display:block}
.tr-vid i{position:absolute;left:50%;top:50%;display:grid;place-items:center;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(255,255,255,.92);color:#0F172A}
.tr-vid i svg{width:10px;height:10px;margin-left:2px}
.tr-fios{position:absolute;left:0;top:0;width:300px;height:160px;overflow:visible}
.tr-fios path{fill:none;stroke:rgba(255,255,255,.75);stroke-width:1.5;stroke-dasharray:3 4}
.tr-fios.ok path{stroke:#fff;stroke-width:1.8;stroke-dasharray:140;stroke-dashoffset:140;animation:tr-fio .6s ease forwards}
.tr-fios.ok path:nth-child(2){animation-delay:.06s}.tr-fios.ok path:nth-child(3){animation-delay:.12s}.tr-fios.ok path:nth-child(4){animation-delay:.18s}.tr-fios.ok path:nth-child(5){animation-delay:.24s}
.tr-slot{position:absolute;left:158px;display:flex;align-items:center;gap:7px;width:140px;height:24px;padding:0 8px 0 4px;box-sizing:border-box;border-radius:999px;font-size:11.5px;font-weight:600;white-space:nowrap;animation:tr-pop .4s cubic-bezier(.22,.8,.24,1) both}
.tr-slot.vazio{border:1.5px dashed rgba(255,255,255,.8);background:rgba(255,255,255,.16);color:#fff;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.tr-slot.vazio em{display:grid;place-items:center;width:16px;height:16px;border-radius:50%;background:rgba(255,255,255,.3);color:#fff;font-style:normal;font-size:12px;line-height:1}
.tr-slot.ok{background:#fff;color:#0F172A;box-shadow:0 6px 14px -6px rgba(10,30,80,.45)}
.tr-slot .tr-av{display:grid;place-items:center;flex:none;width:16px;height:16px;border-radius:50%;color:#fff;font-size:9px;font-weight:700}
.tr-slot .tr-ok{display:grid;place-items:center;width:15px;height:15px;margin-left:auto;border-radius:50%;background:#16A34A;color:#fff;animation:tr-pop .35s cubic-bezier(.22,.8,.24,1) .45s both}
.tr-slot .tr-ok svg{width:10px;height:10px}
.s0{top:6px}.s1{top:37px;animation-delay:.05s}.s2{top:68px;animation-delay:.1s}.s3{top:99px;animation-delay:.15s}.s4{top:130px;animation-delay:.2s}
/* Escolher as contas: o formulário de verdade, em miniatura */
.tr-cartao{position:absolute;left:50%;top:50%;width:288px;padding:12px;box-sizing:border-box;border-radius:14px;background:#fff;box-shadow:0 18px 36px -14px rgba(10,30,80,.5);transform:translate(-50%,-50%) scale(1.12);animation:tr-pop .45s cubic-bezier(.22,.8,.24,1) both}
.tr-cartao>b{display:block;margin-bottom:8px;font-size:12px;font-weight:700}
.tr-campos{display:flex;align-items:center;gap:6px}
.tr-sel,.tr-inp{display:flex;align-items:center;height:28px;padding:0 8px;box-sizing:border-box;border:1px solid #E2E8F0;border-radius:8px;font-size:11.5px;color:#0F172A}
.tr-sel{gap:4px;width:68px;justify-content:space-between}.tr-sel svg{width:10px;height:10px;color:#94A3B8}
.tr-inp{flex:1;min-width:0;border-color:#2F80FF;box-shadow:0 0 0 3px rgba(47,128,255,.14)}
.tr-inp span{display:inline-block;overflow:hidden;white-space:nowrap;width:0;animation:tr-digita 1.1s steps(10) .35s forwards}
.tr-inp i{width:1.5px;height:14px;margin-left:1px;background:#2F80FF;animation:tr-pisca 1s steps(1) infinite}
.tr-add{position:relative;height:28px;padding:0 10px;border-radius:8px;background:#2F80FF;color:#fff;font-size:11.5px;font-weight:600;line-height:28px}
.tr-add::after{content:"";position:absolute;inset:-4px;border-radius:11px;border:2px solid rgba(47,128,255,.35);opacity:0;animation:tr-anel 1.6s ease 1.5s infinite}
.tr-marcadas{display:flex;flex-direction:column;gap:6px;margin-top:10px}
.tr-marcada{display:flex;align-items:center;gap:7px;font-size:11.5px;font-weight:600;animation:tr-pop .35s cubic-bezier(.22,.8,.24,1) both}
.tr-marcada:nth-child(2){animation-delay:.08s}.tr-marcada:nth-child(3){animation-delay:1.6s}
.tr-marcada .tr-cx{display:grid;place-items:center;width:15px;height:15px;border-radius:4px;background:#2F80FF;color:#fff}.tr-marcada .tr-cx svg{width:10px;height:10px}
.tr-marcada .tr-av{display:grid;place-items:center;width:16px;height:16px;border-radius:50%;color:#fff;font-size:9px;font-weight:700}
.tr-marcada small{margin-left:auto;color:#94A3B8;font-weight:500;font-size:10.5px}
/* Acompanhar: a lista com os status */
.tr-linha{display:flex;align-items:center;gap:8px;height:30px;animation:tr-pop .35s cubic-bezier(.22,.8,.24,1) both}
.tr-linha+.tr-linha{border-top:1px solid #F1F5F9}
.tr-linha:nth-child(2){animation-delay:.06s}.tr-linha:nth-child(3){animation-delay:.12s}
.tr-linha .tr-th{flex:none;width:16px;height:22px;border-radius:4px}
.tr-linha .tr-barra{flex:1;height:6px;border-radius:3px;background:#E8EEF5}
.tr-st{display:flex;align-items:center;gap:4px;height:18px;padding:0 7px;border-radius:999px;font-size:10px;font-weight:600;white-space:nowrap}
.tr-st::before{content:"";width:5px;height:5px;border-radius:50%;background:currentColor}
.tr-st.v{background:#ECFDF3;color:#15803D}.tr-st.a{background:#EFF6FF;color:#1D6FE8}.tr-st.r{background:#FEF2F2;color:#DC2626}
.tr-solta{display:flex;align-items:center;justify-content:center;gap:6px;height:30px;margin-top:8px;border:1.5px dashed #B6C8E6;border-radius:9px;background:#F6F9FF;color:#1D6FE8;font-size:11px;font-weight:600;animation:tr-pop .35s cubic-bezier(.22,.8,.24,1) .2s both}
.tr-solta svg{width:13px;height:13px}
/* Texto */
.tr-corpo{padding:20px 14px 0}
.tr-corpo h2{margin:0 0 8px;font-size:21px;font-weight:700;letter-spacing:-.02em;color:#0F172A}
.tr-corpo p{min-height:50px;margin:0;font-size:15.5px;line-height:1.6;color:#475569;text-wrap:pretty}
.tr-txt{animation:tr-txt .3s ease both}
.tr-link{display:flex;align-items:center;gap:9px;width:100%;height:42px;margin:18px 0 16px;padding:0 12px;border:0;border-radius:11px;background:#F3F6FA;color:#1D6FE8;font:inherit;font-size:14px;font-weight:500;text-align:left;cursor:pointer;transition:background .15s}
.tr-link:hover{background:#EAF1FB}.tr-link svg{width:16px;height:16px;flex:none}.tr-link span{flex:1}.tr-link .tr-seta{width:15px;height:15px;color:#64748B}
.tr-pe{display:flex;align-items:center;gap:10px;margin:0 -8px -8px;padding:14px 20px 16px;border-top:1px solid #EEF1F4}
.tr-bt{height:44px;padding:0 18px;border-radius:12px;font:inherit;font-size:15px;font-weight:600;cursor:pointer;transition:background .15s,border-color .15s,transform .12s}
.tr-bt:active{transform:scale(.98)}
.tr-bt1{min-width:150px;border:0;background:#2F80FF;color:#fff}.tr-bt1:hover{background:#1F6FF0}
.tr-bt2{border:1px solid #E2E5EA;background:#fff;color:#0F172A}.tr-bt2:hover{background:#F8FAFC;border-color:#D4D8DE}
.tr-pontos{display:flex;gap:5px;margin:0 auto}
.tr-pontos button{width:6px;height:6px;padding:0;border:0;border-radius:50%;background:#D7DCE3;cursor:pointer;transition:background .2s,width .25s}
.tr-pontos button[aria-current=true]{width:16px;border-radius:999px;background:#2F80FF}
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
@keyframes tr-pop{from{opacity:0;transform:translateY(6px) scale(.94)}}
@keyframes tr-fio{to{stroke-dashoffset:0}}
@keyframes tr-digita{to{width:10ch}}
@keyframes tr-pisca{50%{opacity:0}}
@keyframes tr-anel{0%{opacity:.9;transform:scale(.9)}100%{opacity:0;transform:scale(1.15)}}
@keyframes tr-txt{from{opacity:0;transform:translateY(4px)}}
@media (max-width:560px){.tr-corpo p{font-size:14.5px;min-height:0}.tr-arte{height:176px}.tr-cena{left:calc(50% - 22px);transform:translate(-50%,-50%) scale(.86)}.tr-cartao{transform:translate(-50%,-50%) scale(.92)}
  .tr-corpo{padding:14px 8px 0}.tr-corpo h2{font-size:18px}.tr-link span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tr-pe{padding:14px 16px 16px}.tr-bt1{min-width:0;flex:1}.tr-pontos{margin:0 4px}.tr-dica{width:calc(100vw - 24px)}}
@media (prefers-reduced-motion:reduce){.tr-fundo,.tr-modal,.tr-txt,.tr-vid,.tr-slot,.tr-slot .tr-ok,.tr-cartao,.tr-marcada,.tr-linha,.tr-solta,.tr-add::after{animation:none}.tr-inp span{animation:none;width:10ch}.tr-fios.ok path{animation:none;stroke-dashoffset:0}.tr-foco,.tr-dica{transition:none}}`;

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

  // Artes: mini telas do Perseu que mostram o que acontece em cada passo.
  var CORES=['#F43F5E','#8B5CF6','#F59E0B','#10B981','#0EA5E9'],CONTAS=['@sua.marca','@marca.oficial','@marca.dicas','@marca.br','@marca.extra'];
  var BAIXO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  function av(i){return '<span class="tr-av" style="background:'+CORES[i]+'">'+CONTAS[i].charAt(1).toUpperCase()+'</span>';}
  function videoEContas(capa,ok){
    var fios='',slots='';
    for(var i=0;i<5;i++){var y=18+31*i;fios+='<path d="M86 80 C122 80 122 '+y+' 158 '+y+'"/>';
      slots+=ok?'<span class="tr-slot ok s'+i+'">'+av(i)+CONTAS[i]+'<span class="tr-ok">'+IC.check+'</span></span>'
               :'<span class="tr-slot vazio s'+i+'"><em>+</em>conta '+(i+1)+'</span>';}
    return '<div class="tr-cena"><svg class="tr-fios'+(ok?' ok':'')+'" viewBox="0 0 300 160">'+fios+'</svg>'+slots+
      '<span class="tr-vid">'+(capa?'<img src="'+esc(capa)+'" alt="">':'')+'<i>'+PLAY+'</i></span></div>';}
  function formulario(){
    return '<div class="tr-cartao"><b>Para quais contas?</b><div class="tr-campos"><span class="tr-sel">TikTok'+BAIXO+'</span>'+
      '<span class="tr-inp"><span>@sua.marca</span><i></i></span><span class="tr-add">Adicionar</span></div>'+
      '<div class="tr-marcadas"><span class="tr-marcada"><span class="tr-cx">'+IC.check+'</span>'+av(1)+CONTAS[1]+'<small>TikTok</small></span>'+
      '<span class="tr-marcada"><span class="tr-cx">'+IC.check+'</span>'+av(2)+CONTAS[2]+'<small>TikTok</small></span>'+
      '<span class="tr-marcada"><span class="tr-cx">'+IC.check+'</span>'+av(0)+CONTAS[0]+'<small>TikTok</small></span></div></div>';}
  function lista(){
    function l(c,w,st,t){return '<div class="tr-linha"><span class="tr-th" style="background:linear-gradient(160deg,'+c+','+c+'aa)"></span><span class="tr-barra" style="max-width:'+w+'px"></span><span class="tr-st '+st+'">'+t+'</span></div>';}
    return '<div class="tr-cartao">'+l('#8B5CF6',120,'v','Publicado')+l('#F59E0B',96,'a','Postando')+l('#0EA5E9',110,'r','Falta conta')+
      '<div class="tr-solta">'+IC.subir+'Arraste o próximo vídeo</div></div>';}

  function telas(capa){
    return [
      {arte:videoEContas(capa,false),t:'Seu vídeo chegou',d:'Ele já está na sua lista e pronto para ir ao ar. Agora é só escolher em quais contas do TikTok ele vai ser publicado.'},
      {arte:formulario(),t:'Escolha até 5 contas',d:'Digite o @ de cada conta do TikTok e clique em Adicionar. Depois marque as que devem receber este vídeo, até 5 de uma vez.'},
      {arte:videoEContas(capa,true),t:'O Perseu posta em todas',d:'Ao salvar, o Perseu publica o mesmo vídeo em todas as contas marcadas, sem você precisar entrar em cada perfil para postar.'},
      {arte:lista(),t:'Acompanhe e mande mais',d:'O status mostra se falta escolher contas, se o vídeo está postando ou se já foi publicado. Para mandar outro, arraste para a tela.'}
    ];
  }

  function modal(id,capa){
    antes=document.activeElement;marca();
    var T=telas(capa),n=0,f=document.createElement('div');f.className='tr-fundo';
    f.innerHTML='<div class="tr-modal" role="dialog" aria-modal="true" aria-labelledby="tr-tit">'+
      '<button type="button" class="tr-x" aria-label="Fechar">'+IC.fechar+'</button>'+
      '<div class="tr-arte tr-palco" aria-hidden="true"></div>'+
      '<div class="tr-corpo"><div class="tr-txt"><h2 id="tr-tit"></h2><p></p></div>'+
      '<button type="button" class="tr-link" data-tour>'+IC.alvo+'<span>Me mostre na tela como funciona</span>'+SETA+'</button></div>'+
      '<div class="tr-pe"><button type="button" class="tr-bt tr-bt2" data-volta></button>'+
      '<div class="tr-pontos" role="tablist" aria-label="Telas">'+T.map(function(_,i){return '<button type="button" data-ir="'+i+'" aria-label="Tela '+(i+1)+' de '+T.length+'"></button>'}).join('')+'</div>'+
      '<button type="button" class="tr-bt tr-bt1" data-segue></button></div></div>';
    document.body.appendChild(f);
    var palco=f.querySelector('.tr-palco'),txt=f.querySelector('.tr-txt');
    function mostra(i){
      n=i;var t=T[n],ult=n===T.length-1;
      palco.innerHTML=t.arte;
      txt.querySelector('h2').textContent=t.t;txt.querySelector('p').textContent=t.d;
      txt.classList.remove('tr-txt');void txt.offsetWidth;txt.classList.add('tr-txt');
      f.querySelector('[data-volta]').textContent=n?'Voltar':'Agora não';
      f.querySelector('[data-segue]').textContent=ult?'Começar':'Continuar';
      f.querySelectorAll('[data-ir]').forEach(function(b,j){b.setAttribute('aria-current',j===n?'true':'false')});
    }
    function fecha(depois){f.remove();removeEventListener('keydown',tecla,true);if(depois)depois();else if(antes&&antes.focus)antes.focus();}
    function comeca(){fecha(function(){abrePainel(id);var s=document.querySelector('#vx-cria-bt')||document.querySelector('#vx-det-sec input');if(s)s.focus();});}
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

  function abrePainel(id){if(document.querySelector('#vx-passo-ag'))return;var b=document.querySelector('[data-contas="'+id+'"]');if(b)b.click();}

  // Tour na tela: destaca cada parte da página com um balão.
  function passos(id){
    var linha='.vx-linha[data-abre="'+id+'"]';
    return [
      {alvo:linha,t:'Seu vídeo',d:'Todo vídeo que você envia entra nesta lista, separado por dia. Clique nele para abrir.'},
      {alvo:linha+' .vx-st',t:'O status',d:'Ele mostra o que ainda falta neste vídeo, o agente ou as contas. Quando estiver tudo certo, o status muda aqui.'},
      {alvo:'#vx-passo-ag',abre:1,t:'Seu agente',d:'Primeiro clique em Criar agente e dê um nome a ele. É ele quem cuida da postagem deste vídeo. Depois você escolhe as contas.'},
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
      abrePainel(id);var s=document.querySelector('#vx-cria-bt')||document.querySelector('#vx-det-sec input');if(s)s.focus();}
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
  // Por enquanto (fase de testes): aparece sempre que a lista estava vazia, mesmo para quem já viu.
  // Para voltar a mostrar só uma vez por conta, troque SEMPRE para false.
  var SEMPRE=true;
  window.PerseuTour={primeiroVideo:function(id,capa,primeira){if(primeira&&(SEMPRE||!viu()))setTimeout(function(){modal(id,capa)},650);},
    forca:function(id,capa){modal(id,capa)}};
})();
</script>`;
}

module.exports = { css, js };

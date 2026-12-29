// Avisos dos posts em todas as páginas do painel: confere os vídeos agendados e avisa quando um deles é publicado,
// dá erro ou passa da hora sem sair. Também entrega window.perseuPosts, que a página Conteúdos postados usa.
// Os vídeos ficam no IndexedDB 'perseu-videos' (ver o Calendário, em painel.js), com a cópia da conta. Quem publica grava:
//   v.publicando = 0 a 100 enquanto envia; v.publicado = hora em ms; v.publicadoEm = [{rede,user,url,erro}];
//   v.erro = motivo, quando nenhuma conta recebeu o post, e v.erroEm = hora em ms.
// No TikTok, quem publica no horário é o job de publicacao.js, para os vídeos com as escolhas em v.publicar.
// shortcut: só confere com o painel aberto em alguma aba. Aviso com tudo fechado pede um servidor que mande push.
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const css = `
.nav-novos{display:grid;place-items:center;min-width:18px;height:18px;margin-left:auto;padding:0 5px;border-radius:var(--r-chip);background:var(--azul);font-size:11px;font-style:normal;font-weight:600;line-height:1;color:var(--bg)}
.av{position:fixed;right:20px;bottom:20px;z-index:96;display:grid;gap:8px;width:min(350px,calc(100vw - 40px))}
.av-card{display:grid;grid-template-columns:8px minmax(0,1fr) 28px;gap:2px 12px;padding:14px 10px 14px 16px;border-radius:var(--r-modal);background:var(--bg-elev-2);box-shadow:0 16px 40px rgba(0,0,0,.4);color:var(--text);animation:av-entra .3s var(--ease-entrada)}
.av-card::before{content:"";width:8px;height:8px;margin-top:6px;border-radius:50%;background:var(--c)}
.av-card b{font-size:14px;font-weight:500;line-height:20px;color:var(--text-forte)}
.av-card p{grid-column:2;margin:0;font-size:13px;line-height:18px;overflow-wrap:anywhere}
.av-card a{grid-column:2;justify-self:start;margin-top:6px;border-radius:4px;font-size:13px;font-weight:500;line-height:18px;color:var(--azul-ceu)}.av-card a:hover{text-decoration:underline;text-underline-offset:.2em}
.av-card button{grid-area:1/3;display:grid;place-items:center;width:28px;height:28px;margin-top:-4px;border-radius:var(--r-botao);color:var(--text-3)}.av-card button:hover{background:var(--bg-elev);color:var(--text-forte)}
.av-card button svg{width:14px;height:14px}
.av-card :is(a,button):focus-visible{outline:0;box-shadow:var(--anel-foco)}
@keyframes av-entra{from{opacity:0;transform:translateY(10px)}}
@media (prefers-reduced-motion:reduce){.av-card{animation:none}}`;

// ajustes = { painel, navegador, publicado, erro, perdido }: o que a pessoa ligou em Configurações (ajustes.js)
const script = (email, link, ajustes) => `
(function(){
  var DONO=${J(String(email || ''))},K='perseu:avisos:'+DONO,LINK=${J(link)},ESPERA=5*6e4,ESPERA_JOB=45*6e4,KA=K+':ajustes',AJ=${J(ajustes)};
  var AVISA={publicado:['Vídeo publicado','var(--verde)'],parcial:['Publicado só em parte das contas','#E39A7C'],erro:['O vídeo não foi publicado','#E39A7C'],perdido:['O vídeo não saiu no horário','#E39A7C']};
  function guardado(){try{var g=JSON.parse(localStorage.getItem(K));return g&&g.v?g:null}catch(e){return null}}
  function grava(g){try{localStorage.setItem(K,JSON.stringify(g))}catch(e){}}

  function estado(v){var c=(v.publicadoEm||[]).filter(function(x){return x&&x.erro}).length;
    if(v.publicado)return !c?'publicado':c<v.publicadoEm.length?'parcial':'erro';
    if(v.erro)return 'erro';
    if(typeof v.publicando==='number')return 'publicando';
    if(!v.agendado)return 'sem-data';
    // O job roda a cada 15 minutos e pode começar até 15 depois: o vídeo com as escolhas do TikTok espera mais
    var passou=Date.now()-v.agendado;return passou<0?'agendado':passou<(v.publicar?ESPERA_JOB:ESPERA)?'espera':'perdido';}
  function motivo(v){var c=(v.publicadoEm||[]).filter(function(x){return x&&x.erro})[0];
    return v.erro||(c&&c.erro)||(estado(v)!=='perdido'?'':v.publicar?'O horário passou e o Perseu não conseguiu enviar ao TikTok. Publique pela página Vídeos.':'O horário passou e nada foi enviado, porque faltou escolher a conta e quem pode ver o vídeo. Agende de novo ou publique pela página Vídeos.');}
  function nome(v){return v.titulo||String(v.nome||'').replace(/\\.[^.]+$/,'').trim()||'Vídeo sem nome';}
  function le(){return new Promise(function(ok){if(!window.indexedDB)return ok([]);var r=indexedDB.open('perseu-videos',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('videos',{keyPath:'id'});};r.onerror=function(){ok([]);};
    r.onsuccess=function(){var d=r.result,q=d.transaction('videos').objectStore('videos').getAll();
      q.onsuccess=function(){d.close();ok(q.result.filter(function(v){return v&&v.dono===DONO}));};q.onerror=function(){d.close();ok([]);};};});}

  function quer(tipo){return AJ[tipo==='parcial'?'erro':tipo]}
  var pilha;
  // o = { titulo, cor, texto, link, rotulo, id }: cartão na tela ou, com o Perseu em outra aba, aviso do navegador
  function aviso(o){
    if(document.visibilityState!=='visible'){
      if(AJ.navegador&&'Notification' in window&&Notification.permission==='granted')try{var n=new Notification(o.titulo,{body:o.texto,icon:'/icon.svg',tag:'perseu-'+o.id});n.onclick=function(){focus();location.href=o.link;};}catch(e){}
      return;}
    if(!AJ.painel)return;
    if(!pilha){pilha=document.createElement('div');pilha.className='av';pilha.setAttribute('role','status');document.body.appendChild(pilha);}
    var c=document.createElement('div'),b=document.createElement('b'),x=document.createElement('button'),p=document.createElement('p'),a=document.createElement('a');
    c.className='av-card';c.style.setProperty('--c',o.cor);b.textContent=o.titulo;p.textContent=o.texto;a.href=o.link;a.textContent=o.rotulo;
    x.type='button';x.setAttribute('aria-label','Fechar o aviso');x.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    x.onclick=function(){c.remove();};(location.pathname===o.link?[b,x,p]:[b,x,p,a]).forEach(function(e){c.appendChild(e)});pilha.appendChild(c);
    while(pilha.children.length>3)pilha.firstChild.remove();
    setTimeout(function(){c.remove();},12000);}
  function mostra(tipo,v){aviso({titulo:AVISA[tipo][0],cor:AVISA[tipo][1],texto:nome(v)+(tipo==='publicado'?'':'. '+motivo(v)),link:LINK,rotulo:'Ver em Conteúdos postados',id:v.id+tipo});}

  function selo(){var a=document.querySelector('.lado a.nav[href="'+LINK+'"]');if(!a)return;var g=guardado(),n=g&&g.novos||0,s=a.querySelector('.nav-novos');
    if(location.pathname===LINK&&n){g.novos=n=0;grava(g);}
    if(!n){if(s)s.remove();return;}
    if(!s){s=document.createElement('i');s.className='nav-novos';a.appendChild(s);}
    s.textContent=n>9?'9+':n;s.setAttribute('aria-label',n+(n===1?' aviso novo':' avisos novos'));}

  // Compara com o que já foi visto. Na primeira vez só anota, para não avisar de coisa antiga.
  function confere(){return le().then(function(l){var g=guardado(),antes=g&&g.v,agora={},avisos=[],mudou=false;
    l.forEach(function(v){var e=estado(v);if(!AVISA[e])return;agora[v.id]=e;if(antes&&antes[v.id]!==e){mudou=true;if(quer(e))avisos.push([e,v]);}});
    if(!antes||mudou||Object.keys(antes).length!==Object.keys(agora).length)grava({v:agora,novos:(g&&g.novos||0)+avisos.length});
    avisos.slice(-3).forEach(function(a){mostra(a[0],a[1])});selo();
    dispatchEvent(new CustomEvent('perseu:posts',{detail:l}));});}

  window.perseuAviso=aviso;
  window.perseuPosts={estado:estado,motivo:motivo,nome:nome,confere:confere,ajustes:function(){return AJ}};
  selo();confere();setInterval(confere,20000);
  addEventListener('perseu:passos',confere);
  // Mudou em Configurações: vale já nesta aba e, pelo storage, nas outras abertas
  addEventListener('perseu:avisos',function(e){AJ=e.detail;try{localStorage.setItem(KA,JSON.stringify(AJ))}catch(x){}});
  addEventListener('storage',function(e){if(e.key===K)selo();if(e.key===KA&&e.newValue)try{AJ=JSON.parse(e.newValue)}catch(x){}});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')confere();});
})();`;

module.exports = { css, script };

// O que roda no navegador na janela de Configurações (o HTML e o CSS ficam em painel-config.js).
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

module.exports = ({ base, aberta, links, email, perfil, marca, avisos, suporte }) => `
(function(){
  var API=${J(base === '/painel' ? '/api/onboarding' : '/api/onboarding-previa')},LINK=${J(links.config)},EMAIL=${J(email || '')},ANTIGO='perseu:nome:'+EMAIL;
  var d=document.getElementById('config'),$=function(s){return d.querySelector(s)},corpo=$('.cj-corpo');

  // Uma gravação por vez: cada uma lê e regrava o cadastro inteiro no servidor, e duas juntas perderiam uma
  var fila=Promise.resolve();
  function grava(b){var p=fila.then(function(){return fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)})}).then(function(r){if(!r.ok)throw 0;});
    fila=p.catch(function(){});return p;}
  function recado(el,t,erro){el.textContent=t;el.classList.toggle('erro',!!erro);}

  /* ---------- Abrir, fechar e trocar de seção ---------- */
  function secao(id){d.querySelectorAll('.cj-menu button').forEach(function(b){if(b.dataset.secao===id){b.setAttribute('aria-current','page');b.scrollIntoView({block:'nearest',inline:'nearest'});}else b.removeAttribute('aria-current');});
    d.querySelectorAll('.cj-corpo>section').forEach(function(s){s.hidden=s.id!=='cj-'+id});corpo.scrollTop=0;
    if(id==='uso'||id==='plano')atualiza();if(id==='notificacoes')pintaAvisos();}
  // Os dados já vêm na página: o esqueleto é só a entrada, e não aparece para quem veio editar o nome ou pediu menos movimento
  var espera=0,calmo=matchMedia('(prefers-reduced-motion:reduce)');
  function esqueleto(sim){clearTimeout(espera);d.classList.toggle('carregando',sim);corpo.setAttribute('aria-busy',String(sim));if(sim)espera=setTimeout(function(){esqueleto(false);},900);}
  function abre(hash){var m=document.getElementById('ws-menu');if(m)m.open=false;
    secao('perfil');if(!d.open){esqueleto(!hash&&!calmo.matches);d.showModal();}
    if(hash==='#cfg-nome')pf.edita('nome');else $('.cj-menu [aria-current]').focus();}
  d.addEventListener('click',function(e){
    if(e.target===d||e.target.closest('.cj-fecha'))return d.close();
    var b=e.target.closest('[data-secao]');if(b){esqueleto(false);secao(b.dataset.secao);}});
  document.addEventListener('click',function(e){
    if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||window!==top)return;
    var a=e.target.closest&&e.target.closest('a[href]');
    if(!a||a.origin!==location.origin||a.pathname!==LINK)return;
    e.preventDefault();abre(a.hash);});

  // Uso e Plano: a página pode estar aberta há horas, então os números vêm de novo do servidor. Se falhar, ficam os da página.
  function atualiza(){fetch(LINK,{headers:{accept:'text/html'}}).then(function(r){if(!r.ok)throw 0;return r.text();}).then(function(t){
    var n=new DOMParser().parseFromString(t,'text/html');
    ['cj-uso','cj-plano'].forEach(function(id){var de=n.getElementById(id),para=document.getElementById(id);
      if(de&&de.innerHTML!==para.innerHTML&&!para.contains(document.activeElement))para.replaceChildren.apply(para,Array.from(de.childNodes));});}).catch(function(){});}

  /* ---------- Perfil e Meu projeto: editar, conferir e salvar ---------- */
  // o = { salvo, imagem: campo da imagem, desenha(arquivo) → data URL, campos: { campo: ajuste do texto }, confere(atual, erra), envio(campo, valor), pinta(atual), depois(salvo, antes), enviar(corpo) }
  function formulario(raiz,o){
    var salvo=o.salvo,atual=Object.assign({},salvo),enviando=false,q=function(s){return raiz.querySelector(s)},salvar=q('.cj-salva button'),aviso=q('.cj-salva p'),linhas=raiz.querySelectorAll('[data-campo]');
    function igual(k){return JSON.stringify(atual[k])===JSON.stringify(salvo[k]);}
    function diz(t,erro){recado(aviso,t,erro);}
    function iniciais(n){var p=(n||EMAIL||'?').trim().split(/\\s+/);return (p[0].charAt(0)+(p.length>1?p[p.length-1].charAt(0):'')).toUpperCase();}
    function pintaImagem(){var f=q('.cj-foto'),v=atual[o.imagem],i;
      if(!v)f.textContent=iniciais(atual.nome);
      else if(!f.firstElementChild||f.firstElementChild.getAttribute('src')!==v){i=new Image();i.alt='';i.referrerPolicy='no-referrer';i.src=v;f.replaceChildren(i);}
      q('[data-remove]').disabled=!v;}
    function mudou(){pintaImagem();if(o.pinta)o.pinta(atual);salvar.disabled=enviando||Object.keys(salvo).every(igual);}
    function campo(l){return {v:l.querySelector('span'),i:l.querySelector('input'),b:l.querySelector('button')};}
    function linha(k){return q('[data-campo='+k+']');}
    function edita(k){var l=linha(k);l.classList.add('editando');var i=campo(l).i;i.focus();i.select();}
    function mostra(l){var c=campo(l),k=l.dataset.campo;l.classList.remove('editando');c.i.value=atual[k];c.i.removeAttribute('aria-invalid');c.v.textContent=atual[k]||c.v.dataset.vazio;}
    function erra(k,t){edita(k);campo(linha(k)).i.setAttribute('aria-invalid','true');diz(t,true);return true;}
    linhas.forEach(function(l){var c=campo(l),k=l.dataset.campo,ajusta=o.campos[k];
      c.b.onclick=function(){edita(k);};
      c.i.oninput=function(e){if(ajusta&&!/^delete/.test(e.inputType||''))c.i.value=ajusta(c.i.value);atual[k]=c.i.value.trim();c.i.removeAttribute('aria-invalid');diz('');mudou();};
      c.i.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();if(!salvar.disabled)salvar.click();}
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();atual[k]=salvo[k];diz('');mudou();mostra(l);c.b.focus();}};});
    q('[data-envia]').onclick=function(){q('[type=file]').click();};
    q('[data-remove]').onclick=function(){atual[o.imagem]='';diz('');mudou();q('[data-envia]').focus();};
    q('[type=file]').onchange=function(){var a=this.files[0],i=new Image();this.value='';if(!a)return;
      i.onload=function(){URL.revokeObjectURL(i.src);atual[o.imagem]=o.desenha(i);diz('');mudou();};
      i.onerror=function(){URL.revokeObjectURL(i.src);diz('Não consegui abrir essa imagem. Tente um JPG ou PNG.',true);};
      i.src=URL.createObjectURL(a);};
    salvar.onclick=function(){if(o.confere(atual,erra))return;
      var envio={},indo=Object.assign({},atual),antes=salvo;Object.keys(salvo).forEach(function(k){if(!igual(k))envio[k]=o.envio?o.envio(k,atual[k]):atual[k]});
      enviando=true;mudou();diz('Salvando…');
      grava(o.corpo(envio)).then(function(){enviando=false;salvo=indo;linhas.forEach(function(l){if(igual(l.dataset.campo))mostra(l);});mudou();diz('Alterações salvas.');o.depois(salvo,antes);
      }).catch(function(){enviando=false;mudou();diz('Não deu para salvar agora. Tente de novo.',true);});};
    mudou();
    return {edita:edita,troca:function(k,v){atual[k]=v;diz('');mudou();},valor:function(k){return atual[k]},repinta:function(k){mostra(linha(k));}};}

  // Corta no quadrado do meio; fundo só no JPEG, que não tem transparência
  function quadrado(i,lado,tipo){var l=Math.min(i.naturalWidth,i.naturalHeight),c=document.createElement('canvas'),x=c.getContext('2d');c.width=c.height=lado;
    if(tipo==='image/jpeg'){x.fillStyle='white';x.fillRect(0,0,lado,lado);}
    x.drawImage(i,(i.naturalWidth-l)/2,(i.naturalHeight-l)/2,l,l,0,0,lado,lado);return c.toDataURL(tipo,.82);}
  function fone(t){var n=t.replace(/\\D/g,'').slice(0,11);return n.length<3?n:'('+n.slice(0,2)+') '+(n.length<7?n.slice(2):n.slice(2,n.length-4)+'-'+n.slice(-4));}

  var pf=formulario($('#cj-perfil'),{salvo:${J(perfil)},imagem:'foto',campos:{telefone:fone},
    desenha:function(i){return quadrado(i,256,'image/jpeg')},
    confere:function(a,erra){var n=a.telefone.replace(/\\D/g,'').length;return n>0&&n<10&&erra('telefone','Confira o telefone: ele precisa do DDD.');},
    envio:function(k,v){return k==='telefone'?v.replace(/\\D/g,''):v},corpo:function(e){return {perfil:e}},
    depois:function(s){try{localStorage.removeItem(ANTIGO)}catch(e){}$('#cj-nome').textContent=s.nome||EMAIL;dispatchEvent(new CustomEvent('perseu:nome',{detail:s.nome}));}});
  // Nome que versões antigas guardavam só neste navegador: fica pronto para salvar na conta
  try{var velho=localStorage.getItem(ANTIGO)||'';if(velho&&!pf.valor('nome')){pf.troca('nome',velho);pf.repinta('nome');}}catch(e){}

  /* ---------- Meu projeto ---------- */
  var NOVAS=['#3a7aec','#111111','#f59e0b','#16a34a','#ff2d2d'],cores=$('#cj-cores'),tons=$('#cj-tons');
  function botao(classe,texto,rotulo){var b=document.createElement('button');b.type='button';b.className=classe;b.textContent=texto;b.setAttribute('aria-label',rotulo);return b;}
  function pintaCores(l){if(cores.dataset.tem===l.join())return;cores.dataset.tem=l.join();
    cores.replaceChildren.apply(cores,l.map(function(c,n){var s=document.createElement('span'),i=document.createElement('input'),x=botao('cj-tira','×','Tirar a cor '+(n+1));s.className='cj-cor';
      i.type='color';i.value=c;i.setAttribute('aria-label','Cor '+(n+1));
      i.oninput=function(){var v=pj.valor('cores').slice();v[n]=i.value;cores.dataset.tem=v.join();pj.troca('cores',v);};
      x.onclick=function(){pj.troca('cores',pj.valor('cores').filter(function(_,m){return m!==n}));(cores.querySelectorAll('.cj-tira')[Math.max(0,n-1)]||cores.querySelector('.cj-mais')).focus();};
      s.append(i,x);return s;}).concat(l.length<5?[botao('cj-mais','+','Adicionar uma cor')]:[]));
    var m=cores.querySelector('.cj-mais');if(m)m.onclick=function(){var v=pj.valor('cores');pj.troca('cores',v.concat(NOVAS[v.length]));var i=cores.querySelectorAll('input');i[i.length-1].focus();};}
  function comHttp(s){return s&&!/^[a-z][a-z0-9+.-]*:/i.test(s)?'https://'+s:s;}
  function site(s){try{var u=new URL(s);return /^https?:$/.test(u.protocol)&&u.hostname.indexOf('.')>0}catch(e){return false}}
  var pj=formulario($('#cj-projeto'),{salvo:${J(marca)},imagem:'logo',campos:{},
    desenha:function(i){var p=quadrado(i,160,'image/png');return p.length<85000?p:quadrado(i,160,'image/jpeg')},
    confere:function(a,erra){a.link=comHttp(a.link);return !a.nome&&erra('nome','Dê um nome ao projeto.')||!!a.link&&!site(a.link)&&erra('link','Confira o endereço do site.');},
    corpo:function(e){e.nome=pj.valor('nome');return {marca:e}},
    pinta:function(a){pintaCores(a.cores);tons.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(a.tom.indexOf(b.dataset.tom)>=0))});},
    depois:function(s,antes){$('#cj-marca').textContent=s.nome;
      document.querySelectorAll('[data-ws]').forEach(function(e){e.textContent=s.nome});
      if(antes.nome)document.title=document.title.replace(antes.nome,s.nome);
      var r=document.querySelector('#ws-menu>summary');if(r){r.title=s.nome;r.setAttribute('aria-label','Opções do projeto '+s.nome);}
      if(s.logo!==antes.logo)document.querySelectorAll('#ws-menu .topo-logo').forEach(function(e){var i=new Image();i.alt='';if(!s.logo)i.className='pm';i.src=s.logo||'/landing/perseu-marca.png';e.replaceChildren(i);});}});
  tons.onclick=function(e){var b=e.target.closest('[data-tom]');if(!b)return;var t=b.dataset.tom,v=pj.valor('tom');pj.troca('tom',v.indexOf(t)>=0?v.filter(function(x){return x!==t}):v.concat(t));};

  /* ---------- Notificações: cada chave grava na hora ---------- */
  var AJ=${J(avisos)},chaves=d.querySelectorAll('[data-aviso]'),recadoAv=$('#cj-av-recado');
  function licenca(){return 'Notification' in window?Notification.permission:'sem';}
  function pintaAvisos(){if(window.perseuPosts)AJ=perseuPosts.ajustes();var p=licenca(),nav=p==='granted'&&AJ.navegador;
    chaves.forEach(function(b){var k=b.dataset.aviso;b.setAttribute('aria-checked',String(k==='navegador'?nav:AJ[k]));});
    $('[data-aviso=navegador]').disabled=p==='denied'||p==='sem';$('#cj-av-teste').hidden=!nav;
    $('#cj-av-txt').textContent=p==='denied'?'Bloqueados. Libere nas permissões do site, no seu navegador.':p==='sem'?'Este navegador não tem avisos.':nav?'Ligados: aparecem quando você está em outra aba.':'Desligados.';}
  function liga(k,v){var a={};a[k]=v;AJ=Object.assign({},AJ,a);espalha();recado(recadoAv,'');
    grava({perfil:{avisos:a}}).then(function(){recado(recadoAv,'Alteração salva.');}).catch(function(){a[k]=!v;AJ=Object.assign({},AJ,a);espalha();recado(recadoAv,'Não deu para salvar agora. Tente de novo.',true);});}
  function espalha(){dispatchEvent(new CustomEvent('perseu:avisos',{detail:AJ}));pintaAvisos();}
  chaves.forEach(function(b){b.onclick=function(){var k=b.dataset.aviso,v=b.getAttribute('aria-checked')!=='true';
    if(k!=='navegador'||!v||licenca()==='granted')return liga(k,v);
    Notification.requestPermission().then(function(p){if(p==='granted')liga(k,true);else pintaAvisos();});};});
  $('#cj-av-teste').onclick=function(){
    try{new Notification('Teste do Perseu',{body:'É assim que você vai saber dos seus vídeos.',icon:'/icon.svg',tag:'perseu-teste'});recado(recadoAv,'Aviso de teste enviado. Se ele não apareceu, confira as notificações do seu computador.');}
    catch(e){recado(recadoAv,'Este navegador não mostra avisos. Use o Perseu no computador.',true);}};
  pintaAvisos();

  /* ---------- Suporte ---------- */
  var PARA=${J(suporte)},msg=$('#cj-msg'),recadoSu=$('#cj-su-recado');
  function carta(){var t=encodeURIComponent(msg.value.trim()),a=encodeURIComponent('Ajuda com o Perseu');
    $('#cj-gmail').href='https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(PARA)+'&su='+a+'&body='+t;$('#cj-app').href='mailto:'+PARA+'?subject='+a+'&body='+t;}
  msg.oninput=carta;carta();
  $('#cj-copia').onclick=function(){Promise.resolve().then(function(){return navigator.clipboard.writeText(PARA)}).then(function(){recado(recadoSu,'E-mail copiado.');}).catch(function(){recado(recadoSu,'Não deu para copiar. O e-mail está escrito acima.',true);});};

  if(${!!aberta}){var h=location.hash;history.replaceState(null,'',${J(base)});abre(h);}
})();`;

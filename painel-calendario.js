// Página Calendário e publicação, no desenho de agenda: barra com o caminho e a busca, o título com os filtros
// e um cartão com a folhinha do dia, as ferramentas, o mini calendário com seus vídeos à esquerda e a agenda à direita.

const FILTROS = [['todos', 'Todos'], ['agendados', 'Agendados'], ['publicados', 'Publicados'], ['passou', 'Falharam']];
const VISOES = [['dia', 'Visão diária'], ['semana', 'Visão semanal'], ['mes', 'Visão mensal'], ['ano', 'Visão anual']];

// Agendar: selecionar um ou vários vídeos na lista, escolher data e hora (iguais ou uma para cada) e as contas;
// ou arrastar um vídeo da lista (ou do calendário) para um horário.
// O agendamento fica no próprio vídeo (IndexedDB 'perseu-videos', copiado na conta por painel-nuvem.js): v.agendado em ms
// e v.agendadoEm = [{rede,user,oauth?}], vazio = todas as contas (oauth: open_id de quem entrou pelo login do TikTok). Quem publica no horário é o job de publicacao.js, que usa as
// escolhas do TikTok em v.publicar e grava o resultado no vídeo, como descrito em painel-avisos.js.
// As escolhas vêm da permissão dada uma vez na janela de painel-permissao.js; sem ela o vídeo não sai sozinho.
const PERMISSAO = require('./painel-permissao');
const { doCalendario } = require('./permissoes');
const { noAr } = require('./publicacao');

function pagina({ base, email, tiktok, permissao, pedidas, ws, icl, migalhas, videosPorDia }) {
  const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  const ped = (Array.isArray(pedidas) ? pedidas : []).map((p) => ({ rede: String((p && p.rede) || ''), handle: String((p && p.handle) || '') }));
  const oauth = (Array.isArray(tiktok) ? tiktok : []).map((c) => ({ rede: 'tiktok', user: String(c.nome || 'TikTok').slice(0, 80), oauth: String(c.open_id), foto: /^data:image\/(jpeg|png|webp);base64,/.test(c.foto || '') ? c.foto : '' }));
  const ok = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const mira = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 3.5l13 6.2-5.6 1.7-1.9 5.6z"/><path d="M13 12l5 5" stroke-linecap="round"/></svg>';
  const IC = { ok, mira, seta: icl('seta'), mais: icl('mais'), tiktok: icl('tiktok'), instagram: icl('instagram'), fechar: icl('fechar'), relogio: icl('relogio') };
  return `
    <div class="cal" id="cal">
      <header class="mg-barra cal-cima">
        <button class="topo-bt" id="bt-mostrar" type="button" aria-label="Mostrar a barra lateral">${icl('lateral')}</button>${migalhas(base, ws, 'Calendário')}
        <label class="cal-busca">${icl('busca')}<input type="search" id="cal-busca" data-busca placeholder="Buscar vídeo" autocomplete="off" aria-label="Buscar vídeo pelo nome"><kbd aria-hidden="true">⌘K</kbd></label>
      </header>
      <div class="cal-titulo">
        <h1>Calendário</h1>
        <div class="cal-vis" role="tablist" aria-label="Mostrar no calendário">${FILTROS.map(([f, t]) => `<button type="button" role="tab" data-filtro="${f}">${t}</button>`).join('')}</div>
      </div>
      <section class="cal-cartao" aria-labelledby="cal-data">
        <div class="cal-topo">
          <div class="cal-folha" aria-hidden="true"><small data-folha-mes></small><b data-folha-dia></b></div>
          <div class="cal-data"><h2 id="cal-data" data-titulo></h2><p data-sub></p></div>
          <p class="cal-aviso" data-aviso role="status" hidden></p>
          <p class="cal-sem-conta" data-sem-conta hidden><span>Adicione uma conta do TikTok ou do Instagram para agendar vídeos.</span><a href="${base}/contas">${icl('mais')}Adicionar conta</a></p>
          <div class="cal-ferr">
            <button type="button" class="cal-bt-ic" data-busca-ir aria-label="Buscar vídeo" title="Buscar vídeo">${icl('busca')}</button>
            <div class="cal-nav"><button type="button" data-passo="-1" aria-label="Dia anterior">${icl('seta')}</button><button type="button" data-hoje>Hoje</button><button type="button" data-passo="1" aria-label="Próximo dia">${icl('seta')}</button></div>
            <label class="cal-visao"><span class="cal-sr">Visão do calendário</span><select data-visao>${VISOES.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>${icl('seta')}</label>
            <button type="button" class="cal-novo" data-agendar>${icl('mais')}<span>Agendar</span></button>
          </div>
        </div>
        <div class="cal-dentro">
          <aside class="cal-lado" aria-label="Seus vídeos e agendamento">
            <button type="button" class="cal-lado-x" data-lado-x aria-label="Fechar a lateral">${icl('fechar')}</button>
            <div class="cal-mini">
              <div class="cal-mini-topo"><button type="button" data-mini="-1" aria-label="Mês anterior">${icl('seta')}</button><b data-mini-mes></b><button type="button" data-mini="1" aria-label="Próximo mês">${icl('seta')}</button></div>
              <div class="cal-mini-grade" data-mini-grade></div>
            </div>
            <section class="cal-vids">
              <p class="cal-rot">Seus vídeos<em data-vids-n></em></p>
              <div class="cal-fila" data-fila-l role="listbox" aria-multiselectable="true" aria-label="Vídeos enviados"></div>
            </section>
            <section class="cal-ag" data-painel aria-label="Agendar" hidden></section>
          </aside>
          <div class="cal-corpo" data-corpo></div>
        </div>
      </section>
    </div>
    <dialog class="cal-modal" data-modal aria-labelledby="cal-modal-t">
      <div class="cal-modal-topo"><div><h2 id="cal-modal-t">Escolha o vídeo</h2><p data-modal-sub></p></div>
        <button type="button" class="cal-modal-x" data-modal-x aria-label="Fechar">${icl('fechar')}</button></div>
      <label class="cal-busca cal-modal-busca">${icl('busca')}<input type="search" data-modal-busca placeholder="Buscar pelo nome" autocomplete="off" aria-label="Buscar vídeo pelo nome"></label>
      <div class="cal-modal-grade" data-modal-grade></div>
    </dialog>
    <p class="vid-toast" id="cal-toast" role="status" aria-live="polite"></p>
    ${PERMISSAO.html({ fechar: icl('fechar'), titulo: 'Publicação automática' })}
    <script>
    (function(){
      var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
      var raiz=$('#cal');if(!raiz)return;var painel=$('[data-painel]',raiz),fila=$('[data-fila-l]',raiz),busca=$('[data-busca]',raiz);
      var DONO=${J(String(email || ''))},PEDIDAS=${J(ped)},OAUTH=${J(oauth)},IC=${J(IC)},VIDEOS=${J(base + '/videos')},CONTAS=${J(base + '/contas')},PLANOS=${J(base + '/planos')},POR_DIA=${videosPorDia};
      var AUTO=${J(base === '/painel' && noAr() && oauth.length > 0)},PERM=${J(doCalendario(permissao))},JANELA=(${PERMISSAO.janela.toString()})(${J(base !== '/painel')},${J(!!permissao)});
      var MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'],MESC=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
      var DIA=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'],INI=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
      var DIAL=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
      var PASSO={dia:['Dia anterior','Próximo dia'],semana:['Dia anterior','Próximo dia'],mes:['Mês anterior','Próximo mês'],ano:['Ano anterior','Próximo ano']};
      var hoje=new Date();hoje.setHours(0,0,0,0);
      var sel=new Date(hoje),vis='semana',mini=new Date(hoje.getFullYear(),hoje.getMonth(),1),dias=[];
      var vids=[],lido=false,capas={},IDX={},novos={},arr=null,q='',filtro='todos';
      // Agendamento na lateral: vídeos selecionados (escolhidos) e o que está nos campos (P)
      var escolhidos=[],P=null;
      var cap=function(s){return s.charAt(0).toUpperCase()+s.slice(1)};
      var igual=function(a,b){return a.getTime()===b.getTime()};
      var soma=function(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x};
      var seg=function(d){return soma(d,-((d.getDay()+6)%7))};
      var chave=function(d){return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
      function de(k){var p=k.split('-');return new Date(+p[0],p[1]-1,+p[2]);}
      function p2(n){return (n<10?'0':'')+n;}
      function hhmm(t){var d=new Date(t);return p2(d.getHours())+':'+p2(d.getMinutes());}
      function iso(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());}
      function ms(data,hora){var a=String(data||'').split('-'),b=String(hora||'').split(':');if(a.length<3||b.length<2)return NaN;return new Date(+a[0],a[1]-1,+a[2],+b[0],+b[1]).getTime();}
      function meia(t){var d=new Date(t);d.setHours(0,0,0,0);return d;}
      // "hoje às 09:00", "amanhã às 09:00", "seg, 15 dez às 09:00"
      function diaTxt(t){var n=Math.round((meia(t)-hoje)/864e5),d=new Date(t);return n===0?'hoje':n===1?'amanhã':DIA[d.getDay()].toLowerCase()+', '+d.getDate()+' '+MESC[d.getMonth()];}
      function quandoTxt(t){return diaTxt(t)+' às '+hhmm(t);}
      function escH(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
      function semAcento(s){return String(s).normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();}
      function semExt(n){n=String(n||'');var i=n.lastIndexOf('.');return i>0&&n.length-i<=6?n.slice(0,i):n;}
      function titulo(v){return v.titulo||semExt(v.nome).trim()||'Vídeo sem nome';}
      function tempo(s){s=Math.round(s||0);var m=Math.floor(s/60),r=s%60;return m+':'+(r<10?'0':'')+r;}
      function capaUrl(v){return v.capa?(capas[v.id]||(capas[v.id]=URL.createObjectURL(v.capa))):'';}
      function img(v){var u=capaUrl(v);return u?'<img src="'+u+'" alt="" draggable="false" loading="lazy">':'';}
      function porId(id){return vids.filter(function(v){return v.id===id})[0];}
      var tt;function toast(t,rot,fn){var el=$('#cal-toast');el.textContent=t;el.classList.toggle('com-acao',!!rot);
        if(rot){var b=document.createElement('button');b.type='button';b.className='vid-toast-bt';b.textContent=rot;b.addEventListener('click',function(){clearTimeout(tt);el.classList.remove('on');fn();});el.appendChild(b);}
        el.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){el.classList.remove('on')},rot?7000:4200);}

      // Vídeos guardados neste navegador (os mesmos da aba Vídeos)
      function db(){return new Promise(function(ok,falha){if(!window.indexedDB)return falha(new Error('sem indexedDB'));var r=indexedDB.open('perseu-videos',1);
        r.onupgradeneeded=function(){r.result.createObjectStore('videos',{keyPath:'id'});};r.onsuccess=function(){ok(r.result);};r.onerror=function(){falha(r.error);};});}
      function loja(modo,fn){return db().then(function(d){return new Promise(function(ok,falha){var t=d.transaction('videos',modo),q=fn(t.objectStore('videos'));t.oncomplete=function(){ok(q&&q.result);if(modo==='readwrite')dispatchEvent(new Event('perseu:passos'));};t.onerror=t.onabort=function(){falha(t.error);};});});}
      function guarda(l){return loja('readwrite',function(o){var q;l.forEach(function(v){q=o.put(v)});return q;}).then(function(r){perseuNuvem.salva(l);return r;});}

      // Contas de destino: as mesmas da aba Contas (login do TikTok + adicionadas + pedidas à equipe Perseu)
      function le(k,pad){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?pad:v}catch(e){return pad}}
      function limpo(u){return String(u||'').trim().replace(/^@+/,'').toLowerCase();}
      function chaveC(c){return c.oauth?'tiktok:oauth:'+c.oauth:c.rede+':'+limpo(c.user);}
      function nomeC(c){return c.oauth?c.user:'@'+limpo(c.user);}
      // v.paraContas: as contas do login do TikTok (open_ids) para onde o vídeo vai
      function contasDoVideo(v){var l=(v.agendadoEm||[]).filter(function(c){return c&&c.user}),p=v.paraContas||[];
        if(l.length||!p.length)return l;l=OAUTH.filter(function(c){return p.indexOf(c.oauth)>-1});return l.length===OAUTH.length?[]:l;}
      function poeContas(v,em){v.agendadoEm=em;v.paraContas=(em.length?em:OAUTH).map(function(c){return c.oauth}).filter(Boolean);libera(v);}
      // Só as contas do vídeo que têm permissão entram em v.publicar (é o que o job publica)
      function libera(v){var f=PERM||v.publicar,cs=f?f.contas.filter(function(c){return (v.paraContas||[]).indexOf(c.open_id)>-1}):[];
        if(cs.length)v.publicar=Object.assign({},f,{contas:cs,legenda:v.legenda||(v.publicar&&v.publicar.legenda)||''});else delete v.publicar;}
      // Depois de agendar: diz se sai sozinho e, se falta a permissão, abre a janela
      function agendou(l,txt){
        if(!AUTO||!l.some(function(v){return v.paraContas&&v.paraContas.length}))return toast(txt);
        var ids=l.map(function(v){return v.id});
        function abre(){$('#pm-jan').addEventListener('close',function(){diz();},{once:true});
          JANELA.abre(function(p){PERM=p;var vs=ids.map(porId).filter(function(v){return v&&v.agendado&&!v.publicado});vs.forEach(libera);
            guarda(vs).then(null,function(){toast('Não deu para salvar. Agende de novo.');});});}
        function diz(){var vs=ids.map(porId).filter(Boolean),fora=vs.filter(function(v){return !v.publicar}).length,parte=vs.some(function(v){return v.publicar&&v.publicar.contas.length<v.paraContas.length});
          if(fora)toast(txt+' Sem a sua permissão, não sai sozinho no TikTok.','Liberar',abre);
          else if(parte)toast(txt+' Só sai sozinho nas contas liberadas.','Liberar as outras',abre);
          else toast(txt+' Sai sozinho no TikTok.');}
        if(l.some(function(v){return !v.publicar}))abre();else diz();}
      function contas(){var vistas={},l=OAUTH.slice(),X=le('perseu:contas-excluidas:'+DONO,[]);
        PEDIDAS.forEach(function(p){var c={rede:p.rede,user:limpo(p.handle)},k=chaveC(c);if(!c.user||vistas[k]||X.indexOf(k)>-1)return;vistas[k]=1;l.push(c);});
        le('perseu:contas-destino:'+DONO,[]).forEach(function(c){if(!c||(c.rede!=='tiktok'&&c.rede!=='instagram'))return;var x={rede:c.rede,user:limpo(c.user),foto:c.perfil&&c.perfil.foto||''},k=chaveC(x);if(!x.user||vistas[k])return;vistas[k]=1;l.push(x);});
        return l;}
      var CORES=['#64748B','#7C3AED','#0EA5E9','#F43F5E','#10B981','#F59E0B','#6366F1'];
      function contaAv(c){var u=limpo(c.user),h=0;for(var i=0;i<u.length;i++)h=(h*31+u.charCodeAt(i))>>>0;
        return '<span class="cal-cav" style="--c:'+CORES[h%CORES.length]+'">'+(c.foto?'<img src="'+escH(c.foto)+'" alt="">':escH((u.charAt(0)||'?').toUpperCase()))+'</span>';}
      function quandoDe(v){return v.agendado||(typeof v.publicado==='number'?v.publicado:0);}
      function rotContas(v){var l=v.publicado?(v.publicadoEm||[]).filter(function(c){return c&&c.user}):contasDoVideo(v);
        if(!l.length){var t=contas();return t.length===1?nomeC(t[0]):t.length?t.length+' contas':'Todas as contas';}return l.length===1?nomeC(l[0]):l.length+' contas';}

      // Filtro das abas: todos, só os agendados que ainda vão sair, só os publicados ou os que passaram do horário sem sair
      function mostra(v){if(filtro==='todos')return true;if(filtro==='publicados')return !!v.publicado;if(v.publicado)return false;return (v.agendado<=Date.now())===(filtro==='passou');}
      // Índice: dia -> hora -> vídeos naquele horário
      function indexa(){IDX={};vids.forEach(function(v){var t=quandoDe(v);if(!t||!mostra(v))return;var d=new Date(t),k=chave(d),h=d.getHours(),o=IDX[k]||(IDX[k]={n:0,h:{}});o.n++;(o.h[h]||(o.h[h]=[])).push(v);});
        Object.keys(IDX).forEach(function(k){Object.keys(IDX[k].h).forEach(function(h){IDX[k].h[h].sort(function(a,b){return quandoDe(a)-quandoDe(b)})})});}
      function doDia(k){var o=IDX[k],l=[];if(!o)return l;Object.keys(o.h).forEach(function(h){l=l.concat(o.h[h])});return l.sort(function(a,b){return quandoDe(a)-quandoDe(b)});}

      // Um horário com vídeos vira um cartão com a capa do vídeo e a situação: verde publicado,
      // cinza aguardando e vermelho quando o horário passou sem publicar
      function stDe(v){return v.publicado?'pub':quandoDe(v)<=Date.now()?'passou':'ag';}
      var ST={pub:'Publicado',ag:'Aguardando',passou:'Falhou'};
      function marca(v){return (novos[v.id]?' novo':'')+(escolhidos.indexOf(v.id)>-1?' on':'');}
      function dica(v){var st=stDe(v);return escH(titulo(v))+' · '+hhmm(quandoDe(v))+' · '+ST[st].toLowerCase();}
      function capaPost(v){return '<button type="button" class="cal-p cal-ev-capa '+stDe(v)+marca(v)+'" draggable="'+!v.publicado+'" data-p="'+v.id+'" title="'+dica(v)+'" aria-label="'+escH(titulo(v))+', '+hhmm(quandoDe(v))+'">'+img(v)+'</button>';}
      // Vídeo sozinho num horário e ainda não publicado: botões para mudar o horário e tirar do calendário
      function acoes(v){var t=escH(titulo(v));return '<span class="cal-ev-acoes"><button type="button" data-cal-muda="'+v.id+'" title="Mudar horário" aria-label="Mudar o horário de '+t+'">'+IC.relogio+'</button>'+
        '<button type="button" class="tira" data-cal-tira="'+v.id+'" title="Tirar do horário" aria-label="Tirar '+t+' do horário">'+IC.fechar+'</button></span>';}
      function bloco(l){var v=l[0],t=quandoDe(v),st=stDe(v),h='<div class="cal-ev '+st+'">';
        if(l.length===1){var rede=((v.publicado?v.publicadoEm:v.agendadoEm)||[]).filter(function(c){return c&&c.rede})[0];
          return h+'<button type="button" class="cal-p cal-ev-bt'+marca(v)+'" draggable="'+!v.publicado+'" data-p="'+v.id+'" title="'+dica(v)+'">'+
            '<span class="cal-ev-fundo">'+img(v)+'</span><span class="cal-ev-st"><i></i>'+ST[st]+'</span>'+
            '<span class="cal-ev-txt"><b>'+escH(titulo(v))+'</b><span class="cal-ev-h">'+hhmm(t)+'</span>'+
            '<em class="cal-ev-conta">'+IC[(rede&&rede.rede)||'tiktok']+escH(rotContas(v))+'</em></span></button>'+(v.publicado?'':acoes(v))+'</div>';}
        var m=l.slice(0,4),r=l.length-m.length,ult=quandoDe(l[l.length-1]);
        return h+'<div class="cal-ev-bt cal-ev-varios"><b>'+l.length+' vídeos</b><span class="cal-ev-h">'+hhmm(t)+(ult!==t?' – '+hhmm(ult):'')+'</span>'+
          '<span class="cal-ev-pe">'+m.map(capaPost).join('')+(r>0?'<em>+'+r+'</em>':'')+'</span></div></div>';}
      // Dia e Semana: os dias no topo (o escolhido em destaque) e uma linha por hora
      function grade(ds){var agora=Date.now(),n=ds.length>1?7:1,h='<div class="cal-g" style="--n:'+ds.length+'"><div class="cal-g-cab">'+
          '<button type="button" class="cal-g-seta" data-passo="'+(-n)+'" aria-label="'+(n>1?'Semana anterior':'Dia anterior')+'">'+IC.seta+'</button>';
        ds.forEach(function(d){h+='<button type="button" class="cal-cab'+(igual(d,hoje)?' hoje':'')+(igual(d,sel)?' sel':'')+'" data-d="'+chave(d)+'"'+(igual(d,hoje)?' aria-current="date"':'')+'><b>'+DIAL[d.getDay()].replace('-feira','')+'</b><span>'+d.getDate()+' '+MESC[d.getMonth()]+' '+d.getFullYear()+'</span></button>';});
        h+='<button type="button" class="cal-g-seta" data-passo="'+n+'" aria-label="'+(n>1?'Próxima semana':'Próximo dia')+'">'+IC.seta+'</button></div><div class="cal-g-corpo"><div class="cal-g-horas" aria-hidden="true">';
        for(var i=0;i<24;i++)h+='<span>'+p2(i)+':00</span>';h+='</div>';
        ds.forEach(function(d){var k=chave(d),o=IDX[k]||{h:{}};h+='<div class="cal-g-col'+(igual(d,sel)?' sel':'')+'" data-d="'+k+'">';
          for(var i=0;i<24;i++){var l=o.h[i],fim=new Date(d);fim.setHours(i+1);var foi=fim.getTime()<=agora;
            h+='<div class="cal-h'+(l?' com':'')+(foi?' foi':'')+'" data-t="'+k+'|'+i+'"'+' title="'+(foi?'Esse horário já passou':'Agendar às '+p2(i)+':00')+'"'+'>'+(l?bloco(l):'')+(foi?'':'<span class="cal-h-mais" aria-hidden="true">'+IC.mais+'</span>')+'</div>';}
          h+='</div>';});
        h+='<div class="cal-g-fim" aria-hidden="true"></div>';
        return h+'</div></div>';}
      function celPosts(k){var l=doDia(k);if(!l.length)return '';var m=l.slice(0,3),r=l.length-m.length;
        return '<span class="cal-cel-ps">'+m.map(function(v){return '<span class="cal-mp'+(v.publicado?' pub':'')+'">'+img(v)+'</span>'}).join('')+(r>0?'<em>+'+r+'</em>':'')+'</span>';}
      function mesHtml(ano,m,cls){var p=new Date(ano,m,1),i=seg(p),h='',grande=cls==='cal-cel';INI.forEach(function(l){h+='<span class="cal-ds">'+l+'</span>'});
        for(var k=0;k<42;k++){var d=soma(i,k),c=chave(d);h+='<button type="button" class="'+cls+(d.getMonth()!==m?' fora':'')+(igual(d,hoje)?' hoje':'')+(igual(d,sel)?' sel':'')+(!grande&&IDX[c]?' tem':'')+'" data-d="'+c+'">'+(grande?'<span class="cal-cel-n">'+d.getDate()+'</span>'+celPosts(c):d.getDate())+'</button>';}return h;}
      // Rola Dia/Semana até a primeira hora com vídeo (ou agora, ou 8h)
      function rola(h){var c=$('[data-corpo]'),cel=$('.cal-h',c);if(!cel)return;
        if(h==null){h=24;dias.forEach(function(d){var o=IDX[chave(d)];if(o)Object.keys(o.h).forEach(function(x){h=Math.min(h,+x)})});
          if(h===24)h=dias.some(function(d){return igual(d,hoje)})?Math.max(0,new Date().getHours()-1):8;}
        c.scrollTop=Math.max(0,(h-.25)*cel.offsetHeight);}
      function pinta(r){
        indexa();
        $$('[data-filtro]').forEach(function(b){var on=b.dataset.filtro===filtro;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
        $('[data-visao]').value=vis;$('.cal-nav [data-passo="-1"]').setAttribute('aria-label',PASSO[vis][0]);$('.cal-nav [data-passo="1"]').setAttribute('aria-label',PASSO[vis][1]);
        $('[data-titulo]').textContent=sel.getDate()+' de '+MES[sel.getMonth()]+' de '+sel.getFullYear();$('[data-sub]').textContent=DIAL[sel.getDay()];
        $('[data-folha-mes]').textContent=MESC[sel.getMonth()];$('[data-folha-dia]').textContent=sel.getDate();
        var c=$('[data-corpo]'),topo=c.scrollTop,h='';c.className='cal-corpo v-'+vis;dias=[];
        if(vis==='semana'){var i=seg(sel);for(var k=0;k<7;k++)dias.push(soma(i,k));h=grade(dias);}
        else if(vis==='dia'){dias=[sel];h=grade(dias);}
        else if(vis==='mes')h=mesHtml(sel.getFullYear(),sel.getMonth(),'cal-cel');
        else for(var m=0;m<12;m++)h+='<div class="cal-ano-mes" data-m="'+m+'"><p>'+cap(MES[m])+'</p><div class="cal-mini-grade">'+mesHtml(sel.getFullYear(),m,'cal-md')+'</div></div>';
        c.innerHTML=h;if(r===false)c.scrollTop=topo;else if(vis==='dia'||vis==='semana')rola(r===true?null:r);else c.scrollTop=0;
        $('[data-mini-mes]').textContent=cap(MES[mini.getMonth()])+' '+mini.getFullYear();
        $('[data-mini-grade]').innerHTML=mesHtml(mini.getFullYear(),mini.getMonth(),'cal-md');
        pintaFila();pintaAviso();
      }
      function vai(d,r){sel=d;mini=new Date(d.getFullYear(),d.getMonth(),1);pinta(r==null?true:r);}
      function marcaNovos(ids){novos={};ids.forEach(function(id){novos[id]=1});setTimeout(function(){novos={};$$('.cal-p.novo').forEach(function(x){x.classList.remove('novo')});},2400);}

      // ---------- Lateral: busca e lista dos vídeos enviados ----------
      // Ordem: sem data primeiro (os mais novos em cima), depois os agendados (pelo horário), por último os publicados.
      function ordem(a,b){var pa=a.publicado?2:a.agendado?1:0,pb=b.publicado?2:b.agendado?1:0;if(pa!==pb)return pa-pb;return pa===1?a.agendado-b.agendado:pa===2?quandoDe(b)-quandoDe(a):b.criado-a.criado;}
      function estado(v){if(v.publicado)return '<small>Publicado'+(typeof v.publicado==='number'?' '+diaTxt(v.publicado):'')+'</small>';
        if(v.agendado)return '<small class="ag">'+cap(quandoTxt(v.agendado))+'</small>';return '<small>'+tempo(v.duracao)+' · Sem data</small>';}
      function pintaFila(){var l=vids.slice().sort(ordem),sd=vids.filter(function(v){return !v.agendado&&!v.publicado}).length,qq=semAcento(q);
        $('[data-vids-n]').textContent=vids.length?(sd?sd+' sem data':vids.length):'';
        if(!lido){fila.innerHTML='';return;}
        if(!vids.length){fila.innerHTML='<p class="cal-nada">Nenhum vídeo ainda. <a href="'+VIDEOS+'">Envie em Vídeos</a> e agende aqui.</p>';busca.disabled=true;return;}
        busca.disabled=false;if(qq)l=l.filter(function(v){return semAcento(titulo(v)+' '+v.nome).indexOf(qq)>-1});
        if(!l.length){fila.innerHTML='<p class="cal-nada">Nenhum vídeo com esse nome.</p>';return;}
        fila.innerHTML=l.map(function(v){var on=escolhidos.indexOf(v.id)>-1;
          return '<button type="button" class="cal-fi'+(on?' on':'')+(v.publicado?' pub':'')+'" role="option" aria-selected="'+on+'" draggable="'+(v.publicado?'false':'true')+'" data-fila="'+v.id+'"><span class="cal-fi-capa">'+img(v)+'</span><span class="cal-fi-t"><b>'+escH(titulo(v))+'</b>'+estado(v)+'</span><i class="cal-fi-ck" aria-hidden="true">'+IC.ok+'</i></button>';}).join('');}
      busca.addEventListener('input',function(){q=this.value.trim();pintaFila();if(q&&matchMedia('(max-width:900px)').matches)abreLado();});
      busca.addEventListener('keydown',function(e){if(e.key==='Escape'&&this.value){e.stopPropagation();this.value='';q='';pintaFila();}});

      // ---------- Lateral: agendamento (embaixo da lista) ----------
      function padrao(data,hora){var d=data?de(data):(sel<hoje?new Date(hoje):new Date(sel)),h=hora;
        if(h==null){if(igual(d,hoje)){var a=new Date();a.setMinutes(0,0,0);a.setHours(a.getHours()+1);if(a.getHours()===0){d=soma(d,1);h='09:00';}else h=p2(a.getHours())+':00';}else h='09:00';}
        return {data:iso(d),hora:h};}
      function novoP(data,hora){var p=padrao(data,hora);return {modo:'mesmo',data:p.data,hora:p.hora,cada:{},contas:[],erro:'',slot:!!data};}
      function lista(){return escolhidos.map(porId).filter(Boolean);}
      function editando(){var l=lista();return l.length===1&&l[0].agendado&&!l[0].publicado?l[0]:null;}
      // Ao escolher um vídeo já agendado sozinho, os campos mostram o horário e as contas dele
      function carregaDe(v){var tem={};contas().forEach(function(c){tem[chaveC(c)]=1});P.data=iso(new Date(v.agendado));P.hora=hhmm(v.agendado);P.contas=contasDoVideo(v).map(chaveC).filter(function(k){return tem[k]});}
      function preencheCada(){escolhidos.forEach(function(id){if(P.cada[id])return;var v=porId(id);P.cada[id]=v&&v.agendado&&v.agendado>Date.now()?{data:iso(new Date(v.agendado)),hora:hhmm(v.agendado)}:{data:P.data,hora:P.hora};});}
      function escolhe(ids,soEsses){if(ids.length&&semConta())return;
        if(soEsses){escolhidos=ids.slice();P=null;}else ids.forEach(function(id){var i=escolhidos.indexOf(id);if(i>-1)escolhidos.splice(i,1);else escolhidos.push(id);});
        if(!escolhidos.length)P=null;else{if(!P)P=novoP();var e=editando();if(e)carregaDe(e);P.erro='';if(P.modo==='cada')preencheCada();}
        pintaFila();pintaPainel();$$('.cal-p').forEach(function(b){b.classList.toggle('on',escolhidos.indexOf(b.dataset.p)>-1)});}
      function fecha(){escolhidos=[];P=null;tiraFant();pintaFila();pintaPainel();$$('.cal-p.on').forEach(function(b){b.classList.remove('on')});}
      function chips(){var cs=contas(),todas=!P.contas.length;
        return '<p class="cal-ag-rot">Publicar em</p><div class="cal-ag-chips"><button type="button" class="cal-ag-chip todas'+(todas?' on':'')+'" data-p-conta="*" aria-pressed="'+todas+'">Todas'+(cs.length?'<em>'+cs.length+'</em>':'')+'</button>'+
          cs.map(function(c){var on=P.contas.indexOf(chaveC(c))>-1;return '<button type="button" class="cal-ag-chip'+(on?' on':'')+'" data-p-conta="'+escH(chaveC(c))+'" aria-pressed="'+on+'">'+contaAv(c)+escH(nomeC(c))+'</button>';}).join('')+'</div>'+
          (cs.length?'':'<p class="cal-ag-dica">Nenhuma conta conectada ainda. O vídeo sai nas contas que você <a href="'+CONTAS+'">conectar</a>.</p>');}
      function campos(){var hj=iso(hoje);return '<div class="cal-ag-q"><label class="cal-ag-campo"><span>Data</span><input type="date" data-p-data min="'+hj+'" value="'+P.data+'"></label><label class="cal-ag-campo"><span>Hora</span><input type="time" data-p-hora value="'+P.hora+'"></label></div>';}
      // Com vídeo escolhido, o calendário vira o lugar de soltar: aviso em cima e a linha com a hora no ponteiro
      function pintaAviso(){var l=lista(),av=$('[data-aviso]'),e=editando();raiz.classList.toggle('armado',!!l.length);
        if(!l.length){av.hidden=true;return;}av.hidden=false;
        var nome=l.length>1?l.length+' vídeos':'“'+titulo(l[0])+'”',onde=vis==='mes'||vis==='ano'?'Clique num dia e depois no horário':vis==='dia'?'Clique no horário de '+diaTxt(sel.getTime()):'Clique no horário';
        av.innerHTML='<span>'+escH(onde+(e?' para mover ':' para agendar ')+nome)+'</span><button type="button" data-aviso-x>Cancelar <kbd>esc</kbd></button>';}
      function pintaPainel(){var aberto=!!P;pintaAviso();if(painel.hidden===aberto){painel.hidden=!aberto;if(aberto){painel.classList.remove('entra');void painel.offsetWidth;painel.classList.add('entra');}}raiz.classList.toggle('com-ag',aberto);if(!aberto){painel.innerHTML='';return;}
        var l=lista(),n=l.length,e=editando(),cada=P.modo==='cada'&&n>1,hj=iso(hoje),h='',form=e||P.digitar;
        h+='<div class="cal-ag-topo"><b>'+(e?'Editar agendamento':n>1?n+' vídeos escolhidos':'Vídeo escolhido')+'</b><button type="button" class="cal-ag-x" data-p-fecha aria-label="Cancelar">'+IC.fechar+'</button></div>';
        if(n===1)h+='<div class="cal-ag-um"><span class="cal-ag-capa">'+img(l[0])+'</span><span><b>'+escH(titulo(l[0]))+'</b><small>'+(e?cap(quandoTxt(e.agendado)):tempo(l[0].duracao)+(l[0].publicado?' · já publicado':' · sem data'))+'</small></span></div>';
        else if(!cada||!form)h+='<div class="cal-ag-tira">'+l.map(function(v){return '<span title="'+escH(titulo(v))+'">'+img(v)+'</span>'}).join('')+'</div>';
        h+='<p class="cal-ag-passo"><i>'+IC.mira+'</i>'+(e?'Clique em outro horário ou arraste para mudar.':'Clique num horário do calendário ou arraste '+(n>1?'um deles':'o vídeo')+' até ele.')+'</p>';
        if(form){
          if(n>1)h+='<div class="cal-ag-modo" role="tablist" aria-label="Horário"><button type="button" role="tab" data-p-modo="mesmo" class="'+(cada?'':'on')+'" aria-selected="'+!cada+'">Mesmo horário</button><button type="button" role="tab" data-p-modo="cada" class="'+(cada?'on':'')+'" aria-selected="'+cada+'">Um para cada</button></div>';
          if(cada)h+='<div class="cal-ag-lista">'+l.map(function(v){var o=P.cada[v.id];return '<div class="cal-ag-item"><span class="cal-ag-capa">'+img(v)+'</span><b>'+escH(titulo(v))+'</b>'+
              '<input type="date" data-p-cd="'+v.id+'" min="'+hj+'" value="'+o.data+'" aria-label="Data de '+escH(titulo(v))+'"><input type="time" data-p-ch="'+v.id+'" value="'+o.hora+'" aria-label="Hora de '+escH(titulo(v))+'"></div>';}).join('')+'</div>';
          else h+=campos();
        }
        h+=chips()+'<p class="cal-ag-erro" data-p-erro role="alert">'+escH(P.erro)+'</p>';
        h+=form?'<div class="cal-ag-pe">'+(e?'<button type="button" class="cal-ag-sec" data-p-tira>Tirar do calendário</button>':'')+'<button type="button" class="cal-ag-pri" data-p-ok>'+(e?'Salvar':n>1?'Agendar '+n+' vídeos':'Agendar')+'</button></div>'
          :'<button type="button" class="cal-ag-digita" data-p-digita>'+IC.relogio+'Digitar data e hora</button>';
        painel.innerHTML=h;}
      function erro(t){P.erro=t;var el=$('[data-p-erro]',painel);if(el)el.textContent=t;}
      function emDeP(){var cs=contas();return P.contas.map(function(k){return cs.filter(function(c){return chaveC(c)===k})[0]}).filter(Boolean).map(function(c){return c.oauth?{rede:c.rede,user:c.user,oauth:c.oauth}:{rede:c.rede,user:c.user}});}
      // Põe os vídeos num horário (clique no calendário ou soltar). em: contas escolhidas; null mantém as de cada vídeo.
      // Sem nenhuma conta não há para onde publicar: o calendário mostra o aviso e não deixa agendar
      function semConta(){if(contas().length)return false;toast('Adicione uma conta para agendar vídeos.','Adicionar conta',function(){location.href=CONTAS;});return true;}
      function pintaConta(){var sem=!contas().length;$('#cal').classList.toggle('sem-conta',sem);$('[data-sem-conta]').hidden=!sem;if(sem&&escolhidos.length)fecha();}
      // O limite do plano: o servidor confere de novo na hora de publicar (limites.js). muda = [[vídeo, novo horário]]
      function diaCheio(muda){var ids=muda.map(function(m){return m[0].id}),dias={},cheio=false;
        function quando(v){return v.publicado?(typeof v.publicado==='number'?v.publicado:0):!v.erro&&(typeof v.publicando==='number'||v.agendado>Date.now()-72e5)?v.agendado:0;}
        vids.forEach(function(v){var t=quando(v);if(t&&ids.indexOf(v.id)<0){t=meia(t).getTime();dias[t]=(dias[t]||0)+1;}});
        muda.forEach(function(m){var d=meia(m[1]).getTime(),mesmo=quando(m[0])&&meia(quando(m[0])).getTime()===d;dias[d]=(dias[d]||0)+1;if(dias[d]>POR_DIA&&!mesmo)cheio=true;});
        return cheio?'Seu plano publica até '+(POR_DIA===1?'1 vídeo':POR_DIA+' vídeos')+' por dia. Escolha outro dia ou mude de plano.':'';}
      function poe(l,t,em){if(semConta())return;l=l.filter(function(v){return !v.publicado});if(!l.length)return toast('Esse vídeo já foi publicado.');
        if(t.getTime()<=Date.now())return toast('Esse horário já passou. Escolha um horário no futuro.');
        var movido=l.length===1&&!!l[0].agendado;if(movido&&l[0].agendado===t.getTime())return fecha();
        var cheio=diaCheio(l.map(function(v){return [v,t.getTime()]}));if(cheio)return toast(cheio,'Ver planos',function(){location.href=PLANOS;});
        l.forEach(function(v){v.agendado=t.getTime();if(em||!v.paraContas)poeContas(v,em||v.agendadoEm||[]);else libera(v);});
        guarda(l).then(function(){escolhidos=[];P=null;tiraFant();marcaNovos(l.map(function(v){return v.id}));pinta(false);pintaPainel();
          agendou(l,l.length>1?l.length+' vídeos agendados para '+quandoTxt(t.getTime())+'.':(movido?'Movido para ':'Agendado para ')+quandoTxt(t.getTime())+'.');},
          function(){toast('Não deu para salvar. Tente de novo.');});}
      function salva(){if(semConta())return;var l=lista(),cada=P.modo==='cada'&&l.length>1;if(!l.length)return;
        var ts=l.map(function(v){var o=cada?P.cada[v.id]:P;return ms(o.data,o.hora);});
        if(ts.some(isNaN))return erro('Escolha a data e a hora.');
        if(ts.some(function(t){return t<=Date.now()}))return erro(cada?'Um dos horários já passou. Escolha horários no futuro.':'Esse horário já passou. Escolha um horário no futuro.');
        var cheio=diaCheio(l.map(function(v,i){return [v,ts[i]]}));if(cheio)return erro(cheio);
        var em=emDeP(),edita=!!editando(),mesmo=ts.every(function(t){return t===ts[0]}),pri=Math.min.apply(null,ts);
        l.forEach(function(v,i){v.agendado=ts[i];poeContas(v,em);});
        guarda(l).then(function(){escolhidos=[];P=null;pintaPainel();marcaNovos(l.map(function(v){return v.id}));if(vis==='ano')vis='semana';vai(meia(pri),new Date(pri).getHours());
          agendou(l,edita||l.length===1?'Agendado para '+quandoTxt(ts[0])+'.':mesmo?l.length+' vídeos agendados para '+quandoTxt(ts[0])+'.':l.length+' vídeos agendados.');},
          function(){erro('Não deu para salvar. Tente de novo.');});}
      function desagenda(){tiraDoHorario(editando());}
      function tiraDoHorario(v){if(!v||v.publicado||!v.agendado)return;var antes={a:v.agendado,em:v.agendadoEm};delete v.agendado;delete v.agendadoEm;
        guarda([v]).then(function(){if(escolhidos.indexOf(v.id)>-1){escolhidos=[];P=null;tiraFant();pintaFila();pintaPainel();}pinta(false);
          toast('“'+titulo(v)+'” saiu do horário.','Desfazer',function(){v.agendado=antes.a;v.agendadoEm=antes.em;
            guarda([v]).then(function(){marcaNovos([v.id]);pinta(false);toast('Voltou para '+quandoTxt(v.agendado)+'.');},function(){toast('Não deu para desfazer. Tente de novo.');});});},
          function(){v.agendado=antes.a;v.agendadoEm=antes.em;toast('Não deu para salvar. Tente de novo.');});}
      painel.addEventListener('click',function(e){var b=e.target.closest('button'),k;if(!b||!P)return;
        if(b.hasAttribute('data-p-fecha'))fecha();
        else if(b.hasAttribute('data-p-digita')){P.digitar=true;var e1=editando();if(!e1){var pd=padrao();P.data=pd.data;P.hora=pd.hora;}if(P.modo==='cada')preencheCada();pintaPainel();var i=$('[data-p-data]',painel);if(i)i.focus();}
        else if(b.dataset.pModo){P.modo=b.dataset.pModo;if(P.modo==='cada')preencheCada();P.erro='';pintaPainel();}
        else if((k=b.dataset.pConta)){if(k==='*')P.contas=[];else{var j=P.contas.indexOf(k);if(j>-1)P.contas.splice(j,1);else P.contas.push(k);if(P.contas.length>=contas().length)P.contas=[];}pintaPainel();}
        else if(b.hasAttribute('data-p-tira'))desagenda();
        else if(b.hasAttribute('data-p-ok'))salva();});
      painel.addEventListener('input',function(e){var i=e.target,d=i.dataset;if(!P)return;
        if('pData' in d)P.data=i.value;else if('pHora' in d)P.hora=i.value;else if(d.pCd)P.cada[d.pCd].data=i.value;else if(d.pCh)P.cada[d.pCh].hora=i.value;
        if(P.erro)erro('');});
      painel.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();salva();}});
      document.addEventListener('keydown',function(e){if(modal.open)return;if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K')){e.preventDefault();busca.focus();busca.select();return;}
        if(e.key==='Escape'&&P&&!e.defaultPrevented)fecha();
        // ← e → andam um dia (em Dia e Semana), fora de campos de texto
        var a=document.activeElement;if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&(vis==='dia'||vis==='semana')&&!(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.isContentEditable))){e.preventDefault();vai(soma(sel,e.key==='ArrowLeft'?-1:1),false);}});

      // ---------- Hora exata pela posição: cada hora tem 12 faixas de 5 minutos ----------
      var fant=document.createElement('div');fant.className='cal-fant';fant.setAttribute('aria-hidden','true');fant.innerHTML='<b></b><i></i>';
      function horaDoPonto(cel,y){var p=cel.dataset.t.split('|'),r=cel.getBoundingClientRect(),m=Math.floor(Math.max(0,Math.min(.999,(y-r.top)/r.height))*12)*5,t=de(p[0]);t.setHours(+p[1],m,0,0);return t;}
      // A linha atravessa a agenda inteira, com a hora à esquerda e o trecho forte na coluna do dia apontado
      function mostraFant(cel,y){var t=horaDoPonto(cel,y),col=cel.parentNode,g=col.parentNode;if(fant.parentNode!==g)g.appendChild(fant);
        fant.style.top=(cel.offsetTop+t.getMinutes()/60*cel.offsetHeight)+'px';fant.lastChild.style.left=col.offsetLeft+'px';fant.lastChild.style.width=col.offsetWidth+'px';
        var nao=t.getTime()<=Date.now();fant.firstChild.textContent=hhmm(t)+(nao?' · já passou':'');fant.classList.toggle('nao',nao);return t;}
      function tiraFant(){if(fant.parentNode)fant.parentNode.removeChild(fant);}
      var corpo=$('[data-corpo]');
      corpo.addEventListener('mousemove',function(e){if(!escolhidos.length||arr)return;var c=e.target.closest('.cal-h:not(.foi)');if(!c||e.target.closest('.cal-p'))return tiraFant();mostraFant(c,e.clientY);});
      corpo.addEventListener('mouseleave',function(){if(!arr)tiraFant();});

      // ---------- Cliques ----------
      function abreLado(){raiz.classList.add('lado-on');}
      function pisca(el){el.classList.remove('pisca');void el.offsetWidth;el.classList.add('pisca');}
      raiz.addEventListener('click',function(e){var b=e.target.closest('button'),v;
        if(b&&b.hasAttribute('data-lado-x'))return raiz.classList.remove('lado-on');
        if(b&&b.hasAttribute('data-aviso-x'))return fecha();
        if(b&&b.dataset.calTira)return tiraDoHorario(porId(b.dataset.calTira));
        if(b&&b.dataset.calMuda){var vm=porId(b.dataset.calMuda);if(!vm)return;escolhe([vm.id],true);if(P){P.digitar=true;pintaPainel();}
          var ih=$('[data-p-hora]',painel);if(ih)ih.focus();return;}
        if(b&&b.hasAttribute('data-agendar')){if(semConta())return;abreLado();busca.focus();pisca(fila);return;}
        if(b&&b.hasAttribute('data-busca-ir')){abreLado();busca.focus();return;}
        // Clique escolhe só esse vídeo; no círculo (ou com ⌘/Ctrl/Shift) junta com os já escolhidos
        if(b&&b.dataset.fila){var id=b.dataset.fila,junta=e.metaKey||e.ctrlKey||e.shiftKey||!!e.target.closest('.cal-fi-ck');
          if(junta)escolhe([id]);else if(escolhidos.length===1&&escolhidos[0]===id)fecha();else escolhe([id],true);
          v=porId(id);if(!junta&&v&&v.agendado&&escolhidos[0]===id)vai(meia(v.agendado),new Date(v.agendado).getHours());
          if(window.matchMedia('(max-width:900px)').matches&&escolhidos.length)raiz.classList.remove('lado-on');return;}
        if(b&&b.dataset.p){if(!(v=porId(b.dataset.p)))return;if(v.publicado)return toast('“'+titulo(v)+'” foi publicado '+quandoTxt(quandoDe(v))+'.');
          if(escolhidos.length===1&&escolhidos[0]===v.id)return fecha();
          escolhe([v.id],true);var it=$('[data-fila="'+v.id+'"]',fila);if(it)it.scrollIntoView({block:'nearest'});return;}
        var h=e.target.closest('.cal-h');
        if(h&&!b){if(h.classList.contains('foi'))return;
          if(!escolhidos.length)return abreModal(h);
          return poe(lista(),horaDoPonto(h,e.clientY),emDeP());}
        if(!b)return;
        if(b.dataset.filtro){filtro=b.dataset.filtro;pinta(false);}
        else if(b.dataset.passo){var n=+b.dataset.passo,d2=new Date(sel);
          if(vis==='dia'||vis==='semana')d2=soma(d2,n);else if(vis==='mes')d2=new Date(d2.getFullYear(),d2.getMonth()+n,1);else d2=new Date(d2.getFullYear()+n,0,1);vai(d2,vis==='semana'?false:null);}
        else if(b.hasAttribute('data-hoje'))vai(new Date(hoje));
        else if(b.dataset.mini){mini=new Date(mini.getFullYear(),mini.getMonth()+(+b.dataset.mini),1);pinta(false);}
        else if(b.dataset.d){var d3=de(b.dataset.d),cel=b.closest('.cal-ano-mes'),noMini=!!b.closest('[data-mini-grade]');
          if(b.classList.contains('cal-cab')&&!escolhidos.length)return vai(d3,false);
          if(escolhidos.length){vis='dia';if(P){P.data=iso(d3);if(P.modo==='cada')escolhidos.forEach(function(id){if(P.cada[id])P.cada[id].data=P.data});}
            if(d3<hoje)toast('Esse dia já passou. Escolha um dia de hoje em diante.');}
          else if(cel&&vis==='ano'&&!noMini){vis='mes';}else if(vis==='mes'&&b.classList.contains('cal-cel'))vis='dia';
          vai(d3);pintaPainel();}
      });

      // ---------- Modal: clicar num horário vazio sem vídeo escolhido abre os vídeos enviados para escolher ----------
      // Depois da escolha, a linha com a hora aparece no horário clicado e um clique nela marca o minuto exato.
      var modal=$('[data-modal]'),mGrade=$('[data-modal-grade]',modal),mBusca=$('[data-modal-busca]',modal),mCel=null;
      function pintaModal(){var qq=semAcento(mBusca.value.trim()),l=vids.filter(function(v){return !v.publicado}).sort(ordem);
        if(qq)l=l.filter(function(v){return semAcento(titulo(v)+' '+v.nome).indexOf(qq)>-1});
        mBusca.disabled=!vids.length;
        if(!vids.length)mGrade.innerHTML='<p class="cal-nada">Nenhum vídeo ainda. <a href="'+VIDEOS+'">Envie em Vídeos</a> e agende aqui.</p>';
        else if(!l.length)mGrade.innerHTML='<p class="cal-nada">'+(qq?'Nenhum vídeo com esse nome.':'Todos os seus vídeos já foram publicados.')+'</p>';
        else mGrade.innerHTML=l.map(function(v){return '<button type="button" class="cal-mv" data-mv="'+v.id+'"><span class="cal-mv-capa">'+img(v)+'<em>'+tempo(v.duracao)+'</em></span>'+
          '<b>'+escH(titulo(v))+'</b><small'+(v.agendado?' class="ag">'+escH(cap(quandoTxt(v.agendado))):'>Sem data')+'</small></button>';}).join('');}
      function abreModal(cel){if(semConta())return;var p=cel.dataset.t.split('|'),t=de(p[0]);t.setHours(+p[1]);mCel=cel;
        $('[data-modal-sub]',modal).textContent=cap(diaTxt(t.getTime()))+', às '+p2(t.getHours())+':00. Depois é só escolher o minuto no calendário.';
        mBusca.value='';pintaModal();modal.showModal();mBusca.focus();}
      mBusca.addEventListener('input',pintaModal);
      modal.addEventListener('click',function(e){var b=e.target.closest('button');
        if(e.target===modal||(b&&b.hasAttribute('data-modal-x')))return modal.close();
        if(!b||!b.dataset.mv)return;modal.close();escolhe([b.dataset.mv],true);
        var cel=mCel&&$('[data-t="'+mCel.dataset.t+'"]',raiz);if(cel)mostraFant(cel,cel.getBoundingClientRect().top+1);});

      // ---------- Arrastar: da lista ou de um horário para outro, na hora exata em que soltar ----------
      function alvo(e){return e.target.closest&&e.target.closest('.cal-h:not(.foi),.cal-cel');}
      function limpaAlvo(){$$('.alvo',raiz).forEach(function(x){x.classList.remove('alvo')});}
      raiz.addEventListener('dragstart',function(e){var b=e.target.closest&&e.target.closest('[data-p],[data-fila]');if(!b)return;arr=b.dataset.p||b.dataset.fila;
        try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',arr);}catch(x){}b.classList.add('arrasta');raiz.classList.add('arrastando');});
      raiz.addEventListener('dragend',function(){arr=null;limpaAlvo();tiraFant();raiz.classList.remove('arrastando');$$('.arrasta',raiz).forEach(function(x){x.classList.remove('arrasta')});});
      raiz.addEventListener('dragover',function(e){var a=arr&&alvo(e);if(!a)return;e.preventDefault();try{e.dataTransfer.dropEffect='move';}catch(x){}
        if(!a.classList.contains('alvo')){limpaAlvo();a.classList.add('alvo');}if(a.dataset.t)mostraFant(a,e.clientY);else tiraFant();});
      raiz.addEventListener('dragleave',function(e){var a=alvo(e);if(a&&!a.contains(e.relatedTarget)){a.classList.remove('alvo');if(fant.parentNode===a)tiraFant();}});
      raiz.addEventListener('drop',function(e){var a=arr&&alvo(e),v=arr&&porId(arr);if(!a||!v)return;e.preventDefault();limpaAlvo();
        var antes=v.agendado?new Date(v.agendado):null,t;
        if(a.dataset.t)t=horaDoPonto(a,e.clientY);
        else{t=de(a.dataset.d);if(antes)t.setHours(antes.getHours(),antes.getMinutes(),0,0);else t.setHours(9,0,0,0);}
        poe([v],t,P&&escolhidos.indexOf(v.id)>-1?emDeP():null);});

      // Lê os vídeos; ?agendar=id1,id2 (vindo da aba Vídeos) já deixa esses vídeos escolhidos
      function carrega(r){return loja('readonly',function(o){return o.getAll()}).then(function(l){vids=(l||[]).filter(function(v){return v.dono===DONO&&(v.arquivo||v.remoto)});})
        .catch(function(){vids=[];toast('Este navegador bloqueou o armazenamento local. Não dá para ler seus vídeos aqui.');})
        .then(function(){lido=true;escolhidos=escolhidos.filter(porId);pinta(r?true:false);if(P)pintaPainel();var qa=new URLSearchParams(location.search).get('agendar');
          if(qa){history.replaceState(null,'',location.pathname);var ids=qa.split(',').filter(porId);if(ids.length){abreLado();escolhe(ids,true);}}});}
      $('[data-visao]').addEventListener('change',function(){vis=this.value;pinta(true);});
      pinta(true);carrega(true);
      // Volta para esta aba depois de enviar vídeos em outra: relê
      document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')carrega();});
      addEventListener('perseu:videos',function(){carrega();});
      pintaConta();addEventListener('storage',pintaConta);addEventListener('focus',pintaConta);
    })();
    </script>`;
}

const css = `${PERMISSAO.css}
.principal:has(.cal){overflow:hidden}
.cal{--hh:120px;--horas:64px;--fim:44px;flex:1;min-height:0;display:flex;flex-direction:column;padding:0 var(--s-5) var(--s-5);color:var(--text)}
.cal button,.cal select{font:inherit;color:inherit;cursor:pointer}
.cal .ic{width:16px;height:16px}
.cal img{display:block;width:100%;height:100%;object-fit:cover}
.cal-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.cal :is(button,select,a):focus-visible{outline:none;box-shadow:var(--anel-foco)}

/* Barra: o caminho à esquerda e a busca dos vídeos à direita */
.cal-cima{margin:0 calc(-1 * var(--s-5));padding:0 var(--s-5)}
.cal-busca{display:flex;align-items:center;gap:var(--s-2);width:min(320px,40%);height:40px;padding:0 var(--s-2) 0 var(--s-3);border:1px solid var(--line-strong);border-radius:var(--r-campo);background:var(--bg-elev);color:var(--text-3);cursor:text;transition:border-color var(--dur-botao) var(--ease-botao)}
.cal-busca:focus-within{border-color:var(--azul)}
.cal-busca input{flex:1;min-width:0;border:0;outline:0;background:none;font:inherit;font-size:var(--t-apoio);color:var(--text-forte)}
.cal-busca input::placeholder{color:var(--text-3);opacity:1}
.cal-busca kbd{flex:none;padding:2px 6px;border-radius:6px;background:var(--bg-elev-2);font:inherit;font-size:12px;color:var(--text-3)}

/* Título da página e os filtros */
.cal-titulo{display:flex;align-items:center;justify-content:space-between;gap:var(--s-4);padding:var(--s-2) 0 var(--s-4)}
.cal-titulo h1{margin:0;color:var(--text-forte);font-size:28px;font-weight:600;line-height:36px;letter-spacing:-.02em}
.cal-vis{display:flex;gap:2px;padding:var(--s-1);border:1px solid var(--line-strong);border-radius:var(--r-card);background:var(--bg-elev)}
.cal-vis button{padding:6px var(--s-4);border:0;border-radius:var(--r-selo);background:none;color:var(--text-3);font-size:13px;font-weight:500;line-height:20px;white-space:nowrap;transition:color var(--dur-botao) var(--ease-botao)}
.cal-vis button:hover,.cal-vis button.on{color:var(--text-forte)}

/* O cartão: cabeçalho com a folhinha e as ferramentas, embaixo a lateral e a agenda */
.cal-cartao{flex:1;min-height:0;display:flex;flex-direction:column;border:1px solid var(--line-strong);border-radius:var(--r-modal);background:var(--bg-elev);overflow:hidden}
.cal-topo{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:var(--s-3) var(--s-4);padding:var(--s-4) var(--s-5);border-bottom:1px solid var(--line-strong)}
.cal-folha{flex:none;display:flex;flex-direction:column;width:56px;border-radius:var(--r-selo);overflow:hidden;background:var(--bg-elev-2);box-shadow:var(--sombra-neutra);text-align:center}
.cal-folha small{padding:2px 0;background:var(--grad-acento);color:var(--text-forte);font-size:11px;font-weight:600;line-height:16px;letter-spacing:.08em;text-transform:uppercase}
.cal-folha b{padding:6px 0 8px;color:var(--text-forte);font-size:24px;font-weight:600;line-height:28px;font-variant-numeric:tabular-nums}
.cal-data{min-width:0}
.cal-data h2{margin:0;overflow:hidden;color:var(--text-forte);font-size:20px;font-weight:600;line-height:28px;letter-spacing:-.01em;white-space:nowrap;text-overflow:ellipsis}
.cal-data p{margin:2px 0 0;color:var(--text-3);font-size:var(--t-apoio);line-height:20px}
.cal-aviso{order:3;display:flex;align-items:center;gap:10px;min-width:0;max-width:100%;margin:0;padding:4px 4px 4px 14px;border-radius:var(--r-chip);background:var(--acento-bg);color:var(--azul-ceu);font-size:13px;font-weight:500;animation:cal-sobe var(--dur-card) var(--ease-entrada) both}
.cal-aviso[hidden]{display:none}
.cal-aviso span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.cal-aviso button{flex:none;display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border:0;border-radius:var(--r-chip);background:var(--bg-elev-2);color:var(--text-forte);font-size:12.5px;font-weight:500}
.cal-sem-conta{order:3;display:flex;align-items:center;gap:10px;min-width:0;max-width:100%;margin:0;padding:4px 4px 4px 14px;border-radius:var(--r-chip);background:var(--bg-elev-2);color:var(--text-2);font-size:13px;font-weight:500}
.cal-sem-conta[hidden]{display:none}
.cal-sem-conta a{flex:none;display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 12px 0 10px;border-radius:var(--r-chip);background:var(--acento-bg);color:var(--azul-ceu);font-size:12.5px;text-decoration:none}
.cal-sem-conta a:hover{color:var(--text-forte)}.cal-sem-conta a:focus-visible{outline:none;box-shadow:var(--anel-foco)}
.cal .cal-sem-conta .ic{width:14px;height:14px}
.cal.sem-conta .cal-h-mais{display:none}.cal.sem-conta .cal-h:not(.foi){cursor:default}.cal.sem-conta .cal-h:not(.foi):hover{background:none}
.cal-aviso kbd{font:inherit;font-size:11px;color:var(--text-3)}
.cal-ferr{flex:none;display:flex;align-items:center;gap:var(--s-2);margin-left:auto}
.cal-bt-ic{display:grid;place-items:center;width:40px;height:40px;padding:0;border:1px solid var(--line-strong);border-radius:var(--r-campo);background:none;color:var(--text-2);transition:background var(--dur-botao) var(--ease-botao),color var(--dur-botao) var(--ease-botao)}
.cal-bt-ic:hover{background:var(--bg-elev-2);color:var(--text-forte)}
.cal-nav{display:flex;height:40px;border:1px solid var(--line-strong);border-radius:var(--r-campo);overflow:hidden}
.cal-nav button{display:grid;place-items:center;min-width:40px;padding:0;border:0;background:none;color:var(--text-2);transition:background var(--dur-botao) var(--ease-botao),color var(--dur-botao) var(--ease-botao)}
.cal-nav [data-hoje]{padding:0 var(--s-5);border-left:1px solid var(--line-strong);border-right:1px solid var(--line-strong);color:var(--text-forte);font-size:var(--t-apoio);font-weight:500}
.cal-nav button:hover{background:var(--bg-elev-2);color:var(--text-forte)}
.cal-nav button:focus-visible{box-shadow:inset var(--anel-foco)}
.cal-nav button:first-child .ic,.cal-mini-topo button:first-child .ic,.cal-g-seta:first-child .ic{transform:rotate(180deg)}
.cal-visao{position:relative;display:flex;align-items:center}
.cal-visao select{height:40px;padding:0 38px 0 var(--s-3);border:1px solid var(--line-strong);border-radius:var(--r-campo);background:none;color:var(--text-forte);font-size:var(--t-apoio);font-weight:500;appearance:none;transition:background var(--dur-botao) var(--ease-botao)}
.cal-visao select:hover{background:var(--bg-elev-2)}
.cal-visao option{background:var(--bg-modal);color:var(--text-forte)}
.cal-visao .ic{position:absolute;right:var(--s-3);color:var(--text-3);transform:rotate(90deg);pointer-events:none}
.cal-novo{display:inline-flex;align-items:center;gap:var(--s-2);height:40px;padding:0 var(--s-4) 0 var(--s-3);border:0;border-radius:var(--r-campo);background:var(--azul-fundo);color:var(--text-forte);font-size:var(--t-apoio);font-weight:600;transition:background var(--dur-botao) var(--ease-botao)}
.cal-novo:hover{background:var(--azul)}
.cal-dentro{flex:1;min-height:0;display:grid;grid-template-columns:316px minmax(0,1fr)}

/* Lateral do cartão: mini calendário, seus vídeos e o agendamento */
.cal-lado{position:relative;min-height:0;display:flex;flex-direction:column;gap:var(--s-4);padding:var(--s-4) var(--s-4) 0;border-right:1px solid var(--line-strong);overflow:hidden}
.cal-lado-x{display:none}
.cal-mini-topo{display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--s-2)}
.cal-mini-topo b{color:var(--text-forte);font-size:15px;font-weight:600}
.cal-mini-topo button,.cal-g-seta{display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:var(--r-botao);background:none;color:var(--text-3);transition:background var(--dur-botao) var(--ease-botao),color var(--dur-botao) var(--ease-botao)}
.cal-mini-topo button:hover,.cal-g-seta:hover{background:var(--bg-elev-2);color:var(--text-forte)}
.cal-mini-grade{display:grid;grid-template-columns:repeat(7,1fr);row-gap:2px;justify-items:center}
.cal-ds{padding:var(--s-2) 0;color:var(--text-2);font-size:12px;font-weight:500}
.cal-md{position:relative;width:36px;height:36px;padding:0;border:0;border-radius:50%;background:none;color:var(--text-forte);font-size:13px;font-variant-numeric:tabular-nums;transition:background var(--dur-botao) var(--ease-botao)}
.cal-md:hover{background:var(--bg-elev-2)}
.cal-md.fora{color:var(--text-3)}
.cal-md.hoje{background:var(--bg-elev-2);font-weight:600}
.cal-md.sel,.cal-md.sel.hoje{background:var(--azul-fundo);font-weight:600}
.cal-md.tem::after{content:"";position:absolute;left:50%;bottom:4px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--azul)}
.cal-md.sel.tem::after{background:var(--text-forte)}
.cal-vids{flex:1;min-height:96px;display:flex;flex-direction:column;padding-top:var(--s-4);border-top:1px solid var(--line-strong)}
.cal-rot{display:flex;align-items:center;justify-content:space-between;margin:0 0 var(--s-2);color:var(--text-forte);font-size:15px;font-weight:600}
.cal-rot em{color:var(--text-3);font-size:13px;font-style:normal;font-weight:400}
.cal-nada{margin:0;padding:var(--s-3) var(--s-4);border-radius:var(--r-card);background:var(--bg-elev-2);color:var(--text-3);font-size:13px;line-height:1.45}
.cal-nada a{color:var(--text-forte);text-decoration:underline;text-underline-offset:2px}
.cal-fila{flex:1;min-height:0;display:flex;flex-direction:column;gap:2px;margin:0 calc(-1 * var(--s-2));padding:2px var(--s-2) var(--s-4);overflow:auto;scrollbar-width:thin}
.cal-fila.pisca{animation:cal-pisca .9s ease}
.cal-fi{flex:none;display:flex;align-items:center;gap:10px;width:100%;padding:6px var(--s-2) 6px 6px;border:0;border-radius:var(--r-card);background:none;text-align:left;cursor:grab;transition:background var(--dur-botao) var(--ease-botao)}
.cal-fi:hover{background:var(--bg-elev-2)}.cal-fi.on{background:var(--acento-bg)}.cal-fi.pub{cursor:pointer}.cal-fi.arrasta{opacity:.4}
.cal-fi-capa{flex:none;width:30px;height:53px;border-radius:7px;overflow:hidden;background:var(--bg-elev-2)}
.cal-fi-t{flex:1;display:flex;flex-direction:column;gap:3px;min-width:0}
.cal-fi-t b{overflow:hidden;color:var(--text-forte);font-size:13px;font-weight:500;white-space:nowrap;text-overflow:ellipsis}
.cal-fi-t small{overflow:hidden;color:var(--text-3);font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;text-overflow:ellipsis}
.cal-fi-t small.ag{color:var(--azul)}
.cal-fi-ck{flex:none;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--text-3);color:transparent;opacity:0;transition:opacity var(--dur-botao) var(--ease-botao)}
.cal-fi:hover .cal-fi-ck,.cal-fi:focus-visible .cal-fi-ck,.cal-fi.on .cal-fi-ck{opacity:1}
.cal-fi.on .cal-fi-ck{background:var(--azul-fundo);box-shadow:none;color:var(--text-forte)}
.cal .cal-fi-ck .ic{width:12px;height:12px}

/* Agendamento: os detalhes do vídeo escolhido, a data, a hora e as contas */
.cal-ag{flex:none;max-height:64%;margin:0 calc(-1 * var(--s-4));padding:var(--s-4) var(--s-4) var(--s-5);overflow:auto;border-top:1px solid var(--line-strong);background:var(--bg-elev);scrollbar-width:thin}
.cal-ag[hidden]{display:none}
.cal-ag.entra{animation:cal-sobe var(--dur-card) var(--ease-entrada) both}
.cal-ag-topo{display:flex;align-items:center;gap:var(--s-2);margin-bottom:var(--s-3)}
.cal-ag-topo b{flex:1;color:var(--text-forte);font-size:16px;font-weight:600;letter-spacing:-.01em}
.cal-ag-x{flex:none;display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:var(--r-botao);background:none;color:var(--text-3)}
.cal-ag-x:hover{background:var(--bg-elev-2);color:var(--text-forte)}
.cal-ag-um{display:flex;align-items:center;gap:var(--s-3);margin-bottom:var(--s-3)}
.cal-ag-um>span:last-child{min-width:0}
.cal-ag-um b{display:block;overflow:hidden;color:var(--text-forte);font-size:14px;font-weight:500;white-space:nowrap;text-overflow:ellipsis}
.cal-ag-um small{display:block;margin-top:2px;color:var(--text-3);font-size:13px}
.cal-ag-capa{flex:none;display:block;aspect-ratio:9/16;border-radius:7px;overflow:hidden;background:var(--bg-elev-2)}
.cal-ag-um .cal-ag-capa{width:36px}
.cal-ag-tira{display:flex;gap:6px;margin-bottom:var(--s-3);overflow-x:auto;scrollbar-width:none}
.cal-ag-tira span{flex:none;width:30px;aspect-ratio:9/16;border-radius:6px;overflow:hidden;background:var(--bg-elev-2)}
.cal-ag-passo{display:flex;align-items:flex-start;gap:var(--s-2);margin:0 0 var(--s-4);padding:10px var(--s-3);border-radius:var(--r-card);background:var(--acento-bg);color:var(--azul-ceu);font-size:13px;line-height:1.45}
.cal-ag-passo i{flex:none;display:grid;margin-top:1px}
.cal .cal-ag-passo .ic{width:15px;height:15px}
.cal-ag-modo{display:flex;gap:2px;margin-bottom:var(--s-3);padding:3px;border-radius:var(--r-campo);background:var(--bg-elev-2)}
.cal-ag-modo button{flex:1;padding:6px var(--s-2);border:0;border-radius:var(--r-botao);background:none;color:var(--text-3);font-size:12.5px}
.cal-ag-modo button:hover,.cal-ag-modo button.on{color:var(--text-forte)}.cal-ag-modo button.on{background:var(--bg-elev);font-weight:500}
.cal-ag-q{display:grid;grid-template-columns:minmax(0,1fr) 100px;gap:var(--s-2);margin-bottom:var(--s-4)}
.cal-ag-campo span{display:block;margin-bottom:6px;color:var(--text-2);font-size:12px;font-weight:500}
.cal-ag input[type=date],.cal-ag input[type=time]{box-sizing:border-box;width:100%;min-width:0;height:40px;padding:0 10px;border:1px solid var(--line-strong);border-radius:var(--r-campo);background:var(--bg);color:var(--text-forte);font:inherit;font-size:13px;font-variant-numeric:tabular-nums;color-scheme:dark;outline:0;transition:border-color var(--dur-botao) var(--ease-botao)}
.cal-ag input[type=date]:focus,.cal-ag input[type=time]:focus{border-color:var(--azul)}
.cal-ag-lista{display:flex;flex-direction:column;gap:var(--s-3);margin-bottom:var(--s-4)}
.cal-ag-item{display:grid;grid-template-columns:26px minmax(0,1fr) 88px;align-items:center;gap:6px var(--s-2)}
.cal-ag-item .cal-ag-capa{grid-row:1/3;width:26px;border-radius:5px}
.cal-ag-item b{grid-column:2/4;overflow:hidden;color:var(--text-forte);font-size:12.5px;font-weight:500;white-space:nowrap;text-overflow:ellipsis}
.cal-ag .cal-ag-item input{height:34px;padding:0 var(--s-2);font-size:12.5px}
.cal-ag-rot{margin:0 0 var(--s-2);color:var(--text-2);font-size:12px;font-weight:500}
.cal-ag-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:var(--s-4)}
.cal-ag-chip{display:inline-flex;align-items:center;gap:6px;max-width:100%;height:32px;padding:0 10px 0 5px;border:1px solid var(--line-strong);border-radius:var(--r-chip);background:none;color:var(--text);font-size:12.5px;white-space:nowrap;transition:border-color var(--dur-botao) var(--ease-botao),background var(--dur-botao) var(--ease-botao)}
.cal-ag-chip:hover{border-color:var(--text-3)}
.cal-ag-chip.todas{padding-left:var(--s-3)}
.cal-ag-chip em{color:var(--text-3);font-style:normal}
.cal-ag-chip.on{border-color:var(--azul);background:var(--acento-bg);color:var(--azul-ceu)}.cal-ag-chip.on em{color:var(--azul-ceu)}
.cal-cav{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;overflow:hidden;background:var(--c);color:var(--text-forte);font-size:10.5px;font-weight:600}
.cal-ag-dica{margin:calc(-1 * var(--s-1)) 0 var(--s-3);color:var(--text-3);font-size:12.5px;line-height:1.45}
.cal-ag-dica a{color:var(--text-forte);text-decoration:underline;text-underline-offset:2px}
.cal-ag-erro{margin:calc(-1 * var(--s-1)) 0 var(--s-3);color:#DC2626;font-size:12.5px;line-height:1.4}.cal-ag-erro:empty{display:none}
.cal-ag-pe{display:flex;align-items:center;gap:var(--s-2)}
.cal-ag-pri{flex:1;height:40px;border:0;border-radius:var(--r-campo);background:var(--azul-fundo);color:var(--text-forte);font-size:13.5px;font-weight:600;transition:background var(--dur-botao) var(--ease-botao)}
.cal-ag-pri:hover{background:var(--azul)}
.cal-ag-sec{flex:none;height:40px;padding:0 var(--s-3);border:1px solid var(--line-strong);border-radius:var(--r-campo);background:none;color:#DC2626;font-size:13px;transition:background var(--dur-botao) var(--ease-botao)}
.cal-ag-sec:hover{background:var(--bg-elev-2)}
.cal-ag-digita{display:inline-flex;align-items:center;gap:6px;height:32px;margin-left:calc(-1 * var(--s-2));padding:0 10px;border:0;border-radius:var(--r-botao);background:none;color:var(--text-2);font-size:12.5px}
.cal-ag-digita:hover{background:var(--bg-elev-2);color:var(--text-forte)}
.cal .cal-ag-digita .ic{width:15px;height:15px}

/* Agenda de Dia e Semana */
.cal-corpo{min-width:0;min-height:0;overflow:auto;scrollbar-width:thin}
.cal-g-cab,.cal-g-corpo{display:grid;grid-template-columns:var(--horas) repeat(var(--n),minmax(0,1fr)) var(--fim)}
.cal-g-cab{position:sticky;top:0;z-index:4;align-items:center;background:var(--bg-elev);border-bottom:1px solid var(--line-strong)}
.cal-g-seta{justify-self:center}
.cal-cab{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;height:64px;padding:0 var(--s-1);border:0;border-left:1px solid var(--line);background:none;text-align:center;transition:background var(--dur-botao) var(--ease-botao)}
.cal-cab b{max-width:100%;overflow:hidden;color:var(--text-2);font-size:13px;font-weight:500;white-space:nowrap;text-overflow:ellipsis}
.cal-cab span{max-width:100%;overflow:hidden;color:var(--text-3);font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;text-overflow:ellipsis}
.cal-cab:hover b,.cal-cab.sel b{color:var(--text-forte)}
.cal-cab.sel{box-shadow:inset 0 -2px 0 var(--azul)}.cal-cab.sel b{font-weight:600}.cal-cab.sel span{color:var(--text-2)}
.cal-cab.hoje span{color:var(--azul)}
.cal-cab:focus-visible{box-shadow:inset var(--anel-foco)}
.cal-g-corpo{position:relative}
.cal-g-horas span{position:relative;top:-8px;display:block;height:var(--hh);padding-right:var(--s-3);color:var(--text-3);font-size:12px;line-height:16px;text-align:right;font-variant-numeric:tabular-nums}
.cal-g-horas span:first-child{top:var(--s-2)}
.cal-g-col,.cal-g-fim{position:relative;min-width:0;border-left:1px solid var(--line)}
.cal-h{position:relative;height:var(--hh);border-top:1px solid var(--line);transition:background var(--dur-botao) var(--ease-botao)}
.cal-h:first-child{border-top:0}
.cal-h:not(.foi){cursor:pointer}
/* Horário que já passou: listrado e sem o +, porque não dá para agendar no passado */
.cal-h.foi{background:repeating-linear-gradient(135deg,transparent 0 7px,var(--line) 7px 8px);cursor:not-allowed}.cal-h:not(.foi):hover{background:var(--line)}
.cal-h-mais{position:absolute;inset:0;display:grid;place-items:center;margin:auto;width:32px;height:32px;border-radius:50%;background:var(--bg-elev-2);color:var(--text-forte);opacity:0;transform:scale(.85);transition:opacity var(--dur-botao) var(--ease-botao),transform var(--dur-botao) var(--ease-botao)}
.cal-h:hover .cal-h-mais{opacity:1;transform:none}
.cal-h.com .cal-h-mais,.arrastando .cal-h-mais,.cal.armado .cal-h-mais{display:none}
.cal .cal-h-mais .ic{width:18px;height:18px}
.cal-h.alvo,.cal-cel.alvo{background:var(--acento-bg);box-shadow:inset 0 0 0 1.5px var(--azul)}
.cal.armado .cal-h:not(.foi){cursor:copy}.cal.armado .cal-h:not(.foi):hover{background:var(--acento-bg)}

/* Cartão de um horário: a capa do vídeo ocupa o cartão; a etiqueta diz a situação
   (verde publicado, cinza aguardando, vermelho quando falhou) */
.cal-ev{--ev:var(--text-2);container-type:inline-size;position:absolute;inset:4px 5px;z-index:1;display:flex;border:1px solid var(--line-strong);border-radius:var(--r-selo);background:var(--bg-elev-2);box-shadow:var(--sombra-neutra);overflow:hidden;transition:border-color var(--dur-botao) var(--ease-botao)}
.cal-ev.pub{--ev:var(--verde)}.cal-ev.passou{--ev:#DC2626}
.cal-ev.pub,.cal-ev.passou{border-color:color-mix(in srgb,var(--ev) 45%,transparent)}
.cal-ev:has(.cal-ev-bt.on){border-color:var(--azul)}
.cal-ev-bt{flex:1;position:relative;display:flex;flex-direction:column;justify-content:flex-end;min-width:0;padding:0;border:0;background:none;text-align:left;overflow:hidden}
button.cal-ev-bt{cursor:grab}.cal-ev.pub button.cal-ev-bt{cursor:pointer}
.cal-ev-bt:focus-visible{box-shadow:inset var(--anel-foco)}
.cal-ev-fundo{position:absolute;inset:0}
.cal-ev-fundo img{display:block;width:100%;height:100%;object-fit:cover;transition:transform var(--dur-card) var(--ease-entrada)}
.cal-ev-bt:hover .cal-ev-fundo img{transform:scale(1.04)}
.cal-ev-bt.on .cal-ev-fundo{opacity:.7}
.cal-ev-st{position:absolute;top:5px;left:5px;z-index:1;display:flex;align-items:center;gap:5px;max-width:calc(100% - 10px);padding:2px 6px 2px 5px;border-radius:999px;background:var(--bg);color:var(--text-forte);font-size:10.5px;font-weight:600;line-height:16px;white-space:nowrap;transition:opacity var(--dur-botao) var(--ease-botao)}
.cal-ev-st>i{flex:none;width:6px;height:6px;border-radius:50%;background:var(--ev)}
.cal-ev:has(.cal-ev-acoes):hover .cal-ev-st,.cal-ev:has(.cal-ev-acoes:focus-within) .cal-ev-st{opacity:0}
.cal-ev-txt{position:relative;display:flex;flex-direction:column;gap:1px;padding:22px 7px 7px;background:linear-gradient(to bottom,transparent,var(--bg) 60%)}
.cal-ev-txt>*{max-width:100%}
.cal-ev-bt b{display:-webkit-box;overflow:hidden;color:var(--text-forte);font-size:12px;font-weight:600;line-height:15px;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:break-word;hyphens:auto}
.cal-ev-h{color:var(--text-2);font-size:11.5px;line-height:15px;font-variant-numeric:tabular-nums}
.cal-ev-conta{display:none;align-items:center;gap:4px;min-width:0;overflow:hidden;color:var(--text-2);font-size:11.5px;font-style:normal;white-space:nowrap;text-overflow:ellipsis}
.cal .cal-ev-conta .ic{flex:none;width:12px;height:12px}
/* Cartão largo (visão diária): a capa inteira em pé à esquerda e o texto ao lado */
@container (min-width:220px){
  .cal-ev-bt{flex-direction:row;justify-content:flex-start}
  .cal-ev-fundo{position:relative;inset:auto;flex:none;height:100%;aspect-ratio:9/16}
  .cal-ev-txt{flex:1;min-width:0;justify-content:center;gap:2px;padding:var(--s-2) var(--s-3);background:none}
  .cal-ev-bt b{font-size:13.5px;line-height:18px}
  .cal-ev-st{left:auto;right:var(--s-2);top:var(--s-2)}
  .cal-ev-conta{display:flex}
}
@container (max-width:78px){.cal-ev-st{padding:4px;font-size:0;gap:0}}
/* Vários vídeos no mesmo horário: as capas redondas com um anel da cor da situação de cada um */
.cal-ev-varios{justify-content:flex-start;gap:2px;padding:var(--s-2) 8px}
.cal-ev-pe{display:flex;align-items:center;gap:6px;min-width:0;margin-top:auto;padding-top:var(--s-1)}
.cal-ev-pe>em{color:var(--text-2);font-size:12px;font-style:normal}
.cal-ev-capa{--ev:var(--text-2);position:relative;flex:none;width:26px;height:26px;padding:0;border:0;border-radius:50%;overflow:hidden;background:var(--bg-elev-2);box-shadow:0 0 0 2px var(--bg),0 0 0 3.5px var(--ev);cursor:grab;transition:transform var(--dur-botao) var(--ease-botao)}
.cal-ev-capa.pub{--ev:var(--verde)}.cal-ev-capa.passou{--ev:#DC2626}
.cal-ev-capa+.cal-ev-capa{margin-left:-10px}
.cal-ev-capa:hover,.cal-ev-capa:focus-visible{z-index:1;transform:translateY(-2px)}
.cal-ev-capa.on{box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--azul)}
.cal-ev-capa.pub{cursor:pointer}
.cal-ev-capa img{width:100%;height:100%;object-fit:cover}
.cal-p.arrasta{opacity:.4}
.cal-ev-bt.novo,.cal-ev-capa.novo{animation:cal-novo var(--dur-card) var(--ease-entrada) both}
.cal-ev-acoes{position:absolute;top:6px;right:6px;z-index:2;display:flex;gap:var(--s-1);opacity:0;transition:opacity var(--dur-botao) var(--ease-botao)}
.cal-ev:hover .cal-ev-acoes,.cal-ev-acoes:focus-within{opacity:1}
.cal-ev-acoes button{display:grid;place-items:center;width:26px;height:26px;padding:0;border:1px solid var(--line-strong);border-radius:var(--r-botao);background:var(--bg-elev-2);color:var(--text-2)}
.cal-ev-acoes button:hover{color:var(--text-forte)}.cal-ev-acoes button.tira:hover{color:#DC2626}
.cal .cal-ev-acoes .ic{width:14px;height:14px}
@media (hover:none){.cal-ev-acoes{opacity:1}}
/* Linha com a hora, depois de escolher o vídeo: verde onde dá para publicar, cinza no que já passou; segue o mouse de 5 em 5 minutos */
.cal-fant{--fant:var(--verde);position:absolute;left:0;right:0;z-index:5;height:0;pointer-events:none}
.cal-fant::after{content:"";position:absolute;top:-1px;left:var(--horas);right:0;border-top:2px solid var(--fant);opacity:.35}
.cal-fant i{position:absolute;top:-2px;height:4px;border-radius:2px;background:var(--fant)}
.cal-fant b{position:absolute;top:-11px;left:var(--s-1);padding:1px 6px;border-radius:6px;background:var(--fant);color:var(--bg);font-size:11.5px;font-weight:600;line-height:18px;font-variant-numeric:tabular-nums;white-space:nowrap}
.cal-fant.nao{--fant:var(--text-3)}

/* Mês e Ano */
.cal-corpo.v-mes{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:40px;grid-auto-rows:minmax(96px,1fr)}
.v-mes .cal-ds{display:flex;align-items:center;justify-content:center;padding:0;border-bottom:1px solid var(--line-strong);font-size:13px}
.cal-cel{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0;padding:var(--s-2) 10px;border:0;border-right:1px solid var(--line);border-bottom:1px solid var(--line);background:none;overflow:hidden;color:var(--text-forte);font-size:13px;text-align:left;transition:background var(--dur-botao) var(--ease-botao)}
.cal-cel:nth-child(7n){border-right:0}.cal-cel:hover{background:var(--line)}.cal-cel.fora{color:var(--text-3)}
.cal-cel:focus-visible{box-shadow:inset var(--anel-foco)}
.cal-cel-n{display:inline-grid;place-items:center;min-width:26px;height:26px;margin:-2px 0 0 -6px;padding:0 6px;border-radius:var(--r-chip);line-height:20px;font-variant-numeric:tabular-nums}
.cal-cel.hoje .cal-cel-n{background:var(--bg-elev-2);font-weight:600}
.cal-cel.sel{background:var(--line)}.cal-cel.sel .cal-cel-n{background:var(--azul-fundo);font-weight:600}
.cal-cel-ps{display:flex;align-items:center;min-width:0}
.cal-mp{flex:none;width:24px;height:24px;border-radius:50%;overflow:hidden;background:var(--bg-elev-2);box-shadow:0 0 0 2px var(--bg-elev)}
.cal-mp+.cal-mp{margin-left:-8px}
.cal-cel-ps em{margin-left:6px;color:var(--text-2);font-size:12px;font-style:normal}
.cal-corpo.v-ano{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));align-content:start;gap:var(--s-5);padding:var(--s-5)}
.cal-ano-mes p{margin:0 0 var(--s-2);color:var(--text-forte);font-size:14px;font-weight:600}
.cal-ano-mes .cal-md{width:30px;height:30px;font-size:12px}
.cal-ano-mes .cal-md.fora{visibility:hidden}

/* Modal dos vídeos enviados, aberto pelo clique num horário vazio */
.cal-modal{width:min(720px,calc(100vw - 32px));max-height:min(640px,calc(100dvh - 48px));padding:0;border:1px solid var(--line-strong);border-radius:var(--r-moldura);background:var(--bg-elev);color:var(--text);box-shadow:var(--sombra-neutra)}
.cal-modal[open]{display:flex;flex-direction:column;animation:cal-sobe var(--dur-card) var(--ease-entrada) both}
.cal-modal::backdrop{background:rgba(0,0,0,.6)}
.cal-modal button{font:inherit;color:inherit;cursor:pointer}
.cal-modal :is(button,a):focus-visible{outline:none;box-shadow:var(--anel-foco)}
.cal-modal .ic{width:16px;height:16px}
.cal-modal img{display:block;width:100%;height:100%;object-fit:cover}
.cal-modal-topo{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--s-3);padding:var(--s-5) var(--s-5) var(--s-4)}
.cal-modal-topo h2{margin:0;color:var(--text-forte);font-size:18px;font-weight:600;line-height:26px;letter-spacing:-.01em}
.cal-modal-topo p{margin:2px 0 0;color:var(--text-3);font-size:var(--t-apoio);line-height:20px}
.cal-modal-x{flex:none;display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:var(--r-botao);background:none;color:var(--text-3)}
.cal-modal-x:hover{background:var(--bg-elev-2);color:var(--text-forte)}
.cal-modal-busca{flex:none;width:auto;margin:0 var(--s-5) var(--s-3)}
.cal-modal-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));align-content:start;gap:var(--s-4) var(--s-3);min-height:0;padding:var(--s-2) var(--s-5) var(--s-5);overflow:auto;scrollbar-width:thin}
.cal-modal-grade .cal-nada{grid-column:1/-1}
.cal-mv{display:flex;flex-direction:column;gap:2px;min-width:0;padding:0;border:0;background:none;text-align:left}
.cal-mv-capa{position:relative;display:block;margin-bottom:var(--s-2);aspect-ratio:9/16;border-radius:var(--r-card);overflow:hidden;background:var(--bg-elev-2);transition:transform var(--dur-botao) var(--ease-botao),box-shadow var(--dur-botao) var(--ease-botao)}
.cal-mv:hover .cal-mv-capa{transform:translateY(-2px);box-shadow:0 0 0 2px var(--azul)}
.cal-modal .cal-mv:focus-visible{box-shadow:none}.cal-mv:focus-visible .cal-mv-capa{box-shadow:var(--anel-foco)}
.cal-mv-capa em{position:absolute;right:6px;bottom:6px;padding:1px 6px;border-radius:6px;background:rgba(0,0,0,.6);color:var(--text-forte);font-size:11.5px;font-style:normal;line-height:18px;font-variant-numeric:tabular-nums}
.cal-mv b{overflow:hidden;color:var(--text-forte);font-size:13px;font-weight:500;line-height:18px;white-space:nowrap;text-overflow:ellipsis}
.cal-mv small{overflow:hidden;color:var(--text-3);font-size:12px;line-height:16px;white-space:nowrap;text-overflow:ellipsis}
.cal-mv small.ag{color:var(--azul)}
@media (max-width:640px){.cal-modal{max-height:calc(100dvh - 32px)}.cal-modal-topo{padding:var(--s-4)}.cal-modal-busca{margin:0 var(--s-4) var(--s-3)}.cal-modal-grade{grid-template-columns:repeat(2,minmax(0,1fr));padding:var(--s-2) var(--s-4) var(--s-4)}}

@keyframes cal-sobe{from{opacity:0;transform:translateY(16px)}}
@keyframes cal-pisca{30%{background:var(--acento-bg)}}
@keyframes cal-novo{from{opacity:0;transform:scale(.9)}}

@media (max-width:1240px){.cal-dentro{grid-template-columns:276px minmax(0,1fr)}.cal-md{width:32px;height:32px}.cal-busca kbd{display:none}}
@media (max-width:900px){
  .cal{padding:0 var(--s-3) var(--s-3)}
  .cal-cima{z-index:81;margin:0 calc(-1 * var(--s-3));padding:0 var(--s-3)}
  .cal-dentro{grid-template-columns:minmax(0,1fr)}
  .cal-lado{display:none}
  .cal.lado-on .cal-lado{position:fixed;top:56px;bottom:0;left:0;z-index:80;display:flex;width:min(340px,88vw);background:var(--bg-elev);box-shadow:0 0 0 100vmax rgba(0,0,0,.55)}
  .cal.lado-on .cal-lado-x{position:absolute;top:var(--s-3);right:var(--s-3);z-index:2;display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:var(--r-botao);background:var(--bg-elev-2);color:var(--text-forte)}
  .cal.lado-on .cal-mini-topo{padding-right:40px}
  .cal-topo{padding:var(--s-3)}
  .cal-ferr{width:100%;margin-left:0}
  .cal-visao{flex:1}.cal-visao select{width:100%}
  .cal-titulo{flex-wrap:wrap;gap:var(--s-3)}
  .cal-vis{max-width:100%;overflow-x:auto;scrollbar-width:none}
  .cal-corpo.v-semana .cal-g{min-width:760px}
  .cal-cima .mg-item,.cal-cima .mg-item+.mg-sep{display:none}
}
@media (max-width:800px){.cal-cartao{flex:none;height:calc(100dvh - 140px);min-height:540px}}
@media (max-width:640px){.cal-busca{flex:1;width:auto}.cal-titulo h1{font-size:24px;line-height:32px}.cal-novo{justify-content:center;width:40px;padding:0}.cal-novo span{display:none}.cal-nav [data-hoje]{padding:0 var(--s-3)}.cal-bt-ic{display:none}.cal-visao select{padding:0 32px 0 10px;font-size:13px}.cal-visao .ic{right:10px}}
@media (prefers-reduced-motion:reduce){.cal-modal[open],.cal-aviso,.cal-ag.entra,.cal-fila.pisca,.cal-ev-bt.novo,.cal-ev-capa.novo{animation:none}.cal *{transition:none}.cal-ev-bt:hover .cal-ev-fundo img{transform:none}}
`;

module.exports = { pagina, css };

// Janela "Publicar no TikTok" da página Vídeos. Segue as regras de UX do TikTok para a Content Posting API:
// conta e apelido vindos do creator_info, legenda editável, privacidade escolhida pela pessoa (sem padrão),
// comentários/Duet/Stitch desligados por padrão, divulgação de conteúdo comercial, aviso da Confirmação de
// uso de música e acompanhamento do status. O servidor fica em tiktok.js (/api/auth/tiktok-*).
const J = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

function publicarTikTok({ contas = [], contasUrl = '/painel/contas' }) {
  const lista = contas.map((c) => ({ id: c.open_id, nome: c.nome || 'TikTok', foto: /^data:image\//.test(c.foto || '') ? c.foto : '' }));
  const html = `
<dialog class="tk" id="tk" aria-labelledby="tk-tit">
  <form method="dialog" class="tk-caixa" id="tk-form" novalidate>
    <header class="tk-cab"><b id="tk-tit">Publicar no TikTok</b><button type="button" class="tk-x" id="tk-x" aria-label="Fechar">×</button></header>
    <div class="tk-corpo">
      <div class="tk-ver"><video id="tk-video" playsinline controls muted preload="metadata"></video></div>
      <div class="tk-lado" id="tk-lado"></div>
    </div>
  </form>
</dialog>`;
  const css = `<style>
.tk{border:0;padding:0;background:none;max-width:none;max-height:none;color:var(--txt)}
.tk::backdrop{background:rgba(0,0,0,.6)}
.tk-caixa{width:min(880px,calc(100vw - 32px));max-height:calc(100vh - 48px);display:flex;flex-direction:column;background:var(--app);border:1px solid var(--linha);border-radius:16px;box-shadow:0 30px 80px -20px rgba(0,0,0,.7);overflow:hidden;font-size:13.5px}
.tk-cab{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid var(--linha)}
.tk-cab b{font-size:15px;font-weight:600}
.tk-x{width:30px;height:30px;border-radius:8px;font-size:20px;line-height:1;color:var(--sub);background:none;border:0;cursor:pointer}.tk-x:hover{background:var(--sup);color:var(--txt)}
.tk-corpo{display:grid;grid-template-columns:240px 1fr;gap:20px;padding:18px;overflow:auto}
.tk-ver video{width:100%;aspect-ratio:9/16;object-fit:contain;background:#000;border-radius:12px}
.tk-lado{display:flex;flex-direction:column;gap:16px;min-width:0}
.tk-rot{display:block;font-size:12px;font-weight:600;color:var(--txt2);margin:0 0 7px}
.tk-quem{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--linha);border-radius:12px;background:var(--app2)}
.tk-quem img,.tk-quem i{width:34px;height:34px;border-radius:50%;flex:none;object-fit:cover;background:var(--sup2);display:grid;place-items:center;font-style:normal;font-weight:600}
.tk-quem div{flex:1;min-width:0}.tk-quem small{display:block;color:var(--sub);font-size:12px}
.tk select,.tk textarea{width:100%;font:inherit;color:var(--txt);background:var(--campo);border:1px solid var(--linha2);border-radius:10px;padding:9px 11px;outline:none}
.tk textarea{min-height:84px;resize:vertical;line-height:1.45}
.tk select:focus,.tk textarea:focus{border-color:var(--acento-borda);box-shadow:0 0 0 3px var(--acento-bg)}
.tk-conta select{margin-top:8px}
.tk-cont{display:block;text-align:right;color:var(--sub2);font-size:11.5px;margin-top:4px}
.tk-modo{display:flex;gap:4px;padding:3px;border:1px solid var(--linha);border-radius:10px;background:var(--app2)}
.tk-modo button{flex:1;height:32px;border-radius:8px;border:0;background:none;color:var(--sub);font:inherit;cursor:pointer}
.tk-modo button[aria-pressed=true]{background:var(--sup2);color:var(--txt)}
.tk-checks{display:flex;flex-wrap:wrap;gap:8px 18px}
.tk-ck{display:flex;align-items:center;gap:8px;cursor:pointer}.tk-ck input{width:16px;height:16px;accent-color:var(--acento)}
.tk-ck.off{opacity:.45;cursor:not-allowed}
.tk-nota{color:var(--sub);font-size:12px;line-height:1.5;margin:6px 0 0}
.tk-com{border:1px solid var(--linha);border-radius:12px;padding:12px}
.tk-com .tk-ck b{font-weight:500}
.tk-com-op{display:flex;flex-direction:column;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--linha)}
.tk-com-op label{display:flex;gap:9px;cursor:pointer}.tk-com-op input{margin-top:2px;accent-color:var(--acento)}
.tk-com-op small{display:block;color:var(--sub);font-size:12px;line-height:1.45}
.tk-selo{display:inline-block;margin-top:6px;padding:2px 8px;border-radius:6px;background:var(--acento-bg);color:var(--acento);font-size:11.5px}
.tk-decl{color:var(--sub);font-size:12px;line-height:1.5;margin:0}.tk-decl a{color:var(--acento)}
.tk-erro{color:#f87171;font-size:12.5px;margin:0}
.tk-pe{display:flex;align-items:center;justify-content:flex-end;gap:12px}
.tk-bt{height:38px;padding:0 18px;border-radius:10px;border:0;font:inherit;font-weight:600;cursor:pointer;background:var(--acento);color:var(--acento-txt)}
.tk-bt:disabled{background:var(--sup2);color:var(--sub2);cursor:not-allowed}
.tk-bt2{height:38px;padding:0 14px;border-radius:10px;border:1px solid var(--linha2);background:none;color:var(--txt);font:inherit;cursor:pointer}
.tk-st{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:14px;border:1px solid var(--linha);border-radius:12px;background:var(--app2)}
.tk-st b{font-size:14px}.tk-st p{margin:0;color:var(--sub);line-height:1.5}
.tk-barra{width:100%;height:4px;border-radius:4px;background:var(--sup2);overflow:hidden}.tk-barra i{display:block;height:100%;width:0;background:var(--acento);transition:width .3s}
.tk-gira{width:14px;height:14px;border-radius:50%;border:2px solid var(--sup2);border-top-color:var(--acento);animation:tk-gira .8s linear infinite;display:inline-block;vertical-align:-2px;margin-right:6px}
@keyframes tk-gira{to{transform:rotate(360deg)}}
@media (max-width:720px){.tk-corpo{grid-template-columns:1fr}.tk-ver video{max-height:260px}}
@media (prefers-reduced-motion:reduce){.tk-gira{animation:none}}
</style>`;
  const script = `<script>
(function(){
  var CONTAS=${J(lista)},CONTAS_URL=${J(contasUrl)};
  var dlg=document.getElementById('tk');if(!dlg)return;
  var $=function(s){return dlg.querySelector(s)},lado=$('#tk-lado'),vid=$('#tk-video');
  var PRIV={PUBLIC_TO_EVERYONE:'Todo mundo',MUTUAL_FOLLOW_FRIENDS:'Amigos (quem você segue e te segue)',FOLLOWER_OF_CREATOR:'Seguidores',SELF_ONLY:'Só eu'};
  var MUSICA='https://www.tiktok.com/legal/page/global/music-usage-confirmation/en',MARCA='https://www.tiktok.com/legal/page/global/bc-policy/en';
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var S,video,aoFim,urlVid;
  function post(acao,b){return fetch('/api/auth/tiktok-'+acao,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.erro||'Não deu certo agora. Tente de novo.');return j;});});}
  function fecha(){if(S&&S.enviando&&!confirm('O envio ainda está em andamento. Fechar mesmo assim?'))return;dlg.close();}
  $('#tk-x').onclick=fecha;dlg.addEventListener('cancel',function(e){e.preventDefault();fecha();});
  dlg.addEventListener('close',function(){vid.pause();if(urlVid){URL.revokeObjectURL(urlVid);urlVid='';}if(S)S.fechado=true;});
  window.PerseuTikTok={abre:function(v,fim){
    if(!v||!v.arquivo)return;video=v;aoFim=fim;
    urlVid=URL.createObjectURL(v.arquivo);vid.src=urlVid;
    S={conta:CONTAS[0]&&CONTAS[0].id,info:null,erro:'',modo:'publicar',legenda:String(v.titulo||'').slice(0,2200),priv:'',com:false,duet:false,stitch:false,divulga:false,propria:false,parceria:false,enviando:false,fim:null};
    dlg.showModal();pinta();if(S.conta)carrega();}};
  function carrega(){S.info=null;S.erro='';S.priv='';pinta();var c=S.conta;
    post('criador',{open_id:c}).then(function(i){if(S.conta!==c)return;S.info=i;pinta();},function(e){if(S.conta!==c)return;S.erro=e.message;pinta();});}
  function dur(){return video.duracao||vid.duration||0;}
  function problemas(){var p=[];if(!S.info)return ['carregando'];
    if(S.info.maxSegundos&&dur()>S.info.maxSegundos)p.push('Esse vídeo tem '+Math.round(dur())+' s, e essa conta só aceita vídeos de até '+S.info.maxSegundos+' s.');
    if(video.arquivo.size>50*1048576)p.push('O vídeo precisa ter até 50 MB.');
    if(S.modo==='publicar'){if(!S.priv)p.push('');if(S.divulga&&!S.propria&&!S.parceria)p.push('Você precisa indicar se o conteúdo promove você mesmo, um terceiro ou os dois.');}
    return p;}
  function pinta(){
    if(S.fim||S.enviando)return pintaStatus();
    var h='';
    if(/-previa(\\/|$)/.test(location.pathname)){lado.innerHTML='<div class="tk-st"><b>Na prévia não dá para publicar</b><p>A prévia local não tem login nem conta do TikTok. Para publicar de verdade, use o site: www.perseu.dev/painel/videos.</p></div>';return;}
    if(!CONTAS.length){lado.innerHTML='<div class="tk-st"><b>Nenhuma conta do TikTok conectada</b><p>Conecte uma conta para publicar os seus vídeos nela.</p><a class="tk-bt" style="display:inline-grid;place-items:center;text-decoration:none" href="'+CONTAS_URL+'#tiktok">Conectar o TikTok</a></div>';return;}
    var conta=CONTAS.filter(function(c){return c.id===S.conta})[0]||CONTAS[0],i=S.info;
    h+='<div class="tk-conta"><span class="tk-rot">Publicar em</span><div class="tk-quem">'+(i&&i.foto?'<img src="'+esc(i.foto)+'" alt="">':conta.foto?'<img src="'+esc(conta.foto)+'" alt="">':'<i>'+esc(conta.nome.charAt(0).toUpperCase())+'</i>')+
      '<div><b>'+esc(i?i.apelido||conta.nome:conta.nome)+'</b><small>'+(i?(i.usuario?'@'+esc(i.usuario):'Conta do TikTok'):S.erro?'':'<span class="tk-gira"></span>Lendo a conta no TikTok…')+'</small></div></div>'+
      (CONTAS.length>1?'<select id="tk-conta" aria-label="Conta do TikTok">'+CONTAS.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===S.conta?' selected':'')+'>'+esc(c.nome)+'</option>'}).join('')+'</select>':'')+'</div>';
    if(S.erro){lado.innerHTML=h+'<p class="tk-erro">'+esc(S.erro)+'</p><div class="tk-pe"><button type="button" class="tk-bt2" data-tk="tenta">Tentar de novo</button></div>';liga();return;}
    h+='<div><span class="tk-rot">Como enviar</span><div class="tk-modo" role="group" aria-label="Como enviar"><button type="button" data-modo="publicar" aria-pressed="'+(S.modo==='publicar')+'">Publicar agora</button><button type="button" data-modo="rascunho" aria-pressed="'+(S.modo==='rascunho')+'">Enviar como rascunho</button></div></div>';
    if(S.modo==='rascunho'){
      h+='<p class="tk-nota">O vídeo vai para a caixa de entrada do app do TikTok. Lá você escreve a legenda, escolhe quem pode ver e publica.</p>';
    }else if(i){
      var ops=(i.privacidades||[]).map(function(p){var bloq=S.parceria&&p==='SELF_ONLY';return '<option value="'+p+'"'+(S.priv===p?' selected':'')+(bloq?' disabled title="A visibilidade de conteúdo de marca não pode ser privada."':'')+'>'+esc(PRIV[p]||p)+(bloq?' (indisponível para conteúdo de marca)':'')+'</option>'}).join('');
      h+='<div><label class="tk-rot" for="tk-leg">Legenda</label><textarea id="tk-leg" maxlength="2200" placeholder="Escreva a legenda do vídeo">'+esc(S.legenda)+'</textarea><span class="tk-cont" id="tk-cont">'+S.legenda.length+'/2200</span></div>'+
        '<div><label class="tk-rot" for="tk-priv">Quem pode ver este vídeo</label><select id="tk-priv"><option value=""'+(S.priv?'':' selected')+' disabled>Escolha quem pode ver</option>'+ops+'</select></div>'+
        '<div><span class="tk-rot">Permitir que outras pessoas</span><div class="tk-checks">'+ck('com','Comentem',i.semComentario)+ck('duet','Façam Duet',i.semDuet)+ck('stitch','Façam Stitch',i.semStitch)+'</div>'+
          (i.semComentario||i.semDuet||i.semStitch?'<p class="tk-nota">As opções apagadas estão desligadas nas configurações de privacidade da sua conta no TikTok.</p>':'')+'</div>'+
        '<div class="tk-com"><label class="tk-ck"><input type="checkbox" id="tk-divulga"'+(S.divulga?' checked':'')+'><b>Divulgar conteúdo comercial</b></label>'+
          '<p class="tk-nota">Ligue se este vídeo promove você, a sua marca, um produto ou serviço, ou outra marca.</p>'+
          (S.divulga?'<div class="tk-com-op"><label><input type="checkbox" id="tk-propria"'+(S.propria?' checked':'')+'><span><b>Sua marca</b><small>Você está promovendo você mesmo ou o seu próprio negócio.</small></span></label>'+
            '<label><input type="checkbox" id="tk-parceria"'+(S.parceria?' checked':'')+'><span><b>Conteúdo de marca</b><small>Você está promovendo outra marca ou um terceiro.</small></span></label>'+
            (S.parceria?'<span class="tk-selo">O vídeo será marcado como "Parceria paga"</span>':S.propria?'<span class="tk-selo">O vídeo será marcado como "Conteúdo promocional"</span>':'')+'</div>':'')+'</div>';
    }
    var pr=problemas().filter(function(x){return x&&x!=='carregando'});
    if(pr.length)h+='<p class="tk-erro">'+esc(pr[0])+'</p>';
    if(S.modo==='publicar')h+='<p class="tk-decl">Ao publicar, você concorda com '+(S.parceria?'a <a href="'+MARCA+'" target="_blank" rel="noopener">Política de conteúdo de marca</a> e ':'')+'a <a href="'+MUSICA+'" target="_blank" rel="noopener">Confirmação de uso de música</a> do TikTok.</p>';
    h+='<p class="tk-nota">O Perseu envia o seu vídeo como ele está, sem marca d’água nem edição.</p>';
    h+='<div class="tk-pe"><button type="button" class="tk-bt2" data-tk="fecha">Cancelar</button><button type="button" class="tk-bt" id="tk-ok"'+(problemas().length?' disabled title="'+esc(dica())+'"':'')+'>'+(S.modo==='rascunho'?'Enviar como rascunho':'Publicar no TikTok')+'</button></div>';
    lado.innerHTML=h;liga();}
  function dica(){if(!S.info)return 'Carregando a conta do TikTok.';if(S.modo==='publicar'&&S.divulga&&!S.propria&&!S.parceria)return 'Você precisa indicar se o conteúdo promove você mesmo, um terceiro ou os dois.';if(S.modo==='publicar'&&!S.priv)return 'Escolha quem pode ver o vídeo.';return problemas().filter(Boolean)[0]||'';}
  function ck(id,txt,off){return '<label class="tk-ck'+(off?' off':'')+'"><input type="checkbox" data-ck="'+id+'"'+(S[id]&&!off?' checked':'')+(off?' disabled':'')+'>'+txt+'</label>';}
  function liga(){
    var e;
    if((e=$('#tk-conta')))e.onchange=function(){S.conta=this.value;carrega();};
    lado.querySelectorAll('[data-modo]').forEach(function(b){b.onclick=function(){S.modo=b.dataset.modo;pinta();};});
    if((e=$('#tk-leg')))e.oninput=function(){S.legenda=this.value;$('#tk-cont').textContent=this.value.length+'/2200';};
    if((e=$('#tk-priv')))e.onchange=function(){S.priv=this.value;pinta();};
    lado.querySelectorAll('[data-ck]').forEach(function(c){c.onchange=function(){S[c.dataset.ck]=c.checked;};});
    if((e=$('#tk-divulga')))e.onchange=function(){S.divulga=this.checked;if(!S.divulga){S.propria=S.parceria=false;}pinta();};
    if((e=$('#tk-propria')))e.onchange=function(){S.propria=this.checked;pinta();};
    if((e=$('#tk-parceria')))e.onchange=function(){S.parceria=this.checked;if(S.parceria&&S.priv==='SELF_ONLY')S.priv='';pinta();};
    lado.querySelectorAll('[data-tk]').forEach(function(b){b.onclick=function(){if(b.dataset.tk==='tenta')carrega();else if(b.dataset.tk==='fecha')fecha();else if(b.dataset.tk==='fechar-fim'){dlg.close();}else if(b.dataset.tk==='outra'){S.fim=null;S.passo='';pinta();}};});
    if((e=$('#tk-ok')))e.onclick=envia;}
  function pintaStatus(){var f=S.fim,h='<div class="tk-st">';
    if(f&&f.ok)h+='<b>'+(f.rascunho?'Enviado para o TikTok':'Publicado no TikTok')+'</b><p>'+(f.rascunho?'Abra o app do TikTok: o vídeo está na caixa de entrada (notificações). Lá você termina e publica.':'Pode levar alguns minutos para o vídeo aparecer no seu perfil do TikTok.')+'</p>';
    else if(f)h+='<b>Não deu para enviar</b><p>'+esc(f.erro)+'</p>';
    else h+='<b><span class="tk-gira"></span>'+esc(S.passo)+'</b>'+(S.pct!=null?'<span class="tk-barra"><i style="width:'+S.pct+'%"></i></span>':'')+'<p>Você pode fechar esta janela depois que o envio terminar.</p>';
    h+='</div>';
    if(f)h+='<div class="tk-pe">'+(f.ok?'':'<button type="button" class="tk-bt2" data-tk="outra">Voltar</button>')+'<button type="button" class="tk-bt" data-tk="fechar-fim">Fechar</button></div>';
    lado.innerHTML=h;liga();}
  function sobe(url,arq){return new Promise(function(ok,falha){var x=new XMLHttpRequest();x.open('PUT',url);x.setRequestHeader('content-type',arq.type||'video/mp4');
    x.upload.onprogress=function(e){if(e.lengthComputable){S.pct=Math.round(e.loaded/e.total*100);var b=lado.querySelector('.tk-barra i');if(b)b.style.width=S.pct+'%';}};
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
      return post('publicar',{open_id:conta,caminho:caminho,modo:rasc?'rascunho':'publicar',legenda:S.legenda,privacidade:S.priv,comentarios:S.com&&!S.info.semComentario,duet:S.duet&&!S.info.semDuet,stitch:S.stitch&&!S.info.semStitch,marcaPropria:S.divulga&&S.propria,marcaParceria:S.divulga&&S.parceria});})
    .then(function(r){pid=r.publish_id;S.passo='O TikTok está processando o vídeo…';pinta();return confere(0);})
    .catch(function(e){S.enviando=false;S.fim={ok:false,erro:e.message};pinta();});
    function confere(n){return espera(n?4000:2500).then(function(){return post('status',{open_id:conta,publish_id:pid,caminho:caminho});}).then(function(r){
      if(r.status==='PUBLISH_COMPLETE'||r.status==='SEND_TO_USER_INBOX'){S.enviando=false;S.fim={ok:true,rascunho:rasc||r.status==='SEND_TO_USER_INBOX'};pinta();
        var c=CONTAS.filter(function(x){return x.id===conta})[0]||{};if(aoFim)aoFim({rascunho:S.fim.rascunho,user:S.info&&S.info.usuario||c.nome,foto:S.info&&S.info.foto||c.foto});return;}
      if(r.status==='FAILED')throw new Error(motivo(r.motivo));
      if(n>=60){S.enviando=false;S.fim={ok:true,rascunho:rasc};pinta();return;}
      return confere(n+1);});}}
  function motivo(m){return ({file_format_check_failed:'O TikTok não aceitou o formato do vídeo. Use MP4 (H.264).',duration_check_failed:'A duração do vídeo não é aceita pelo TikTok.',frame_rate_check_failed:'A taxa de quadros do vídeo não é aceita pelo TikTok.',picture_size_check_failed:'O tamanho da imagem do vídeo não é aceito pelo TikTok.',video_pull_failed:'O TikTok não conseguiu baixar o vídeo. Tente de novo.',spam_risk_too_many_posts:'Essa conta atingiu o limite de posts de hoje.',spam_risk_user_banned_from_posting:'Essa conta está impedida de publicar no momento.',auth_removed:'A conta tirou a permissão do Perseu. Conecte de novo em Contas.'})[m]||'O TikTok não conseguiu publicar o vídeo'+(m?' ('+m+')':'')+'.';}
})();
</script>`;
  return { html, css, script };
}

module.exports = { publicarTikTok };

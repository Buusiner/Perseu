// Pagamento na página Planos: a situação da assinatura e a janela que leva à fatura do Asaas (ver assinatura.js).
// Só entra na página com a cobrança ligada (COBRAR_PLANOS=1).
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const AVISO_DIAS = 5; // o Pix não renova sozinho: avisa a partir de quantos dias antes do vencimento

const dataBr = (d) => String(d).split('-').reverse().join('/');
const faltam = (d) => Math.round((Date.parse(d) - Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()))) / 864e5);
const pixVencendo = (a) => a.estado === 'ativa' && a.forma === 'pix' && faltam(a.pagoAte) <= AVISO_DIAS;

// O item de "Precisa de você" no painel: [título, texto, estado], ou null
function pendencia(a) {
  if (!a) return null;
  if (a.estado === 'vencida') return ['Pagar o plano', 'O plano venceu em ' + dataBr(a.pagoAte) + ' e está pausado', 'PENDENTE'];
  if (pixVencendo(a)) return ['Pagar o plano no Pix', 'Vence em ' + dataBr(a.pagoAte) + '. Depois desse dia, o plano pausa', 'PENDENTE'];
  return null;
}

const situacao = '<div class="pg-sit" id="pg-sit" role="status" hidden></div>';
const janela = (nome) => `
    <dialog class="pg" id="pg" aria-labelledby="pg-t">
      <form id="pg-form" novalidate>
        <h2 id="pg-t"></h2>
        <p class="pg-resumo" id="pg-resumo"></p>
        <div id="pg-campos">
          <label class="pg-campo" id="pg-contas-c" for="pg-contas">Quantas contas<input id="pg-contas" type="number" min="1" max="50" value="1" inputmode="numeric"></label>
          <label class="pg-campo" for="pg-nome">Nome completo ou razão social<input id="pg-nome" autocomplete="name" maxlength="100" value="${esc(nome)}"></label>
          <label class="pg-campo" for="pg-doc">CPF ou CNPJ<input id="pg-doc" inputmode="numeric" maxlength="18" autocomplete="off"></label>
          <fieldset class="pg-formas"><legend>Forma de pagamento</legend>
            <label><input type="radio" name="forma" value="cartao" checked><span><b>Cartão</b>Renova sozinho</span></label>
            <label><input type="radio" name="forma" value="pix"><span><b>Pix</b>Você paga a cada vencimento</span></label>
          </fieldset>
          <p class="pg-dica">Você paga na página segura do Asaas. O CPF ou CNPJ vai só para a cobrança e não fica guardado no Perseu.</p>
        </div>
        <p class="pg-erro" id="pg-erro" role="alert"></p>
        <div class="pg-acoes"><button type="button" class="pn-bt" id="pg-nao">Voltar</button><button type="submit" class="pn-bt pg-sim" id="pg-sim"></button></div>
      </form>
    </dialog>`;

const css = `
.pg-sit{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 16px;width:100%;max-width:980px;margin-bottom:20px;padding:14px 20px;border-radius:var(--r-modal);background:var(--bg-modal);font-size:14px;line-height:20px;color:var(--text)}
.pg-sit[hidden]{display:none}
.pg-sit button{color:var(--text-forte);text-decoration:underline;text-underline-offset:3px;font-size:14px;line-height:20px}
.pg{--noite:#0D0D0D;width:min(440px,calc(100vw - 32px));max-height:calc(100dvh - 32px);margin:auto;padding:28px;border:1px solid rgba(255,255,255,.16);border-radius:var(--r-moldura);background:var(--bg-modal);color:var(--text-forte);overflow:auto}
.pg::backdrop{background:rgba(0,0,0,.6)}
.pg :is(h2,p,fieldset){margin:0}
.pg h2{font-size:20px;font-weight:500;line-height:28px;letter-spacing:-.02em}
.pg-resumo{margin-top:6px!important;font-size:14px;line-height:20px;color:var(--text)}
.pg-campo{display:grid;gap:6px;margin-top:16px;font-size:13px;line-height:18px;color:var(--text)}
.pg-campo[hidden],#pg-campos[hidden]{display:none}
.pg-campo input{height:44px;padding:0 14px;border:1px solid rgba(255,255,255,.2);border-radius:var(--r-chip);background:transparent;font:inherit;font-size:16px;color:var(--text-forte)}
.pg-formas{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:16px!important;padding:0;border:0}
.pg-formas legend{margin-bottom:6px;padding:0;font-size:13px;line-height:18px;color:var(--text)}
.pg-formas label{position:relative;cursor:pointer}
.pg-formas input{position:absolute;inset:0;opacity:0;cursor:pointer}
.pg-formas span{display:block;height:100%;padding:12px 14px;border:1px solid rgba(255,255,255,.2);border-radius:var(--r-chip);font-size:12px;line-height:16px;color:var(--text)}
.pg-formas b{display:block;font-size:14px;font-weight:500;line-height:20px;color:var(--text-forte)}
.pg-formas input:checked+span{border-color:var(--text-forte)}
.pg-dica{margin-top:14px!important;font-size:12px;line-height:17px;color:var(--text)}
.pg-erro{min-height:20px;margin-top:10px!important;font-size:13px;line-height:20px;color:var(--erro,#ff8a80)}
.pg-acoes{display:grid;grid-template-columns:1fr 2fr;gap:8px}
.pg .pn-bt{margin-top:6px}.pg .pg-sim{background:var(--text-forte);color:var(--noite)!important}.pg .pg-sim:hover:not(:disabled){background:var(--text)}
.pg :is(input,button):focus-visible,.pg-formas input:focus-visible+span,.pg-sit button:focus-visible{outline:0;box-shadow:var(--anel-foco)}`;

// Corre dentro do script de painel-planos.js, que já tem $$, P, ok, ciclo e pinta()
const js = (assinatura, planos) => `
    var S=${J(assinatura || { acesso: false })},FALTAM=${J(!!(assinatura && assinatura.pagoAte && pixVencendo(assinatura)))};
    var N=${J({ basic: { nome: 'Basic', v: require('./planos').PLANOS.basic.mensal }, ...Object.fromEntries(planos.map((p) => [p.id, { nome: p.nome, v: p.preco }])) })};
    var $=function(s){return document.querySelector(s)},pg=$('#pg'),sit=$('#pg-sit'),escolha=null,semCampos=false;
    var reais=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}),dataBr=function(d){return String(d||'').split('-').reverse().join('/')};
    var chama=function(corpo,conferir){return fetch('/api/auth/assinatura'+(conferir?'?conferir=1':''),corpo?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(corpo)}:{headers:{accept:'application/json'}})
      .then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.erro||'Não deu certo agora. Tente de novo.');return j;});});};
    var mensal=function(e){return N[e.plano].v*(e.plano==='basic'?e.contas:1)},total=function(e){return mensal(e)*(e.ciclo==='anual'?10:1)};
    function pintaSit(){
      var t='',bs=[];sit.textContent='';
      if(S.estado==='cortesia')t='Plano '+N[S.plano].nome+' liberado sem cobrança.';
      else if(S.estado==='ativa'){t='Plano '+N[S.plano].nome+' '+S.ciclo+'. '+(S.forma==='pix'?'Vence em ':'Próxima cobrança em ')+dataBr(S.pagoAte)+'.'+(S.proximo?(S.proximo.em?' Em '+dataBr(S.proximo.em)+',':' Depois disso,')+' muda para o '+N[S.proximo.plano].nome+' '+S.proximo.ciclo+'.':'');if(FALTAM)bs.push(['Pagar no Pix','fatura']);bs.push(['Cancelar assinatura','cancelar']);}
      else if(S.estado==='cancelada')t='Assinatura cancelada. O plano '+N[S.plano].nome+' vale até '+dataBr(S.pagoAte)+'.';
      else if(S.estado==='vencida'){t='O plano '+N[S.plano].nome+' venceu em '+dataBr(S.pagoAte)+' e está pausado.';bs.push(['Pagar agora','fatura'],['Cancelar assinatura','cancelar']);}
      else if(!S.aguardando)t='Escolha um plano para publicar e usar os agentes.';
      if(S.reembolsoAte){t+=' Dá para pedir reembolso até '+dataBr(S.reembolsoAte)+'.';bs.push(['Pedir reembolso','reembolso']);}
      var R=S.reembolso;
      if(R&&R.estado!=='reembolsado')t='Reembolso de '+reais.format(R.valor)+' pedido em '+dataBr(R.em)+'. O dinheiro volta pelo mesmo meio do pagamento. '+t;
      else if(R&&!S.acesso)t='Reembolso de '+reais.format(R.valor)+' feito em '+dataBr(R.em)+'. No cartão, pode levar até 10 dias úteis para aparecer. '+t;
      if(S.aguardando){t+=(t?' ':'')+'Pagamento do '+N[S.aguardando.plano].nome+' em aberto.';bs=bs.filter(function(b){return b[1]!=='fatura'});bs.unshift(['Continuar o pagamento','fatura']);}
      sit.append(t);bs.forEach(function(x){var b=document.createElement('button');b.type='button';b.textContent=x[0];b.onclick=function(){x[1]==='fatura'?abreFatura(b):x[1]==='reembolso'?reembolsa(b):cancela(b)};sit.append(b);});
      sit.hidden=!t;}
    function abreFatura(b){b.disabled=true;chama({acao:'fatura'}).then(function(j){location.href=j.link},function(e){ok.textContent=e.message;b.disabled=false;});}
    function cancela(b){
      if(!confirm(S.estado==='ativa'?'Cancelar a assinatura? Você continua usando o plano até '+dataBr(S.pagoAte)+', o fim do período que já pagou, e nada mais será cobrado. O valor pago não volta.':'Cancelar a assinatura? A fatura em aberto deixa de existir.'))return;
      b.disabled=true;chama({acao:'cancelar'}).then(function(){location.reload()},function(e){ok.textContent=e.message;b.disabled=false;});}
    function reembolsa(b){
      if(!confirm('Pedir o reembolso? O seu plano termina agora, os posts agendados não saem e nada mais será cobrado. O valor pago volta pelo mesmo meio do pagamento.'))return;
      b.disabled=true;chama({acao:'reembolso'}).then(function(){location.reload()},function(e){ok.textContent=e.message;b.disabled=false;});}
    function resumo(){
      if(escolha.plano==='basic')escolha.contas=Math.max(1,Math.min(50,parseInt($('#pg-contas').value,10)||1));
      var v=reais.format(total(escolha))+(escolha.ciclo==='anual'?' por ano':' por mês');
      $('#pg-resumo').textContent=semCampos?'A troca vale a partir de '+dataBr(S.pagoAte)+', por '+v+'. Até lá, nada muda e nada é cobrado.'
        :v+'.'+(S.estado==='ativa'?' Vale assim que o pagamento cair. O que você não usou do plano atual vira desconto nesta primeira cobrança.':'');}
    function abre(plano,cicloNovo,contas,forma){
      escolha={plano:plano,ciclo:cicloNovo,contas:contas||1};
      $('#pg-contas').value=escolha.contas;$('#pg-contas-c').hidden=plano!=='basic';
      var sobe=S.estado!=='ativa'||mensal(escolha)>mensal(S)||(mensal(escolha)===mensal(S)&&cicloNovo==='anual'&&S.ciclo==='mensal');
      semCampos=!sobe;$('#pg-campos').hidden=semCampos;
      var fica=semCampos&&plano===S.plano&&cicloNovo===S.ciclo;
      $('#pg-t').textContent=(fica?'Continuar no ':semCampos?'Mudar para o ':'Assinar o ')+N[plano].nome+' '+cicloNovo;
      $('#pg-sim').textContent=fica?'Desistir da troca':semCampos?'Agendar a troca':'Ir para o pagamento';$('#pg-erro').textContent='';
      if(forma==='pix')$('[name=forma][value=pix]').checked=true;
      resumo();if(fica)$('#pg-resumo').textContent='A troca agendada é desfeita e o seu plano segue como está.';pg.showModal();}
    $('#pg-contas').oninput=resumo;$('#pg-nao').onclick=function(){pg.close()};
    $('#pg-doc').oninput=function(){var d=this.value.replace(/\\D/g,'').slice(0,14);
      this.value=d.length<=11?d.replace(/(\\d{3})(?=\\d)/,'$1.').replace(/(\\d{3}\\.\\d{3})(?=\\d)/,'$1.').replace(/(\\.\\d{3}\\.\\d{3})(?=\\d)/,'$1-'):d.replace(/^(\\d{2})(\\d{3})(\\d{3})(\\d{4})(\\d*)$/,function(_,a,b,c,e,f){return a+'.'+b+'.'+c+'/'+e+(f?'-'+f:'')});};
    $('#pg-form').onsubmit=function(ev){ev.preventDefault();var b=$('#pg-sim'),txt=b.textContent;b.disabled=true;b.textContent='Um momento…';$('#pg-erro').textContent='';
      chama({acao:'assinar',plano:escolha.plano,ciclo:escolha.ciclo,contas:escolha.contas,forma:$('[name=forma]:checked').value,nome:$('#pg-nome').value,documento:$('#pg-doc').value})
        .then(function(j){if(j.link)location.href=j.link;else location.href=location.pathname;},function(e){$('#pg-erro').textContent=e.message;b.disabled=false;b.textContent=txt;});};
    $$('[data-plano]').forEach(function(b){b.onclick=function(){abre(b.dataset.plano,ciclo,1)}});
    pinta();pintaSit();
    var q=new URLSearchParams(location.search);
    if(q.get('pago')){history.replaceState(null,'',location.pathname);ok.textContent='Confirmando o pagamento…';
      (function tenta(n){chama(null,true).then(function(j){
        if(j.acesso&&!j.aguardando){location.reload();return;}
        if(n<10)setTimeout(function(){tenta(n+1)},3000);else ok.textContent='O pagamento ainda não caiu. Assim que cair, o plano é liberado sozinho.';},function(e){ok.textContent=e.message});})(0);}
    else if(N[q.get('assinar')]&&(!S.acesso||S.estado==='cortesia')){history.replaceState(null,'',location.pathname);ciclo=q.get('ciclo')==='anual'?'anual':'mensal';pinta();abre(q.get('assinar'),ciclo,parseInt(q.get('contas'),10)||1,q.get('forma'));}
    `;

module.exports = { situacao, janela, css, js, pendencia };

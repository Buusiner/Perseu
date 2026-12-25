// Pagamento na página Planos: a situação da assinatura e a janela de assinar, com o Pix e o cartão pagos ali mesmo (ver assinatura.js).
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
const icone = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PIX = icone('<path d="M10.2 3.9a2.55 2.55 0 0 1 3.6 0l6.3 6.3a2.55 2.55 0 0 1 0 3.6l-6.3 6.3a2.55 2.55 0 0 1-3.6 0l-6.3-6.3a2.55 2.55 0 0 1 0-3.6z"/><path d="m8.5 9.5 2.8 2.8a1 1 0 0 0 1.4 0l2.8-2.8"/>');
const CARTAO = icone('<rect x="2.8" y="5" width="18.4" height="14" rx="3"/><path d="M2.8 10h18.4M6.5 15h3"/>');
const janela = (nome) => `
    <dialog class="pg" id="pg" aria-labelledby="pg-t">
      <header class="pg-topo">
        <span id="pg-ic"></span>
        <div><h2 id="pg-t" tabindex="-1"></h2><p id="pg-resumo"></p></div>
        <button type="button" class="pg-x" id="pg-nao" aria-label="Fechar">${icone('<path d="m6 6 12 12M18 6 6 18"/>')}</button>
      </header>
      <form id="pg-form" class="pg-corpo" novalidate>
        <div id="pg-campos">
          <fieldset class="pg-formas" id="pg-formas"><legend>Como você quer pagar</legend>
            <label><input type="radio" name="forma" value="pix" checked><span>${PIX}<b>Pix</b><small>Pago a cada vencimento</small></span></label>
            <label><input type="radio" name="forma" value="cartao"><span>${CARTAO}<b>Cartão</b><small>Renova sozinho</small></span></label>
          </fieldset>
          <label class="pg-campo" id="pg-contas-c" for="pg-contas">Quantas contas<input id="pg-contas" type="number" min="1" max="50" value="1" inputmode="numeric"></label>
          <div class="pg-par" data-cartao>
            <label class="pg-campo pg-todo" for="pg-numero">Número do cartão<input id="pg-numero" inputmode="numeric" maxlength="23" autocomplete="cc-number" spellcheck="false" placeholder="0000 0000 0000 0000"></label>
            <label class="pg-campo" for="pg-validade">Validade<input id="pg-validade" inputmode="numeric" maxlength="5" autocomplete="cc-exp" placeholder="MM/AA"></label>
            <label class="pg-campo" for="pg-cvv">Código de segurança<input id="pg-cvv" inputmode="numeric" maxlength="4" autocomplete="cc-csc" placeholder="CVV"></label>
          </div>
          <label class="pg-campo" for="pg-nome"><span id="pg-nome-t"></span><input id="pg-nome" autocomplete="name" maxlength="100" value="${esc(nome)}"></label>
          <label class="pg-campo" for="pg-doc"><span id="pg-doc-t"></span><input id="pg-doc" inputmode="numeric" maxlength="18" autocomplete="off" spellcheck="false" placeholder="000.000.000-00"></label>
          <div class="pg-par" data-cartao>
            <label class="pg-campo" for="pg-cep">CEP<input id="pg-cep" inputmode="numeric" maxlength="9" autocomplete="postal-code" placeholder="00000-000"></label>
            <label class="pg-campo" for="pg-endereco">Número do endereço<input id="pg-endereco" maxlength="20" autocomplete="off"></label>
            <label class="pg-campo pg-todo" for="pg-telefone">Telefone com DDD<input id="pg-telefone" type="tel" maxlength="15" autocomplete="tel-national" placeholder="(00) 00000-0000"></label>
          </div>
        </div>
        <p class="pg-erro" id="pg-erro" role="alert"></p>
        <button type="submit" class="pn-bt pg-sim" id="pg-sim"></button>
        <p class="pg-dica" id="pg-dica"></p>
      </form>
      <div class="pg-corpo pg-pix" id="pg-pix" hidden>
        <div class="pg-qr"><img id="pg-qr" width="208" height="208" alt="QR Code do Pix"></div>
        <p>Leia o QR Code no app do seu banco ou copie o código.</p>
        <button type="button" class="pn-bt pg-sim" id="pg-copia">Copiar código Pix</button>
        <p class="pg-espera" id="pg-espera" role="status"></p>
      </div>
      <div class="pg-corpo pg-pix" id="pg-conferir" hidden>
        <p>Estamos confirmando com o seu banco. Não precisa pagar de novo.</p>
        <p class="pg-espera" role="status">Esperando a confirmação</p>
      </div>
      <div class="pg-corpo pg-pix" id="pg-feito" hidden>
        <span class="pg-certo">${icone('<path d="m5 12.5 4.5 4.5L19 7.5"/>')}</span>
        <button type="button" class="pn-bt pg-sim" id="pg-fim">Continuar</button>
      </div>
    </dialog>`;

const css = `
.pg-sit{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 16px;width:100%;max-width:980px;margin-bottom:20px;padding:14px 20px;border-radius:var(--r-modal);background:var(--bg-modal);font-size:14px;line-height:20px;color:var(--text)}
.pg-sit[hidden]{display:none}
.pg-sit button{color:var(--text-forte);text-decoration:underline;text-underline-offset:3px;font-size:14px;line-height:20px}
.pg{--noite:#0D0D0D;width:min(420px,calc(100vw - 32px));max-height:calc(100dvh - 32px);margin:auto;padding:8px;border:1px solid color-mix(in srgb,var(--text-forte) 14%,transparent);border-radius:var(--r-moldura);background:var(--bg-modal);color:var(--text-forte);overflow:auto;overscroll-behavior:contain}
.pg::backdrop{background:rgba(0,0,0,.7)}
.pg :is(h2,p,fieldset){margin:0}.pg [hidden]{display:none!important}
.pg-topo{display:flex;align-items:center;gap:14px;padding:20px 16px 20px 20px;border-radius:var(--r-modal);
  background:radial-gradient(120% 150% at 0 0,color-mix(in srgb,var(--azul-fundo) 66%,transparent),transparent 70%),radial-gradient(70% 130% at 100% 100%,color-mix(in srgb,var(--azul) 46%,transparent),transparent 78%),var(--noite)}
.pg-topo>div{flex:1;min-width:0}
.pg h2{font-size:18px;font-weight:500;line-height:24px;letter-spacing:-.02em;outline:0}
.pg-topo p{margin-top:2px;font-size:14px;line-height:20px;color:var(--text)}
.pg-x{display:grid;place-items:center;flex:none;align-self:flex-start;width:32px;height:32px;border-radius:var(--r-chip);color:var(--text)}
.pg-x:hover{background:color-mix(in srgb,var(--text-forte) 12%,transparent);color:var(--text-forte)}.pg-x svg{width:18px;height:18px}
.pg-corpo{padding:20px 12px 12px}
.pg-campo{display:grid;gap:6px;margin-top:14px;font-size:13px;line-height:18px;color:var(--text)}
.pg-par{display:grid;grid-template-columns:1fr 1fr;gap:0 8px}.pg-todo{grid-column:1/-1}
.pg-campo input{width:100%;height:48px;padding:0 14px;border:1px solid transparent;border-radius:12px;background:color-mix(in srgb,var(--text-forte) 7%,transparent);font:inherit;font-size:16px;color:var(--text-forte)}
.pg-campo input::placeholder{color:var(--text-3)}
.pg-formas{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0;border:0}
.pg-formas legend{margin-bottom:8px;padding:0;font-size:13px;line-height:18px;color:var(--text)}
.pg-formas label{position:relative;cursor:pointer}
.pg-formas input{position:absolute;inset:0;opacity:0;cursor:pointer}
.pg-formas span{display:grid;align-content:start;height:100%;padding:14px;border:1.5px solid transparent;border-radius:var(--r-modal);background:color-mix(in srgb,var(--text-forte) 7%,transparent);transition:border-color .15s,background .15s}
.pg-formas svg{width:22px;height:22px;margin-bottom:10px;color:var(--text)}
.pg-formas b{font-size:15px;font-weight:500;line-height:20px}
.pg-formas small{font-size:12px;line-height:16px;color:var(--text)}
.pg-formas input:checked+span{border-color:var(--azul);background:color-mix(in srgb,var(--azul) 14%,transparent)}
.pg-formas input:checked+span svg{color:var(--azul-gelo)}
.pg-erro{font-size:13px;line-height:20px;color:var(--erro,#ff8a80)}.pg-erro:not(:empty){margin-top:12px}
.pg .pn-bt{width:100%;margin-top:18px}.pg .pg-sim{background:var(--text-forte);font-weight:600;color:var(--noite)!important}.pg .pg-sim:hover:not(:disabled){background:var(--text)}.pg .pg-sim:disabled{opacity:.7}
.pg-dica{margin-top:12px!important;font-size:12px;line-height:17px;text-align:center;text-wrap:balance;color:var(--text)}
.pg-pix{display:grid;justify-items:center;text-align:center;font-size:14px;line-height:20px;color:var(--text)}
.pg-pix>p{max-width:260px;text-wrap:balance}
.pg-qr{margin:4px 0 16px;padding:12px;border-radius:var(--r-modal);background:var(--text-forte)}.pg-qr img{display:block}
.pg-espera{display:flex;align-items:center;gap:9px;max-width:none!important;margin-top:14px!important;font-size:13px}
.pg-espera::before{content:"";flex:none;width:8px;height:8px;border-radius:50%;background:var(--azul);animation:pg-pulsa 1.6s ease-in-out infinite}
@keyframes pg-pulsa{50%{opacity:.3;transform:scale(.7)}}
.pg-certo{display:grid;place-items:center;width:72px;height:72px;margin:16px 0 8px;border-radius:50%;background:color-mix(in srgb,var(--azul) 18%,transparent);color:var(--azul-gelo)}.pg-certo svg{width:34px;height:34px}
@media (prefers-reduced-motion:reduce){.pg-espera::before{animation:none}.pg-formas span{transition:none}}
.pg :is(input,button):focus-visible,.pg-formas input:focus-visible+span,.pg-sit button:focus-visible{outline:0;box-shadow:var(--anel-foco)}`;

// Corre dentro do script de painel-planos.js, que já tem $$, P, ok, ciclo e pinta()
const js = (assinatura, planos) => `
    var S=${J(assinatura || { acesso: false })},FALTAM=${J(!!(assinatura && assinatura.pagoAte && pixVencendo(assinatura)))};
    var N=${J({ basic: { nome: 'Basic', v: require('./planos').PLANOS.basic.mensal }, ...Object.fromEntries(planos.map((p) => [p.id, { nome: p.nome, v: p.preco }])) })};
    var $=function(s){return document.querySelector(s)},pg=$('#pg'),sit=$('#pg-sit'),escolha=null,semCampos=false,pagando=false,espera=0,mudou=false;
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
      var R=S.reembolso,aberto=R&&(R.estado==='pedido'||R.estado==='andamento');
      if(S.reembolsoAte&&!aberto){t+=' Dá para pedir reembolso até '+dataBr(S.reembolsoAte)+'.';bs.push(['Pedir reembolso','reembolso']);}
      if(aberto&&R.estado==='pedido'&&S.acesso&&S.estado!=='cortesia')t='Reembolso de '+reais.format(R.valor)+' pedido em '+dataBr(R.em)+'. O plano '+N[S.plano].nome+' continua até o dinheiro ser devolvido, e nada mais será cobrado.';
      else if(aberto)t='Reembolso de '+reais.format(R.valor)+' pedido em '+dataBr(R.em)+'. O dinheiro volta pelo mesmo meio do pagamento. '+t;
      else if(R&&R.estado==='negado'&&S.estado==='cancelada')t='O pedido de reembolso de '+reais.format(R.valor)+' foi negado em '+dataBr(R.em)+'. '+t;
      else if(R&&R.estado==='reembolsado'&&!S.acesso)t='Reembolso de '+reais.format(R.valor)+' feito em '+dataBr(R.em)+'. No cartão, pode levar até 10 dias úteis para aparecer. '+t;
      if(S.aguardando){t+=(t?' ':'')+'Pagamento do '+N[S.aguardando.plano].nome+' em aberto.';bs=bs.filter(function(b){return b[1]!=='fatura'});bs.unshift(['Continuar o pagamento','fatura']);}
      sit.append(t);bs.forEach(function(x){var b=document.createElement('button');b.type='button';b.textContent=x[0];b.onclick=function(){x[1]==='fatura'?abreFatura(b):x[1]==='reembolso'?reembolsa(b):cancela(b)};sit.append(b);});
      sit.hidden=!t;}
    function tela(id){['pg-form','pg-pix','pg-conferir','pg-feito'].forEach(function(x){$('#'+x).hidden=x!==id});}
    function topo(plano,titulo,texto){
      var ic=($('.pn-ic.pn-'+plano)||$('.pn-ic')).cloneNode(true);ic.id='pg-ic';$('#pg-ic').replaceWith(ic);
      $('#pg-t').textContent=titulo;$('#pg-resumo').textContent=texto;}
    function feito(plano){mudou=true;tela('pg-feito');topo(plano,'Pagamento confirmado','O seu plano está em dia.');$('#pg-t').focus();}
    // O pagamento caiu quando a assinatura que esperava deixa de esperar ou, na renovação, quando o vencimento avança
    function olha(plano,esperava){espera=setTimeout(function(){
      if(document.hidden)return olha(plano,esperava);
      chama(null,true).then(function(n){
        if(!pg.open)return;
        if(!n.acesso||n.estado==='cortesia'||n.aguardando||!(esperava||n.pagoAte!==S.pagoAte))return olha(plano,esperava);
        feito(plano);},function(){if(pg.open)olha(plano,esperava);});},5000);}
    function mostra(j,plano,esperava){
      if(j.pago)return feito(plano);
      mudou=true;
      if(j.pix){
        tela('pg-pix');topo(plano,'Pague com Pix',reais.format(j.pix.valor));
        $('#pg-qr').src='data:image/png;base64,'+j.pix.imagem;$('#pg-espera').textContent='Esperando o pagamento';
        $('#pg-copia').onclick=function(){var b=this;navigator.clipboard.writeText(j.pix.codigo).then(function(){b.textContent='Código copiado';setTimeout(function(){b.textContent='Copiar código Pix'},2500);},function(){prompt('Copie o código Pix:',j.pix.codigo);});};
      }else{tela('pg-conferir');topo(plano,'Quase lá','Pagamento em análise');}
      if(!pg.open)pg.showModal();$('#pg-t').focus();olha(plano,esperava);}
    pg.onclose=function(){clearTimeout(espera);if(mudou)location.reload();};$('#pg-fim').onclick=function(){pg.close()};
    function abreFatura(b){b.disabled=true;chama({acao:'fatura'}).then(function(j){b.disabled=false;
        if(j.pix)mostra(j,(S.aguardando||S).plano,!!S.aguardando);
        else if(S.aguardando)abre(S.aguardando.plano,S.aguardando.ciclo,S.aguardando.contas,'cartao');
        else abrePagar(j.cartao.valor);},function(e){ok.textContent=e.message;b.disabled=false;});}
    function cancela(b){
      if(!confirm(S.estado==='ativa'?'Cancelar a assinatura? Você continua usando o plano até '+dataBr(S.pagoAte)+', o fim do período que já pagou, e nada mais será cobrado. O valor pago não volta.':'Cancelar a assinatura? A fatura em aberto deixa de existir.'))return;
      b.disabled=true;chama({acao:'cancelar'}).then(function(){location.reload()},function(e){ok.textContent=e.message;b.disabled=false;});}
    function reembolsa(b){
      if(!confirm('Pedir o reembolso? Você continua usando o plano até o dinheiro ser devolvido, e nada mais será cobrado. Na devolução, o plano termina e os posts agendados não saem. O valor volta pelo mesmo meio do pagamento.'))return;
      b.disabled=true;chama({acao:'reembolso'}).then(function(){location.reload()},function(e){ok.textContent=e.message;b.disabled=false;});}
    function resumo(){
      if(escolha.plano==='basic')escolha.contas=Math.max(1,Math.min(50,parseInt($('#pg-contas').value,10)||1));
      var v=reais.format(total(escolha))+(escolha.ciclo==='anual'?' por ano':' por mês');
      $('#pg-resumo').textContent=semCampos?'A troca vale a partir de '+dataBr(S.pagoAte)+', por '+v+'. Até lá, nada muda e nada é cobrado.'
        :v+'.'+(S.estado==='ativa'?' Vale assim que o pagamento cair. O que você não usou do plano atual vira desconto nesta primeira cobrança.':'');}
    function textos(){var pix=$('[name=forma]:checked').value==='pix';
      $$('[data-cartao]').forEach(function(x){x.hidden=pix});
      $('#pg-nome-t').textContent=pix?'Nome completo ou razão social':'Nome como está no cartão';$('#pg-doc-t').textContent=pix?'CPF ou CNPJ':'CPF ou CNPJ do titular';
      $('#pg-sim').textContent=pix?'Gerar QR Code':'Pagar com cartão';
      $('#pg-dica').textContent=pix?'O QR Code aparece aqui mesmo. Não guardamos o seu CPF ou CNPJ.':'O pagamento é processado pelo Asaas. O Perseu não guarda os dados do cartão.';}
    $$('[name=forma]').forEach(function(i){i.onchange=textos});
    // Renovação no cartão que não passou: só os dados do cartão, sem escolher plano nem forma
    function abrePagar(valor){pagando=true;semCampos=false;escolha={plano:S.plano,ciclo:S.ciclo,contas:S.contas};
      $('#pg-campos').hidden=false;$('#pg-formas').hidden=$('#pg-contas-c').hidden=true;$('[name=forma][value=cartao]').checked=true;$('#pg-erro').textContent='';
      tela('pg-form');topo(S.plano,'Pagar o plano '+N[S.plano].nome,reais.format(valor));textos();pg.showModal();}
    function abre(plano,cicloNovo,contas,forma){
      pagando=false;$('#pg-formas').hidden=false;
      escolha={plano:plano,ciclo:cicloNovo,contas:contas||1};
      $('#pg-contas').value=escolha.contas;$('#pg-contas-c').hidden=plano!=='basic';
      var sobe=S.estado!=='ativa'||mensal(escolha)>mensal(S)||(mensal(escolha)===mensal(S)&&cicloNovo==='anual'&&S.ciclo==='mensal');
      semCampos=!sobe;$('#pg-campos').hidden=semCampos;
      var fica=semCampos&&plano===S.plano&&cicloNovo===S.ciclo;
      tela('pg-form');topo(plano,(fica?'Continuar no ':semCampos?'Mudar para o ':'Assinar o ')+N[plano].nome+' '+cicloNovo,'');
      $('#pg-erro').textContent='';
      $('[name=forma][value='+(forma==='cartao'?'cartao':'pix')+']').checked=true;
      if(semCampos){$('#pg-sim').textContent=fica?'Desistir da troca':'Agendar a troca';$('#pg-dica').textContent='';}else textos();
      resumo();if(fica)$('#pg-resumo').textContent='A troca agendada é desfeita e o seu plano segue como está.';pg.showModal();}
    $('#pg-contas').oninput=resumo;$('#pg-nao').onclick=function(){pg.close()};
    $('#pg-doc').oninput=function(){var d=this.value.replace(/\\D/g,'').slice(0,14);
      this.value=d.length<=11?d.replace(/(\\d{3})(?=\\d)/,'$1.').replace(/(\\d{3}\\.\\d{3})(?=\\d)/,'$1.').replace(/(\\.\\d{3}\\.\\d{3})(?=\\d)/,'$1-'):d.replace(/^(\\d{2})(\\d{3})(\\d{3})(\\d{4})(\\d*)$/,function(_,a,b,c,e,f){return a+'.'+b+'.'+c+'/'+e+(f?'-'+f:'')});};
    var mascara=function(id,tam,f){$(id).oninput=function(){this.value=f(this.value.replace(/\\D/g,'').slice(0,tam));};};
    mascara('#pg-numero',19,function(d){return d.replace(/(\\d{4})(?=\\d)/g,'$1 ')});
    mascara('#pg-validade',4,function(d){return d.replace(/^(\\d{2})(?=\\d)/,'$1/')});
    mascara('#pg-cvv',4,function(d){return d});
    mascara('#pg-cep',8,function(d){return d.replace(/^(\\d{5})(?=\\d)/,'$1-')});
    mascara('#pg-telefone',11,function(d){return d.replace(/^(\\d{2})(\\d{4,5})(\\d{4})$/,'($1) $2-$3')});
    $('#pg-form').onsubmit=function(ev){ev.preventDefault();var b=$('#pg-sim'),txt=b.textContent,forma=$('[name=forma]:checked').value,v=function(id){return $(id).value};
      b.disabled=true;b.textContent='Um momento…';$('#pg-erro').textContent='';
      var corpo={acao:pagando?'pagar':'assinar',plano:escolha.plano,ciclo:escolha.ciclo,contas:escolha.contas,forma:forma,nome:v('#pg-nome'),documento:v('#pg-doc')};
      if(forma==='cartao')corpo.cartao={numero:v('#pg-numero'),validade:v('#pg-validade'),cvv:v('#pg-cvv'),cep:v('#pg-cep'),endereco:v('#pg-endereco'),telefone:v('#pg-telefone')};
      chama(corpo).then(function(j){if('agendado' in j)location.href=location.pathname;else mostra(j,escolha.plano,!pagando);},function(e){$('#pg-erro').textContent=e.message;b.disabled=false;b.textContent=txt;});};
    $$('[data-plano]').forEach(function(b){b.onclick=function(){abre(b.dataset.plano,ciclo,1)}});
    pinta();pintaSit();
    var q=new URLSearchParams(location.search);
    if(N[q.get('assinar')]&&(!S.acesso||S.estado==='cortesia')){history.replaceState(null,'',location.pathname);ciclo=q.get('ciclo')==='anual'?'anual':'mensal';pinta();abre(q.get('assinar'),ciclo,parseInt(q.get('contas'),10)||1,q.get('forma'));}
    `;

module.exports = { situacao, janela, css, js, pendencia };

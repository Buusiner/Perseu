// Planos: três cartões lado a lado, com o recomendado em destaque. O Basic só aparece na criação da conta.
// Os planos, preços, limites e ícones são os mesmos do passo 11 da criação da conta (site/assets/comecar/app.js): mudou lá, muda aqui.
// Enquanto o acesso é livre (onboarding.js), trocar de plano vale na hora, sem pagamento; com a cobrança ligada, quem cuida é painel-pagamento.js: o administrador troca sem pagar e os outros pagam o plano escolhido.
const pagamento = require('./painel-pagamento');
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const PLANOS = [
  { id: 'pro', nome: 'Pro', preco: 249, por: '/ mês', txt: 'Para postar todo dia sem cuidar de cada post.', tem: ['2 contas incluídas', 'Até 5 vídeos por dia', '3 agentes', 'Postagem automática', 'Um vídeo nas 2 contas'] },
  { id: 'plus', nome: 'Plus', preco: 449, por: '/ mês', txt: 'Para testar em mais contas ao mesmo tempo.', tem: ['Tudo do Pro', '4 contas incluídas', 'Até 10 vídeos por dia', '6 agentes', 'Um vídeo nas 4 contas'] },
  { id: 'ultra', nome: 'Business', preco: 899, por: '/ mês', txt: 'Para distribuir em muitas contas todo dia.', tem: ['Tudo do Plus', '8 contas incluídas', 'Até 15 vídeos por dia', 'Agentes sem limite', 'Um vídeo nas 8 contas'] },
];
const DESTAQUE = 'pro';

// A logo do Perseu com 6 e 9 ramos acesos; o Business tem a caneta-tinteiro
const RAMO = 'M9.07 11.38C8.95 11.01 8.33 10.05 8.38 9.17C8.42 8.28 8.75 7.04 9.36 6.06C9.96 5.08 10.9 3.95 12 3.3C13.1 2.65 15.31 2.36 15.97 2.17';
const logoPerseu = (acesos) => `<g fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round">${Array.from({ length: 9 }, (_, i) => `<path d="${RAMO}" transform="rotate(${i * 40} 12 12)"${i < acesos ? '' : ' opacity=".32"'}/>`).join('')}</g><circle cx="12" cy="12" r="3.9"/>`;
const ICONES = {
  pro: logoPerseu(6),
  plus: logoPerseu(9),
  ultra: '<g transform="rotate(45 12 12)"><path d="M12-3.2h-.8A2.7 2.7 0 0 0 8.5-.5v12.3H12z"/><path d="M12-3.2h.8A2.7 2.7 0 0 1 15.5-.5v12.3H12z" opacity=".6"/><rect x="8.5" y="12.7" width="7" height="1.8" rx=".5"/><path fill-rule="evenodd" d="M9.3 15.4h5.4l1.5 3.5c-.6 3.2-2.1 5.9-4.2 8.3-2.1-2.4-3.6-5.1-4.2-8.3zM12 18.1a1.25 1.25 0 0 0-.4 2.43V25.5h.8v-4.97A1.25 1.25 0 0 0 12 18.1z"/></g>',
};
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5L19.5 7"/></svg>';

function paginaPlanos({ plano, livre, base, assinatura, nome, email, admin, precoTeste }) {
  const planos = precoTeste ? PLANOS.map((p) => (p.id === 'ultra' ? { ...p, preco: precoTeste } : p)) : PLANOS;
  const atual = plano.escolhido || '';
  const anual = plano.ciclo === 'anual';
  const preco = (p) => `<p class="pn-preco"><sup>R$</sup><b data-preco="${p.id}">${p.preco}</b><span>${p.por}</span><small data-ano="${p.id}"></small></p>`;
  const botao = (p) => `<button class="pn-bt" type="button" data-plano="${p.id}">Escolher ${p.nome}</button>`;
  const topo = (p) => `
            <div class="pn-topo"><span class="pn-ic pn-${p.id}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONES[p.id]}</svg></span>${p.id === DESTAQUE ? '<span class="pn-selo">Recomendado</span>' : ''}</div>
            <h2>Plano ${p.nome}</h2>
            ${preco(p)}
            <p class="pn-txt">${p.txt}</p>
            ${botao(p)}`;
  const lista = (p) => `<ul>${p.tem.map((t) => `<li>${CHECK}${t}</li>`).join('')}</ul>`;
  const cartao = (p) => p.id === DESTAQUE
    ? `<article class="pn-card pn-destaque"><div class="pn-brilho">${topo(p)}</div>${lista(p)}</article>`
    : `<article class="pn-card">${topo(p)}${lista(p)}</article>`;

  const html = `
    <div class="pn">
      <div class="pn-meio">
        <header class="pn-cab">
          <span class="pn-chip">Planos</span>
          <h1>Um plano para <span class="pn-pontos">cada fase</span><br>do seu app</h1>
          <p>Todos têm calendário, métricas e chat com os agentes. Muda quantas contas e quanto o Perseu faz por você.</p>
        </header>
        <div class="pn-ciclo" role="group" aria-label="Forma de cobrança">
          <button type="button" data-ciclo="mensal" aria-pressed="${!anual}">Mensal</button>
          <button type="button" data-ciclo="anual" aria-pressed="${anual}">Anual<span class="pn-selo">Pague 10, use 12</span></button>
        </div>
        <p class="pn-ok" id="pn-ok" role="status">${atual === 'basic' ? 'Hoje você está no plano Basic.' : ''}</p>
        ${livre ? '' : pagamento.situacao}
        <div class="pn-cards">${planos.map(cartao).join('')}</div>
        <p class="pn-nota">A publicação começa quando a conexão da sua conta for liberada.${livre ? '<br>O pagamento online ainda não está no ar. Nada é cobrado agora.' : ''}</p>
      </div>
    </div>${livre ? '' : pagamento.janela({ nome, email, logo: logoPerseu(9) })}`;

  const css = `
.pn{--noite:#0D0D0D;--borda:linear-gradient(150deg,var(--azul) 0%,color-mix(in srgb,var(--azul) 30%,transparent) 38%,color-mix(in srgb,var(--azul-gelo) 40%,transparent) 66%,var(--text-forte) 100%);
  flex:1;min-height:0;overflow:auto;container:pn/inline-size;color:var(--text-forte)}
.pn :is(h1,h2,p,ul){margin:0}
.pn-meio{display:flex;flex-direction:column;align-items:center;padding:44px 24px 64px}
.pn-cab{display:flex;flex-direction:column;align-items:center;text-align:center}
.pn-chip{display:grid;place-items:center;height:33px;padding:0 16px;border:1px solid rgba(255,255,255,.3);border-radius:var(--r-chip);font-size:12px;line-height:16px}
.pn-cab h1{margin-top:16px;font-size:48px;font-weight:400;line-height:54px;letter-spacing:-.04em;color:var(--text);text-wrap:balance}
/* O mesmo pontilhado dos títulos da landing (.lp-pontos, em landing.css) */
.pn-pontos{color:transparent;font-weight:500;background:radial-gradient(circle,var(--text-forte) .9px,transparent 1.15px) 0 0/2.6px 2.6px;background-clip:text;-webkit-background-clip:text}
.pn-cab p{max-width:350px;margin-top:20px;font-size:14px;line-height:19px;color:var(--text);text-wrap:balance}
.pn-ciclo{display:flex;gap:4px;margin:36px 0 10px;padding:5px 7px;border:1px solid rgba(255,255,255,.16);border-radius:var(--r-moldura)}
.pn-ciclo button{display:inline-flex;align-items:center;gap:15px;height:43px;padding:0 21px;border-radius:17px;font-size:14px;line-height:20px;color:var(--text);transition:background .2s,color .2s}
.pn-ciclo button:hover{color:var(--text-forte)}
.pn-ciclo button[aria-pressed=true]{background:var(--noite);color:var(--text-forte)}
.pn-selo{flex:none;display:inline-grid;place-items:center;height:28px;padding:0 13px;border:1px solid transparent;border-radius:var(--r-chip);font-size:12px;font-weight:500;line-height:16px;letter-spacing:0;white-space:nowrap;color:var(--text-forte);
  background:linear-gradient(165deg,color-mix(in srgb,var(--azul-fundo) 48%,var(--noite)),var(--noite) 60%,color-mix(in srgb,var(--azul-gelo) 22%,var(--noite))) padding-box,var(--borda) border-box}
.pn-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;width:100%;max-width:980px}
.pn-card{display:flex;flex-direction:column;min-width:0;padding:32px 28px 34px;border-radius:var(--r-moldura);background:var(--bg-modal)}
.pn-topo{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:18px}
.pn-ic{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:13px;color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -2px 4px rgba(0,0,0,.12)}
.pn-ic svg{width:32px;height:32px;overflow:visible}
.pn-pro{background:linear-gradient(160deg,#5aa2f2,#0F4DBC)}
.pn-plus{background:linear-gradient(160deg,#a56bff,#5a1fd1)}
.pn-ultra{background:linear-gradient(160deg,#ffab66,#e0591b)}.pn-ultra svg{width:27px;height:27px}
.pn-card h2{font-size:20px;font-weight:500;line-height:28px;letter-spacing:-.02em;white-space:nowrap}
.pn-preco{position:relative;display:flex;align-items:flex-end;margin-top:13px!important;white-space:nowrap}
.pn-preco sup{align-self:flex-start;margin-right:3px;font-size:18px;font-weight:600;line-height:24px}
.pn-preco b{font-size:42px;font-weight:600;line-height:46px;letter-spacing:-.045em}
.pn-preco span{margin:0 0 6px 5px;font-size:12px;line-height:16px;color:var(--text)}
.pn-preco small{position:absolute;top:100%;left:0;font-size:12px;line-height:16px;color:var(--text-3)}
.pn-txt{font-size:14px;line-height:18.5px;color:var(--text)}
.pn-nota{margin-top:20px!important;font-size:12px;line-height:16px;text-align:center;color:var(--text-2)}
.pn-cards .pn-txt{min-height:37px;max-width:210px;margin-top:24px;text-wrap:balance}
.pn-bt{flex:none;height:52px;margin-top:20px;padding:0 10px;border:1px solid transparent;border-radius:var(--r-chip);background:color-mix(in srgb,var(--text-forte) 11%,transparent);font-size:15.5px;font-weight:500;letter-spacing:-.015em;color:var(--text-forte);white-space:nowrap;transition:background .15s,transform .15s}
.pn .pn-bt:hover:not(:disabled){background:color-mix(in srgb,var(--text-forte) 18%,transparent)}.pn-bt:active:not(:disabled){transform:scale(.985)}
.pn .pn-bt:disabled{border-color:rgba(255,255,255,.22);background:none;color:var(--text);cursor:default}
.pn .pn-bt[aria-busy=true]{opacity:.7}
.pn :is(a,button):focus-visible{outline:0;box-shadow:var(--anel-foco)}
.pn-card ul{display:grid;gap:16px;padding:40px 0 0;list-style:none;font-size:13.5px;line-height:19px;color:var(--text)}
.pn-card li{display:flex;gap:7px}.pn-card li svg{flex:none;width:13px;height:13px;margin-top:3px;color:var(--text-forte)}
.pn-destaque{padding:8px 8px 34px}
.pn-brilho{display:flex;flex-direction:column;padding:22.5px 18.5px 20px;border:1.5px solid transparent;border-radius:var(--r-modal);
  background:radial-gradient(120% 78% at 0 0,color-mix(in srgb,var(--azul-fundo) 66%,transparent),color-mix(in srgb,var(--azul-fundo) 24%,transparent) 42%,transparent 70%) padding-box,radial-gradient(95% 70% at 100% 100%,color-mix(in srgb,var(--azul-gelo) 88%,transparent),color-mix(in srgb,var(--azul) 52%,transparent) 36%,transparent 78%) padding-box,linear-gradient(var(--noite),var(--noite)) padding-box,var(--borda) border-box}
.pn-brilho .pn-bt:not(:disabled){background:var(--text-forte);font-weight:600;color:var(--noite)!important}.pn .pn-brilho .pn-bt:hover:not(:disabled){background:var(--text)}
.pn-destaque ul{padding:18.5px 20px 0}
.pn .pn-ok{min-height:20px;margin-bottom:20px;font-size:14px;line-height:20px;text-align:center;color:var(--text)}
@container pn (max-width:779px){.pn-cards{grid-template-columns:minmax(0,400px);justify-content:center}.pn-cards .pn-txt{max-width:none;min-height:0}}
@container pn (max-width:520px){.pn-meio{padding:32px 16px 48px}.pn-cab h1{font-size:36px;line-height:41px}.pn-ciclo button{gap:9px;padding:0 14px}.pn-selo{padding:0 10px}}
@media (prefers-reduced-motion:reduce){.pn-bt,.pn-ciclo button{transition:none}.pn-bt:active:not(:disabled){transform:none}}${livre ? '' : pagamento.css}`;

  const js = `<script>
(function(){
  var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))},ok=document.querySelector('#pn-ok');
  var P=${J(planos.map(({ id, nome, preco: v }) => ({ id, nome, v })))},atual=${J(atual)},cicloAtual=${J(anual ? 'anual' : 'mensal')},ciclo=cicloAtual,LIVRE=${J(!!livre)},PREVIA=${J(base !== '/painel')},indo='';
  var brl=new Intl.NumberFormat('pt-BR');
  function pinta(){var ano=ciclo==='anual';
    P.forEach(function(p){
      document.querySelector('[data-preco='+p.id+']').textContent=ano?Math.round(p.v*10/12):p.v;
      document.querySelector('[data-ano='+p.id+']').textContent=ano?'R$ '+brl.format(p.v*10)+' por ano':'';
      var b=document.querySelector('[data-plano='+p.id+']'),seu=p.id===atual;
      if(!LIVRE)seu=seu&&ciclo===cicloAtual&&!(S&&S.proximo);
      b.disabled=seu||!!indo;b.setAttribute('aria-busy',indo===p.id);b.textContent=indo===p.id?'Trocando…':seu?'Seu plano atual':(atual?'Mudar para ':'Escolher ')+p.nome;});
    $$('[data-ciclo]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.ciclo===ciclo)});}
  $$('[data-ciclo]').forEach(function(b){b.onclick=function(){ciclo=b.dataset.ciclo;pinta();};});
  // Relê o cadastro antes de gravar, para trocar só o plano e não passar por cima do resto
  function salva(id){
    if(PREVIA)return Promise.resolve();
    return fetch('/api/onboarding',{headers:{accept:'application/json'}}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(o){
      if(!o.linha)throw 0;var d=o.linha.dados||{};
      d.plano=Object.assign({basicContas:1},d.plano,{id:id,escolhido:id,ciclo:ciclo,status:'ativo',gratis:true,liberado_em:new Date().toISOString()});
      return fetch('/api/onboarding',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({passo:o.linha.passo,dados:d})});
    }).then(function(r){if(!r.ok)throw 0;});}
  if(!LIVRE){${livre ? '' : pagamento.js(assinatura, planos, admin)}return;}
  $$('[data-plano]').forEach(function(b){b.onclick=function(){
    var p=P.filter(function(x){return x.id===b.dataset.plano})[0];indo=p.id;ok.textContent='';pinta();
    salva(p.id).then(function(){atual=p.id;ok.textContent='Pronto: agora você está no plano '+p.nome+'.'+(PREVIA?' (Na prévia, a troca não é salva.)':'');
      var m=document.querySelector('.ws-atual small');if(m)m.textContent='Plano '+p.nome;},
      function(){ok.textContent='Não deu para trocar de plano agora. Tente de novo.';}).then(function(){indo='';pinta();});};});
  pinta();
})();
</script>`;

  return { html, css, js };
}

module.exports = { paginaPlanos };

// O suporte em todas as páginas do painel: mostra os atendimentos abertos na categoria Suporte da lateral, acima do
// Chat (sem nenhum aberto, ela some), e avisa quando a equipe responde. Entrega window.perseuSuporte, que Configurações e a página do atendimento usam.
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const FONE = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2M4.5 12.5h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-3a1 1 0 0 1 1-1zM19.5 12.5h-1a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2 2 2 0 0 0 2-2v-3a1 1 0 0 0-1-1zM18.5 18.5c0 1.5-1.5 2.5-4 2.5"/></svg>';

const css = `
.su-av{display:grid;place-items:center;flex:none;width:34px;height:34px;border-radius:50%;background:var(--azul-fundo);color:var(--text-forte)}.su-av .ic{width:18px;height:18px}
.conversa>.su-av{margin-left:-2px}.lado .su-av .ic{width:18px;height:18px}
.compacta .lado .lado-suporte .nav{height:36px;padding:0 2px}.compacta .lado .lado-suporte .conversa>.su-av{width:28px;height:28px;margin:0;opacity:1}.compacta .lado .lado-suporte .conversa>.su-av .ic{width:16px;height:16px;color:inherit}
.compacta .lado .lado-suporte .por-ver{position:absolute;top:2px;right:0}
.cl .conversa>.su-av{width:36px;height:36px;margin:0}.cl .lado-suporte .rot{margin-top:var(--s-4);padding-left:12px}
/* A busca da lateral reabre todos os grupos ao ser limpa */
.lado-suporte:not(:has(.conversa)){display:none}
@media (min-width:801px){.cl .lado-suporte{display:none}}`;

const script = ({ base, email, assuntos }) => `
(function(){
  var API=${J(base === '/painel' ? '/api/auth/suporte' : '/api/suporte-previa')},LINK=${J(base + '/suporte')},K=${J('perseu:suporte:' + (email || ''))},ASSUNTOS=${J(assuntos)},FONE=${J(FONE)};
  var caixas=document.querySelectorAll('.lado-suporte'),desenhado,relogio;
  var atual=location.pathname===LINK?new URLSearchParams(location.search).get('p'):null;
  // guarda = { pedidos, avisados: { id: a última resposta já avisada } }; fica no navegador para a linha aparecer sem esperar o servidor
  function guarda(){try{var g=JSON.parse(localStorage.getItem(K));if(g&&Array.isArray(g.pedidos))return g}catch(e){}return {pedidos:[],avisados:{}};}
  function grava(g){try{localStorage.setItem(K,JSON.stringify(g))}catch(e){}}
  function aberto(p){return p.estado==='aberto';}

  function linha(p){var a=document.createElement('a'),av=document.createElement('span'),t=document.createElement('span'),b=document.createElement('b'),s=document.createElement('small'),i;
    a.className='nav conversa';a.target='_top';a.href=LINK+'?p='+p.id;a.dataset.dica='Suporte';a.title=p.titulo;
    if(p.id===atual){a.classList.add('ativo');a.setAttribute('aria-current','page');}
    av.className='su-av';av.innerHTML=FONE;t.className='conversa-txt';b.textContent=ASSUNTOS[p.assunto]||ASSUNTOS.outros;s.textContent=(p.ultima_de==='pessoa'?'Você: ':'')+p.ultima;t.append(b,s);a.append(av,t);
    if(p.novo){i=document.createElement('i');i.className='por-ver';i.setAttribute('role','img');i.setAttribute('aria-label','Resposta nova');a.append(i);}
    return a;}
  function pinta(){var l=guarda().pedidos.filter(aberto),chave=JSON.stringify([atual,l]);
    if(chave===desenhado)return;desenhado=chave;
    caixas.forEach(function(caixa){var foco=caixa.contains(document.activeElement)&&document.activeElement.href;
      caixa.hidden=!l.length;caixa.lastElementChild.replaceChildren.apply(caixa.lastElementChild,l.map(linha));
      if(foco)caixa.querySelectorAll('a').forEach(function(a){if(a.href===foco)a.focus()});});}

  function pede(busca,corpo){return fetch(API+(busca||''),corpo?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(corpo)}:{cache:'no-store'})
    .catch(function(){throw new Error('Sem internet. Tente de novo.')})
    .then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(r.ok)return j;var e=new Error(j.erro||'Não deu certo agora. Tente de novo.');e.st=r.status;throw e;});});}
  // Quem está com o atendimento aberto na tela já vê a resposta chegar
  function avisa(pedidos){var g=guarda();
    pedidos.forEach(function(p){if(!p.novo||g.avisados[p.id]===p.ultima_em||(p.id===atual&&!document.hidden))return;
      g.avisados[p.id]=p.ultima_em;perseuAviso({titulo:'O suporte respondeu',cor:'var(--azul)',texto:p.ultima,link:LINK+'?p='+p.id,rotulo:'Abrir o atendimento',id:'suporte-'+p.id});});
    g.pedidos=pedidos;grava(g);}
  function busca(){clearTimeout(relogio);
    return pede().then(function(j){avisa(j.pedidos);pinta();dispatchEvent(new CustomEvent('perseu:suporte',{detail:j.pedidos}));return j.pedidos;})
      // Só segue conferindo quem tem atendimento aberto
      .finally(function(){clearTimeout(relogio);if(guarda().pedidos.some(aberto))relogio=setTimeout(function(){busca().catch(function(){});},30000);});}

  window.perseuSuporte={pede:pede,busca:busca,assunto:function(p){return ASSUNTOS[p.assunto]||ASSUNTOS.outros},
    numero:function(p){return 'Nº '+p.id.slice(0,8).toUpperCase()},dia:function(s){return new Date(s).toLocaleDateString('pt-BR')},
    abre:function(id){atual=id;pinta();}};
  pinta();busca().catch(function(){});
  addEventListener('storage',function(e){if(e.key===K)pinta()});
})();`;

module.exports = { css, script, FONE };

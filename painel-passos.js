// Cartão "Primeiros passos" da barra lateral.
// O servidor sabe da marca, dos agentes, das respostas, do time e do plano (dados da conta). Conta conectada e vídeo
// agendado ficam só no navegador (Contas e Calendário), então o script confere os dois e refaz a conta.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const BOLINHAS = `<svg class="passo-falta" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${[1, 0.85, 0.75, 0.62, 0.52, 0.42, 0.3, 0.16].map((op, i) => {
  const a = (i * Math.PI) / 4;
  return `<circle cx="${(12 + 7.7 * Math.sin(a)).toFixed(1)}" cy="${(12 - 7.7 * Math.cos(a)).toFixed(1)}" r="2.3" opacity="${op}"/>`;
}).join('')}</svg>`;
const CHECK = '<svg class="passo-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/></svg>';

const css = `
.lado-pe{flex:none;padding:10px 13px 10px 14px}
.lado.buscando .lado-pe{display:none}
.cartao{display:flex;flex-direction:column;padding:12px 6px 8px;border:1px solid var(--line);border-radius:10px;background:var(--bg-elev)}
.cartao[hidden]{display:none}
.cartao-t{display:flex;align-items:center;gap:10px;margin:0 9px 8px;font-size:14px;font-weight:500;line-height:20px;color:var(--text-forte)}
.cartao-t svg{flex:none;width:14px;height:14px;transform:rotate(-90deg)}
.cartao-t span{margin-left:auto;font-size:13px;font-weight:400;color:var(--text-3);font-variant-numeric:tabular-nums}
.cartao-lista{display:flex;flex-direction:column;gap:2px;max-height:min(222px,calc(100vh - 430px));margin:0;padding:0;overflow:auto;list-style:none}
.passo{display:flex;align-items:center;gap:10px;height:30px;padding:0 9px;border-radius:8px;font-size:14px;font-weight:500;line-height:20px;color:var(--text-3);transition:background .15s,color .15s}
.passo svg{flex:none;width:12px;height:12px;margin:0 1px}
.passo span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.passo:hover{background:var(--bg-elev-2);color:var(--text)}
.passo-ok{color:var(--azul)}
li:not(.feito)>.passo .passo-ok,.feito>.passo .passo-falta{display:none}
.feito>.passo span{text-decoration:line-through}
.cartao:not(.todos) li:nth-child(n+6){display:none}
.cartao-mais{align-self:flex-start;height:28px;margin:2px 0 0 3px;padding:0 6px;border-radius:8px;font-size:13px;font-weight:500;line-height:20px;color:var(--azul);transition:color .15s}
.cartao-mais:hover{color:var(--azul-ceu)}
@media (prefers-reduced-motion:reduce){.passo,.cartao-mais{transition:none}}
`;

// feitas: { marca, agentes, time, plano, rede }
const tarefasDe = (feitas, base, comecar) => [
  ['marca', 'Criar a marca', 'Nome, cores e tom de voz da sua marca.', comecar],
  ['agentes', 'Escolher os agentes', 'Quem agenda e publica por você.', base + '/agentes'],
  ['time', 'Chamar o time', 'Quem aprova ou edita com você.', comecar],
  ['plano', 'Escolher o plano', 'O plano da sua conta.', base + '/planos'],
  ['rede', 'Conectar uma conta', 'Adicione o @ da sua conta do TikTok.', base + '/contas#tiktok'],
  ['post', 'Agendar o primeiro post', 'Escolha um vídeo e o horário no calendário.', base + '/calendario'],
].map(([id, texto, dica, href]) => ({ id, texto, dica, href, feito: !!feitas[id] }));

// tarefas: [{ id, texto, dica, feito, href }]
function cartao(tarefas) {
  const linha = (t) => `<li data-passo="${t.id}"${t.feito ? ' class="feito"' : ''}><a class="passo" href="${esc(t.href)}" target="_top" title="${esc(t.dica)}">${BOLINHAS}${CHECK}<span>${esc(t.texto)}</span></a></li>`;
  return `
    <div class="lado-pe">
      <section class="cartao" id="lado-passos" aria-labelledby="lado-passos-t">
        <p class="cartao-t"><svg viewBox="0 0 22 22" fill="none" stroke="var(--azul)" stroke-width="3.4" aria-hidden="true"><circle cx="11" cy="11" r="9" opacity=".3"/><circle class="cartao-arco" cx="11" cy="11" r="9" pathLength="100" stroke-dasharray="0 100"/></svg><b id="lado-passos-t">Primeiros passos</b><span class="cartao-pct"></span></p>
        <ul class="cartao-lista">${tarefas.map(linha).join('')}</ul>
        <button class="cartao-mais" type="button" aria-expanded="false">Ver todas as tarefas</button>
      </section>
    </div>`;
}

const script = (email) => `(function(){
  var card=document.getElementById('lado-passos');if(!card)return;
  var DONO=${J(String(email || ''))};
  var K_CONTAS='perseu:contas-destino:'+DONO,K_AGENDOU='perseu:agendou:'+DONO;
  var lista=card.querySelector('.cartao-lista'),mais=card.querySelector('.cartao-mais'),todas=Array.prototype.slice.call(lista.children);
  var contaOficial=lista.querySelector('[data-passo="rede"]').classList.contains('feito');
  function le(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
  function grava(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function marca(id,ok){var li=lista.querySelector('[data-passo="'+id+'"]');if(li)li.classList.toggle('feito',!!ok);}
  function temConta(){var l=le(K_CONTAS);return Array.isArray(l)&&l.some(function(c){return c&&c.rede==='tiktok'&&c.perfil});}

  // O que falta primeiro, depois o que já foi feito
  function pinta(){
    marca('rede',contaOficial||temConta());marca('post',le(K_AGENDOU));
    var feito=function(x){return x.classList.contains('feito')},feitos=todas.filter(feito),pct=Math.round(feitos.length/todas.length*100);
    todas.filter(function(x){return !feito(x)}).concat(feitos).forEach(function(x){lista.appendChild(x)});
    card.querySelector('.cartao-pct').textContent=pct+'%';
    var arco=card.querySelector('.cartao-arco');arco.setAttribute('stroke-dasharray',pct+' 100');arco.style.display=pct?'':'none';
    card.hidden=feitos.length===todas.length;
    dispatchEvent(new Event('perseu:passos-prontos'));}

  // Vídeo agendado: o Calendário guarda no IndexedDB. A resposta fica em cache para o cartão não piscar a cada página.
  function confereAgenda(){if(!window.indexedDB)return;var r=indexedDB.open('perseu-videos',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('videos',{keyPath:'id'});};
    r.onsuccess=function(){var d=r.result,q=d.transaction('videos').objectStore('videos').getAll();
      q.onsuccess=function(){var ok=q.result.some(function(v){return v&&v.dono===DONO&&(v.agendado||v.publicado)});d.close();
        if(ok!==!!le(K_AGENDOU)){grava(K_AGENDOU,ok);pinta();}};
      q.onerror=function(){d.close();};};}
  function confere(){pinta();confereAgenda();}

  mais.onclick=function(){var t=card.classList.toggle('todos');mais.setAttribute('aria-expanded',t);mais.textContent=t?'Ver menos':'Ver todas as tarefas';};

  confere();
  // Contas, Vídeos e Calendário avisam quando algo muda; "storage" cobre as outras abas
  addEventListener('perseu:passos',confere);
  addEventListener('storage',pinta);
  addEventListener('pageshow',function(e){if(e.persisted)confere();});
})();`;

module.exports = { css, tarefasDe, cartao, script };

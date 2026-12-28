// Barra lateral do painel. Medidas tiradas da referência (lateral de 275px):
// itens de 30px a cada 32px, texto em 14px, rótulos em 12px, ícones de 16px e azulejos de 18px.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const MASCOTE = require('./painel-mascote');

const brilho = (x, y, r) => {
  const a = +(r * 0.1).toFixed(2);
  return `<path fill="currentColor" stroke-width="1" d="M${x} ${y - r}Q${x + a} ${y - a} ${x + r} ${y}Q${x + a} ${y + a} ${x} ${y + r}Q${x - a} ${y + a} ${x - r} ${y}Q${x - a} ${y - a} ${x} ${y - r}Z"/>`;
};
const ponto = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;

const ICONES = {
  novo: '<path d="M12 5v14M5 12h14"/>',
  opcoes: '<path stroke-width="2.6" d="M6 12h.01M12 12h.01M18 12h.01"/>',
  conversa: '<path d="M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.2A8 8 0 1 1 20 11.5Z"/>',
  metricas: '<g fill="currentColor" stroke="none"><rect x="3.2" y="3.1" width="7.8" height="7.8" rx="1.9"/><rect x="3.2" y="13" width="7.8" height="7.8" rx="1.9"/><rect x="13" y="13" width="7.8" height="7.8" rx="1.9"/><rect x="13.5" y="3.3" width="6.9" height="6.9" rx="1.5" transform="rotate(45 16.95 6.75)"/></g>',
  postados: '<path d="M5.4 7.4H4.3a.9.9 0 0 0-.9.9v7.4c0 .5.4.9.9.9h1.1M10 5.1h-.9a.9.9 0 0 0-.9.9v12c0 .5.4.9.9.9h.9M13.6 3.2v17.6l5.6-2.6a2 2 0 0 0 1.2-1.8V7.6a2 2 0 0 0-1.2-1.8Z"/>',
  planos: '<path d="M9.6 12.5H5.4a1.5 1.5 0 0 0-1.5 1.5v2.7a1.5 1.5 0 0 0 1.5 1.5h13.5a1.5 1.5 0 0 0 1.5-1.5V9.5A1.5 1.5 0 0 0 18.9 8h-4.3M9.6 18.2V4.9a1.5 1.5 0 0 1 1.5-1.5h2a1.5 1.5 0 0 1 1.5 1.5v13.3"/>',
  videos: '<path d="M11.2 4H5.4A2.4 2.4 0 0 0 3 6.4v9.4a2.4 2.4 0 0 0 2.4 2.4h13.4a2.4 2.4 0 0 0 2.4-2.4v-4.6"/><path d="m6.6 17.8 6-6.2a2.4 2.4 0 0 1 3.3-.1l5 4.4"/>' + ponto(8.2, 9, 1.5) + brilho(18.7, 4.6, 4.2),
  calendario: '<rect x="3.6" y="5" width="16.8" height="15.4" rx="3"/><path d="M3.6 10h16.8M8 2.9V7M16 2.9V7"/>' + ponto(15.6, 15.4, 1.5),
  agente: '<path d="M5 13.2C5 8.4 5.9 4 7.9 4s3 2.5 3.4 4.2h1.4C13.1 6.5 14.1 4 16.1 4S19 8.4 19 13.2c0 4.7-3 7-7 7s-7-2.3-7-7Z"/><path d="M10 12.2v2.6M14 12.2v2.6"/>',
  contas: '<circle cx="8.6" cy="8" r="3.3"/><path d="M2.7 19.2c0-3 2.5-5 5.9-5s5.9 2 5.9 5M15.2 4.9a3.3 3.3 0 0 1 0 6.2M17.3 14.6c2.4.6 4 2.3 4 4.6"/>',
  admin: '<path d="M12 3.2 19.5 6v5.6c0 4.4-3 7.6-7.5 9.2-4.5-1.6-7.5-4.8-7.5-9.2V6z"/><path d="m8.9 11.9 2.2 2.2 4-4.3"/>',
  tarefas: '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.6"/><path d="m8 12.2 2.7 2.7 5.3-5.7"/>',
  buscar: '<circle cx="10.6" cy="10.6" r="6.9"/><path d="m20.2 20.2-4.7-4.7"/>',
  barra: '<rect x="2.2" y="3.6" width="19.6" height="16.8" rx="2.6"/><path d="M11 3.6v16.8M5.4 7.9h2.4M5.4 11.4h2.4M5.4 14.9h2.4"/>',
  seta: '<path d="m5 8.6 7 7 7-7"/>',
  config: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3 5.5 5.5"/><circle cx="12" cy="12" r="6.6"/>',
  ajuda: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.6a2.4 2.4 0 0 1 4.7.8c0 1.6-2.3 2-2.3 3.5"/>' + ponto(12, 16.9, 1.1),
  sair: '<path d="M10 3.6H7a3.1 3.1 0 0 0-3.1 3.1v10.6A3.1 3.1 0 0 0 7 20.4h3M15.4 16.4l4.4-4.4-4.4-4.4M19.6 12H9.4"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n]}</svg>`;

// O desenho de cada um diz o que há na página: calendário com play, pessoas, lista marcada e o personagem dos agentes (FORMAS.gato, em painel.js).
// Azulejos coloridos das ferramentas: a cor base e uma mancha em cada canto (superior direito, inferior direito, inferior esquerdo).
const AZULEJOS = {
  calendario: {
    cores: ['#F46A3C', '#FBB85C', '#F58A4A', '#E4525A'],
    desenho: '<g fill="#fff" stroke="none"><rect x="7.6" y="4" width="2.1" height="4.4" rx="1.05"/><rect x="14.3" y="4" width="2.1" height="4.4" rx="1.05"/><path fill-rule="evenodd" d="M7.6 5.8h8.8a2.6 2.6 0 0 1 2.6 2.6v8a2.6 2.6 0 0 1-2.6 2.6H7.6a2.6 2.6 0 0 1-2.6-2.6v-8a2.6 2.6 0 0 1 2.6-2.6ZM10.3 10.3v5.2c0 .5.5.8 1 .5l4.2-2.6a.6.6 0 0 0 0-1l-4.2-2.6c-.5-.3-1 0-1 .5Z"/></g>',
  },
  contas: {
    cores: ['#1D86E8', '#C0BFF8', '#3487F2', '#D2A9F2'],
    desenho: '<g fill="#fff" stroke="none"><path fill-opacity=".72" d="M15.1 5.9a2.9 2.9 0 1 1 .2 5.7 5 5 0 0 0-.2-5.7ZM16.4 13.1c2.6.2 4.3 2 4.3 4.2 0 .7-.5 1.1-1.2 1.1h-2.2c.2-2.1-.1-3.8-.9-5.3Z"/><circle cx="9.9" cy="8.6" r="3.3"/><path d="M9.9 13.1c3.5 0 5.9 1.9 5.9 4.5 0 .8-.6 1.3-1.4 1.3h-9c-.8 0-1.4-.5-1.4-1.3 0-2.6 2.4-4.5 5.9-4.5Z"/></g>',
  },
  admin: {
    cores: ['#5B3FD6', '#A48BFF', '#7C6CF0', '#4F7BF0'],
    desenho: '<path stroke-width="2" stroke-linejoin="round" d="M12 5.2 17.6 7.3v4.2c0 3.3-2.2 5.7-5.6 6.9-3.4-1.2-5.6-3.6-5.6-6.9V7.3z"/>',
  },
  tarefas: {
    cores: ['#0B9A62', '#6BE0D2', '#1FB4AA', '#54C07F'],
    desenho: '<path stroke-width="2" stroke-linejoin="round" d="m5 8.7 1.6 1.6 2.8-3.2M5 15.7l1.6 1.6 2.8-3.2M12.9 8.7H19M12.9 15.7H19"/>',
  },
  suporte: {
    cores: ['#2B62F0', '#8CCBFF', '#4A8BFF', '#6D7BFA'],
    desenho: '<path stroke-width="1.9" d="M6.6 12.4v-.9a5.4 5.4 0 0 1 10.8 0v.9M17.3 15.8c-.3 1.7-1.6 2.6-3.9 2.6"/><g fill="#fff" stroke="none"><rect x="4.9" y="11.2" width="3.9" height="5.6" rx="1.7"/><rect x="15.2" y="11.2" width="3.9" height="5.6" rx="1.7"/><circle cx="12.7" cy="18.4" r="1.4"/></g>',
  },
  agente: {
    cores: ['#6A38E6', '#EC78EA', '#7A7BF6', '#E274E6'],
    desenho: '<g transform="translate(-.5 -.6) scale(.25)" stroke="none"><path fill="#fff" d="M25 52C25 35 28 22 35 21C41 20 45 28 47 34H53C55 28 59 20 65 21C72 22 75 35 75 52C75 72 64 80 50 80C36 80 25 72 25 52Z"/><path stroke="#6A38E6" stroke-width="7.5" d="M42.5 49v9M57.5 49v9"/></g>',
  },
};
// id: cada cópia na mesma página precisa do seu, senão a que está escondida apaga as cores das outras
const azulejo = (n, id = n) => {
  const { cores: [base, ...manchas], desenho } = AZULEJOS[n];
  const cantos = [[24, 0], [24, 24], [0, 24]];
  return `<svg class="azulejo" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><defs>${
    manchas.map((cor, i) => `<radialGradient id="az-${id}-${i}" gradientUnits="userSpaceOnUse" cx="${cantos[i][0]}" cy="${cantos[i][1]}" r="19"><stop offset=".15" stop-color="${cor}"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient>`).join('')
  }</defs><g stroke="none"><rect width="24" height="24" rx="8" fill="${base}"/>${manchas.map((_, i) => `<rect width="24" height="24" rx="8" fill="url(#az-${id}-${i})"/>`).join('')}</g>${desenho}</svg>`;
};

const css = `
.app{--lado:275px}
.lado{position:relative;z-index:0;grid-column:1;grid-row:1/-1;display:flex;flex-direction:column;width:var(--lado);min-height:0;overflow:hidden;background:var(--bg-fundo)}
.lado .ic{flex:none;width:16px;height:16px}
.lado .azulejo{flex:none;width:18px;height:18px;margin:0 -1px}
.lado [hidden]{display:none!important}
.lado a:focus-visible,.lado button:focus-visible,.lado summary:focus-visible{outline:0;box-shadow:var(--anel-foco)}
.lado-topo{position:relative;z-index:2;display:flex;align-items:center;gap:2px;flex:none;padding:13px 15px 10px 12px;background:var(--bg-fundo)}
.lado-topo>button{display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:8px;color:var(--text-3);transition:background .15s,color .15s}
.lado-topo>button:hover{background:var(--bg-elev-2);color:var(--text-forte)}
.ws-menu{position:static;flex:1;min-width:0}
.ws-menu>summary{display:inline-flex;align-items:center;gap:10px;max-width:100%;height:30px;padding:0 8px;border-radius:8px;color:var(--text-forte);transition:background .15s}
.ws-menu>summary:hover,.ws-menu[open]>summary{background:var(--bg-elev-2)}
.lado .topo-logo{background:var(--grad-acento)}
.ws-menu>summary>.topo-logo{width:18px;height:18px;margin:0 -1px;border-radius:5px}.ws-menu>summary .pm{width:12px;height:12px}
.ws-menu>summary>b{min-width:0;font-size:14px;font-weight:500;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ws-menu>summary>.ic{width:15px;height:15px;margin-left:-2px;transition:transform .2s ease}
.ws-menu[open]>summary>.ic{transform:rotate(180deg)}
.topo-menu.ws-pop{left:12px;right:12px;top:calc(100% - 4px);min-width:0}
.ws-pop hr{height:1px;margin:5px 4px;border:0;background:var(--line)}
.ws-pop a.ws-atual{height:auto;padding:7px 10px}
.ws-atual .topo-logo{width:28px;height:28px;border-radius:7px}.ws-atual .pm{width:16px;height:16px}
.ws-atual .topo-nome{flex:1}
.ws-ok{display:grid;color:var(--azul)}.ws-pop .ws-ok .ic{color:inherit}
.lado-corpo{flex:1;min-height:0;padding:0 12px 16px;overflow:auto}
.grupo{display:flex;flex-direction:column;flex:none;gap:2px}
.rot{margin:22px 0 6px;padding:0 9px;font-size:12px;font-weight:500;line-height:18px;color:var(--text-3)}
.nav{position:relative;display:flex;align-items:center;gap:10px;flex:none;height:30px;min-width:0;padding:0 8px;border-radius:8px;font-size:14px;font-weight:500;line-height:20px;color:var(--text-3);transition:background .15s,color .15s,transform .12s}
.nav:hover{background:var(--bg-elev);color:var(--text-forte)}
.nav:active{transform:scale(.985)}
.nav.ativo{background:var(--bg-elev-2)}.nav.ativo .ic{color:var(--text-forte)}
.nav>span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rot-chat{display:flex;align-items:center;justify-content:space-between;padding-right:4px}.rot-chat a{border-radius:6px}.rot-chat a:hover{color:var(--text-forte)}
.rot-mais{display:grid;place-items:center;width:24px;height:24px;margin:-3px 0}.rot-mais .ic{width:14px;height:14px}.rot-mais:hover{background:var(--bg-elev-2)}
.lado-conversas{display:flex;flex-direction:column;gap:2px}
.nav.conversa{height:50px}.conversa>.ag-av{width:34px;height:34px;margin-left:-2px;overflow:visible}
.conversa-txt{flex:1;display:flex;flex-direction:column}.conversa-txt :is(b,small){overflow:hidden;text-overflow:ellipsis;font-size:14px;font-weight:500;line-height:19px}
/* Os personagens olham para a direita, de cabeça inclinada */
.conversa .bicho{transform:rotate(-8deg)}.conversa .olhos{transform:translate(4.4px,-1.4px)}
.por-ver{flex:none;width:8px;height:8px;margin-left:auto;border-radius:50%;background:var(--azul)}
.conversa-txt b{color:var(--text)}.conversa-txt small{font-size:13px;font-weight:400;line-height:18px}
.lado-nota{margin:4px 11px 0;font-size:13px;line-height:18px;color:var(--text-3)}
/* A busca só aparece quando chamada: lupa do topo ou ⌘K */
.lado .lado-acoes{display:none;cursor:text}.lado.com-busca .lado-acoes{display:flex;margin-top:2px}
.lado-acoes:focus-within{background:var(--bg-elev);box-shadow:var(--anel-foco)}.lado-acoes:active{transform:none}
.lado-acoes input{flex:1;min-width:0;height:100%;padding:0;border:0;outline:0;background:none;font:inherit;color:var(--text-forte)}
.lado-acoes input::placeholder{color:var(--text-3);opacity:1}.lado-acoes input::-webkit-search-cancel-button{display:none}
.lado kbd{flex:none;margin-left:auto;font:400 12px/1 var(--font);color:var(--text-3)}
.app.sem-lado{grid-template-columns:0 minmax(0,1fr)}.app.sem-lado .lado{opacity:0;transform:translateX(-16px);visibility:hidden;pointer-events:none}
.app.anima-lado{transition:grid-template-columns .38s cubic-bezier(.22,1,.36,1)}
.app.anima-lado .lado{transition:opacity .26s ease,transform .38s cubic-bezier(.22,1,.36,1),width .38s cubic-bezier(.22,1,.36,1),visibility .38s}

/* Compacta (Agentes e chat): só os ícones, no mesmo lugar em que já estavam. Os textos somem e um traço separa os grupos. */
.par{display:grid;flex:none;margin:0 -1px}.par>*{grid-area:1/1;margin:0;place-self:center}.par>.ic{opacity:0}
.rot{position:relative;white-space:nowrap}.rot::after{content:"";position:absolute;top:50%;left:7px;width:18px;height:1px;background:var(--line-strong);opacity:0}
.app.compacta{--lado:56px}
.compacta .lado-corpo{scrollbar-width:none}
.compacta .lado :is(.nav>span,.ws-menu>summary>:is(b,.ic)),.compacta .par>.azulejo{opacity:0}
.compacta .par>.ic,.compacta .lado .rot::after{opacity:1}.compacta .lado .rot{color:transparent}
.compacta .lado .ic{color:var(--text-2)}.compacta .lado .nav:is(:hover,.ativo) .ic{color:var(--text-forte)}
.compacta .lado .nav.ativo::before{background:var(--bg-elev-2);box-shadow:inset 0 0 0 1px var(--line-strong)}
.compacta .ws-menu{flex:none;width:32px}.compacta .ws-menu>summary{width:32px;overflow:hidden}
.compacta .lado-topo>button,.compacta #lado-chats:not(.cl *){display:none}
.compacta .lado-pe{position:absolute;bottom:0;left:0;width:275px;visibility:hidden;opacity:0}
.compacta .lado-topo{position:static}
@media (min-width:801px){.app.compacta #bt-mostrar{display:grid}}#bt-mostrar .ic{width:18px;height:18px}
.compacta .lado:has(.ws-menu[open]){z-index:3;overflow:visible}.compacta .topo-menu.ws-pop{top:46px;left:12px;right:auto;width:251px}
.anima-lado .lado :is(.nav>span,.par>*,.lado-pe,.ws-menu>summary>b){transition:opacity .18s ease}.anima-lado .lado .rot::after{transition:opacity .18s ease}
`;

// Abre a lateral compacta: fica no topo da página, em Agentes e no chat.
const botaoAbrir = `<button class="topo-bt" id="bt-mostrar" type="button" aria-label="Abrir a barra lateral" title="Abrir a barra lateral">${ic('barra')}</button>`;

// Os atendimentos abertos, preenchidos por painel-suporte-vigia.js. No celular não há lateral: a lista do chat leva uma cópia.
const secaoSuporte = `
    <div class="grupo lado-suporte" hidden><p class="rot">Suporte</p><div class="lado-conversas"></div></div>`;

// Histórico de conversas: a do Perseu e a de cada agente (uma só por agente, painel-conversas.js), da mais recente para a mais antiga.
// Fica na lateral e, dentro do chat, vira a coluna da esquerda (painel-chat-lista.js), que segue com os
// agentes ainda sem conversa (comParados), o + para criar um agente e os 3 pontinhos de cada um (menu em painel-chat-lista.js).
const secaoChats = ({ base, links, agentes, comParados = false }) => `${comParados ? secaoSuporte : ''}
    <div class="grupo" id="lado-chats">
      <p class="rot rot-chat">${comParados ? botaoAbrir : ''}<a href="${base}/chat" target="_top">Chat</a>${comParados
    ? `<a class="rot-mais" href="${base}/agentes?criar=1" target="_top" aria-label="Novo agente" title="Novo agente">${ic('novo')}</a>`
    : `<a class="rot-mais" href="${links.novo}" target="_top" aria-label="Novo chat" title="Novo chat">${ic('novo')}</a>`}</p>
      <div class="lado-conversas" id="lado-historico"></div>
      <p class="lado-nota">Suas conversas aparecem aqui.</p>
      <div class="lado-conversas" id="lado-parados"${comParados ? '' : ' hidden'}><a class="nav conversa" data-chat="perseu" href="${base}/chat?c=perseu" target="_top">${MASCOTE.avatar()}<span class="conversa-txt"><b>Perseu</b><small></small></span></a>${[...agentes].reverse().map((a) => {
    const linha = `<a class="nav conversa" data-agente="${esc(a.id)}" data-chat="ag-${esc(a.id)}" href="${base}/chat?c=ag-${esc(a.id)}" target="_top">${a.av}<span class="conversa-txt"><b>${esc(a.nome)}</b><small></small></span></a>`;
    return comParados ? `<div class="conversa-linha">${linha}<button class="conversa-mais" type="button" popovertarget="cl-menu" data-id="${esc(a.id)}" data-nome="${esc(a.nome)}" aria-haspopup="menu" aria-label="Opções de ${esc(a.nome)}">${ic('opcoes')}</button></div>` : linha;
  }).join('')}</div>
    </div>`;

// Desenho, nome e o começo da última mensagem de cada conversa. Roda no navegador, porque elas
// ficam guardadas nele, e se atualiza a cada mensagem (evento "perseu:chats").
// O ponto azul marca o que ainda não foi visto: agente que você nunca abriu ou resposta que chegou com a conversa fora da tela.
const scriptChats = (email, base) => `
  (function(){var KC=${JSON.stringify('perseu:chats:' + String(email || '')).replace(/</g, '\\u003c')},KV=KC.replace('chats','chats-vistos'),IR=${JSON.stringify(base + '/chat?c=')},atual,vistos={},copias=0,
      g=document.getElementById('lado-chats'),historico=document.getElementById('lado-historico'),parados=document.getElementById('lado-parados'),
      comParados=!parados.hidden,nota=g.querySelector('.lado-nota');
    function marca(a,id){var on=id===atual;a.classList.toggle('ativo',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
    function ve(c){if(!atual||document.hidden||vistos[atual]>=(c?c.em||1:1))return;vistos[atual]=Date.now();try{localStorage.setItem(KV,JSON.stringify(vistos))}catch(e){}}
    function ponto(a,id,c){var i=a.querySelector('.por-ver'),novo=id!==atual&&(c?c.msgs[c.msgs.length-1].p==='m'&&c.em>vistos[id]:!vistos[id]);
      if(i)i.remove();if(novo){i=document.createElement('i');i.className='por-ver';i.setAttribute('role','img');i.setAttribute('aria-label','Não vista');a.appendChild(i);}}
    function ultima(c){var m=c.msgs[c.msgs.length-1];return (m.p==='u'?'Você: ':'')+String(m.t||(m.plano&&m.plano.frase)||(m.imgs&&m.imgs.length?'Imagem':'')).replace(/[*#\`_>|]/g,'').replace(/\\s+/g,' ').trim().slice(0,80);}
    // O desenho do agente usa ids de recorte: cada cópia na página precisa dos seus.
    function desenho(ag){copias++;return ag.querySelector('.ag-av').outerHTML.replace(/(<(?:svg|g)[^>]*?) style="[^"]*"/g,'$1').replace(/(id="|url\\(#)([\\w-]+)/g,'$1$2-h'+copias);}
    // Linha que não mudou continua a mesma na página: só o destaque e o ponto se atualizam
    var linhas={};
    function linha(c,ag){var chave=ultima(c),l=linhas[c.id];
      if(!l||l.chave!==chave)l=linhas[c.id]={chave:chave,no:novaLinha(c,ag)};
      var a=l.no.matches('a')?l.no:l.no.firstChild;marca(a,c.id);ponto(a,c.id,c);return l.no;}
    function novaLinha(c,ag){var a=document.createElement('a'),t=document.createElement('span'),b=document.createElement('b'),s=document.createElement('small');
      a.className='nav conversa';a.target='_top';a.href=IR+encodeURIComponent(c.id);a.innerHTML=desenho(ag);t.className='conversa-txt';
      b.textContent=a.title=ag.querySelector('b').textContent;s.textContent=ultima(c);
      t.append(b,s);a.appendChild(t);
      var dela=ag.closest('.conversa-linha'),mais=dela&&dela.querySelector('.conversa-mais'),d;if(!mais)return a;
      d=document.createElement('div');d.className='conversa-linha';d.append(a,mais.cloneNode(true));return d;}
    function pinta(){var ags=[].slice.call(parados.querySelectorAll('[data-chat]')),l=perseuChats.lista();atual=new URLSearchParams(location.search).get('c');
      try{vistos=JSON.parse(localStorage.getItem(KV))||{}}catch(e){}
      function dono(c){return ags.filter(function(a){return a.dataset.chat===c.id})[0];}
      l=l.filter(dono);
      ve(l.filter(function(c){return c.id===atual})[0]);
      var nos=l.map(function(c){return linha(c,dono(c))});
      if(nos.length!==historico.children.length||nos.some(function(n,i){return n!==historico.children[i]}))historico.replaceChildren.apply(historico,nos);
      var livres=ags.filter(function(a){var id=a.dataset.chat;a.hidden=l.some(function(c){return c.id===id});marca(a,id);ponto(a,id);a.querySelector('small').textContent='Comece a conversa';return !a.hidden});
      parados.hidden=!comParados||!livres.length;nota.hidden=!!l.length||!parados.hidden;}
    pinta();addEventListener('perseu:chats',pinta);addEventListener('storage',function(e){if(e.key===KC||e.key===KV)pinta()});document.addEventListener('visibilitychange',pinta);})();`;

function lateral({ base, links, pagina, ws, email, logo, plano, rodape, icl, agentes, admin }) {
  const item = (id, href, texto, desenho) => {
    const ativo = id === pagina;
    return `<a class="nav${ativo ? ' ativo' : ''}" data-item="${id}" data-dica="${texto}" href="${href}" target="_top"${ativo ? ' aria-current="page"' : ''}>${desenho}<span>${texto}</span></a>`;
  };
  const nav = (id, href, texto) => item(id, href, texto, ic(id));
  const ferramenta = (id, href, texto) => item(id, href, texto, `<i class="par">${azulejo(id)}${ic(id)}</i>`);
  const grupo = (rotulo, itens, attrs = '') => `
    <div class="grupo"${attrs}>
      ${rotulo ? `<p class="rot">${rotulo}</p>\n      ` : ''}${itens.join('\n      ')}
    </div>`;

  return `<aside class="lado">
    <div class="lado-topo">
      <details class="topo-conta ws-menu" id="ws-menu">
        <summary title="${ws}" aria-label="Opções do projeto ${ws}"><span class="topo-logo">${logo}</span><b data-ws>${ws}</b>${ic('seta')}</summary>
        <div class="topo-menu ws-pop">
          <p>${esc(email)}</p>
          <a class="ws-atual" href="${base}" target="_top" aria-current="true"><span class="topo-logo">${logo}</span><span class="topo-nome"><b data-ws>${ws}</b><small>${plano ? 'Plano ' + plano : 'Sem plano'}</small></span><i class="ws-ok">${icl('check')}</i></a>
          <hr>
          <a href="${links.config}" target="_top">${ic('config')}<span>Configurações</span></a>
          <a href="/ajuda" target="_top">${ic('ajuda')}<span>Ajuda</span></a>
          <a href="/api/auth/sair" target="_top">${ic('sair')}<span>Sair</span></a>
        </div>
      </details>
      <button id="bt-acoes" type="button" aria-label="Buscar no painel" title="Buscar (⌘K)">${ic('buscar')}</button>
      <button id="bt-lado" type="button" aria-label="Esconder a barra lateral" aria-pressed="false">${ic('barra')}</button>
    </div>
    <div class="lado-corpo">${grupo('', [
    `<label class="nav lado-acoes">${ic('buscar')}<input id="lado-busca" type="search" placeholder="Buscar" autocomplete="off" aria-label="Buscar no painel"><kbd>⌘K</kbd></label>`,
    nav('novo', links.novo, 'Novo chat'),
    nav('metricas', links.metricas, 'Métricas'),
    nav('videos', links.videos, 'Vídeos'),
    nav('planos', links.planos, 'Planos'),
    nav('postados', links.postados, 'Conteúdos postados'),
  ])}${grupo('Ferramentas', [
    ferramenta('calendario', links.calendario, 'Calendário e publicação'),
    ferramenta('agente', links.agente, 'Agentes'),
    ferramenta('contas', links.contas, 'Contas'),
    ferramenta('tarefas', links.novo + '#precisa', 'Tarefas'),
    ...(admin ? [ferramenta('admin', '/admin', 'Admin')] : []),
  ])}${secaoSuporte}${pagina === 'chat' ? '' : secaoChats({ base, links, agentes })}
    </div>${rodape}
  </aside>`;
}

module.exports = { css, azulejo, botaoAbrir, lateral, secaoChats, scriptChats };

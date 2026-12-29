// A seção Suporte de Configurações: abre um atendimento e lista os que a pessoa já abriu (suporte.js).
const { ASSUNTOS, MAX_TEXTO } = require('./suporte');

const DESENHOS = {
  balao: '<path d="M20.5 11.7a8.3 8.3 0 0 1-12.3 7.2L3.8 20l1.2-4.2a8.3 8.3 0 1 1 15.5-4.1Z"/><path d="M9.3 10.4h3M9.3 13.6h5.4"/>',
  sino: '<path d="M12 3.5A5.5 5.5 0 0 0 6.5 9v4.2L5 17h14l-1.5-3.8V9A5.5 5.5 0 0 0 12 3.5zM9.8 20h4.4"/>',
  carta: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="m4.5 7.5 7.5 5.5 7.5-5.5"/>',
  desce: '<path d="m7 10 5 5 5-5"/>',
  vai: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  abre: '<path d="m9.5 6 6 6-6 6"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DESENHOS[n]}</svg>`;

const css = `
.cs{display:grid;grid-template-columns:minmax(0,1fr) 363px;gap:var(--s-5)}
.cs-diz{display:flex;flex-direction:column}
.cj-corpo .cs-diz h3{margin:0 0 var(--s-4);font-size:26px;line-height:30px;font-weight:600;letter-spacing:-.025em;text-wrap:balance}
.cs-diz p{color:var(--text-3);line-height:22px}
.cs-diz ul{display:grid;gap:var(--s-4);margin:auto 0 0;padding:var(--s-5) 0 0;list-style:none}
.cs-diz li{display:grid;grid-template-columns:32px minmax(0,1fr);align-items:center;gap:var(--s-3);color:var(--text);line-height:19px;overflow-wrap:anywhere}
.cs-diz li>span:first-child{display:grid;place-items:center;width:32px;height:32px;border-radius:var(--r-botao);background:var(--bg-elev-2)}.cs-diz .ic{width:17px;height:17px}
.cs-diz a{border-radius:4px}.cs-diz a:hover{text-decoration:underline;text-underline-offset:.2em}
.cs-forma{padding:var(--s-5);border-radius:var(--r-card);background:var(--bg-elev)}
.cs-forma label{display:block;margin-bottom:var(--s-2);font-weight:500}
.cs-forma :is(select,textarea){width:100%;border:1px solid transparent;border-radius:var(--r-botao);outline:0;background:var(--bg-fundo);color:var(--text-forte);font:inherit}
.cs-forma select{height:44px;padding:0 40px 0 var(--s-4);appearance:none;cursor:pointer}.cs-forma textarea{display:block;height:152px;min-height:96px;padding:var(--s-3) var(--s-4);line-height:21px;resize:vertical}
.cs-forma textarea::placeholder{color:var(--text-3);opacity:1}.cs-forma :is(select,textarea):focus-visible{box-shadow:var(--anel-foco)}
.cs-escolhe{position:relative;margin-bottom:var(--s-4)}.cs-escolhe .ic{position:absolute;top:13px;right:14px;width:18px;height:18px;pointer-events:none}
.cs-forma button{display:inline-flex;align-items:center;gap:10px;height:40px;margin-top:var(--s-5);padding:0 var(--s-4);border-radius:var(--r-botao);background:var(--text-forte);color:var(--bg);font-weight:500}
.cs-forma button:hover{background:var(--text)}.cs-forma button:disabled{background:var(--bg-elev-2);color:var(--text-3);cursor:default}.cs-forma button .ic{width:16px;height:16px}
.cs-forma .cj-recado:empty{display:none}
.cj-corpo h3.cs-tit{margin:var(--s-7) 0 var(--s-4);font-size:15px;line-height:20px;font-weight:600;letter-spacing:-.01em}
.cs-lista{display:grid;gap:var(--s-2);margin:0;padding:0;list-style:none}
.cs-lista a{display:grid;grid-template-columns:minmax(0,1fr) auto 20px;align-items:center;gap:var(--s-3);min-height:70px;padding:var(--s-3) var(--s-4) var(--s-3) 20px;border:1px solid var(--line-strong);border-radius:var(--r-card);background:var(--bg);transition:background var(--dur-botao) var(--ease-botao)}
.cs-lista a:hover{background:var(--bg-elev)}.cs-lista .ic{color:var(--text-3)}
.cs-lista b{display:block;overflow:hidden;font-weight:500;text-overflow:ellipsis;white-space:nowrap}.cs-lista small{font-size:13px;color:var(--text-3)}
.cs-selo{display:inline-flex;align-items:center;gap:6px;height:25px;padding:0 10px;border-radius:var(--r-chip);background:var(--bg-elev-2);color:var(--text-2);font-size:12px;font-weight:500;white-space:nowrap}
.cs-selo::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--text-3)}.cs-selo.aberto::before{background:var(--azul)}.cs-selo.novo{background:var(--azul-fundo);color:var(--text-forte)}.cs-selo.novo::before{background:var(--text-forte)}
.cs-nada{color:var(--text-3)}
/* Lista aberta no estilo do painel. Navegador sem base-select mostra a do sistema, com os mesmos textos. */
@supports (appearance:base-select){
.cs-forma select,.cs-forma select::picker(select){appearance:base-select}
.cs-forma select{display:flex;align-items:center;transition:border-color var(--dur-botao) var(--ease-botao)}.cs-forma select::picker-icon{display:none}
.cs-forma select:hover{border-color:var(--line-strong)}.cs-forma select:open{border-color:var(--text-3);box-shadow:none}
.cs-escolhe .ic{color:var(--text-3);transition:transform var(--dur-botao) var(--ease-entrada)}.cs-escolhe:has(select:open) .ic{transform:rotate(180deg)}
.cs-forma select::picker(select){box-sizing:border-box;margin:6px 0;padding:6px;border:1px solid var(--line-strong);border-radius:var(--r-card);background:var(--bg-modal);box-shadow:0 18px 40px -14px rgba(0,0,0,.7);opacity:0;transform:translateY(-4px);transition:opacity var(--dur-botao) var(--ease-entrada),transform var(--dur-botao) var(--ease-entrada),overlay var(--dur-botao) allow-discrete,display var(--dur-botao) allow-discrete}
.cs-forma select:open::picker(select){opacity:1;transform:none}
@starting-style{.cs-forma select:open::picker(select){opacity:0;transform:translateY(-4px)}}
.cs-forma option{display:flex;align-items:center;gap:var(--s-3);min-height:38px;padding:0 10px;border-radius:var(--r-botao);background:none;outline:0;color:var(--text-2);cursor:pointer}
.cs-forma option+option{margin-top:2px}.cs-forma option:is(:hover,:focus-visible){background:color-mix(in srgb,var(--text-forte) 7%,transparent);color:var(--text-forte)}
.cs-forma option:checked{color:var(--text-forte);font-weight:500}
.cs-forma option::checkmark{order:1;margin-left:auto;width:16px;height:16px;content:"";background:var(--azul);mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m5 12.5 4.5 4.5L19 7.5'/%3E%3C/svg%3E") center/contain no-repeat}
}
@media (max-width:800px){.cs{grid-template-columns:minmax(0,1fr)}.cs-diz ul{margin:0}.cs-forma{padding:var(--s-4)}.cs-forma :is(select,textarea){font-size:16px}.cs-forma option{min-height:44px}.cs-lista a{grid-template-columns:minmax(0,1fr) 20px;gap:var(--s-2) var(--s-3);padding-left:var(--s-4)}.cs-selo{grid-row:2;justify-self:start}.cs-lista .ic{grid-area:1/2/span 2}}
@media (prefers-reduced-motion:reduce){.cs-lista a,.cs-forma select,.cs-forma select::picker(select),.cs-escolhe .ic{transition:none}}`;

const html = (emailSuporte) => `
      <div class="cs">
        <div class="cs-diz"><h3>Fale com o time do Perseu</h3><p>Escreva sua dúvida e envie. O atendimento abre num chat aqui mesmo, onde você recebe a resposta.</p>
          <ul><li><span>${ic('balao')}</span><span>Resposta no chat do atendimento</span></li><li><span>${ic('sino')}</span><span>Aviso no painel quando responderem</span></li><li><span>${ic('carta')}</span><a href="mailto:${emailSuporte}">${emailSuporte}</a></li></ul></div>
        <form class="cs-forma" id="cs-forma"><label for="cs-assunto">Sobre o quê?</label>
          <div class="cs-escolhe"><select id="cs-assunto">${Object.entries(ASSUNTOS).map(([id, nome]) => `<option value="${id}"${id === 'outros' ? ' selected' : ''}>${nome}</option>`).join('')}</select>${ic('desce')}</div>
          <label for="cs-texto">Sua dúvida</label><textarea id="cs-texto" maxlength="${MAX_TEXTO}" placeholder="Conte o que aconteceu, com o máximo de detalhes que puder."></textarea>
          <button disabled><span>Enviar</span>${ic('vai')}</button><p class="cj-recado" role="alert"></p></form>
      </div>
      <h3 class="cs-tit">Seus atendimentos</h3>
      <p class="cs-nada" id="cs-nada" role="status">Carregando…</p><ul class="cs-lista" id="cs-lista"></ul>`;

// Dentro do script da janela: usa o recado() dela. seções trocadas chamam atendimentos().
const script = (base) => `
  /* ---------- Suporte ---------- */
  var forma=$('#cs-forma'),duvida=$('#cs-texto'),mandar=forma.querySelector('button'),recadoSu=forma.querySelector('.cj-recado'),mandando=false;
  function pintaAtendimentos(l){$('#cs-nada').textContent=l.length?'':'Você ainda não abriu nenhum atendimento.';
    $('#cs-lista').replaceChildren.apply($('#cs-lista'),l.map(function(p){var li=document.createElement('li'),a=document.createElement('a'),t=document.createElement('span'),b=document.createElement('b'),s=document.createElement('small'),e=document.createElement('span');
      a.href=${JSON.stringify(base + '/suporte?id=')}+p.id;a.target='_top';b.textContent=p.titulo;s.textContent=[perseuSuporte.assunto(p),perseuSuporte.dia(p.criado_em),perseuSuporte.numero(p)].join(' · ');t.append(b,s);
      e.className='cs-selo '+(p.novo?'novo':p.estado);e.textContent=p.novo?'Nova resposta':p.estado==='aberto'?'Aberto':'Resolvido';
      a.append(t,e);a.insertAdjacentHTML('beforeend',${JSON.stringify(ic('abre'))});li.append(a);return li;}));}
  function atendimentos(){perseuSuporte.busca().catch(function(e){$('#cs-nada').textContent=e.message;$('#cs-lista').replaceChildren();});}
  addEventListener('perseu:suporte',function(e){pintaAtendimentos(e.detail)});
  function podeMandar(){mandar.disabled=mandando||!duvida.value.trim();}
  duvida.oninput=function(){recado(recadoSu,'');podeMandar();};podeMandar();
  forma.onsubmit=function(e){e.preventDefault();if(mandar.disabled)return;mandando=true;podeMandar();recado(recadoSu,'');mandar.firstChild.textContent='Enviando…';
    perseuSuporte.pede('',{assunto:$('#cs-assunto').value,texto:duvida.value}).then(function(j){duvida.value='';top.location.href=${JSON.stringify(base + '/suporte?id=')}+j.id;})
      .catch(function(x){recado(recadoSu,x.message,true);}).then(function(){mandando=false;mandar.firstChild.textContent='Enviar';podeMandar();});};
`;

module.exports = { css, html, script };

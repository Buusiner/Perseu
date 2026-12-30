// Pagamento na página Planos e na criação da conta: a situação da assinatura e a tela de pagar ou trocar de plano, com os dados à esquerda e o resumo à direita.
// O Pix e o cartão são pagos ali mesmo (ver assinatura.js).
// Só entra na página com a cobrança ligada (COBRAR_PLANOS=1).
const { PLANOS } = require('./planos');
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
const PIX = '<svg viewBox="50 50 1100 1100" fill="#4db6ac" aria-hidden="true"><path d="M281 300h18c40 0 78 16 106 44l168 168a38 38 0 0 0 54 0l168-168c28-28 66-44 106-44h18L719 100a168 168 0 0 0-238 0z"/><path d="M230 350h68c27 0 53 11 72 30l168 168a88 88 0 0 0 124 0l168-168c19-19 45-30 72-30h68l131 131a168 168 0 0 1 0 238L970 850h-68c-27 0-53-11-72-30L662 652a88 88 0 0 0-124 0L370 820c-19 19-45 30-72 30h-68L99 719a168 168 0 0 1 0-238z"/><path d="M281 900h18c40 0 78-16 106-44l168-169a38 38 0 0 1 54 0l168 169c28 28 66 44 106 44h18L719 1100a168 168 0 0 1-238 0z"/></svg>';
const CARTAO = icone('<rect x="2.8" y="5" width="18.4" height="14" rx="3"/><path d="M2.8 10h18.4M6.5 15h3"/>');
const ITENS = {
  contas: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="10.5" r="2.6"/><path d="M7.5 19a4.6 4.6 0 0 1 9 0"/>',
  videos: '<rect x="3.5" y="5" width="17" height="14" rx="3.5"/><path d="m10.2 9.2 4.6 2.8-4.6 2.8z"/>',
  agentes: '<path d="M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-7L7.5 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V8A1.5 1.5 0 0 1 5 6.5z"/><path d="M9 11v1M15 11v1"/>',
  todos: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>',
};
const janela = ({ nome, email, logo }) => `
    <dialog class="pg" id="pg" aria-labelledby="pg-t">
      <div class="pg-preparo" role="status"><p>Preparando o seu plano</p><small id="pg-preparo-t"></small></div>
      <span class="pg-logo"><svg viewBox="0 0 24 24" fill="currentColor" role="img" aria-label="Perseu">${logo}</svg></span>
      <div class="pg-meio">
        <header class="pg-topo">
          <button type="button" class="pg-volta" id="pg-nao" aria-label="Voltar para os planos">${icone('<path d="m14.5 5-7 7 7 7"/>')}</button>
          <h2 id="pg-t" tabindex="-1"></h2>
        </header>
        <div class="pg-dados">
          <p class="pg-txt" id="pg-txt"></p>
          <form id="pg-form" novalidate>
            <div id="pg-campos">
              <label class="pg-campo" id="pg-contas-c" for="pg-contas"><span>Quantas contas</span><input id="pg-contas" type="number" min="1" max="50" value="1" inputmode="numeric"></label>
              <fieldset class="pg-formas" id="pg-formas"><legend>Pagar com</legend>
                <label class="pg-pelo-pix"><input type="radio" name="forma" value="pix" checked><span>${PIX}<b>Pix</b></span></label>
                <p class="pg-ou">ou</p>
                <label><input type="radio" name="forma" value="cartao"><span>${CARTAO}<b>Cartão de crédito<small>Renova sozinho</small></b></span></label>
              </fieldset>
              <section data-cartao><h3>Dados do cartão</h3>
                <div class="pg-par">
                  <label class="pg-campo pg-todo" for="pg-numero"><span>Número do cartão</span><input id="pg-numero" inputmode="numeric" maxlength="23" autocomplete="cc-number" spellcheck="false" placeholder="0000 0000 0000 0000"></label>
                  <label class="pg-campo" for="pg-validade"><span>Validade</span><input id="pg-validade" inputmode="numeric" maxlength="5" autocomplete="cc-exp" placeholder="MM/AA"></label>
                  <label class="pg-campo" for="pg-cvv"><span>Código de segurança</span><input id="pg-cvv" inputmode="numeric" maxlength="4" autocomplete="cc-csc" placeholder="CVV"></label>
                </div>
              </section>
              <section><h3>Dados de cobrança</h3>
                <div class="pg-par">
                  <p class="pg-campo pg-todo"><span>Conta do Perseu</span>${esc(email)}</p>
                  <label class="pg-campo pg-todo" for="pg-nome"><span id="pg-nome-t"></span><input id="pg-nome" autocomplete="name" maxlength="100" value="${esc(nome)}"></label>
                  <label class="pg-campo pg-todo" for="pg-doc"><span id="pg-doc-t"></span><input id="pg-doc" inputmode="numeric" maxlength="18" autocomplete="off" spellcheck="false" placeholder="000.000.000-00"></label>
                  <label class="pg-campo" for="pg-cep" data-cartao><span>CEP</span><input id="pg-cep" inputmode="numeric" maxlength="9" autocomplete="postal-code" placeholder="00000-000"></label>
                  <label class="pg-campo" for="pg-endereco" data-cartao><span>Número do endereço</span><input id="pg-endereco" maxlength="20" autocomplete="off"></label>
                  <label class="pg-campo pg-todo" for="pg-telefone" data-cartao><span>Telefone com DDD</span><input id="pg-telefone" type="tel" maxlength="15" autocomplete="tel-national" placeholder="(00) 00000-0000"></label>
                </div>
              </section>
            </div>
          </form>
          <div class="pg-passo" id="pg-pix" hidden>
            <div class="pg-qr"><img id="pg-qr" width="208" height="208" alt="QR Code do Pix"></div>
            <p>Leia o QR Code no app do seu banco ou copie o código.</p>
            <button type="button" class="pn-bt pg-sim" id="pg-copia">Copiar código Pix</button>
            <p class="pg-espera" id="pg-espera" role="status"></p>
          </div>
          <div class="pg-passo" id="pg-conferir" hidden>
            <p>Estamos confirmando com o seu banco. Não precisa pagar de novo.</p>
            <p class="pg-espera" role="status">Esperando a confirmação</p>
          </div>
          <div class="pg-passo" id="pg-feito" hidden>
            <span class="pg-certo">${icone('<path d="m5 12.5 4.5 4.5L19 7.5"/>')}</span>
            <p>O seu plano está em dia.</p>
            <button type="button" class="pn-bt pg-sim" id="pg-fim">Continuar</button>
          </div>
        </div>
        <aside class="pg-lado" aria-labelledby="pg-plano">
          <div class="pg-resumo">
            <h3 id="pg-plano"></h3>
            <p>O que vem no plano</p>
            <ul>${Object.entries(ITENS).map(([id, d]) => `<li>${icone(d)}<span id="pg-item-${id}">${id === 'todos' ? 'Calendário, métricas e chat' : ''}</span></li>`).join('')}</ul>
            <dl>
              <div><dt id="pg-preco-t"></dt><dd id="pg-preco"></dd></div>
              <div id="pg-credito-l"><dt>Crédito do plano atual</dt><dd id="pg-credito"></dd></div>
              <div class="pg-total"><dt id="pg-total-t">Total hoje</dt><dd id="pg-total"></dd></div>
            </dl>
            <div id="pg-acao">
              <p class="pg-erro" id="pg-erro" role="alert"></p>
              <button type="submit" form="pg-form" class="pn-bt pg-sim" id="pg-sim"></button>
              <p class="pg-dica" id="pg-dica"></p>
            </div>
          </div>
          <p class="pg-regra" id="pg-regra"><span id="pg-renova"></span> Cancele quando quiser em Planos. Ao continuar, você concorda com os <a href="/termos" target="_blank" rel="noopener">Termos de uso</a> e com a <a href="/privacidade" target="_blank" rel="noopener">Política de Privacidade</a>.</p>
        </aside>
      </div>
    </dialog>`;

const botao = `.pn-bt{flex:none;height:52px;margin-top:20px;padding:0 10px;border:1px solid transparent;border-radius:var(--r-chip);background:color-mix(in srgb,var(--text-forte) 11%,transparent);font-size:15.5px;font-weight:500;letter-spacing:-.015em;color:var(--text-forte);white-space:nowrap;transition:background .15s,transform .15s}
.pn-bt:active:not(:disabled){transform:scale(.985)}`;
const css = `
.pg-sit{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 16px;width:100%;max-width:980px;margin-bottom:20px;padding:14px 20px;border-radius:var(--r-modal);background:var(--bg-modal);font-size:14px;line-height:20px;color:var(--text)}
.pg-sit[hidden]{display:none}
.pg-sit button{color:var(--text-forte);text-decoration:underline;text-underline-offset:3px;font-size:14px;line-height:20px}
.pg{--noite:#0D0D0D;width:100%;max-width:none;height:100dvh;max-height:none;margin:0;padding:0;border:0;background:var(--bg-lista);color:var(--text-forte);overflow:auto;scrollbar-gutter:stable;overscroll-behavior:contain}
.pg::backdrop{background:none}
.pg :is(h2,h3,p,ul,dl,dd,fieldset){margin:0;padding:0}.pg [hidden]{display:none!important}
.pg-logo{position:absolute;top:var(--s-6);left:var(--s-6)}.pg-logo svg{display:block;width:36px;height:36px}
.pg-meio{display:grid;grid-template-columns:minmax(0,486fr) minmax(0,432fr);gap:var(--s-6) var(--s-8);max-width:990px;margin:0 auto;padding:var(--s-8) 0 var(--s-9)}
.pg-topo{grid-column:1/-1;display:flex;align-items:center;gap:var(--s-3)}
.pg h2{font-size:28px;font-weight:500;line-height:36px;letter-spacing:-.02em;outline:0}
.pg-volta{display:grid;place-items:center;flex:none;width:40px;height:40px;margin-left:-6px;border-radius:var(--r-chip);color:var(--text-forte)}
.pg-volta:hover{background:var(--bg-elev-2)}.pg-volta svg{width:26px;height:26px}
.pg-txt{font-size:15px;line-height:22px;color:var(--text)}.pg-txt:empty{display:none}.pg-txt:not(:empty)+form>div{margin-top:var(--s-5)}
.pg-dados h3,.pg-formas legend{padding:0;font-size:18px;font-weight:500;line-height:24px;letter-spacing:-.01em;color:var(--text-forte)}
.pg-dados h3{margin:var(--s-6) 0 var(--s-4)}.pg-formas legend{margin-bottom:var(--s-4)}
.pg-par{display:grid;grid-template-columns:1fr 1fr;gap:var(--s-3)}.pg-todo{grid-column:1/-1}
.pg .pg-campo{display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0;min-height:70px;padding:var(--s-3) var(--s-4);border-radius:var(--r-card);background:var(--bg-elev-2);font-size:16px;line-height:22px;overflow-wrap:anywhere;color:var(--text-forte);cursor:text}
.pg p.pg-campo{cursor:default}
.pg-campo>span{font-size:14px;line-height:20px;color:var(--text-2)}
.pg-campo input{width:100%;height:22px;padding:0;border:0;outline:0;background:none;font:inherit;color:inherit}
.pg-campo input::placeholder{color:var(--text-3)}
.pg-campo input:autofill{-webkit-text-fill-color:var(--text-forte);box-shadow:inset 0 0 0 30px var(--bg-elev-2)}
.pg-campo:not([hidden])+.pg-formas{margin-top:var(--s-6)}
.pg-formas{border:0}
.pg-formas label{position:relative;display:block;cursor:pointer}
.pg-formas input{position:absolute;inset:0;opacity:0;cursor:pointer}
.pg-formas label>span{display:flex;align-items:center;gap:var(--s-3);min-height:68px;padding:var(--s-3) var(--s-4);border:1px solid var(--line-strong);border-radius:var(--r-card);background:var(--bg-elev-2);transition:box-shadow .15s}
.pg-formas svg{flex:none;width:24px;height:24px}
.pg-formas b{flex:1;font-size:16px;font-weight:500;line-height:22px}
.pg-formas small{display:block;font-size:14px;font-weight:400;line-height:20px;color:var(--text-2)}
.pg-formas label>span::after{content:"";flex:none;box-sizing:border-box;width:18px;height:18px;border:1.5px solid var(--text-3);border-radius:50%}
.pg-formas input:checked+span{box-shadow:0 0 0 2px var(--azul)}
.pg-formas input:checked+span::after{border:5.5px solid var(--azul-fundo);background:var(--text-forte)}
.pg-formas .pg-pelo-pix>span{position:relative;justify-content:center;gap:var(--s-2);min-height:48px;border-color:transparent;background:var(--text-forte);color:var(--noite)}
.pg-pelo-pix b{flex:none}.pg-pelo-pix>span::after{position:absolute;right:var(--s-4)}
.pg-ou{display:flex;align-items:center;gap:var(--s-4);margin:var(--s-3) 0!important;font-size:13px;line-height:20px;color:var(--text-2)}
.pg-ou::before,.pg-ou::after{content:"";flex:1;height:1px;background:var(--line-strong)}
.pg-lado{position:sticky;top:var(--s-6);align-self:start}
.pg-resumo{padding:var(--s-6);border:1px solid var(--line-strong);border-radius:var(--r-moldura);background:var(--bg-elev-2)}
.pg-resumo h3{font-size:26px;font-weight:500;line-height:34px;letter-spacing:-.02em}
.pg-resumo h3+p{margin-top:var(--s-4);font-size:15px;line-height:22px}
.pg-resumo ul{display:grid;gap:var(--s-4);margin-top:var(--s-4);list-style:none}
.pg-resumo li{display:flex;align-items:center;gap:var(--s-3);font-size:15px;line-height:22px}.pg-resumo li svg{flex:none;width:20px;height:20px;color:var(--azul-ceu)}
.pg-resumo dl{display:grid;gap:var(--s-2);margin-top:var(--s-5);padding-top:var(--s-5);border-top:1px solid var(--line-strong);font-variant-numeric:tabular-nums}
.pg-resumo dl>div{display:flex;justify-content:space-between;gap:var(--s-4);font-size:14px;line-height:20px;color:var(--text-2)}.pg-resumo dd{white-space:nowrap}
.pg-resumo dl .pg-total{margin-top:var(--s-2);font-size:17px;font-weight:500;line-height:24px;color:var(--text-forte)}
.pg-erro{font-size:14px;line-height:20px;color:var(--erro,#ff8a80)}.pg-erro:not(:empty){margin-top:var(--s-4)}
.pg .pg-sim{width:100%;height:56px;margin-top:var(--s-5);background:var(--text-forte);font-size:16px;color:var(--noite)!important}.pg .pg-sim:hover:not(:disabled){background:var(--text)}.pg .pg-sim:disabled{opacity:.7}
.pg-dica{font-size:13px;line-height:19px;color:var(--text-2)}.pg-dica:not(:empty){margin-top:var(--s-4)}
.pg-regra{margin:var(--s-5) var(--s-3) 0!important;font-size:13px;line-height:18px;color:var(--text)}.pg-regra a{color:inherit;text-decoration:underline;text-underline-offset:2px}
.pg-passo{display:grid;justify-items:center;padding:var(--s-6);border-radius:var(--r-moldura);background:var(--bg-elev-2);text-align:center;font-size:15px;line-height:22px;color:var(--text)}
.pg-passo>p{max-width:300px;text-wrap:balance}
.pg-qr{margin-bottom:var(--s-4);padding:var(--s-3);border-radius:var(--r-modal);background:var(--text-forte)}.pg-qr img{display:block}
.pg-espera{display:flex;align-items:center;gap:var(--s-2);margin-top:var(--s-4)!important;font-size:14px}
.pg-espera::before{content:"";flex:none;width:8px;height:8px;border-radius:50%;background:var(--azul);animation:pg-pulsa 1.6s ease-in-out infinite}
@keyframes pg-pulsa{50%{opacity:.3;transform:scale(.7)}}
.pg-certo{display:grid;place-items:center;width:72px;height:72px;margin-bottom:var(--s-4);border-radius:50%;background:color-mix(in srgb,var(--azul) 18%,transparent);color:var(--azul-gelo)}.pg-certo svg{width:34px;height:34px}
/* Abertura: data-fase passa por preparo, osso (esqueleto) e entra; sem ela, a tela está pronta */
.pg-preparo{position:absolute;inset:0;display:none;place-content:center;padding:var(--s-5)}
.pg[data-fase]{overflow:hidden}.pg[data-fase=preparo] .pg-preparo{display:grid}
.pg-preparo>*{animation:pg-surge var(--dur-card) var(--ease-entrada) both}
.pg-preparo p{width:max-content;font-size:17px;font-weight:500;line-height:26px;color:transparent;background:linear-gradient(100deg,var(--text) 40%,var(--text-3) 50%,var(--text) 60%) 100% 0/300% 100%;background-clip:text;-webkit-background-clip:text;animation:pg-surge var(--dur-card) var(--ease-entrada) both,pg-lustre 1.8s linear infinite}
.pg-preparo small{min-width:260px;font-size:15px;line-height:24px;color:var(--text-2)}
.pg:is([data-fase=preparo],[data-fase=osso]) :is(.pg-logo,.pg-meio:not(.pg-osso)){visibility:hidden}
.pg-osso{position:absolute;margin:0;overflow:hidden;pointer-events:none;--barra:color-mix(in srgb,var(--text-forte) 11%,transparent);animation:pg-aparece .25s ease-out both}
.pg-osso::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 35%,color-mix(in srgb,var(--bg-lista) 55%,transparent) 50%,transparent 65%);animation:pg-passa 1.2s linear infinite}
.pg-osso *{color:transparent!important}.pg-osso :is(svg,img,input),.pg-osso .pg-formas label>span::after,.pg-osso .pg-espera::before{visibility:hidden}
.pg-osso :is(h2,h3,legend,b,li span,dt,dd,.pg-campo>span,.pg-txt,.pg-passo>p,.pg-resumo p,.pg-regra){width:fit-content;clip-path:inset(4px 0 round 6px);background:var(--barra)}
.pg-osso .pg-formas b{flex:none}.pg-osso .pg-formas label>span{box-shadow:none;background:var(--bg-elev-2)}
.pg-osso a{text-decoration:none}.pg .pg-osso .pg-sim{background:var(--barra);color:transparent!important}.pg-osso :is(.pg-qr,.pg-certo){background:var(--barra)}
.pg[data-fase=entra] .pg-osso{animation:pg-some .8s ease-in-out both}
.pg[data-fase=entra] .pg-surge{animation:pg-surge var(--dur-card) var(--ease-entrada) both;animation-delay:calc(var(--i)*40ms)}
/* Volta: o conteúdo desce e some, e só então a página Planos surge, para os textos não se misturarem. Se ela vai recarregar, o fundo fica até lá */
.pg.pg-sai{overflow:hidden;pointer-events:none}.pg.pg-sai:not(.pg-recarrega){animation:pg-some .26s ease-out .18s both}
.pg.pg-sai :is(.pg-logo,.pg-meio,.pg-preparo){animation:pg-desce .2s ease-in both}
.pn.pn-volta .pn-meio{animation:pg-surge var(--dur-card) var(--ease-entrada) var(--espera) both}
@keyframes pg-desce{to{opacity:0;transform:translateY(8px)}}
@keyframes pg-surge{from{opacity:0;transform:translateY(8px)}}
@keyframes pg-aparece{from{opacity:0}}
@keyframes pg-some{to{opacity:0}}
@keyframes pg-lustre{to{background-position:0 0}}
@keyframes pg-passa{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
@media (max-width:1140px){.pg-logo{position:static;display:block;padding:var(--s-5) var(--s-5) 0}.pg-meio{gap:var(--s-5) var(--s-6);padding:var(--s-5) var(--s-5) var(--s-8)}}
@media (max-width:820px){.pg-meio{grid-template-columns:minmax(0,486px);justify-content:center}.pg-lado{position:static}}
@media (max-width:520px){.pg-logo{padding:var(--s-4) var(--s-4) 0}.pg-meio{padding:var(--s-4) var(--s-4) var(--s-7)}.pg h2{font-size:24px;line-height:32px}.pg-resumo{padding:var(--s-5)}}
@media (prefers-reduced-motion:reduce){.pg-espera::before{animation:none}.pg-formas label>span{transition:none}}
.pg :is(a,button):focus-visible,.pg-campo:focus-within,.pg-formas input:focus-visible+span,.pg-sit button:focus-visible{outline:0;box-shadow:var(--anel-foco)}`;

// Por plano: v é o preço cobrado (pode ser o de teste) e m o de tabela, que diz se a troca sobe ou desce, como no servidor
const precos = (planos) => Object.fromEntries(Object.entries(PLANOS).map(([id, p]) => [id, {
  nome: p.nome, v: (planos.find((x) => x.id === id) || {}).preco || p.mensal, m: p.mensal, contas: p.contas || 0,
  videos: p.videos > 1 ? `Até ${p.videos} vídeos por dia` : '1 vídeo por dia',
  agentes: p.agentes === Infinity ? 'Agentes sem limite' : p.agentes > 1 ? p.agentes + ' agentes' : '1 agente',
}]));

// A tela de pagar, igual na página Planos e na criação da conta. Precisa de $$ e abre com abre(plano, ciclo, contas, forma)
const tela = (assinatura, planos) => `
    var S=${J(assinatura || { acesso: false })};
    var N=${J(precos(planos))};
    var $=function(s){return document.querySelector(s)},pg=$('#pg'),escolha=null,semCampos=false,fica=false,pagando=false,espera=0,mudou=false;
    var reais=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}),dataBr=function(d){return String(d||'').split('-').reverse().join('/')};
    var chama=function(corpo,conferir){return fetch('/api/auth/assinatura'+(conferir?'?conferir=1':''),corpo?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(corpo)}:{headers:{accept:'application/json'}})
      .then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.erro||'Não deu certo agora. Tente de novo.');return j;});});};
    var vezes=function(e){return e.plano==='basic'?e.contas:1},mensal=function(e){return N[e.plano].m*vezes(e)},total=function(e){return N[e.plano].v*vezes(e)*(e.ciclo==='anual'?10:1)};
    var sobeDe=function(e){return mensal(e)>mensal(S)||(mensal(e)===mensal(S)&&e.ciclo==='anual'&&S.ciclo==='mensal')};
    // O pixel da Meta (site/assets/pixel.js) pode estar bloqueado: a tela não depende dele
    var mede=function(evento,dados){try{window.pixelPerseu[evento](dados)}catch(e){}};
    var creditoDe=function(e){return S.acesso&&sobeDe(e)?S.credito||0:0};
    function tela(id,titulo,texto){
      ['pg-form','pg-pix','pg-conferir','pg-feito'].forEach(function(x){$('#'+x).hidden=x!==id});
      $('#pg-acao').hidden=$('#pg-regra').hidden=id!=='pg-form';
      $('#pg-t').textContent=titulo;$('#pg-txt').textContent=texto||'';}
    function mostraTela(){var abrindo=!pg.open;if(abrindo)pg.showModal();pg.scrollTop=0;if(abrindo&&!calmo.matches)abertura();else if(!pg.dataset.fase)$('#pg-t').focus();}
    // A abertura: a mensagem de preparo, o esqueleto e o conteúdo surgindo de cima para baixo nas duas colunas
    var calmo=matchMedia('(prefers-reduced-motion:reduce)'),relogios=[],osso=null;
    function abertura(){
      var frase=$('#pg-preparo-t'),depois=function(f,ms){relogios.push(setTimeout(f,ms));};
      pg.dataset.fase='preparo';frase.textContent='Separando o que vem no '+N[escolha.plano].nome;
      depois(function(){frase.textContent=semCampos?'Conferindo a data da troca':'Abrindo o pagamento';frase.animate({opacity:[0,1]},300);},1000);
      depois(function(){montaOsso();pg.dataset.fase='osso';},1900);
      depois(function(){marcaEntrada();pg.dataset.fase='entra';$('#pg-t').focus();},2700);
      depois(fimAbertura,4000);}
    function fimAbertura(){relogios.forEach(clearTimeout);relogios=[];delete pg.dataset.fase;if(osso){osso.remove();osso=null;}}
    // Uma cópia sem ids nem campos: o esqueleto fica igual à tela que vai aparecer
    function montaOsso(){
      var meio=$('.pg-meio');osso=meio.cloneNode(true);osso.classList.add('pg-osso');osso.inert=true;osso.setAttribute('aria-hidden','true');
      [osso].concat(Array.prototype.slice.call(osso.querySelectorAll('*'))).forEach(function(x){['id','name','for','form','role','aria-labelledby'].forEach(function(a){x.removeAttribute(a);});});
      osso.style.cssText='top:'+meio.offsetTop+'px;left:'+meio.offsetLeft+'px;width:'+meio.offsetWidth+'px';pg.append(osso);}
    function marcaEntrada(){
      [['.pg-topo','.pg-dados :is(.pg-txt,legend,.pg-formas label,.pg-ou,h3,.pg-campo,.pg-passo)'],['.pg-lado :is(h3,.pg-resumo>p,li,dl>div,#pg-acao,.pg-regra)']].forEach(function(col){
        $$(col.join(',')).filter(function(x){return x.offsetParent&&!x.closest('.pg-osso')}).forEach(function(x,i){x.classList.add('pg-surge');x.style.setProperty('--i',i);});});}
    // O cartão da direita: o plano, o preço cheio, o crédito e o que se paga agora
    function conta(preco,credito,hoje,quando){
      var p=N[escolha.plano],n=p.contas||escolha.contas,ano=escolha.ciclo==='anual';
      $('#pg-plano').textContent='Perseu '+p.nome;
      $('#pg-item-contas').textContent=n+(n>1?' contas':' conta')+(p.contas?' incluídas':'');
      $('#pg-item-videos').textContent=p.videos;$('#pg-item-agentes').textContent=p.agentes;
      $('#pg-preco-t').textContent='Assinatura '+(ano?'anual':'mensal')+(quando?' a partir de '+quando:'');$('#pg-preco').textContent=reais.format(preco);
      $('#pg-credito-l').hidden=!credito;$('#pg-credito').textContent='− '+reais.format(credito);
      $('#pg-total').textContent=reais.format(hoje);
      $('#pg-total-t').textContent='Total hoje';}
    // n: a situação que confirmou o pagamento; no cartão ela ainda não foi lida
    function feito(n){mudou=true;(n?Promise.resolve(n):chama()).then(function(s){mede('compra',s.compra)},function(){});tela('pg-feito','Pagamento confirmado');$('#pg-total-t').textContent='Total pago';mostraTela();}
    // O pagamento caiu quando a assinatura que esperava deixa de esperar ou, na renovação, quando o vencimento avança
    function olha(esperava){espera=setTimeout(function(){
      if(document.hidden)return olha(esperava);
      chama(null,true).then(function(n){
        if(!pg.open)return;
        if(!n.acesso||n.estado==='cortesia'||n.aguardando||!(esperava||n.pagoAte!==S.pagoAte))return olha(esperava);
        feito(n);},function(){if(pg.open)olha(esperava);});},5000);}
    function mostra(j,esperava){
      mede('esperaCompra');
      if(j.pago)return feito();
      mudou=true;
      if(j.pix){
        tela('pg-pix','Pague com Pix');$('#pg-total').textContent=reais.format(j.pix.valor);
        $('#pg-qr').src='data:image/png;base64,'+j.pix.imagem;$('#pg-espera').textContent='Esperando o pagamento';
        $('#pg-copia').onclick=function(){var b=this;navigator.clipboard.writeText(j.pix.codigo).then(function(){b.textContent='Código copiado';setTimeout(function(){b.textContent='Copiar código Pix'},2500);},function(){prompt('Copie o código Pix:',j.pix.codigo);});};
      }else tela('pg-conferir','Pagamento em análise');
      mostraTela();olha(esperava);}
    function voltaPlanos(espera){var pn=$('.pn');if(!pn)return;pn.style.setProperty('--espera',espera+'ms');pn.classList.add('pn-volta');setTimeout(function(){pn.classList.remove('pn-volta')},espera+600);}
    function fecha(){
      if(calmo.matches)return pg.close();
      if(pg.classList.contains('pg-sai'))return;
      clearTimeout(espera);relogios.forEach(clearTimeout);
      pg.classList.add('pg-sai');pg.classList.toggle('pg-recarrega',mudou);
      if(mudou)sessionStorage.setItem('pg-volta','1');else voltaPlanos(240);
      setTimeout(function(){if(mudou)location.reload();else pg.close();},450);}
    pg.oncancel=function(e){e.preventDefault();fecha();};
    pg.onclose=function(){clearTimeout(espera);fimAbertura();pg.classList.remove('pg-sai');if(mudou)location.reload();};$('#pg-fim').onclick=fecha;
    if(sessionStorage.getItem('pg-volta')){sessionStorage.removeItem('pg-volta');if(!calmo.matches)voltaPlanos(0);}
    function resumo(){
      if(escolha.plano==='basic')escolha.contas=Math.max(1,Math.min(50,parseInt($('#pg-contas').value,10)||1));
      var v=total(escolha),credito=creditoDe(escolha);
      if(semCampos)conta(v,0,0,dataBr(S.pagoAte));else conta(v,credito,Math.max(0,v-credito));
      textos();}
    function textos(){var pix=$('[name=forma]:checked').value==='pix',ano=escolha.ciclo==='anual',v=reais.format(total(escolha))+(ano?' por ano':' por mês');
      $$('[data-cartao]').forEach(function(x){x.hidden=pix});
      $('#pg-nome-t').textContent=pix?'Nome completo ou razão social':'Nome como está no cartão';$('#pg-doc-t').textContent=pix?'CPF ou CNPJ':'CPF ou CNPJ do titular';
      $('#pg-sim').textContent=semCampos?(fica?'Desistir da troca':'Agendar a troca'):pagando?'Pagar com cartão':pix?'Gerar QR Code':'Assinar';
      $('#pg-dica').textContent=semCampos?'':pix?'O QR Code aparece aqui mesmo. Não guardamos o seu CPF ou CNPJ.':'O pagamento é processado pelo Asaas. O Perseu não guarda os dados do cartão.';
      $('#pg-renova').textContent=(ano?'Renova todo ano':'Renova todo mês')+' até você cancelar, por '+v+'.'+(semCampos?'':pix?' No Pix, você paga um QR Code novo a cada vencimento.':' A cobrança é feita sozinha no cartão.');}
    $$('[name=forma]').forEach(function(i){i.onchange=textos});
    function abre(plano,cicloNovo,contas,forma){
      pagando=false;$('#pg-formas').hidden=false;
      escolha={plano:plano,ciclo:cicloNovo,contas:contas||1};
      $('#pg-contas').value=escolha.contas;$('#pg-contas-c').hidden=plano!=='basic';
      semCampos=S.estado==='ativa'&&!sobeDe(escolha);fica=semCampos&&plano===S.plano&&cicloNovo===S.ciclo;
      $('#pg-campos').hidden=semCampos;$('#pg-erro').textContent='';
      $('[name=forma][value='+(forma==='cartao'?'cartao':'pix')+']').checked=true;
      tela('pg-form',fica?'Continuar no '+N[plano].nome:S.estado==='ativa'?'Mudar para o '+N[plano].nome:'Configure seu plano',
        fica?'A troca agendada é desfeita e o seu plano segue como está.'
        :semCampos?'A troca vale a partir de '+dataBr(S.pagoAte)+'. Até lá, você continua no '+N[S.plano].nome+' e nada é cobrado.'
        :S.estado==='ativa'?'O plano novo vale assim que o pagamento cair. O que você não usou do plano atual vira desconto nesta primeira cobrança.'
        :S.estado==='cancelada'&&!sobeDe(escolha)?'O período novo começa em '+dataBr(S.pagoAte)+', quando termina o que você já pagou.':'');
      resumo();mostraTela();
      if(!semCampos)mede('iniciaPagamento',{plano:plano,nome:N[plano].nome,ciclo:cicloNovo,valor:Math.max(0,total(escolha)-creditoDe(escolha))});}
    $('#pg-contas').oninput=resumo;$('#pg-nao').onclick=fecha;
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
      chama(corpo).then(function(j){if('agendado' in j){mudou=true;fecha();}else mostra(j,!pagando);},function(e){$('#pg-erro').textContent=e.message;b.disabled=false;b.textContent=txt;});};
    `;

// Corre dentro do script de painel-planos.js, que já tem $$, P, ok, ciclo, indo e pinta()
const js = (assinatura, planos, admin) => `${tela(assinatura, planos)}
    var ADMIN=${J(!!admin)},FALTAM=${J(!!(assinatura && assinatura.pagoAte && pixVencendo(assinatura)))},sit=$('#pg-sit');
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
    function abreFatura(b){b.disabled=true;chama({acao:'fatura'}).then(function(j){b.disabled=false;
        if(j.pix){var a=S.aguardando||S;escolha={plano:a.plano,ciclo:a.ciclo,contas:a.contas};conta(j.pix.valor,0,j.pix.valor);mostra(j,!!S.aguardando);}
        else if(S.aguardando)abre(S.aguardando.plano,S.aguardando.ciclo,S.aguardando.contas,'cartao');
        else abrePagar(j.cartao.valor);},function(e){ok.textContent=e.message;b.disabled=false;});}
    function cancela(b){
      if(!confirm(S.estado==='ativa'?'Cancelar a assinatura? Você continua usando o plano até '+dataBr(S.pagoAte)+', o fim do período que já pagou, e nada mais será cobrado. O valor pago não volta.':'Cancelar a assinatura? A fatura em aberto deixa de existir.'))return;
      b.disabled=true;chama({acao:'cancelar'}).then(function(){location.reload()},function(e){ok.textContent=e.message;b.disabled=false;});}
    function reembolsa(b){
      if(!confirm('Pedir o reembolso? Você continua usando o plano até o dinheiro ser devolvido, e nada mais será cobrado. Na devolução, o plano termina e os posts agendados não saem. O valor volta pelo mesmo meio do pagamento.'))return;
      b.disabled=true;chama({acao:'reembolso'}).then(function(){location.reload()},function(e){ok.textContent=e.message;b.disabled=false;});}
    // Renovação no cartão que não passou: só os dados do cartão, sem escolher plano nem forma
    function abrePagar(valor){pagando=true;semCampos=fica=false;escolha={plano:S.plano,ciclo:S.ciclo,contas:S.contas};
      $('#pg-campos').hidden=false;$('#pg-formas').hidden=$('#pg-contas-c').hidden=true;$('[name=forma][value=cartao]').checked=true;$('#pg-erro').textContent='';
      tela('pg-form','Pagar o plano '+N[S.plano].nome);conta(valor,0,valor);textos();mostraTela();}
    function trocaSemPagar(id){indo=id;ok.textContent='';pinta();
      chama({acao:'trocar',plano:id,ciclo:ciclo}).then(function(){location.href=location.pathname},function(e){indo='';pinta();ok.textContent=e.message;});}
    $$('[data-plano]').forEach(function(b){b.onclick=function(){var id=b.dataset.plano;if(ADMIN)trocaSemPagar(id);else abre(id,ciclo,1);}});
    pinta();pintaSit();
    `;

// Na criação da conta: a janela, o estilo e o script, que deixa window.abrePagamento para site/assets/comecar/app.js
const noCadastro = ({ nome, email, logo, assinatura, precoTeste }) => `
<style>${botao}${css}</style>${janela({ nome, email, logo })}
<script>(function(){var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};${tela(assinatura, precoTeste ? [{ id: 'ultra', preco: precoTeste }] : [])}window.abrePagamento=abre;})();</script>`;

module.exports = { situacao, janela, botao, css, js, noCadastro, pendencia };

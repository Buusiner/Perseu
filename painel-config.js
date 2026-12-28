// Configurações: uma janela por cima de qualquer página do painel. Só mostra o que a conta tem de verdade.
// Nome, telefone e foto são gravados no cadastro (dados.perfil) por /api/onboarding; o resto é só leitura.
const { limitesDe } = require('./planos');
const { noDia } = require('./limites');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const EMAIL_SUPORTE = 'xavierluisfelipe17@gmail.com'; // o mesmo dos Termos de uso

const DESENHOS = {
  perfil: '<circle cx="12" cy="8" r="4.5"/><path d="M5.5 20.5v-1a5 5 0 0 1 3-4.6M18.5 20.5v-1a5 5 0 0 0-3-4.6"/>',
  notificacoes: '<path d="M12 3a6.5 6.5 0 0 0-6.5 6.5v4L4 17.5h16l-1.5-4v-4A6.5 6.5 0 0 0 12 3zM9.5 20.5h5"/>',
  plano: '<rect x="3" y="4.5" width="18" height="15" rx="3.5"/><path d="M3 9.5h18M13 15.5h1M16.5 15.5h1"/>',
  uso: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 12v4M12 8v8M16 10.5V16"/>',
  suporte: '<path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2M4.5 12.5h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-3a1 1 0 0 1 1-1zM19.5 12.5h-1a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2 2 2 0 0 0 2-2v-3a1 1 0 0 0-1-1zM18.5 18.5c0 1.5-1.5 2.5-4 2.5"/>',
  projeto: '<path d="M4.5 11v6.5a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3V11M5 3.5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM9.5 16h5"/>',
  seguranca: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="3"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/>',
  lapis: '<path d="M11 4.5H8A3.5 3.5 0 0 0 4.5 8v8A3.5 3.5 0 0 0 8 19.5h8a3.5 3.5 0 0 0 3.5-3.5v-3M9.5 14.5l.5-3 7.5-7.5a1.8 1.8 0 0 1 2.5 2.5L12.5 14z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
  fechar: '<path d="M6 6l12 12M18 6 6 18"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DESENHOS[n]}</svg>`;

// O que vira bloco cinza enquanto a janela abre
const OSSOS = ':where(.cj-corpo h2,.cj-corpo h2+p,.cj-corpo h3,.cj-linha>b,.cj-linha>span,.cj-foto,.cj-quem b,.cj-quem>div>span,.cj-tres b,.cj-tres span,.cj-nota span,.cj-bt,.cj-lapis,.cj-salva button,.cj-marca span,.cj-menu p,.cj-menu button>span)';

const css = `
.cj{width:min(1280px,calc(100vw - 80px));max-width:none;height:min(880px,calc(100dvh - 56px));max-height:none;margin:auto;padding:0;border:1px solid var(--line-strong);border-radius:var(--r-moldura);background:var(--bg-fundo);color:var(--text-forte);font-size:14px;line-height:20px;overflow:hidden}
.cj[open]{display:grid;grid-template-columns:272px minmax(0,1fr);animation:cj-entra .22s var(--ease-entrada)}
.cj::backdrop{background:color-mix(in srgb,var(--bg-lista) 72%,transparent);backdrop-filter:blur(2px)}
.cj h2,.cj h3,.cj p{margin:0}.cj [hidden]{display:none}
.cj .ic{width:20px;height:20px}
.cj :is(button,a,input):focus-visible{outline:0;box-shadow:var(--anel-foco)}
.cj-menu{padding:var(--s-5) 20px;overflow-y:auto}
.cj-marca{display:flex;align-items:center;gap:var(--s-2);height:28px;padding-left:14px;font-size:15px;font-weight:600;letter-spacing:-.01em}.cj-marca img{width:18px;height:18px;object-fit:contain}
.cj-menu p{margin:var(--s-5) 0 var(--s-2);padding-left:14px;font-size:12px;line-height:16px;color:var(--text-3)}
.cj-menu button{display:flex;align-items:center;gap:var(--s-3);width:100%;height:44px;margin-bottom:var(--s-1);padding:0 14px;border:1px solid transparent;border-radius:var(--r-campo);color:var(--text-2);font-weight:500;text-align:left;white-space:nowrap;transition:background var(--dur-botao) var(--ease-botao)}
.cj-menu button:hover{background:var(--line-strong)}
.cj-menu button[aria-current]{border-color:var(--line-strong);background:var(--bg);color:var(--text-forte);box-shadow:var(--sombra-neutra)}
.cj-corpo{overflow-y:auto;padding:52px var(--s-6) var(--s-7)}
.cj-corpo>section{max-width:664px;margin:0 auto}
.cj-corpo h2{font-size:40px;line-height:48px;font-weight:400;letter-spacing:-.025em;outline:0}
.cj-corpo h2+p{margin:var(--s-1) 0 var(--s-6);color:var(--text-3)}
.cj-corpo h3{margin:var(--s-7) 0 var(--s-4);font-size:26px;line-height:34px;font-weight:400;letter-spacing:-.02em}
.cj-fecha{position:absolute;top:20px;right:28px;z-index:1;display:grid;place-items:center;width:36px;height:36px;border-radius:var(--r-botao);background:var(--bg-fundo);color:var(--text-2)}.cj-fecha:hover{background:var(--line-strong);color:var(--text-forte)}
.cj-linha,.cj-quem,.cj-tres>div{border:1px solid var(--line-strong);border-radius:var(--r-card);background:var(--bg)}
.cj-linha{display:grid;grid-template-columns:150px minmax(0,1fr) auto;align-items:center;gap:var(--s-4);min-height:58px;margin-bottom:10px;padding:10px 28px}
.cj-linha>b,.cj-tres b{font-weight:600}
.cj-linha>span,.cj-tres span{color:var(--text-3);overflow-wrap:anywhere}
.cj-linha input{display:none;grid-column:2/-1;width:100%;height:36px;padding:0 var(--s-3);border:1px solid var(--line-strong);border-radius:var(--r-botao);background:var(--bg);outline:0}
.cj-linha.editando input{display:block}.cj-linha.editando>:is(span,button){display:none}
.cj-linha input[aria-invalid=true]{border-color:var(--erro)}
.cj-lapis{display:grid;place-items:center;width:36px;height:36px;border-radius:var(--r-botao);color:var(--text-2)}.cj-lapis:hover{background:var(--bg-elev-2);color:var(--text-forte)}.cj-lapis .ic{width:18px;height:18px}
.cj-quem{display:flex;align-items:center;gap:14px;margin-bottom:10px;padding:var(--s-4) 28px}
.cj-foto{display:grid;place-items:center;flex:none;width:48px;height:48px;border-radius:50%;overflow:hidden;background:var(--line-strong);font-size:17px;font-weight:600}.cj-foto img{width:100%;height:100%;object-fit:cover}
.cj-quem>div{flex:1;min-width:0}.cj-quem b{display:block;font-size:15px;font-weight:600}.cj-quem div span{color:var(--text-3)}.cj-quem :is(b,div span){overflow-wrap:anywhere}
.cj-quem>.cj-bts{display:flex;flex:none;gap:var(--s-2)}
.cj-bt{display:inline-flex;align-items:center;justify-content:center;min-height:32px;padding:0 var(--s-3);border:1px solid var(--line-strong);border-radius:var(--r-botao);background:var(--bg);color:var(--text-forte);font-size:13px;font-weight:500;white-space:nowrap}.cj-bt:hover:not(:disabled){background:var(--bg-elev-2)}.cj-bt:disabled{color:var(--text-3);cursor:default}
.cj-tres{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.cj-tres>div{display:grid;gap:7px;padding:var(--s-4) 28px}
.cj-nota{display:flex;gap:10px;font-size:13px;color:var(--text-3)}.cj-corpo .cj-nota{margin-top:var(--s-4)}.cj-nota .ic{flex:none;width:18px;height:18px;margin-top:1px}
.cj-salva{display:flex;align-items:center;justify-content:flex-end;gap:var(--s-4);margin-top:var(--s-6)}.cj-salva p{color:var(--text-3)}.cj-salva p.erro{color:var(--erro)}
.cj-salva button{height:40px;padding:0 20px;border-radius:var(--r-botao);background:var(--text-forte);color:var(--bg);font-weight:500}.cj-salva button:hover{background:var(--text)}.cj-salva button:disabled{background:var(--bg-elev-2);color:var(--text-3);cursor:default}
.cj-barra{display:block;height:6px;margin-top:var(--s-2);border-radius:var(--r-chip);background:var(--line-strong);overflow:hidden}.cj-barra i{display:block;height:100%;border-radius:inherit;background:var(--acento)}
.cj-cores{display:flex;gap:6px}.cj-cores i{width:22px;height:22px;border-radius:50%;box-shadow:inset 0 0 0 1px var(--line-strong)}
@keyframes cj-entra{from{opacity:0;transform:translateY(8px) scale(.985)}}
/* Esqueleto da abertura: cobre os próprios textos, então nada muda de lugar quando ele sai */
.cj.carregando .cj-corpo{pointer-events:none}
.cj.carregando[open] ${OSSOS}{position:relative;width:fit-content;border-color:transparent;background:none;color:transparent}
.cj.carregando[open] ${OSSOS}>*{visibility:hidden}
.cj.carregando[open] ${OSSOS}::before{content:"";position:absolute;inset:3px 0;border-radius:6px;background:var(--bg-elev-2)}
.cj.carregando[open] .cj-corpo h2::before{inset:7px 0}.cj.carregando[open] :is(.cj-foto,.cj-bt,.cj-lapis,.cj-salva button)::before{inset:0}
.cj.carregando[open] .cj-foto{width:48px}.cj.carregando[open] .cj-lapis{width:36px}
.cj.carregando :is(.cj-nota,.cj-menu button)>.ic{color:var(--bg-elev-2)}.cj.carregando .cj-menu button[aria-current]{border-color:transparent;background:none;box-shadow:none}
.cj.carregando::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(100deg,transparent 30%,var(--line-strong) 50%,transparent 70%);animation:cj-brilho .9s linear infinite}
.cj:not(.carregando) .cj-corpo>section{animation:cj-surge .2s ease-out}
@keyframes cj-surge{from{opacity:.4}}
@keyframes cj-brilho{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
@media (max-width:800px){
.cj{width:100vw;height:100dvh;border-radius:0}.cj[open]{grid-template:auto minmax(0,1fr)/minmax(0,1fr)}
.cj-menu{display:flex;align-items:center;gap:var(--s-1);padding:60px var(--s-4) var(--s-2);overflow:auto hidden}.cj-marca{position:absolute;top:18px;left:var(--s-4);padding:0}.cj-menu p{display:none}.cj-menu button{width:auto;margin:0;flex:none;padding:0 var(--s-3)}
.cj-fecha{top:14px;right:var(--s-3)}
.cj-corpo{padding:var(--s-4) var(--s-4) var(--s-7)}.cj-corpo h2{font-size:30px;line-height:38px}.cj-corpo h2+p{margin-bottom:var(--s-5)}
.cj-linha{grid-template-columns:minmax(0,1fr) auto;gap:2px var(--s-3);padding:var(--s-3) var(--s-4)}.cj-linha>b{grid-column:1}.cj-linha>span{grid-column:1}.cj-linha>:nth-child(3){grid-area:1/2/span 2}
.cj-linha input{grid-column:1/-1;font-size:16px}
.cj-quem{flex-wrap:wrap;padding:var(--s-4)}.cj-quem>div:not(.cj-bts){flex-basis:calc(100% - 62px)}.cj-tres{grid-template-columns:minmax(0,1fr)}.cj-tres>div{padding:var(--s-3) var(--s-4);gap:2px}
.cj-salva{flex-wrap:wrap}
}
@media (prefers-reduced-motion:reduce){.cj[open],.cj:not(.carregando) .cj-corpo>section{animation:none}.cj-menu button{transition:none}}`;

const reais = (n) => Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBr = (d) => { const t = new Date(/^\d{4}-\d\d-\d\d$/.test(d || '') ? d + 'T12:00:00-03:00' : d || NaN); return isNaN(t) ? '' : new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'short', year: 'numeric' }).format(t); };
const foneBr = (t) => String(t || '').replace(/^(\d\d)(\d{4,5})(\d{4})$/, '($1) $2-$3');

const linha = (rotulo, valor, acao = '') => `<div class="cj-linha"><b>${rotulo}</b><span>${valor}</span>${acao}</div>`;
const link = (href, texto) => `<a class="cj-bt" href="${esc(href)}" target="_top">${texto}</a>`;
const nota = (texto) => `<p class="cj-nota">${ic('info')}<span>${texto}</span></p>`;
const editavel = (id, rotulo, valor, vazio, extra) => `<div class="cj-linha" data-campo="${id}"><b id="cj-r-${id}">${rotulo}</b><span data-vazio="${vazio}">${esc(valor) || vazio}</span><button type="button" class="cj-lapis" aria-label="Editar ${rotulo.toLowerCase()}">${ic('lapis')}</button><input aria-labelledby="cj-r-${id}" value="${esc(valor)}" ${extra}></div>`;

function situacaoDoPlano({ assinatura: a, nomePlano, livre }) {
  if (livre) return nomePlano ? 'Liberado, sem cobrança' : 'Nenhum plano escolhido';
  if (!a) return 'Não consegui ler agora. Atualize a página.';
  if (a.aguardando && !a.acesso) return 'Esperando o pagamento';
  if (!a.estado) return 'Nenhum plano ativo';
  const ate = dataBr(a.pagoAte);
  return { cortesia: 'Cortesia, sem cobrança', cancelada: `Cancelado. Vale até ${ate}`, vencida: 'Pagamento em aberto' }[a.estado] || (ate ? `Ativo. Renova em ${ate}` : 'Ativo');
}

function secoes(o) {
  const { nome, foto, email, telefone, marca, dados, plano, nomePlano, assinatura, tiktok, agentes, admin, criada, acesso, links } = o;
  const max = limitesDe(plano), sit = situacaoDoPlano(o), paga = !o.livre && assinatura && assinatura.valor && assinatura.estado !== 'cortesia';
  const uso = (rotulo, n, limite) => linha(rotulo, Number.isFinite(limite) ? `${n} de ${limite}<i class="cj-barra" aria-hidden="true"><i style="width:${Math.min(100, n / limite * 100)}%"></i></i>` : `${n}, sem limite`);
  const cores = marca && Array.isArray(marca.cores) ? marca.cores.filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)) : [];
  const tom = marca && Array.isArray(marca.tom) ? marca.tom.join(', ') : '';
  return {
    perfil: ['Perfil', 'Seus dados de contato e como você aparece no Perseu.', `
      <div class="cj-quem"><span class="cj-foto" id="cj-foto">${foto ? `<img src="${esc(foto)}" alt="" referrerpolicy="no-referrer">` : ''}</span><div><b id="cj-nome">${esc(nome || email)}</b><span>${esc(email)}</span></div>
        <div class="cj-bts"><button type="button" class="cj-bt" id="cj-envia">Enviar foto</button><button type="button" class="cj-bt" id="cj-remove">Remover</button><input type="file" id="cj-arquivo" accept="image/*" hidden></div></div>
      ${editavel('nome', 'Nome', nome, 'Adicione o seu nome', 'maxlength="60" autocomplete="name"')}
      ${editavel('telefone', 'Telefone', foneBr(telefone), 'Adicione o seu telefone', 'type="tel" maxlength="16" placeholder="(00) 00000-0000" autocomplete="tel-national"')}
      ${linha('E-mail', esc(email))}
      <div class="cj-tres"><div><b>Plano</b><span>${nomePlano || 'Sem plano'}</span></div><div><b>Conta criada em</b><span>${dataBr(criada) || 'Sem registro'}</span></div><div><b>Acesso</b><span>${acesso === 'google' ? 'Google' : 'E-mail e senha'}</span></div></div>
      ${nota('A foto é cortada em quadrado. O telefone serve para falarmos com você sobre a conta. O e-mail é o do seu login e não muda por aqui.')}
      <div class="cj-salva"><p id="cj-aviso" role="status"></p><button type="button" id="cj-salvar" disabled>Salvar alterações</button></div>
      ${admin ? `<h3>Administração</h3>${linha('Painel admin', 'Usuários, receita, reembolsos e visitas.', link('/admin', 'Abrir'))}` : ''}`],
    notificacoes: ['Notificações', 'Como o Perseu avisa você sobre os seus vídeos.', `
      ${linha('No navegador', '<span id="cj-av-txt"></span>', '<button type="button" class="cj-bt" id="cj-av">Ligar</button>')}
      ${linha('No painel', 'Sempre ligados: aparecem no canto da tela.')}
      ${nota('Os avisos contam quando um vídeo é publicado, dá erro ou passa do horário. Eles só chegam com o Perseu aberto em alguma aba.')}`],
    plano: ['Plano', 'O seu plano e a cobrança.', `
      ${linha('Plano', nomePlano || 'Sem plano', link(links.planos, nomePlano ? 'Ver planos' : 'Escolher plano'))}
      ${linha('Situação', sit)}
      ${paga ? linha('Valor', `${reais(assinatura.valor)} por ${assinatura.ciclo === 'anual' ? 'ano' : 'mês'}`) + linha('Pagamento', assinatura.forma === 'pix' ? 'Pix' : 'Cartão') : ''}
      ${nota('Para trocar de plano, pagar uma fatura ou cancelar, use a página Planos.')}`],
    uso: ['Uso', 'Quanto do seu plano você já usa.', `
      ${uso('Contas do TikTok', tiktok.length, max.contas)}
      ${uso('Vídeos hoje', noDia(Array.isArray(dados.videos) ? dados.videos : [], Date.now()), max.videos)}
      ${uso('Agentes', agentes, max.agentes)}
      ${nota('Os vídeos contam por dia, no horário de Brasília, somando os publicados e os agendados.')}`],
    suporte: ['Suporte', 'Tire dúvidas ou fale com a gente.', `
      ${linha('Ajuda', 'Respostas para as dúvidas mais comuns.', link('/ajuda', 'Abrir'))}
      ${linha('E-mail', EMAIL_SUPORTE, link('mailto:' + EMAIL_SUPORTE, 'Escrever'))}`],
    projeto: ['Meu projeto', 'A marca que os seus agentes usam.', marca ? `
      ${linha('Nome', esc(marca.nome))}
      ${linha('Cores', cores.length ? `<span class="cj-cores">${cores.map((c) => `<i style="background:${c}" title="${c}"></i>`).join('')}</span>` : 'Nenhuma cor escolhida')}
      ${linha('Tom de voz', esc(tom) || 'Nenhum tom escolhido')}
      ${nota('Estes dados vêm da criação da sua conta.')}` : linha('Marca', 'Você ainda não criou a sua marca.')],
    seguranca: ['Segurança', 'Como você entra na sua conta.', `
      ${linha('Acesso', acesso === 'google' ? 'Conta do Google' : 'E-mail e senha')}
      ${linha('E-mail do login', esc(email))}
      ${linha('Sessão', 'Você está conectado neste navegador.', link('/api/auth/sair', 'Sair'))}`],
  };
}

const GRUPOS = [['Conta', ['perfil', 'notificacoes', 'plano', 'uso', 'suporte']], ['Configurações', ['projeto', 'seguranca']]];

function janela(o) {
  const s = secoes(o);
  return `<dialog class="cj" id="config" aria-labelledby="cj-t">
  <nav class="cj-menu" aria-label="Configurações"><div class="cj-marca" id="cj-t"><img src="/assets/perseu-simbolo-azul.png" alt=""><span>Configurações</span></div>
    ${GRUPOS.map(([g, ids]) => `<p>${g}</p>${ids.map((id) => `<button type="button" data-secao="${id}"${id === 'perfil' ? ' aria-current="page"' : ''}>${ic(id)}<span>${s[id][0]}</span></button>`).join('')}`).join('\n    ')}
  </nav>
  <div class="cj-corpo">${Object.keys(s).map((id) => `
    <section id="cj-${id}"${id === 'perfil' ? '' : ' hidden'}><h2 tabindex="-1">${s[id][0]}</h2><p>${s[id][1]}</p>${s[id][2]}</section>`).join('')}
  </div>
  <button type="button" class="cj-fecha" aria-label="Fechar">${ic('fechar')}</button>
</dialog>
<script>${script(o)}</script>`;
}

const script = ({ base, aberta, links, email, nome, telefone }) => `
(function(){
  var API=${J(base === '/painel' ? '/api/onboarding' : '/api/onboarding-previa')},LINK=${J(links.config)},EMAIL=${J(email || '')},ANTIGO='perseu:nome:'+EMAIL;
  var d=document.getElementById('config'),$=function(s){return d.querySelector(s)},corpo=$('.cj-corpo'),img=$('#cj-foto img');
  var salvo=${J({ nome: nome || '', telefone: foneBr(telefone) })},atual,enviando=false;
  salvo.foto=img?img.getAttribute('src'):'';atual=Object.assign({},salvo);

  /* ---------- Abrir, fechar e trocar de seção ---------- */
  function secao(id){d.querySelectorAll('.cj-menu button').forEach(function(b){if(b.dataset.secao===id){b.setAttribute('aria-current','page');b.scrollIntoView({block:'nearest',inline:'nearest'});}else b.removeAttribute('aria-current');});
    d.querySelectorAll('.cj-corpo>section').forEach(function(s){s.hidden=s.id!=='cj-'+id});corpo.scrollTop=0;}
  // Os dados já vêm na página: o esqueleto é só a entrada, e não aparece para quem veio editar o nome ou pediu menos movimento
  var espera=0,calmo=matchMedia('(prefers-reduced-motion:reduce)');
  function esqueleto(sim){clearTimeout(espera);d.classList.toggle('carregando',sim);corpo.setAttribute('aria-busy',String(sim));if(sim)espera=setTimeout(function(){esqueleto(false);},900);}
  function abre(hash){var m=document.getElementById('ws-menu');if(m)m.open=false;
    secao('perfil');avisos();if(!d.open){esqueleto(!hash&&!calmo.matches);d.showModal();}
    if(hash==='#cfg-nome')edita(d.querySelector('[data-campo=nome]'));else $('.cj-menu [aria-current]').focus();}
  d.addEventListener('click',function(e){
    if(e.target===d||e.target.closest('.cj-fecha'))return d.close();
    var b=e.target.closest('[data-secao]');if(b)secao(b.dataset.secao);});
  document.addEventListener('click',function(e){
    if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||window!==top)return;
    var a=e.target.closest&&e.target.closest('a[href]');
    if(!a||a.origin!==location.origin||a.pathname!==LINK)return;
    e.preventDefault();abre(a.hash);});

  /* ---------- Perfil ---------- */
  var salvar=$('#cj-salvar'),aviso=$('#cj-aviso');
  function diz(t,erro){aviso.textContent=t;aviso.classList.toggle('erro',!!erro);}
  function iniciais(n){var p=(n||EMAIL||'?').trim().split(/\\s+/);return (p[0].charAt(0)+(p.length>1?p[p.length-1].charAt(0):'')).toUpperCase();}
  function pintaFoto(){var f=$('#cj-foto'),i;
    if(!atual.foto)f.textContent=iniciais(atual.nome);
    else if(!f.firstElementChild||f.firstElementChild.getAttribute('src')!==atual.foto){i=new Image();i.alt='';i.referrerPolicy='no-referrer';i.src=atual.foto;f.replaceChildren(i);}
    $('#cj-remove').disabled=!atual.foto;}
  function mudou(){pintaFoto();salvar.disabled=enviando||['nome','telefone','foto'].every(function(k){return atual[k]===salvo[k]});}
  function campo(l){return {v:l.querySelector('span'),i:l.querySelector('input'),b:l.querySelector('button')};}
  function edita(l){l.classList.add('editando');var i=campo(l).i;i.focus();i.select();}
  function mostra(l){var c=campo(l),k=l.dataset.campo;l.classList.remove('editando');c.i.value=atual[k];c.i.removeAttribute('aria-invalid');c.v.textContent=atual[k]||c.v.dataset.vazio;}
  function fone(t){var n=t.replace(/\\D/g,'').slice(0,11);return n.length<3?n:'('+n.slice(0,2)+') '+(n.length<7?n.slice(2):n.slice(2,n.length-4)+'-'+n.slice(-4));}
  var linhas=d.querySelectorAll('[data-campo]');
  linhas.forEach(function(l){var c=campo(l),k=l.dataset.campo;
    c.b.onclick=function(){edita(l);};
    c.i.oninput=function(e){if(k==='telefone'&&!/^delete/.test(e.inputType||''))c.i.value=fone(c.i.value);atual[k]=c.i.value.trim();c.i.removeAttribute('aria-invalid');diz('');mudou();};
    c.i.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();if(!salvar.disabled)salvar.click();}
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();atual[k]=salvo[k];diz('');mudou();mostra(l);c.b.focus();}};});

  $('#cj-envia').onclick=function(){$('#cj-arquivo').click();};
  $('#cj-remove').onclick=function(){atual.foto='';diz('');mudou();$('#cj-envia').focus();};
  // A foto vai pequena e quadrada: 256px bastam para o círculo e cabem no cadastro
  $('#cj-arquivo').onchange=function(){var a=this.files[0],i=new Image();this.value='';if(!a)return;
    i.onload=function(){var l=Math.min(i.naturalWidth,i.naturalHeight),c=document.createElement('canvas'),x=c.getContext('2d');c.width=c.height=256;x.fillStyle='white';x.fillRect(0,0,256,256);
      x.drawImage(i,(i.naturalWidth-l)/2,(i.naturalHeight-l)/2,l,l,0,0,256,256);URL.revokeObjectURL(i.src);atual.foto=c.toDataURL('image/jpeg',.82);diz('');mudou();};
    i.onerror=function(){URL.revokeObjectURL(i.src);diz('Não consegui abrir essa imagem. Tente um JPG ou PNG.',true);};
    i.src=URL.createObjectURL(a);};

  salvar.onclick=function(){var n=atual.telefone.replace(/\\D/g,''),envio={};
    if(n&&n.length<10){var t=d.querySelector('[data-campo=telefone] input');t.setAttribute('aria-invalid','true');t.focus();return diz('Confira o telefone: ele precisa do DDD.',true);}
    ['nome','foto'].forEach(function(k){if(atual[k]!==salvo[k])envio[k]=atual[k]});if(atual.telefone!==salvo.telefone)envio.telefone=n;
    var indo=Object.assign({},atual);enviando=true;mudou();diz('Salvando…');
    fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({perfil:envio})}).then(function(r){if(!r.ok)throw 0;
      enviando=false;salvo=indo;try{localStorage.removeItem(ANTIGO)}catch(e){}
      $('#cj-nome').textContent=salvo.nome||EMAIL;linhas.forEach(function(l){if(atual[l.dataset.campo]===salvo[l.dataset.campo])mostra(l);});mudou();diz('Alterações salvas.');
      dispatchEvent(new CustomEvent('perseu:nome',{detail:salvo.nome}));
    }).catch(function(){enviando=false;mudou();diz('Não deu para salvar agora. Tente de novo.',true);});};

  /* ---------- Avisos do navegador ---------- */
  function avisos(){var p='Notification' in window?Notification.permission:'sem',b=$('#cj-av');b.hidden=p!=='default';
    $('#cj-av-txt').textContent={granted:'Ligados.',default:'Desligados.',denied:'Bloqueados. Libere nas permissões do site, no seu navegador.',sem:'Este navegador não tem avisos.'}[p];}
  $('#cj-av').onclick=function(){Notification.requestPermission().then(avisos);};

  // Nome que versões antigas guardavam só neste navegador: fica pronto para salvar na conta
  try{var velho=localStorage.getItem(ANTIGO)||'';if(velho&&!salvo.nome){atual.nome=velho;mostra(d.querySelector('[data-campo=nome]'));}}catch(e){}
  mudou();
  if(${!!aberta}){var h=location.hash;history.replaceState(null,'',${J(base)});abre(h);}
})();`;

module.exports = { css, janela };

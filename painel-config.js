// Configurações: uma janela por cima de qualquer página do painel. Só mostra o que a conta tem de verdade.
// Perfil, avisos e marca são gravados no cadastro (ajustes.js) por /api/onboarding. O que roda no navegador fica em painel-config-script.js.
const { limitesDe } = require('./planos');
const { noDia } = require('./limites');
const { TONS, avisosDe } = require('./ajustes');
const script = require('./painel-config-script');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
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
.cj :is(button,a,input,textarea):focus-visible{outline:0;box-shadow:var(--anel-foco)}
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
.cj-barra{display:block;height:6px;margin-top:var(--s-2);border-radius:var(--r-chip);background:var(--line-strong);overflow:hidden}.cj-barra i{display:block;height:100%;border-radius:inherit;background:var(--azul-fundo)}
.cj-logo{border-radius:var(--r-campo)}
.cj-acao{display:flex;align-items:center;gap:var(--s-3)}
.cj-chave{position:relative;flex:none;width:40px;height:24px;border-radius:var(--r-chip);background:var(--text-3);transition:background var(--dur-botao) var(--ease-botao)}.cj-chave::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:var(--text-forte);transition:transform var(--dur-botao) var(--ease-botao)}
.cj-chave[aria-checked=true]{background:var(--azul-fundo)}.cj-chave[aria-checked=true]::after{transform:translateX(16px)}.cj-chave:disabled{opacity:.5;cursor:default}
.cj-recado{min-height:20px;margin-top:var(--s-3);color:var(--text-3)}.cj-corpo .cj-recado{margin-top:var(--s-3)}.cj-recado.erro{color:var(--erro)}
.cj-lista{display:flex;flex-wrap:wrap;gap:var(--s-2)}
.cj-cor{position:relative;display:block;width:32px;height:32px}.cj-linha .cj-cor input{display:block;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:none;cursor:pointer}.cj-cor input::-webkit-color-swatch-wrapper{padding:0}.cj-cor input::-webkit-color-swatch{border:1px solid var(--line-strong);border-radius:50%}.cj-cor input::-moz-color-swatch{border:1px solid var(--line-strong);border-radius:50%}
.cj-tira{position:absolute;top:-8px;right:-8px;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;color:var(--text-forte);font-size:12px;line-height:1}.cj-tira::before{content:"";position:absolute;inset:4px;z-index:-1;border-radius:50%;background:var(--bg-elev-2);box-shadow:0 0 0 1px var(--line-strong)}.cj-cor{isolation:isolate}
.cj-mais{width:32px;height:32px;border:1px dashed var(--text-3);border-radius:50%;color:var(--text-2);font-size:16px;line-height:1}.cj-mais:hover{color:var(--text-forte)}
.cj-tom{min-height:32px;padding:0 14px;border:1px solid var(--line-strong);border-radius:var(--r-chip);color:var(--text-2);font-size:13px;font-weight:500}.cj-tom:hover{background:var(--bg-elev-2)}.cj-tom[aria-pressed=true]{border-color:var(--text-forte);background:var(--text-forte);color:var(--bg)}
.cj-carta{display:grid;gap:var(--s-3);padding:20px 28px;border:1px solid var(--line-strong);border-radius:var(--r-card);background:var(--bg)}.cj-carta label{font-weight:600}
.cj-carta textarea{width:100%;min-height:120px;padding:var(--s-3);border:1px solid var(--line-strong);border-radius:var(--r-botao);background:var(--bg-fundo);color:var(--text-forte);font:inherit;resize:vertical;outline:0}.cj-carta textarea::placeholder{color:var(--text-3)}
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
.cj-linha input{grid-column:1/-1;font-size:16px}.cj-carta{padding:var(--s-4)}.cj-carta textarea{font-size:16px}
.cj-quem{flex-wrap:wrap;padding:var(--s-4)}.cj-quem>div:not(.cj-bts){flex-basis:calc(100% - 62px)}.cj-tres{grid-template-columns:minmax(0,1fr)}.cj-tres>div{padding:var(--s-3) var(--s-4);gap:2px}
.cj-salva{flex-wrap:wrap}
}
@media (prefers-reduced-motion:reduce){.cj[open],.cj:not(.carregando) .cj-corpo>section{animation:none}.cj-menu button,.cj-chave,.cj-chave::after{transition:none}}`;

const reais = (n) => Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBr = (d) => { const t = new Date(/^\d{4}-\d\d-\d\d$/.test(d || '') ? d + 'T12:00:00-03:00' : d || NaN); return isNaN(t) ? '' : new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'short', year: 'numeric' }).format(t); };
const foneBr = (t) => String(t || '').replace(/^(\d\d)(\d{4,5})(\d{4})$/, '($1) $2-$3');

const linha = (rotulo, valor, acao = '') => `<div class="cj-linha"><b>${rotulo}</b><span>${valor}</span>${acao}</div>`;
const link = (href, texto, oque) => `<a class="cj-bt" href="${esc(href)}" target="_top"${oque ? ` aria-label="${texto} ${oque}"` : ''}>${texto}</a>`;
const nota = (texto) => `<p class="cj-nota">${ic('info')}<span>${texto}</span></p>`;
const editavel = (id, rotulo, valor, vazio, extra) => `<div class="cj-linha" data-campo="${id}"><b>${rotulo}</b><span data-vazio="${vazio}">${esc(valor) || vazio}</span><button type="button" class="cj-lapis" aria-label="Editar ${rotulo.toLowerCase()}">${ic('lapis')}</button><input aria-label="${rotulo}" value="${esc(valor)}" ${extra}></div>`;

function situacaoDoPlano({ assinatura: a, nomePlano, livre }) {
  if (livre) return nomePlano ? 'Liberado, sem cobrança' : 'Nenhum plano escolhido';
  if (!a) return 'Não consegui ler agora. Atualize a página.';
  if (a.aguardando && !a.acesso) return 'Esperando o pagamento';
  if (!a.estado) return 'Nenhum plano ativo';
  const ate = dataBr(a.pagoAte);
  return { cortesia: 'Cortesia, sem cobrança', cancelada: `Cancelado. Vale até ${ate}`, vencida: 'Pagamento em aberto' }[a.estado] || (ate ? `Ativo. Renova em ${ate}` : 'Ativo');
}

const chave = (id, rotulo) => `<button type="button" class="cj-chave" role="switch" aria-checked="false" data-aviso="${id}" aria-label="${rotulo}"></button>`;
const imagemDe = (src, rotulo, titulo, texto, classe = '') => `<div class="cj-quem"><span class="cj-foto${classe}">${src ? `<img src="${esc(src)}" alt="" referrerpolicy="no-referrer">` : ''}</span><div>${titulo}<span>${texto}</span></div>
        <div class="cj-bts"><button type="button" class="cj-bt" data-envia>Enviar ${rotulo}</button><button type="button" class="cj-bt" data-remove>Remover</button><input type="file" accept="image/*" aria-label="Enviar ${rotulo}" hidden></div></div>`;
const SALVA = '<div class="cj-salva"><p role="status"></p><button type="button" disabled>Salvar alterações</button></div>';
const plural = (n, um, varios) => (Number.isFinite(n) ? `${n} ${n === 1 ? um : varios}` : `${varios} sem limite`);
const NOME_TOM = { próximo: 'Próximo', direto: 'Direto', leve: 'Leve' };

function secoes(o) {
  const { nome, foto, email, telefone, marca, dados, plano, nomePlano, assinatura, tiktok, agentes, admin, criada, acesso, links } = o;
  const max = limitesDe(plano), sit = situacaoDoPlano(o), paga = !o.livre && assinatura && assinatura.valor && assinatura.estado !== 'cortesia';
  const devendo = !o.livre && assinatura && (assinatura.estado === 'vencida' || (assinatura.aguardando && !assinatura.acesso));
  const uso = (rotulo, n, limite, href) => linha(rotulo, Number.isFinite(limite) ? `${n} de ${limite}<i class="cj-barra" aria-hidden="true"><i style="width:${Math.min(100, n / limite * 100)}%"></i></i>` : `${n}, sem limite`, link(href, 'Abrir', rotulo));
  return {
    perfil: ['Perfil', 'Seus dados de contato e como você aparece no Perseu.', `
      ${imagemDe(foto, 'foto', `<b id="cj-nome">${esc(nome || email)}</b>`, esc(email))}
      ${editavel('nome', 'Nome', nome, 'Adicione o seu nome', 'maxlength="60" autocomplete="name"')}
      ${editavel('telefone', 'Telefone', foneBr(telefone), 'Adicione o seu telefone', 'type="tel" maxlength="16" placeholder="(00) 00000-0000" autocomplete="tel-national"')}
      ${linha('E-mail', esc(email))}
      <div class="cj-tres"><div><b>Plano</b><span>${nomePlano || 'Sem plano'}</span></div><div><b>Conta criada em</b><span>${dataBr(criada) || 'Sem registro'}</span></div><div><b>Acesso</b><span>${acesso === 'google' ? 'Google' : 'E-mail e senha'}</span></div></div>
      ${nota('A foto é cortada em quadrado. O telefone serve para falarmos com você sobre a conta. O e-mail é o do seu login e não muda por aqui.')}
      ${SALVA}
      ${admin ? `<h3>Administração</h3>${linha('Painel admin', 'Usuários, receita, reembolsos e visitas.', link('/admin', 'Abrir'))}` : ''}`],
    notificacoes: ['Notificações', 'Como o Perseu avisa você sobre os seus vídeos.', `
      ${linha('No navegador', '<span id="cj-av-txt"></span>', `<div class="cj-acao"><button type="button" class="cj-bt" id="cj-av-teste" hidden>Testar</button>${chave('navegador', 'Avisos no navegador')}</div>`)}
      ${linha('No painel', 'Cartões no canto da tela, com o Perseu à vista.', chave('painel', 'Avisos no painel'))}
      <h3>O que avisar</h3>
      ${linha('Publicado', 'Quando um vídeo sai.', chave('publicado', 'Avisar quando um vídeo sai'))}
      ${linha('Com erro', 'Quando um vídeo falha em alguma conta.', chave('erro', 'Avisar quando um vídeo falha'))}
      ${linha('Fora do horário', 'Quando passa da hora e o vídeo não saiu.', chave('perdido', 'Avisar quando um vídeo não sai no horário'))}
      <p class="cj-recado" id="cj-av-recado" role="status"></p>
      ${nota('Os avisos só chegam com o Perseu aberto em alguma aba.')}`],
    plano: ['Plano', 'O seu plano e a cobrança.', `
      ${linha('Plano', nomePlano || 'Sem plano', link(links.planos, devendo ? 'Ver pagamento' : nomePlano ? 'Ver planos' : 'Escolher plano'))}
      ${nomePlano ? linha('Inclui', `${plural(max.contas, 'conta', 'contas')} do TikTok, ${plural(max.videos, 'vídeo', 'vídeos')} por dia e ${plural(max.agentes, 'agente', 'agentes')}`) : ''}
      ${linha('Situação', sit)}
      ${paga ? linha('Valor', `${reais(assinatura.valor)} por ${assinatura.ciclo === 'anual' ? 'ano' : 'mês'}`) + linha('Pagamento', assinatura.forma === 'pix' ? 'Pix' : 'Cartão') : ''}
      ${nota('Para trocar de plano, pagar uma fatura ou cancelar, use a página Planos.')}`],
    uso: ['Uso', 'Quanto do seu plano você já usa.', `
      ${uso('Contas do TikTok', tiktok.length, max.contas, links.contas)}
      ${uso('Vídeos hoje', noDia(Array.isArray(dados.videos) ? dados.videos : [], Date.now()), max.videos, links.calendario)}
      ${uso('Agentes', agentes, max.agentes, links.agente)}
      ${nota('Os vídeos contam por dia, no horário de Brasília, somando os publicados e os agendados.')}`],
    suporte: ['Suporte', 'Tire dúvidas ou fale com a gente.', `
      ${linha('Ajuda', 'Respostas para as dúvidas mais comuns.', link('/ajuda', 'Abrir'))}
      ${linha('E-mail', EMAIL_SUPORTE, '<button type="button" class="cj-bt" id="cj-copia">Copiar</button>')}
      <div class="cj-carta"><label for="cj-msg">Escreva a sua mensagem</label><textarea id="cj-msg" maxlength="1500" placeholder="Conte o que aconteceu e em qual página."></textarea>
        <div class="cj-lista"><a class="cj-bt" id="cj-gmail" href="https://mail.google.com/" target="_blank" rel="noopener">Abrir no Gmail</a><a class="cj-bt" id="cj-app" href="mailto:${EMAIL_SUPORTE}">Abrir no app de e-mail</a></div></div>
      <p class="cj-recado" id="cj-su-recado" role="status"></p>
      ${nota('A mensagem abre pronta no seu e-mail, e você confirma o envio por lá.')}`],
    projeto: ['Meu projeto', 'A marca que aparece no painel e que os seus agentes conhecem.', `
      ${imagemDe(marca.logo, 'logo', `<b id="cj-marca">${esc(marca.nome) || 'Seu projeto'}</b>`, 'Logo do projeto', ' cj-logo')}
      ${editavel('nome', 'Nome', marca.nome, 'Dê um nome ao projeto', 'maxlength="40" autocomplete="off"')}
      ${editavel('frase', 'O que faz', marca.frase, 'Conte em uma frase', 'maxlength="160" autocomplete="off"')}
      ${editavel('link', 'Site', marca.link, 'Adicione o link do site ou do app', 'type="url" inputmode="url" maxlength="300" placeholder="https://" autocomplete="off"')}
      ${linha('Cores', '<span class="cj-lista" id="cj-cores"></span>')}
      ${linha('Tom de voz', `<span class="cj-lista" id="cj-tons">${TONS.map((t) => `<button type="button" class="cj-tom" data-tom="${t}" aria-pressed="false">${NOME_TOM[t]}</button>`).join('')}</span>`)}
      ${nota('O Perseu e os seus agentes usam o nome, a frase e o tom de voz nas conversas.')}
      ${SALVA}`],
    seguranca: ['Segurança', 'Como você entra na sua conta.', `
      ${linha('Acesso', acesso === 'google' ? 'Conta do Google' : 'E-mail e senha')}
      ${linha('E-mail do login', esc(email))}
      ${linha('Sessão', 'Você está conectado neste navegador.', link('/api/auth/sair', 'Sair'))}`],
  };
}

const GRUPOS = [['Conta', ['perfil', 'notificacoes', 'plano', 'uso', 'suporte']], ['Configurações', ['projeto', 'seguranca']]];

// A marca como a janela edita: campos sempre presentes e cores em #rrggbb, que é o que o seletor de cor aceita
function marcaDe(m, logo) {
  const cor = (c) => (/^#[0-9a-f]{3}$/i.test(c) ? c.replace(/[0-9a-f]/gi, '$&$&') : c);
  return {
    nome: String(m.nome || ''), frase: String(m.frase || ''), link: String(m.link || ''), logo,
    cores: (Array.isArray(m.cores) ? m.cores : []).map(cor).filter((c) => /^#[0-9a-f]{6}$/i.test(c)).slice(0, 5),
    tom: TONS.filter((t) => Array.isArray(m.tom) && m.tom.includes(t)),
  };
}

function janela(o) {
  const marca = marcaDe(o.dados.marca || {}, o.logo);
  const s = secoes({ ...o, marca });
  const perfil = { nome: o.nome || '', telefone: foneBr(o.telefone), foto: o.foto || '' };
  return `<dialog class="cj" id="config" aria-labelledby="cj-t">
  <nav class="cj-menu" aria-label="Configurações"><div class="cj-marca" id="cj-t"><img src="/assets/perseu-simbolo-azul.png" alt=""><span>Configurações</span></div>
    ${GRUPOS.map(([g, ids]) => `<p>${g}</p>${ids.map((id) => `<button type="button" data-secao="${id}"${id === 'perfil' ? ' aria-current="page"' : ''}>${ic(id)}<span>${s[id][0]}</span></button>`).join('')}`).join('\n    ')}
  </nav>
  <div class="cj-corpo">${Object.keys(s).map((id) => `
    <section id="cj-${id}"${id === 'perfil' ? '' : ' hidden'}><h2 tabindex="-1">${s[id][0]}</h2><p>${s[id][1]}</p>${s[id][2]}</section>`).join('')}
  </div>
  <button type="button" class="cj-fecha" aria-label="Fechar">${ic('fechar')}</button>
</dialog>
<script>${script({ ...o, perfil, marca, avisos: avisosDe(o.dados), suporte: EMAIL_SUPORTE })}</script>`;
}

module.exports = { css, janela };

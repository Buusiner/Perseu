// Página /painel (área logada). Gerada no servidor com os dados reais do usuário.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const TZ = 'America/Sao_Paulo';
function agora() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { hora: +p.hour, data: new Date(Date.UTC(+p.year, +p.month - 1, +p.day, 12)) };
}
const saudacao = (h) => (h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite');
const fmt = (d, o) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', ...o }).format(d);
const addDias = (d, n) => new Date(d.getTime() + n * 864e5);

// Ícones de traço (24x24)
const I = {
  inicio: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
  agente: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  estudio: '<path d="M12 3.5 14 9l5.5 2-5.5 2-2 5.5-2-5.5-5.5-2L10 9z"/>',
  calendario: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  quadro: '<rect x="4" y="4" width="5" height="16" rx="1.5"/><rect x="11" y="4" width="4" height="10" rx="1.5"/><rect x="17" y="4" width="3" height="13" rx="1.5"/>',
  contas: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 6M18 19a5.5 5.5 0 0 0-2.5-4.6"/>',
  acervo: '<path d="M4 7.5 12 4l8 3.5-8 3.5z"/><path d="m4 12 8 3.5 8-3.5M4 16.5 12 20l8-3.5"/>',
  automacao: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  conversas: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 3.5V17H6a2 2 0 0 1-2-2z"/>',
  metricas: '<path d="M5 20V11M10 20V5M15 20v-7M20 20V9"/>',
  seta: '<path d="m9 6 6 6-6 6"/>',
  posts: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 15l3-3 2.5 2.5L16 12"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 1 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1-1"/>',
  pedido: '<path d="M5 4h14v16l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 9h6M9 13h4"/>',
  passos: '<path d="m5 12 4 4L19 6"/>',
  visao: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  ajuda: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6"/><path d="M12 17.2h.01"/>',
  sair: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>',
  enviar: '<path d="M5 12h14M13 6l6 6-6 6"/>',
};
// Ícones cheios da lateral, no estilo do modelo (bandeja, estrela, folha, avião, arquivo...).
const F = {
  inicio: '<path d="M3 13.5V18a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-4.5h-4.6a.9.9 0 0 0-.8.5l-.5 1a2 2 0 0 1-1.8 1h-2.6a2 2 0 0 1-1.8-1l-.5-1a.9.9 0 0 0-.8-.5Z"/><path d="M3.2 11.5h4.4a2.9 2.9 0 0 1 2.6 1.6l.4.9h2.8l.4-.9a2.9 2.9 0 0 1 2.6-1.6h4.4L18.6 5.6A2.5 2.5 0 0 0 16.2 4H7.8a2.5 2.5 0 0 0-2.4 1.6Z"/>',
  agente: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  estudio: '<path d="M6 2h7v5.5A1.5 1.5 0 0 0 14.5 9H20v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"/><path d="M15 2.4 19.6 7H15Z"/>',
  calendario: '<path d="M21.6 2.4a.6.6 0 0 0-.7-.1L2.9 9.4c-.7.3-.7 1.3 0 1.6l7 2.9 2.9 7c.3.7 1.3.7 1.6 0l7.1-18a.6.6 0 0 0 .1-.5Z"/>',
  quadro: '<rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="9.5" y="3" width="5" height="12" rx="1.5"/><rect x="16" y="3" width="5" height="15" rx="1.5"/>',
  contas: '<circle cx="9" cy="8" r="4"/><path d="M2 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1Z"/><circle cx="17" cy="9" r="3"/><path d="M16.4 13.6c3.2 0 5.6 2.3 5.6 5.4a1 1 0 0 1-1 1h-3.3c.2-.4.3-.8.3-1.2 0-2-.6-3.8-1.6-5.2Z"/>',
  acervo: '<rect x="2.5" y="3.5" width="19" height="5" rx="1.5"/><path fill-rule="evenodd" d="M4 10h16v8.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5Zm5.5 2.5a1 1 0 0 0 0 2h5a1 1 0 0 0 0-2Z"/>',
  automacao: '<path d="M13.5 2 4.5 13.5h6L9.5 22l9-11.5h-6Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
  conversas: '<path d="M5 3.5h14A2.5 2.5 0 0 1 21.5 6v9a2.5 2.5 0 0 1-2.5 2.5h-9l-4.6 3.7c-.4.3-.9 0-.9-.4v-3.3A2.5 2.5 0 0 1 2.5 15V6A2.5 2.5 0 0 1 5 3.5Z"/>',
  metricas: '<rect x="3" y="12" width="4.5" height="9" rx="1.2"/><rect x="9.75" y="4" width="4.5" height="17" rx="1.2"/><rect x="16.5" y="8" width="4.5" height="13" rx="1.2"/>',
};
const icf = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="currentColor">${F[n]}</svg>`;
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

// Gráfico vazio: só a grade e as datas reais (sem conta conectada não há números).
function graficoVazio(rotulos) {
  const W = 900, H = 200, x0 = 40, x1 = W - 12, y0 = 14, y1 = 190, n = rotulos.length;
  const ys = [0, 1, 2, 3].map((k) => y1 - k * (y1 - y0) / 3);
  const grade = ys.map((y, k) => `<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" class="${k ? 'g-trac' : 'g-base'}"/><text x="${x0 - 12}" y="${y + 4}" text-anchor="end" class="g-txt">${k ? '—' : '0'}</text>`).join('');
  const xs = rotulos.map((t, i) => `<text x="${x0 + (i + 0.5) * (x1 - x0) / n}" y="${H - 6}" text-anchor="middle" class="g-txt">${t}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="graf">${grade}${xs}</svg>`;
}

function render({ nome, foto, email, dados }) {
  dados = dados || {};
  const marca = (dados.marca && dados.marca.nome) ? dados.marca : null;
  const ws = esc(marca ? marca.nome : 'Seu projeto');
  const auto = dados.automacao || {};
  const time = Array.isArray(dados.time) ? dados.time : [];
  const hosted = dados.hosted || {};
  const contasPedidas = !hosted.pulou && Array.isArray(hosted.contas) ? hosted.contas : [];
  const plano = dados.plano || {};
  const NOMES_PLANO = { basic: 'Basic', pro: 'Pro', plus: 'Plus', ultra: 'Ultra', agency: 'Agency' };
  const dmsPrimeiro = dados.objetivo === 'dms';
  // shortcut: ainda não há integração com as redes, então nenhuma conta está conectada; trocar quando "Contas" existir.
  const redesConectadas = 0;
  const postsMes = 0;

  const passos = [
    ['Criar a marca', !!marca, 'Nome, cores e tom de voz da sua marca.'],
    ['Escolher os agentes', !!marca, 'A Lia cria os posts e o Téo atende.'],
    ['Ligar respostas automáticas', !!(auto.comentarios || auto.dms), 'O Téo responde comentários e DMs por você.'],
    ['Chamar o time', time.length > 0, time.length ? time.length + ' convite(s) enviado(s)' : 'Convide quem aprova, edita ou atende com você.'],
    ['Escolher o plano', !!plano.escolhido, plano.escolhido ? 'Plano ' + (NOMES_PLANO[plano.escolhido] || '') : 'Escolha como o Perseu continua.'],
    ['Conectar uma rede', redesConectadas > 0, 'Conecte o TikTok ou o Instagram da sua marca.'],
    ['Publicar o primeiro post', postsMes > 0, 'Peça o primeiro post para a Lia.'],
  ];
  const feitos = passos.filter((p) => p[1]).length;
  const proximo = passos.find((p) => !p[1]);
  // Mascote: a pose segue o estado real da conta.
  const [pose, fala] = redesConectadas && postsMes ? ['confiante', 'Tudo rodando. Seus posts estão no ar.']
    : redesConectadas ? ['trabalhando', 'Preparando seus próximos posts.']
    : !marca ? ['feliz', 'Oi! Vamos criar a sua marca?']
    : !plano.escolhido ? ['pensando', 'Falta escolher um plano.']
    : ['dormindo', 'Esperando você conectar o TikTok ou o Instagram.'];

  const pendencias = [];
  if (!redesConectadas) pendencias.push(['Conectar uma rede', 'Sem isso a Lia não consegue publicar', 'PENDENTE']);
  if (plano.status === 'aguardando_pagamento') pendencias.push(['Pagamento do plano ' + (NOMES_PLANO[plano.escolhido] || ''), 'Plano reservado, pagamento ainda não feito', 'PENDENTE']);
  if (!plano.escolhido) pendencias.push(['Escolher um plano', 'Você pulou essa etapa na criação da conta', 'PENDENTE']);
  if (contasPedidas.length) pendencias.push([contasPedidas.length + ' contas Hosted pedidas', 'Aguardando criação pela equipe', 'AGUARDANDO']);

  const { hora, data } = agora();
  const primeiro = esc(String(nome || email || '').split(/[\s@]/)[0] || 'você');
  const dataTxt = fmt(data, { weekday: 'long', day: 'numeric', month: 'long' });
  const mes = fmt(data, { month: 'long' });
  const dia = (n) => fmt(addDias(data, n), { day: 'numeric', month: 'short' }).replace(' de ', ' ').replace('.', '');
  const g7 = graficoVazio([-6, -5, -4, -3, -2, -1, 0].map(dia));
  const g30 = graficoVazio([-28, -24, -20, -16, -12, -8, -4, 0].map(dia));

  const avatar = foto ? `<img src="${esc(foto)}" alt="" referrerpolicy="no-referrer">` : `<span>${esc(primeiro.charAt(0).toUpperCase())}</span>`;

  const item = (id, t, extra = '', ativo = false) =>
    `<a class="nav${ativo ? ' ativo' : ''}" href="${ativo ? '/painel' : '#'}"${ativo ? ' aria-current="page"' : ''}>${icf(id)}<span>${t}</span>${extra}</a>`;
  const selo = (s) => `<span class="selo ${s === 'FEITO' ? 'ok' : s === 'PRÓXIMO' ? 'prox' : s === 'AGUARDANDO' ? 'esp' : ''}">${s}</span>`;

  return `<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>try{if(localStorage.getItem('perseu:tema')==='claro')document.documentElement.dataset.tema='claro'}catch(e){}</script>
<title>Início — ${ws} · Perseu</title><link rel="icon" href="/icon.svg">
<style>
@font-face{font-family:Inter;font-weight:400 700;font-display:swap;src:url(/assets/fonts/inter-latin.woff2) format("woff2")}
:root{--fundo:#0c0c0e;--app:#141416;--app2:#18181b;--linha:#25252a;--txt:#ececef;--sub:#8c8c95;--sub2:#62626b;
  --acento:#7cc8ff;--acento-bg:rgba(124,200,255,.09);--acento-borda:rgba(124,200,255,.22);--verde:#4ade80;
  --campo:#111113;--sup:#1b1b1f;--sup2:#232327;--linha2:#2e2e34;--txt2:#c9c9cf;--txt3:#9a9aa3;--acento-txt:#061523;color-scheme:dark}
[data-tema=claro]{--fundo:#eef0f3;--app:#ffffff;--app2:#f7f8fa;--linha:#e6e8ec;--txt:#14161a;--sub:#667085;--sub2:#98a2b3;
  --acento:#1d7fc8;--acento-bg:rgba(29,127,200,.08);--acento-borda:rgba(29,127,200,.28);--verde:#16a34a;
  --campo:#f4f5f7;--sup:#f2f4f7;--sup2:#e9ecf1;--linha2:#d5d9e0;--txt2:#344054;--txt3:#667085;--acento-txt:#ffffff;color-scheme:light}
[data-tema=claro] .nav.ativo::before{box-shadow:none}[data-tema=claro] .kpi .bt-ic,[data-tema=claro] .abas button.on{box-shadow:0 1px 2px rgba(16,24,40,.08)}
[data-tema=claro] .graf-aviso span{background:rgba(255,255,255,.92)}[data-tema=claro] .selo.esp{color:#b45309}
.rodape-lado{margin-top:auto;display:flex;align-items:center;justify-content:space-between;padding:8px 12px}
.tema{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:var(--txt3);transition:background .15s,color .15s}
.tema:hover{background:var(--sup);color:var(--txt)}.tema svg{width:16px;height:16px}
.tema .sol{display:none}[data-tema=claro] .tema .sol{display:block}[data-tema=claro] .tema .lua{display:none}
*{box-sizing:border-box}html,body{height:100%}
body{margin:0;background:var(--fundo);color:var(--txt);font-family:Inter,system-ui,sans-serif;font-size:14px;-webkit-font-smoothing:antialiased;
  font-feature-settings:"cv11","ss01";letter-spacing:-.005em}
a{color:inherit;text-decoration:none}button,input,textarea{font:inherit;color:inherit}button{background:none;border:0;cursor:pointer;padding:0}
.ic{width:18px;height:18px;flex:none}
.app{display:grid;grid-template-columns:272px minmax(0,1fr);height:100vh;padding:18px 18px 0;gap:14px}
.casca{display:contents}
.lado,.principal{background:var(--app);border:1px solid var(--linha)}
.lado{border-radius:22px;margin-bottom:18px;padding:18px 14px 10px;display:flex;flex-direction:column;min-height:0;overflow:auto}
.principal{border-radius:18px 18px 0 0;border-bottom:0;display:flex;flex-direction:column;min-width:0;min-height:0;overflow:auto}

/* Lateral: Perseu no topo, cartão da conta, módulos separados por linhas, selecionado em azul cheio */
.perseu{display:flex;align-items:center;gap:12px;padding:0 6px 16px}
.perseu img{width:36px;height:36px;object-fit:contain}
.perseu b{font-size:20px;font-weight:600;letter-spacing:-.02em}
.conta{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:14px;background:var(--sup)}
.av{width:36px;height:36px;border-radius:50%;background:var(--sup2);display:grid;place-items:center;font-weight:600;font-size:13px;overflow:hidden;flex:none}
.av img{width:100%;height:100%;object-fit:cover}
.conta div{min-width:0;flex:1}.conta b{display:block;font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.conta small{display:block;color:var(--sub);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.conta a{color:var(--sub);padding:6px;border-radius:8px;display:grid}.conta a:hover{color:var(--txt);background:var(--sup2)}
.grupo{display:flex;flex-direction:column;gap:2px;padding:14px 0;border-top:1px solid var(--linha)}
.conta+.grupo{margin-top:16px}
.nav{display:flex;align-items:center;gap:14px;padding:11px 14px;border-radius:12px;color:var(--txt2);font-size:15px;transition:background .15s,color .15s}
.nav:hover{background:var(--sup);color:var(--txt)}
.nav .ic{width:21px;height:21px;color:#8e8e96}
.nav.ativo{background:#2f6bf5;color:#fff;font-weight:500}
.nav.ativo .ic,.nav.ativo .num{color:#fff}
.nav .num{margin-left:auto;font-size:15px;color:var(--sub);font-variant-numeric:tabular-nums}
.nav .breve{margin-left:auto;font-size:10.5px;color:var(--sub2);letter-spacing:.04em}
.trilha .ws{max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ajuda-wrap{position:relative}
.ajuda{display:inline-flex;align-items:center;gap:8px;padding:6px 10px;border-radius:8px;color:var(--txt3);font-size:13px;transition:background .15s,color .15s}
.ajuda:hover{background:var(--sup);color:var(--txt)}
.ajuda .ic{width:15px;height:15px}

/* Principal */
.trilha{display:flex;align-items:center;gap:10px;height:64px;padding:0 22px;border-bottom:1px solid var(--linha);color:var(--sub);flex:none}
.trilha .ic{width:16px;height:16px}.trilha b{color:var(--txt);font-weight:500}
.cab{padding:24px 22px 22px;border-bottom:1px solid var(--linha)}
.cab h1{margin:0;font-size:22px;font-weight:500;letter-spacing:-.015em}
.cab p{margin:6px 0 0;color:var(--sub);font-size:15px}
.cab p::first-letter{text-transform:uppercase}
.cab{display:flex;align-items:center;justify-content:space-between;gap:18px}
.mascote{display:flex;align-items:center;gap:12px;min-width:0}
.mascote img{width:88px;height:88px;border-radius:20px;object-fit:cover;flex:none;box-shadow:0 0 0 1px var(--linha)}
.mascote img.solto{width:132px;height:101px;border-radius:0;box-shadow:none;object-fit:contain}
.balao{position:relative;max-width:260px;padding:9px 13px;border-radius:12px;background:var(--sup);border:1px solid var(--linha);color:var(--txt2);font-size:13.5px;line-height:1.4}
.balao::after{content:"";position:absolute;right:-6px;top:50%;width:10px;height:10px;margin-top:-5px;background:var(--sup);border-right:1px solid var(--linha);border-top:1px solid var(--linha);transform:rotate(45deg)}
@media (max-width:640px){.balao{display:none}.mascote img{width:64px;height:64px}.mascote img.solto{width:84px}}
.abas-wrap{padding:14px 22px;border-bottom:1px solid var(--linha)}
.abas{display:inline-flex;gap:2px;padding:4px;border-radius:12px;background:var(--campo);border:1px solid var(--linha)}
.abas button{display:flex;align-items:center;gap:8px;padding:7px 13px;border-radius:9px;color:var(--sub);font-size:14px;transition:.15s}
.abas button:hover{color:var(--txt)}
.abas button.on{background:var(--sup2);color:var(--txt);box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 1px 2px rgba(0,0,0,.4)}
.abas .ic{width:16px;height:16px}
.painel-aba{display:none}.painel-aba.on{display:block}

.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-bottom:1px solid var(--linha)}
.kpi{position:relative;padding:20px 22px 18px;border-right:1px solid var(--linha);min-width:0}
.kpi:last-child{border-right:0}
.kpi span{color:var(--sub);font-size:14px}
.kpi .bt-ic{position:absolute;right:16px;top:16px;width:36px;height:36px;border-radius:10px;border:1px solid var(--linha);background:var(--sup);display:grid;place-items:center;color:var(--txt2)}
.kpi .bt-ic .ic{width:17px;height:17px}
.kpi b{display:block;margin:10px 0 12px;font-size:32px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.kpi small{display:block;color:var(--sub);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kpi small i{font-style:normal;color:var(--acento);background:var(--acento-bg);padding:2px 6px;border-radius:6px;margin-right:6px}

.secao{padding:20px 22px;border-bottom:1px solid var(--linha)}
.secao h2{margin:0;font-size:19px;font-weight:500;letter-spacing:-.01em}
.secao .sub-h{display:flex;align-items:center;justify-content:space-between;gap:12px}
.legenda{display:flex;gap:14px;margin:10px 0 6px;color:var(--sub);font-size:12px}
.legenda span{display:flex;align-items:center;gap:6px}.legenda span::before{content:"";width:9px;height:9px;border-radius:2px;background:var(--c)}
.seg{display:inline-flex;padding:3px;border:1px solid var(--linha);border-radius:9px;background:var(--campo)}
.seg button{padding:5px 10px;border-radius:7px;color:var(--sub);font-size:12.5px}.seg button.on{background:var(--sup2);color:var(--txt)}
.graf-box{position:relative;margin-top:8px}
.graf{width:100%;height:auto;display:block}
.g-base{stroke:var(--linha2)}.g-trac{stroke:var(--sup2);stroke-dasharray:4 5}
.g-txt{fill:var(--sub);font-size:8.5px;font-family:Inter,sans-serif}
.g30{display:none}.trinta .g30{display:block}.trinta .g7{display:none}
.graf-aviso{position:absolute;left:56px;right:12px;top:14px;bottom:40px;display:grid;place-items:center;text-align:center;color:var(--sub);font-size:13.5px;pointer-events:none}
.graf-aviso span{background:rgba(20,20,22,.85);border:1px solid var(--linha);border-radius:10px;padding:9px 14px}

.tabela{width:100%;border-collapse:collapse}
.tabela th{text-align:left;font-weight:400;color:var(--sub);font-size:14px;padding:12px 22px;border-bottom:1px solid var(--linha)}
.tabela th:last-child,.tabela td:last-child{text-align:right}
.tabela td{padding:15px 22px;border-bottom:1px solid var(--linha);vertical-align:middle}
.tabela tr:last-child td{border-bottom:0}
.tabela tbody tr{transition:background .15s}.tabela tbody tr:hover{background:var(--sup)}
.tabela .t{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:500}
.tabela .d{display:block;margin-top:4px;color:var(--sub);font-size:13.5px}
.selo{display:inline-block;font-size:11px;font-weight:500;letter-spacing:.06em;padding:3px 8px;border-radius:6px;border:1px solid var(--linha2);color:var(--txt3);background:var(--sup)}
.selo.ok{color:var(--verde);background:rgba(74,222,128,.08);border-color:rgba(74,222,128,.25)}
.selo.prox{color:var(--acento);background:var(--acento-bg);border-color:var(--acento-borda)}
.selo.esp{color:#fbbf24;background:rgba(251,191,36,.08);border-color:rgba(251,191,36,.25)}
.cabeca-tab{padding:20px 22px 4px}

.pedir{display:flex;gap:10px;padding:20px 22px;border-bottom:1px solid var(--linha)}
.pedir textarea{flex:1;min-height:46px;max-height:140px;resize:vertical;background:var(--campo);border:1px solid var(--linha);border-radius:12px;padding:12px 14px;outline:none;transition:border-color .15s,box-shadow .15s;line-height:1.45}
.pedir textarea:focus{border-color:var(--acento-borda);box-shadow:0 0 0 3px rgba(124,200,255,.08)}
.pedir textarea::placeholder{color:var(--sub2)}
.pedir button{align-self:flex-end;display:flex;align-items:center;gap:8px;height:46px;padding:0 16px;border-radius:12px;background:var(--acento);color:var(--acento-txt);font-weight:600;transition:filter .15s}
.pedir button:hover{filter:brightness(1.08)}
.atalhos{display:flex;flex-wrap:wrap;gap:8px;padding:0 22px 18px;border-bottom:1px solid var(--linha);margin-top:-6px}
.atalhos button{padding:6px 11px;border-radius:8px;border:1px solid var(--linha);color:var(--sub);font-size:13px;background:var(--sup)}
.atalhos button:hover{color:var(--txt);border-color:var(--linha2)}
.vazio{padding:22px;color:var(--sub);font-size:14px}
@media (max-width:1100px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi:nth-child(2){border-right:0}.kpi:nth-child(-n+2){border-bottom:1px solid var(--linha)}}
@media (max-width:800px){.app{grid-template-columns:1fr;padding:0;height:auto}.lado{display:none}.principal{border-radius:0}}
</style></head>
<body>
<div class="app">
  <aside class="lado">
    <a class="perseu" href="/painel"><img src="/assets/mascote/icone.webp" alt=""><b>Perseu</b></a>
    <div class="conta"><span class="av">${avatar}</span><div><b>${esc(nome || primeiro)}</b><small>${esc(email)}</small></div><a href="/api/auth/sair" title="Sair" aria-label="Sair">${ic('sair')}</a></div>
    <div class="grupo">
      ${item('inicio', 'Início', '', true)}
      ${item('agente', 'Agente', '<span class="breve">EM BREVE</span>')}
    </div>
    <div class="grupo">
      ${dmsPrimeiro ? item('conversas', 'Conversas') : ''}
      ${item('estudio', 'Estúdio')}
      ${item('calendario', 'Calendário e publicação')}
      ${item('quadro', 'Quadro')}
      ${item('contas', 'Contas', `<span class="num">${redesConectadas}</span>`)}
      ${item('acervo', 'Acervo')}
    </div>
    <div class="grupo">
      ${item('automacao', 'Automação')}
      ${dmsPrimeiro ? '' : item('conversas', 'Conversas')}
      ${item('metricas', 'Métricas')}
    </div>
    <div class="rodape-lado"><div class="ajuda-wrap"><a class="ajuda" href="/ajuda">${ic('ajuda')}Ajuda</a></div><button class="tema" id="bt-tema" title="Mudar para modo claro" aria-label="Mudar para modo claro"><svg class="lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg><svg class="sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.5 12h-2M21.5 12h-2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg></button></div>
  </aside>

  <main class="principal">
    <div class="trilha">${ic('inicio')}<span class="ws">${ws}</span>${ic('seta')}<b>Início</b></div>
    <div class="cab"><div><h1>Início</h1><p>${saudacao(hora)}, ${primeiro} · ${esc(dataTxt)}</p></div>
      <div class="mascote"><span class="balao">${esc(fala)}</span>${pose === 'dormindo' ? '<img class="solto" src="/assets/mascote/dormindo.svg" alt="Mascote do Perseu dormindo" width="132" height="101">' : `<img src="/assets/mascote/${pose}.webp" alt="Mascote do Perseu" width="88" height="88">`}</div></div>
    <div class="abas-wrap"><div class="abas" role="tablist">
      <button class="on" data-aba="visao" role="tab">${ic('visao')}Visão geral</button>
      <button data-aba="pedidos" role="tab">${ic('pedido')}Pedidos à Lia</button>
      <button data-aba="passos" role="tab">${ic('passos')}Primeiros passos</button>
    </div></div>

    <section class="painel-aba on" id="aba-visao">
      <div class="kpis">
        <div class="kpi"><span>Posts publicados</span><a class="bt-ic" href="#">${ic('posts')}</a><b>${postsMes}</b><small>em ${esc(mes)}</small></div>
        <div class="kpi"><span>Contas conectadas</span><a class="bt-ic" href="#">${ic('link')}</a><b>${redesConectadas}</b><small>Conecte o TikTok ou o Instagram</small></div>
        <div class="kpi"><span>Pedidos à Lia</span><a class="bt-ic" href="#" data-ir="pedidos">${ic('pedido')}</a><b id="kpi-pedidos">0</b><small>salvos neste navegador</small></div>
        <div class="kpi"><span>Primeiros passos</span><a class="bt-ic" href="#" data-ir="passos">${ic('passos')}</a><b>${feitos}/${passos.length}</b><small>${proximo ? '<i>Próximo</i>' + esc(proximo[0]) : 'Tudo pronto'}</small></div>
      </div>
      <div class="secao" id="views">
        <div class="sub-h"><h2>Views das contas</h2><div class="seg"><button class="on" data-p="7">7 dias</button><button data-p="30">30 dias</button></div></div>
        <div class="legenda"><span style="--c:#7cc8ff">TikTok</span><span style="--c:#c084fc">Instagram</span></div>
        <div class="graf-box"><div class="g7">${g7}</div><div class="g30">${g30}</div><div class="graf-aviso"><span>Conecte uma conta para ver as views aqui.</span></div></div>
      </div>
      <div class="cabeca-tab"><h2 style="margin:0;font-size:19px;font-weight:500">Precisa de você</h2></div>
      <table class="tabela"><thead><tr><th>Item</th><th>Status</th></tr></thead><tbody>
        ${pendencias.map((p) => `<tr><td><span class="t">${esc(p[0])}</span><span class="d">${esc(p[1])}</span></td><td>${selo(p[2])}</td></tr>`).join('') || '<tr><td class="vazio" colspan="2">Nada pendente.</td></tr>'}
      </tbody></table>
      <div class="cabeca-tab" style="border-top:1px solid var(--linha)"><h2 style="margin:0;font-size:19px;font-weight:500">Agentes</h2></div>
      <table class="tabela"><thead><tr><th>Agente</th><th>Estado</th></tr></thead><tbody>
        <tr><td><span class="t">Lia</span><span class="d">Cria e publica os posts${contasPedidas.length ? ` · ${contasPedidas.length} contas Hosted aguardando criação` : ''}</span></td><td>${selo(redesConectadas ? 'FEITO' : 'AGUARDANDO')}</td></tr>
        <tr><td><span class="t">Téo</span><span class="d">Atende · comentários ${auto.comentarios ? 'ligados' : 'desligados'} · DMs ${auto.dms ? 'ligadas' : 'desligadas'}</span></td><td>${selo(auto.comentarios || auto.dms ? 'FEITO' : 'PENDENTE')}</td></tr>
      </tbody></table>
    </section>

    <section class="painel-aba" id="aba-pedidos">
      <form class="pedir" id="form-pedido"><textarea id="pedido" maxlength="500" rows="1" placeholder="Peça à Lia para criar, planejar ou postar…"></textarea><button>${ic('enviar')}Enviar</button></form>
      <div class="atalhos" style="padding-top:14px;margin-top:0">
        <button data-modelo="Crie um carrossel sobre ">Criar carrossel</button>
        <button data-modelo="Planeje os posts desta semana sobre ">Planejar semana</button>
        <button data-modelo="Pesquise o que está em alta sobre ">Pesquisar tendências</button>
        <button data-modelo="Sugira 5 pautas sobre ">Sugerir pautas</button>
      </div>
      <table class="tabela"><thead><tr><th>Pedido</th><th>Status</th></tr></thead><tbody id="lista-pedidos"></tbody></table>
    </section>

    <section class="painel-aba" id="aba-passos">
      <table class="tabela"><thead><tr><th>Passo</th><th>Status</th></tr></thead><tbody>
        ${passos.map((p) => `<tr><td><span class="t">${esc(p[0])}</span><span class="d">${esc(p[2])}</span></td><td>${selo(p[1] ? 'FEITO' : p === proximo ? 'PRÓXIMO' : 'PENDENTE')}</td></tr>`).join('')}
      </tbody></table>
    </section>
  </main>
</div>
<script>
(function(){
  var $=function(s){return document.querySelector(s)}, $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
  function abre(id){$$('.abas button').forEach(function(b){b.classList.toggle('on',b.dataset.aba===id)});
    $$('.painel-aba').forEach(function(p){p.classList.toggle('on',p.id==='aba-'+id)});}
  $$('.abas button').forEach(function(b){b.onclick=function(){abre(b.dataset.aba)}});
  $$('[data-ir]').forEach(function(a){a.onclick=function(e){e.preventDefault();abre(a.dataset.ir)}});
  $$('#views .seg button').forEach(function(b){b.onclick=function(){$$('#views .seg button').forEach(function(x){x.classList.toggle('on',x===b)});$('#views').classList.toggle('trinta',b.dataset.p==='30')}});
  // Pedidos à Lia — shortcut: guardados no navegador até existir o backend do agente; depois salvar no Supabase.
  var bt=$('#bt-tema'),H=document.documentElement;
  function rotula(){var c=H.dataset.tema==='claro',t=c?'Mudar para modo escuro':'Mudar para modo claro';bt.title=t;bt.setAttribute('aria-label',t)}
  rotula();bt.onclick=function(){if(H.dataset.tema==='claro'){delete H.dataset.tema;localStorage.setItem('perseu:tema','escuro')}else{H.dataset.tema='claro';localStorage.setItem('perseu:tema','claro')}rotula()};
  var CH='perseu:pedidos:${esc(email)}';
  var lista=function(){try{return JSON.parse(localStorage.getItem(CH)||'[]')}catch(e){return []}};
  var escH=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  function mostra(){var l=lista();$('#kpi-pedidos').textContent=l.length;
    $('#lista-pedidos').innerHTML=l.length?l.slice().reverse().map(function(p){return '<tr><td><span class="t">'+escH(p.t)+'</span><span class="d">'+new Date(p.em).toLocaleString('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'</span></td><td><span class="selo esp">AGUARDANDO</span></td></tr>'}).join(''):'<tr><td class="vazio" colspan="2">Nenhum pedido ainda.</td></tr>';}
  mostra();
  var ta=$('#pedido');
  $('#form-pedido').onsubmit=function(e){e.preventDefault();var t=ta.value.trim();if(!t)return;var l=lista();l.push({t:t,em:Date.now()});localStorage.setItem(CH,JSON.stringify(l.slice(-50)));ta.value='';mostra();};
  ta.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#form-pedido').requestSubmit();}});
  $$('.atalhos button').forEach(function(b){b.onclick=function(){ta.value=b.dataset.modelo;ta.focus();}});
})();
</script>
<script src="/assets/visita.js" defer></script>
</body></html>`;
}

module.exports = { render };

// Página /painel (área logada). Gerada no servidor com os dados do usuário.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const TZ = 'America/Sao_Paulo';
function agora() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { hora: +p.hour, data: new Date(Date.UTC(+p.year, +p.month - 1, +p.day, 12)) };
}
const saudacao = (h) => (h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite');
const fmt = (d, o) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', ...o }).format(d);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const addDias = (d, n) => new Date(d.getTime() + n * 864e5);

// Ícones (traço, 24x24)
const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  chevDown: '<path d="m6 9 6 6 6-6"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  semAgente: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1"/><path d="m3 3 18 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  externo: '<path d="M7 17 17 7M8 7h9v9"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  clip: '<path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/>',
  mais: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  tour: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  feedback: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
  sair: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>',
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

// Símbolo do Perseu
const SIMBOLO = '<svg viewBox="12 6 176 176" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="22"><path d="M142.9,49.2 L108.1,23.9 Q100.0,18.0 95.9,27.1 L71.8,81.4"/><path d="M161.6,125.1 L174.9,84.2 Q178.0,74.7 168.0,73.6 L109.0,67.4"/><path d="M95.2,166.3 L138.2,166.3 Q148.2,166.3 146.1,156.6 L133.8,98.5"/><path d="M35.4,115.9 L48.7,156.8 Q51.8,166.3 60.5,161.3 L111.9,131.6"/><path d="M64.9,43.5 L30.1,68.8 Q22.0,74.7 29.4,81.4 L73.6,121.1"/></svg>';

// Ícones coloridos dos módulos (glifo branco sobre quadrado colorido)
const G = {
  estudio: '<path d="M12 4l1.8 4.2L18 10l-4.2 1.8L12 16l-1.8-4.2L6 10l4.2-1.8z"/>',
  calendario: '<rect x="5" y="6" width="14" height="13" rx="2"/><path d="M5 10h14M9 4v4M15 4v4"/>',
  quadro: '<rect x="5" y="5" width="4" height="14" rx="1"/><rect x="10.5" y="5" width="4" height="9" rx="1"/><rect x="16" y="5" width="3" height="11" rx="1"/>',
  contas: '<circle cx="12" cy="12" r="3.2"/><path d="M15.2 12v1.3a2.2 2.2 0 0 0 4.3 0V12a7.5 7.5 0 1 0-2.9 5.9"/>',
  acervo: '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
  automacao: '<path d="M7 7h6a4 4 0 0 1 0 8H9"/><path d="m11 18-2-3 2-3"/><circle cx="7" cy="7" r="1.5"/>',
  conversas: '<path d="M5 6h14v10h-7l-4 3v-3H5z"/><path d="M9 11h.01M12 11h.01M15 11h.01"/>',
  metricas: '<path d="M7 17v-4M12 17V8M17 17v-7"/>',
  agente: '<path d="M12 4.5l2 3.2 3.7-.6-1.3 3.5 2.6 2.7-3.6 1-.4 3.7L12 16l-3 2-.4-3.7-3.6-1 2.6-2.7-1.3-3.5 3.7.6z"/>',
  criar: '<path d="M12 4l1.8 4.2L18 10l-4.2 1.8L12 16l-1.8-4.2L6 10l4.2-1.8z"/>',
  pesquisar: '<circle cx="12" cy="12" r="5.5"/><path d="m14.5 9.5-1.6 3.6-3.4 1.4 1.6-3.6z"/>',
  pautas: '<path d="M8 4h8a1 1 0 0 1 1 1v15l-5-3-5 3V5a1 1 0 0 1 1-1z"/>',
  aprovar: '<rect x="6" y="5" width="12" height="15" rx="2"/><path d="M9 3h6v4H9zM9.5 13l2 2 3.5-4"/>',
};
const glifo = (n, cor) => `<span class="mod" style="--c:${cor}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${G[n]}</svg></span>`;

// Marcas (preenchidas)
const IG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor"/></svg>';
const TIKTOK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.7V9a7.3 7.3 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5z"/></svg>';

function rede() {
  // Diagrama das redes no card "Próximo passo"
  const no = (x, y, r, inner, extra = '') => `<g transform="translate(${x} ${y})" ${extra}><circle r="${r}" fill="#fff"/>${inner}</g>`;
  const cinza = (x, y, t) => `<g transform="translate(${x} ${y})"><circle r="11" fill="#2a2b2f"/><text y="3.5" text-anchor="middle" font-size="9" font-weight="700" fill="#8b8c92">${t}</text></g>`;
  return `<svg class="rede" viewBox="0 0 340 170" aria-hidden="true">
  <path d="M20 150 C 60 40, 280 40, 320 150" fill="none" stroke="#2a2b2f" stroke-dasharray="2 5"/>
  <path d="M60 170 C 100 80, 240 80, 280 170" fill="none" stroke="#2a2b2f" stroke-dasharray="2 5"/>
  <path d="M93 110 L172 143" stroke="#e5484d" stroke-width="1.6"/>
  <path d="M172 143 L210 67" stroke="#3b5bdb" stroke-width="1.2"/>
  ${cinza(131, 20, 'P')}${cinza(212, 19, 'X')}${cinza(73, 56, 'in')}${cinza(268, 56, '🦋')}${cinza(44, 115, '▶')}
  ${no(134, 66, 15, '<rect x="-8" y="-8" width="16" height="16" rx="5" fill="none" stroke="#d6249f" stroke-width="2.2"/><circle r="3.6" fill="none" stroke="#d6249f" stroke-width="2.2"/>')}
  ${no(210, 67, 15, '<circle r="10" fill="#1877f2"/><path d="M1.6 10V2.2h2.5l.4-2.9H1.6v-1.9c0-.8.3-1.4 1.4-1.4h1.6v-2.6a20 20 0 0 0-2.3-.1c-2.3 0-3.8 1.4-3.8 3.9v2.1h-2.5v2.9h2.5V10z" fill="#fff"/>')}
  <circle cx="93" cy="110" r="20" fill="none" stroke="#e5484d" stroke-width="1.6"/>
  ${no(93, 110, 15, `<g transform="translate(-9 -9) scale(.75)" color="#111">${TIKTOK.replace('<svg viewBox="0 0 24 24" fill="currentColor">', '<svg width="24" height="24" viewBox="0 0 24 24" fill="#111">')}</g>`)}
  ${no(251, 112, 15, '<text y="5.5" text-anchor="middle" font-size="17" font-weight="700" fill="#111">@</text>')}
  <g transform="translate(172 143)"><rect x="-19" y="-19" width="38" height="38" rx="10" fill="#fff"/><g transform="translate(-11 -11)" color="#111"><svg width="22" height="22" viewBox="12 6 176 176" fill="none" stroke="#111" stroke-linecap="round" stroke-linejoin="round" stroke-width="22">${SIMBOLO.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g></g>
</svg>`;
}

function robo() {
  return `<svg class="robo" viewBox="0 0 120 150" aria-hidden="true">
  <defs><linearGradient id="rb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b7cff"/><stop offset="1" stop-color="#3d5bf0"/></linearGradient></defs>
  <rect x="2" y="44" width="12" height="30" rx="4" fill="#3d5bf0"/><rect x="106" y="44" width="12" height="30" rx="4" fill="#3d5bf0"/>
  <path d="M60 8c10 0 14 6 20 6 12 0 22 9 22 22v34c0 12-10 20-22 20H40c-12 0-22-8-22-20V36c0-13 10-22 22-22 6 0 10-6 20-6z" fill="url(#rb)"/>
  <rect x="30" y="34" width="60" height="44" rx="12" fill="#1c2b8f"/>
  <path d="M42 48l9 7-9 7" fill="none" stroke="#7fd3ff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M60 63h16" stroke="#7fd3ff" stroke-width="4.5" stroke-linecap="round"/>
  <rect x="38" y="94" width="44" height="34" rx="12" fill="url(#rb)"/>
  <path d="M51 106l5 4-5 4M60 115h8" fill="none" stroke="#9fb0ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="24" y="98" width="12" height="22" rx="6" fill="#3d5bf0"/><rect x="84" y="98" width="12" height="22" rx="6" fill="#3d5bf0"/>
  <rect x="42" y="126" width="14" height="16" rx="6" fill="#3d5bf0"/><rect x="64" y="126" width="14" height="16" rx="6" fill="#3d5bf0"/>
  <rect x="44" y="144" width="32" height="5" rx="2.5" fill="#22c55e"/>
</svg>`;
}

function grafico(serie, rotulos, max) {
  const W = 560, H = 190, padL = 0, x0 = 70, x1 = W - 10, yTop = 10, yBot = 170;
  const step = (x1 - x0) / (serie.length - 1);
  const y = (v) => yBot - (v / max) * (yBot - yTop);
  const pts = serie.map((v, i) => `${(x0 + i * step).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const linhas = [0, 100, 200, 300].map((v) => `<line x1="${x0 - 20}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="g-linha"/><text x="${padL}" y="${y(v) + 5}" class="g-eixo">${v}</text>`).join('');
  const verts = rotulos.map((r) => `<line x1="${x0 + r.i * step}" x2="${x0 + r.i * step}" y1="${yTop}" y2="${yBot}" class="g-vert"/><text x="${x0 + r.i * step}" y="${H + 22}" text-anchor="middle" class="g-eixo">${r.t}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H + 30}" class="grafico" preserveAspectRatio="none">${linhas}${verts}<polyline points="${pts}" class="g-serie"/></svg>`;
}

function render({ nome, foto, email, dados }) {
  dados = dados || {};
  const marca = (dados.marca && dados.marca.nome) ? dados.marca : null;
  const ws = esc(marca ? marca.nome : 'Seu projeto');
  const wsLogo = marca && marca.logo
    ? '<img src="' + esc(marca.logo) + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">'
    : esc((marca ? marca.nome : 'P').charAt(0).toUpperCase());
  const corValida = (c) => /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '';
  const wsCor = corValida(marca && marca.cores && marca.cores[0]);
  const auto = dados.automacao || {};
  const time = Array.isArray(dados.time) ? dados.time : [];
  const hosted = dados.hosted || {};
  const contasPedidas = !hosted.pulou && Array.isArray(hosted.contas) ? hosted.contas : [];
  const plano = dados.plano || {};
  const NOMES_PLANO = { basic: 'Basic', pro: 'Pro', plus: 'Plus', ultra: 'Ultra', agency: 'Agency' };
  const dmsPrimeiro = dados.objetivo === 'dms';
  // shortcut: ainda não há integração com as redes, então nenhuma conta está conectada; trocar quando "Contas" existir.
  const redesConectadas = 0;

  // Próximo passo: lista real do que já foi feito na conta
  const passos = [
    ['Criar a marca', !!marca, 'Nome, cores e tom de voz da sua marca.'],
    ['Escolher os agentes', !!marca, 'A Lia cria os posts e o Téo atende.'],
    ['Ligar respostas automáticas', !!(auto.comentarios || auto.dms), 'O Téo responde comentários e DMs por você.'],
    ['Chamar o time', time.length > 0, 'Convide quem aprova, edita ou atende com você.'],
    ['Escolher o plano', !!plano.escolhido, 'Escolha como o Perseu continua.'],
    ['Conectar uma rede', redesConectadas > 0, 'Conecte o TikTok ou o Instagram da sua marca.'],
    ['Publicar o primeiro post', false, 'Peça o primeiro post para a Lia.'],
  ];
  const feitos = passos.filter((p) => p[1]).length;
  const proximo = passos.find((p) => !p[1]) || ['Tudo pronto', true, 'Você completou os primeiros passos.'];

  // Precisa de você: pendências reais
  const pendencias = [];
  if (!redesConectadas) pendencias.push(['contas', '#ef4470', 'Conectar uma rede', 'Sem isso a Lia não consegue publicar']);
  if (plano.status === 'aguardando_pagamento') pendencias.push(['aprovar', '#f59e0b', 'Pagamento do plano ' + (NOMES_PLANO[plano.escolhido] || ''), 'Plano reservado · pagamento ainda não feito']);
  if (!plano.escolhido) pendencias.push(['aprovar', '#f59e0b', 'Escolher um plano', 'Você pulou essa etapa na criação da conta']);
  if (contasPedidas.length) pendencias.push(['contas', '#8b5cf6', contasPedidas.length + ' contas Hosted pedidas', 'Aguardando criação pela equipe']);
  const { hora, data } = agora();
  const primeiro = esc(String(nome || email || '').split(/[\s@]/)[0] || 'você');
  const inicial = esc((primeiro[0] || 'P').toUpperCase());
  const dataTxt = cap(fmt(data, { weekday: 'long', day: 'numeric', month: 'long' }));
  const dm = (n) => fmt(addDias(data, n), { day: 'numeric', month: 'short' }).replace(' de ', '/').replace('.', '');
  const mes = fmt(data, { month: 'long' });

  // Views das contas: sem conta conectada não há dados; o gráfico mostra só os eixos com as datas reais.
  const g7 = grafico(new Array(7).fill(0), [{ i: 0, t: dm(-6) }, { i: 3, t: dm(-3) }, { i: 6, t: dm(0) }], 300);
  const g30 = grafico(new Array(30).fill(0), [{ i: 0, t: dm(-29) }, { i: 15, t: dm(-14) }, { i: 29, t: dm(0) }], 300);

  const avatar = foto
    ? `<img src="${esc(foto)}" alt="" referrerpolicy="no-referrer">`
    : `<span>${inicial}</span>`;

  const navMod = (n, cor, t) => `<a class="nav-item" href="#">${glifo(n, cor)}<span>${t}</span>${icon('chev', 'nav-chev')}</a>`;

  return `<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Início — Perseu</title><link rel="icon" href="/icon.svg">
<style>
@font-face{font-family:Manrope;font-weight:200 800;font-display:swap;src:url(/_next/static/media/8760c4774489e4ba-s.p.woff2) format("woff2")}
:root{--bg:#0b0b0c;--painel:#111214;--card:#17181a;--card2:#1c1d20;--borda:#24252a;--txt:#f4f4f5;--sub:#9b9ca3;--sub2:#6f7077;--azul:#3d63f5;--verde:#22c55e}
*{box-sizing:border-box}html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--txt);font-family:Manrope,Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow:hidden}
a{color:inherit;text-decoration:none}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
.ic{width:14px;height:14px;flex:none}
.app{display:grid;grid-template-columns:261.5px 1fr;grid-template-rows:minmax(0,1fr);height:100vh;transition:grid-template-columns .3s cubic-bezier(.22,1,.36,1)}
.app.fechado{grid-template-columns:0 1fr}.app.fechado .lado{opacity:0;pointer-events:none}

/* Lateral */
.lado{display:flex;flex-direction:column;min-height:0;padding:12.5px 9px 11px 14px;min-width:0;overflow:hidden;transition:opacity .2s}
.ws{display:flex;align-items:center;gap:9px;padding:5px 6px 11px;border-bottom:1px solid #1d1e21;margin-bottom:8px}
.ws-logo{width:26.5px;height:26.5px;border-radius:7px;background:linear-gradient(180deg,#3f8cff,#1d5fe0);display:grid;place-items:center;font-weight:800;font-size:13px;color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}
.ws b{font-size:13px;font-weight:650;flex:1}.ws .ic{color:var(--sub)}
.nav-item{display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:8px;font-size:13px;color:#c9cad0;margin:2px 0}
.nav-item:hover{background:#17181b}.nav-item.ativo{color:#fff}
.nav-item .nav-chev{margin-left:auto;width:12.5px;height:12.5px;color:var(--sub2)}
.mod{width:18.5px;height:18.5px;border-radius:5.5px;background:var(--c);display:grid;place-items:center;flex:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}
.mod svg{width:11.5px;height:11.5px}
.home{background:#fff}.home svg{stroke:#111}
.secao{display:flex;align-items:center;justify-content:space-between;margin:14px 8px 5px;font-size:10px;letter-spacing:.14em;font-weight:650;color:var(--sub)}
.secao .ic{width:12.5px;height:12.5px}.secao.fecha .ic{transform:rotate(-90deg)}
.mais.oculto{display:none}
.passo{margin-top:auto;border:1px solid var(--borda);border-radius:14px;background:#141517;overflow:hidden}
.rede{display:block;width:100%;height:auto;background:radial-gradient(120% 90% at 50% 100%,#1b1c20,#141517)}
.passo-txt{padding:11px 12.5px 14px;border-top:1px solid var(--borda)}
.passo-txt small{font-size:9px;letter-spacing:.14em;color:var(--sub);font-weight:600}
.passo-txt b{display:block;margin:6px 0 3px;font-size:13px;font-weight:650}
.passo-txt p{margin:0;font-size:11.5px;color:var(--sub);line-height:1.45}
.pontos{display:flex;gap:12.5px;justify-content:center;margin:12.5px 0 11px}
.pontos i{width:5.5px;height:5.5px;border-radius:7px;background:#3a3b40}.pontos i.on{width:15.5px;background:#e9e9ec}
.rodape-lado a{display:flex;align-items:center;gap:9px;padding:6px 8px;font-size:12.5px;color:#c9cad0;border-radius:8px}
.rodape-lado a:hover{background:#17181b}

/* Área principal */
.principal{display:flex;flex-direction:column;min-width:0;min-height:0;padding:0 6px 6px 0}
.topo{display:flex;align-items:center;gap:11px;height:55.5px;padding:0 15.5px 0 14px}
.topo .bt-lado{color:var(--sub);padding:5px;border-radius:6px}.topo .bt-lado:hover{background:#17181b}
.pilula{margin:0 auto;display:flex;align-items:center;background:#fff;color:#111;border-radius:769px;padding:4px 5px 4px 5px;font-size:12px;font-weight:550;box-shadow:0 5px 15.5px -6px rgba(0,0,0,.5)}
.pilula .pi-ic{width:21.5px;height:21.5px;border-radius:50%;background:#111;color:#fff;display:grid;place-items:center;margin-right:8px}
.pilula .pi-ic svg{width:11.5px;height:11.5px}
.pilula a{display:flex;align-items:center;gap:5px;padding-right:9px}.pilula .ic{width:11.5px;height:11.5px}
.pilula button{border-left:1px solid #e2e2e6;padding:2px 9px;color:#6b6c72;font-weight:500}
.pilula.oculta{visibility:hidden}
.topo-dir{display:flex;align-items:center;gap:8px}
.redondo{width:33.5px;height:33.5px;border-radius:50%;display:grid;place-items:center;color:#d7d8dc}
.redondo.borda{border:1px solid #2a2b30;background:#141517}.redondo:hover{background:#1a1b1e}
.av{position:relative;width:32.5px;height:32.5px;border-radius:50%;background:linear-gradient(180deg,#5b7cff,#3d5bf0);display:grid;place-items:center;font-weight:700;font-size:14px}
.av img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.av::after{content:"";position:absolute;right:-1px;bottom:-1px;width:9px;height:9px;border-radius:50%;background:var(--verde);border:2px solid var(--bg)}
.menu-av{position:absolute;right:14px;top:49.5px;background:#1a1b1e;border:1px solid var(--borda);border-radius:11px;padding:6px;min-width:184.5px;box-shadow:0 15.5px 30.5px -8px rgba(0,0,0,.6);z-index:20;display:none}
.menu-av.aberto{display:block}.menu-av p{margin:5px 8px 8px;font-size:10px;color:var(--sub)}
.menu-av a{display:flex;gap:8px;align-items:center;padding:7px 8px;border-radius:7px;font-size:11.5px}.menu-av a:hover{background:#232428}

.conteudo{flex:1;min-height:0;background:var(--painel);border-radius:17px;border:1px solid #1a1b1e;overflow:auto;padding:23px 21.5px 21.5px;position:relative}
.cab{display:flex;align-items:flex-start;gap:12.5px;margin-bottom:20px;position:relative;z-index:2}
.cab h1{margin:0;font-size:29.5px;font-weight:700;letter-spacing:-.025em}
.cab .data{margin-top:5px;font-size:13px;color:var(--sub)}.cab .data b{color:#e7e7ea;font-weight:600}
.cab .data .ic{width:11px;height:11px;vertical-align:-2px}
.acoes{margin-left:auto;display:flex;gap:9px}
.bt-novo{display:flex;align-items:stretch;border-radius:10px;overflow:hidden;background:#fff;color:#111;font-weight:600;font-size:13px;box-shadow:0 5px 15.5px -6px rgba(0,0,0,.5)}
.bt-novo a{display:flex;align-items:center;gap:8px;padding:8px 12.5px}
.bt-novo .mais-ic{width:17px;height:17px;border:1.6px solid #111;border-radius:5px;display:grid;place-items:center}.bt-novo .mais-ic .ic{width:11px;height:11px}
.bt-novo button{background:#f1dcff;padding:0 10px;color:#6b3fa0}
.bt-estudio{display:flex;align-items:center;gap:8px;padding:8px 12.5px;border-radius:10px;background:#1d1e21;border:1px solid #2a2b30;font-weight:600;font-size:13px}

.grade{display:grid;grid-template-columns:minmax(231px,.72fr) minmax(292.5px,1fr) minmax(231px,.72fr);gap:17px;align-items:start}
.col{display:flex;flex-direction:column;gap:17px;min-width:0}
.card{background:var(--card);border:1px solid var(--borda);border-radius:18.5px;padding:20px 21.5px;position:relative;overflow:hidden}
.card h2{margin:0;font-size:21px;font-weight:500;letter-spacing:-.01em}
.card h3{margin:0;font-size:16px;font-weight:500}
.bt-circ{position:absolute;right:18.5px;top:18.5px;width:40.5px;height:40.5px;border-radius:50%;border:1px solid var(--borda);display:grid;place-items:center;color:#cfd0d5}

/* Posts do mês */
.gauge{display:block;width:calc(100% + 43.5px);margin:30.5px -21.5px 0;height:auto}
.gauge .trilho{stroke:#3a3b40}.gauge .prog{stroke:#1f9d63}
.meta{text-align:center;margin-top:-5px}
.meta .n{font-size:33.5px;font-weight:700}
.meta p{margin:3px 0 0;font-size:15.5px;color:#e9e9ec}.meta p em{color:#34c27a;font-style:normal;font-weight:600;margin-right:6px}
.sep{height:1px;background:var(--borda);margin:35.5px 0 23px}
.por-rede h3{font-weight:550}.por-rede p{margin:5px 0 14px;color:var(--sub);font-size:13px;line-height:1.2}
.linha-rede{display:flex;align-items:center;gap:9px;padding:14px 14px;border-radius:11px;background:#1d1e21;border:1px solid #232428;font-size:14.5px;color:#e2e2e6}
.linha-rede svg{width:18.5px;height:18.5px}.linha-rede span:last-child{margin-left:auto;color:var(--sub)}
.bt-larga{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:12.5px;padding:11px;border-radius:11px;border:1px solid var(--borda);font-size:15.5px;color:#d7d8dc}
.bt-larga .ic{width:12.5px;height:12.5px}

.proximos{padding:17px 17px 8px}
.proximos header{display:flex;align-items:center;justify-content:space-between;margin-bottom:12.5px}
.proximos header a{display:flex;align-items:center;gap:5px;color:var(--sub);font-size:12.5px}.proximos header .ic{width:11px;height:11px}
.post{display:flex;gap:11px;align-items:center;padding:6px 0}
.post img{width:43.5px;height:43.5px;border-radius:8px;object-fit:cover;flex:none}
.post b{display:block;font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.post small{display:flex;align-items:center;gap:5px;color:var(--sub);font-size:11.5px;margin-top:2px}
.post small svg{width:10px;height:10px}.post div{min-width:0}

/* Centro */
.centro-topo{position:relative;padding-top:162px;margin-top:-91px}
.feixe{position:absolute;left:50%;top:0;width:3px;height:165px;transform:translateX(-50%);background:linear-gradient(180deg,rgba(120,170,255,0),#cfe0ff 55%,#fff);box-shadow:0 0 11px 4px rgba(70,130,255,.7),0 0 54px 20px rgba(40,90,255,.28),0 0 107.5px 46.5px rgba(30,70,220,.12);z-index:2}
.brilho{position:absolute;left:50%;top:115.5px;width:112%;height:92.5px;transform:translateX(-50%);background:radial-gradient(46% 22% at 50% 50%,rgba(235,244,255,.95),rgba(120,165,255,.7) 30%,rgba(50,95,240,.32) 58%,transparent 78%);pointer-events:none;z-index:2;mix-blend-mode:screen}
.prompt{position:relative;z-index:1;border-top-color:#9db8ff;background:linear-gradient(180deg,#1a1b1f,#16171a);border:1px solid #2b2d33;border-radius:23px;padding:18.5px 18.5px 14px;min-height:115.5px;box-shadow:0 -1px 0 rgba(140,180,255,.35),0 15.5px 46.5px -15.5px rgba(0,0,0,.7);display:flex;flex-direction:column}
.prompt::after{content:"";position:absolute;inset:-1px;border-radius:23px;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(236,72,153,.18) 50%,transparent) bottom/100% 1px no-repeat}
.prompt textarea{all:unset;font-size:14.5px;color:#e7e7ea;line-height:1.4;min-height:41.5px}
.prompt textarea::placeholder{color:#a5a6ad}
.prompt-pe{display:flex;justify-content:space-between;align-items:center;margin-top:auto}
.prompt-pe .ic{color:var(--sub)}
.enviar{width:30.5px;height:30.5px;border-radius:50%;display:grid;place-items:center;color:#8b5cf6;background:#1f2024}
.enviar svg{width:15.5px;height:15.5px}
.atalhos{display:flex;gap:9px;justify-content:center;margin:15.5px 0 3px;flex-wrap:wrap}
.atalhos a{display:flex;align-items:center;gap:7px;padding:7px 12.5px 7px 9px;border-radius:9px;background:#1b1c1f;border:1px solid #26272c;font-size:14px;font-weight:550}
.atalhos a:hover{background:#212226}

.views{padding:20px 20px 14px}
.views header{display:flex;align-items:center;gap:8px}
.views header .ic{color:var(--sub)}
.views .analises{margin-left:auto;display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:769px;border:1px solid var(--borda);color:var(--sub);font-size:16px}
.views .analises .ic{width:12.5px;height:12.5px;color:#d7d8dc}
.views-linha{display:flex;align-items:center;justify-content:space-between;margin:15.5px 0 6px}
.views-linha .n{font-size:35.5px;font-weight:650}
.seg{display:flex;background:#1d1e21;border:1px solid var(--borda);border-radius:9px;padding:3px}
.seg button{padding:5.5px 14px;border-radius:7px;color:var(--sub);font-size:12.5px}
.seg button.on{background:#131416;color:#fff;border:1px solid #2a2b30}
.grafico{width:100%;height:auto;display:block;overflow:visible}
.g-linha{stroke:#26272b;stroke-width:1}.g-vert{stroke:#26272b;stroke-dasharray:2 4}
.g-eixo{fill:#a5a6ad;font-size:14.5px;font-family:Manrope,sans-serif}
.g-serie{fill:none;stroke:#3355ff;stroke-width:2.6;stroke-linejoin:round;filter:drop-shadow(0 3px 8px rgba(51,85,255,.45))}
.g30{display:none}.views.trinta .g7{display:none}.views.trinta .g30{display:block}
.caixa{min-height:169.5px}
.caixa h3{font-size:17px}
.esq{border-radius:11px;background:linear-gradient(90deg,#1b1c1f,#202125,#1b1c1f);background-size:200% 100%;animation:brilha 1.8s linear infinite}
@keyframes brilha{to{background-position:-200% 0}}
.caixa .esq{height:35.5px;margin-top:17px}.caixa .esq+.esq{margin-top:9px;width:70%}

/* Direita */
.agente-card{padding:14px}
.agente-capa{position:relative;border-radius:12.5px;overflow:hidden;border:1px solid var(--borda)}
.agente-capa img{display:block;width:100%;height:100px;object-fit:cover}
.agente-corpo{background:#1b1c1f;border:1px solid var(--borda);border-top:0;border-radius:0 0 12.5px 12.5px;margin-top:-12.5px;padding:30.5px 17px 17px;position:relative}
.agente-av{position:absolute;left:17px;top:-5px;width:38.5px;height:38.5px;border-radius:50%;background:#2a1418;border:2px solid #1b1c1f;display:grid;place-items:center}
.agente-av i{width:18.5px;height:18.5px;background:#f43f5e;clip-path:polygon(25% 5%,75% 5%,100% 50%,75% 95%,25% 95%,0 50%);border-radius:3px}
.agente-corpo h3{font-size:18.5px}.agente-corpo p{margin:8px 0 11px;color:var(--sub);font-size:13px}
.agente-corpo svg{width:18.5px;height:18.5px}
.abas{display:grid;grid-template-columns:repeat(3,1fr);margin:17px 0 14px;background:#131416;border:1px solid var(--borda);border-radius:9px;padding:3px}
.abas button{padding:7px 0;border-radius:7px;color:var(--sub);font-size:12.5px}
.abas button.on{background:#1e1f22;color:#fff;border:1px solid #2c2d32}
.precisa small{display:block;margin:0 6px 11px;color:var(--sub);font-size:12.5px}
.item{display:flex;align-items:center;gap:11px;padding:3px 5px}
.item .mod{width:23px;height:23px;border-radius:6px}.item .mod svg{width:14px;height:14px}
.item b{display:block;font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.item small{display:flex;align-items:center;gap:5px;color:var(--sub);font-size:11.5px;margin:2px 0 0}.item small svg{width:10px;height:10px}
.item div{min-width:0;flex:1}
.aprovar{padding:5.5px 9px;border-radius:769px;background:#1d2236;color:#7c9cff;font-weight:600;font-size:12.5px}
.vazio-ab{display:none;color:var(--sub);font-size:11.5px;padding:5px 6px 3px}
.mascote{height:300px;padding:12.5px;display:flex;flex-direction:column;gap:11px}
.mascote{padding:20px 22px}.mascote h3{font-size:18.5px}.mascote-txt{margin:2px 0 0;color:var(--sub);font-size:13.5px;line-height:1.45}
.estado-teo{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.estado-teo span{font-size:12.5px;color:var(--sub);display:flex;align-items:center;gap:7px}
.estado-teo span::before{content:"";width:7px;height:7px;border-radius:50%;background:#3a3b40}
.estado-teo span.on{color:#d7d8dc}.estado-teo span.on::before{background:var(--verde)}
.agente-capa{height:100px}
.redes-ag{display:flex;gap:8px}.redes-ag svg{width:20px;height:20px}
.vazio{margin:10px 0 0;color:var(--sub);font-size:13px;line-height:1.5}
.pontos i.feito{background:#1f9d63}
.views.sem-dados .g-serie{display:none}
.aviso-graf{margin:2px 0 4px;text-align:center;color:var(--sub);font-size:13px}
.precisa .item{padding:6px 6px}
.robo{position:absolute;left:50%;bottom:26.5px;width:92.5px;transform:translateX(-50%);animation:flutua 3.2s ease-in-out infinite}
@keyframes flutua{50%{transform:translate(-50%,-5px)}}

@media (max-width:962.5px){.grade{grid-template-columns:1fr 1fr}.col.dir{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr}}
@media (max-width:693px){body{overflow:auto}.app{grid-template-columns:1fr;height:auto}.lado{display:none}.grade,.col.dir{grid-template-columns:1fr;display:flex;flex-direction:column}.pilula{display:none}.cab{flex-direction:column}.acoes{margin-left:0}}
@media (prefers-reduced-motion:reduce){.esq,.robo{animation:none}}
</style></head>
<body>
<div class="app" id="app">
  <aside class="lado">
    <div class="ws"><span class="ws-logo"${wsCor ? ' style="background:' + wsCor + '"' : ''}>${wsLogo}</span><b>${ws}</b>${icon('chevDown')}</div>
    <a class="nav-item ativo" href="/painel"><span class="mod home"><svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${I.home}</svg></span><span>Início</span></a>
    <a class="nav-item" href="#">${glifo('agente', '#3d63f5')}<span>Agente</span>${icon('lock', 'nav-chev')}</a>
    <div class="secao">MÓDULOS</div>
    ${dmsPrimeiro ? navMod('conversas', '#3b82f6', 'Conversas') : ''}
    ${navMod('estudio', '#7c5cff', 'Estúdio')}
    ${navMod('calendario', '#f0524f', 'Calendário e publicação')}
    ${navMod('quadro', '#ff5a36', 'Quadro')}
    ${navMod('contas', '#ef4470', 'Contas')}
    ${navMod('acervo', '#3b82f6', 'Acervo')}
    <button class="secao" id="bt-mais" style="width:calc(100% - 20px);text-align:left">MAIS MÓDULOS 3 ${icon('chevDown')}</button>
    <div class="mais" id="mais">
      ${navMod('automacao', '#f59e0b', 'Automação')}
      ${dmsPrimeiro ? '' : navMod('conversas', '#3b82f6', 'Conversas')}
      ${navMod('metricas', '#22c55e', 'Métricas')}
    </div>
    <div class="passo">
      ${rede()}
      <div class="passo-txt"><small>PRÓXIMO PASSO · ${feitos}/${passos.length} FEITOS</small><b>${esc(proximo[0])}</b><p>${esc(proximo[2])}</p></div>
    </div>
    <div class="pontos" title="${feitos} de ${passos.length} passos feitos">${passos.map((p) => `<i class="${p[1] ? 'feito' : ''}${p === proximo ? ' on' : ''}"></i>`).join('')}</div>
    <div class="rodape-lado">
      <a href="#">${icon('tour')}Refazer o tour</a>
      <a href="#">${icon('feedback')}Enviar feedback</a>
    </div>
  </aside>

  <main class="principal">
    <div class="topo">
      <button class="bt-lado" id="bt-lado" aria-label="Recolher menu">${icon('sidebar')}</button>
      <div class="pilula" id="pilula">
        <a href="#"><span class="pi-ic">${SIMBOLO}</span>Conectar seu agente ${icon('seta')}</a>
        <button id="agora-nao">Agora não</button>
      </div>
      <div class="topo-dir">
        <button class="redondo borda" aria-label="Buscar">${icon('search')}</button>
        <button class="redondo" aria-label="Agente pausado">${icon('semAgente')}</button>
        <button class="redondo" aria-label="Notificações">${icon('bell')}</button>
        <button class="av" id="bt-av" aria-label="Sua conta">${avatar}</button>
      </div>
      <div class="menu-av" id="menu-av"><p>${esc(email)}</p><a href="/api/auth/sair">${icon('sair')}Sair</a></div>
    </div>

    <section class="conteudo">
      <div class="cab">
        <div>
          <h1>${saudacao(hora)}, ${primeiro}.</h1>
          <div class="data">${esc(dataTxt)} · <b>Nenhum post agendado hoje</b> · ${ws}</div>
        </div>
        <div class="acoes">
          <div class="bt-novo"><a href="#"><span class="mais-ic">${icon('plus')}</span>Novo post</a><button aria-label="Mais opções">${icon('chevDown')}</button></div>
          <a class="bt-estudio" href="#">${glifo('estudio', '#7c5cff')}Abrir Estúdio</a>
        </div>
      </div>

      <div class="grade">
        <div class="col">
          <div class="card">
            <h2>Posts do mês</h2>
            <button class="bt-circ" aria-label="Opções">${icon('mais')}</button>
            <svg class="gauge" viewBox="0 0 445 150" aria-hidden="true">
              <path d="M -10 150 Q 222 -50 455 150" fill="none" class="trilho" stroke-width="14" stroke-linecap="round"/>
              <circle cx="36" cy="114" r="34" fill="#17181a"/>
              <circle cx="36" cy="114" r="22" fill="none" stroke="#3a3b40" stroke-width="6"/>
            </svg>
            <div class="meta"><div class="n">0</div><p>posts publicados em ${esc(mes)}</p></div>
            <div class="sep"></div>
            <div class="por-rede">
              <h3>Por rede</h3>
              <p>Nenhuma rede conectada ainda.</p>
              <a class="bt-larga" href="#contas">Conectar uma rede ${icon('seta')}</a>
            </div>
          </div>
          <div class="card proximos">
            <header><h3>Próximos posts</h3></header>
            <p class="vazio">Nada agendado. Os posts que a Lia preparar aparecem aqui, com dia e hora.</p>
          </div>
        </div>

        <div class="col">
          <div class="centro-topo">
            <div class="feixe"></div><div class="brilho"></div>
            <form class="prompt" id="prompt">
              <textarea rows="2" id="pedido" maxlength="500" placeholder="Peça ao Perseu para criar, planejar ou postar. @ marca, / playbook"></textarea>
              <div class="prompt-pe">${icon('clip')}<button class="enviar" aria-label="Enviar">${SIMBOLO}</button></div>
            </form>
          </div>
          <div class="atalhos">
            <a href="#" data-modelo="Crie um carrossel sobre ">${glifo('criar', '#7c5cff')}Criar</a>
            <a href="#" data-modelo="Lia, planeje os posts desta semana sobre ">${glifo('agente', '#3d63f5')}Agente</a>
            <a href="#" data-modelo="Pesquise o que está em alta sobre ">${glifo('pesquisar', '#22c55e')}Pesquisar</a>
            <a href="#" data-modelo="Sugira 5 pautas sobre ">${glifo('pautas', '#ec4899')}Pautas</a>
          </div>
          <div class="card views sem-dados" id="views">
            <header><h2>Views das contas</h2>${icon('info')}</header>
            <div class="views-linha"><span class="n">—</span>
              <div class="seg"><button class="on" data-p="7">7 dias</button><button data-p="30">30 dias</button></div></div>
            <div class="g7">${g7}</div><div class="g30">${g30}</div>
            <p class="aviso-graf">Conecte uma conta do TikTok ou do Instagram para ver as views aqui.</p>
          </div>
          <div class="card caixa"><h3>Caixa de entrada</h3><p class="vazio">Nenhuma conversa ainda. Quando alguém comentar ou mandar DM nas suas contas, aparece aqui.</p></div>
        </div>

        <div class="col dir">
          <div class="card agente-card">
            <div class="agente-capa" style="background:linear-gradient(135deg,${wsCor || '#3d63f5'},#17181a)"></div>
            <div class="agente-corpo">
              <div class="agente-av"><i></i></div>
              <h3>Lia</h3>
              <p>${contasPedidas.length
                ? `Vai postar em ${contasPedidas.length} contas novas, aguardando criação.`
                : 'Agente de conteúdo. Nenhuma conta conectada ainda.'}</p>
              ${contasPedidas.length ? `<span class="redes-ag">${[...new Set(contasPedidas.map((c) => c.rede))].map((r) => (r === 'tiktok' ? TIKTOK : IG)).join('')}</span>` : ''}
            </div>
            <div class="abas" id="abas"><button class="on" data-a="agora">Agora · ${pendencias.length}</button><button data-a="pedidos">Pedidos <span id="n-pedidos"></span></button><button data-a="pub">Publicados</button></div>
            <div class="precisa" id="aba-agora">
              <small>Precisa de você</small>
              ${pendencias.map((p) => `<div class="item">${glifo(p[0], p[1])}<div><b>${esc(p[2])}</b><small>${esc(p[3])}</small></div></div>`).join('') || '<p class="vazio">Nada pendente.</p>'}
            </div>
            <div class="precisa" id="aba-pedidos" style="display:none"></div>
            <div class="vazio-ab" id="aba-pub">Nada publicado ainda.</div>
          </div>
          <div class="card mascote">
            <h3>Téo</h3>
            <p class="mascote-txt">Atendente. Responde comentários e DMs com a voz da sua marca.</p>
            <div class="estado-teo"><span class="${auto.comentarios ? 'on' : ''}">Comentários: ${auto.comentarios ? 'ligado' : 'desligado'}</span><span class="${auto.dms ? 'on' : ''}">DMs: ${auto.dms ? 'ligado' : 'desligado'}</span></div>
            ${robo()}
          </div>
        </div>
      </div>
    </section>
  </main>
</div>
<script>
(function(){
  var $=function(s){return document.querySelector(s)};
  $('#bt-lado').onclick=function(){$('#app').classList.toggle('fechado')};
  $('#agora-nao').onclick=function(){$('#pilula').classList.add('oculta')};
  $('#bt-mais').onclick=function(){$('#mais').classList.toggle('oculto');this.classList.toggle('fecha')};
  $('#bt-av').onclick=function(e){e.stopPropagation();$('#menu-av').classList.toggle('aberto')};
  document.addEventListener('click',function(){$('#menu-av').classList.remove('aberto')});
  document.querySelectorAll('.seg button').forEach(function(b){b.onclick=function(){
    document.querySelectorAll('.seg button').forEach(function(x){x.classList.toggle('on',x===b)});
    $('#views').classList.toggle('trinta',b.dataset.p==='30');}});
  var abas={agora:'#aba-agora',pedidos:'#aba-pedidos',pub:'#aba-pub'};
  document.querySelectorAll('#abas button').forEach(function(b){b.onclick=function(){
    document.querySelectorAll('#abas button').forEach(function(x){x.classList.toggle('on',x===b)});
    Object.keys(abas).forEach(function(k){$(abas[k]).style.display=k===b.dataset.a?'block':'none'});}});
  // Pedidos à Lia: guardados neste navegador.
  // shortcut: localStorage até existir o backend do agente; depois salvar no Supabase.
  var CH='perseu:pedidos:${esc(email)}';
  var lista=function(){try{return JSON.parse(localStorage.getItem(CH)||'[]')}catch(e){return []}};
  var escH=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var mostra=function(){var l=lista();$('#n-pedidos').textContent=l.length?'· '+l.length:'';
    $('#aba-pedidos').innerHTML=l.length?'<small>Aguardando a Lia</small>'+l.slice().reverse().map(function(p){return '<div class="item"><div><b>'+escH(p.t)+'</b><small>'+new Date(p.em).toLocaleString('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'</small></div></div>'}).join(''):'<p class="vazio">Nenhum pedido ainda. Escreva na caixa do meio.</p>';};
  mostra();
  var ta=$('#pedido');
  $('#prompt').onsubmit=function(e){e.preventDefault();var t=ta.value.trim();if(!t)return;
    var l=lista();l.push({t:t,em:Date.now()});localStorage.setItem(CH,JSON.stringify(l.slice(-50)));ta.value='';mostra();
    document.querySelector('#abas [data-a="pedidos"]').click();};
  ta.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#prompt').requestSubmit();}});
  document.querySelectorAll('.atalhos a').forEach(function(a){a.onclick=function(e){e.preventDefault();ta.value=a.dataset.modelo;ta.focus();}});
})();
</script>
</body></html>`;
}

module.exports = { render };

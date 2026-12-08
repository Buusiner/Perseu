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
  estudio: '<rect x="2" y="5.5" width="14" height="13" rx="2.8"/><path d="M17.5 10.3l3.6-2.3a.6.6 0 0 1 .9.5v7a.6.6 0 0 1-.9.5l-3.6-2.3Z"/>',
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

// Agentes que a pessoa pode escolher. A cor vem de --cor e --olho no elemento de fora, então o mesmo desenho serve para qualquer cor.
// [nome, desenho do corpo, olhos: centro x1, centro x2, centro y, largura, altura]
// quanto os olhos podem andar em cada formato (1 = gato); formatos estreitos mexem menos para não sair do corpo
const ALCANCE = { fantasma: .85, caneca: .8, balao: .85, estrela: .45, escudo: .75, chapeu: .35, coelho: .75, nuvem: .7, planta: .6, cogumelo: .55, diabo: .85 };
const FORMAS = {
  gato: ['Gato', '<path class="corpo" d="M27 52C27 35 30 23 36 22C41 21 45 29 47 35H53C55 29 59 21 64 22C70 23 73 35 73 52C73 71 63 79 50 79C37 79 27 71 27 52Z"/>', [43.25, 56.75, 57.5, 6.5, 17]],
  fantasma: ['Fantasma', '<path class="corpo" d="M28 50C28 33 37.5 23 50 23S72 33 72 50V79L65.5 73.5 58 79 50 73.5 42 79 34.5 73.5 28 79Z"/>', [43, 57, 49, 6, 15]],
  caneca: ['Caneca', '<rect class="corpo" x="24" y="30" width="42" height="46" rx="9"/><path class="traco" d="M66 40h5a8 8 0 0 1 8 8v6a8 8 0 0 1-8 8h-5"/>', [38, 52, 52, 6, 15]],
  balao: ['Balão', '<path class="corpo" d="M22 32a11 11 0 0 1 11-11h34a11 11 0 0 1 11 11v24a11 11 0 0 1-11 11H46L31 79l3.5-12H33a11 11 0 0 1-11-11Z"/>', [43, 57, 44, 6, 15]],
  estrela: ['Estrela', '<path class="corpo arred" d="M50 20 59 40.5 81 42.5 64.5 57.5 69.5 79.5 50 68 30.5 79.5 35.5 57.5 19 42.5 41 40.5Z"/>', [45, 55, 53, 4.5, 11]],
  escudo: ['Escudo', '<path class="corpo" d="M50 20 76 29V52C76 68 65 78 50 82 35 78 24 68 24 52V29Z"/>', [43, 57, 49, 6, 15]],
  chapeu: ['Chapéu', '<path class="corpo arred" d="M52 16 69 62H31Z"/><ellipse class="corpo" cx="50" cy="66" rx="32" ry="8"/>', [45, 55, 50, 4.5, 11]],
  coelho: ['Coelho', '<ellipse class="corpo" cx="40" cy="32" rx="6.5" ry="15"/><ellipse class="corpo" cx="60" cy="32" rx="6.5" ry="15"/><circle class="corpo" cx="50" cy="60" r="23"/>', [43, 57, 59, 5.5, 13]],
  nuvem: ['Nuvem', '<path class="corpo" d="M31 74a13 13 0 0 1-1.5-25.9A19 19 0 0 1 66.5 42 15 15 0 0 1 69 74Z"/>', [44, 56, 58, 5.5, 13]],
  planta: ['Planta', '<path class="corpo" d="M30 48h40l-5 30a4 4 0 0 1-4 3.5H39a4 4 0 0 1-4-3.5Z"/><path class="corpo" d="M49 46C41 46 33 40 31 28c10-1 18 6 19 16ZM51 46c1-12 9-20 20-20-1 12-9 20-20 20Z"/>', [43, 57, 62, 5.5, 12]],
  cogumelo: ['Cogumelo', '<path class="corpo" d="M18 52C18 34 32 22 50 22S82 34 82 52Z"/><rect class="corpo" x="37" y="48" width="26" height="30" rx="9"/>', [44, 56, 40, 5.5, 12]],
  diabo: ['Diabinho', '<path class="corpo" d="M30 40 24 20 40 32ZM70 40 76 20 60 32Z"/><circle class="corpo" cx="50" cy="56" r="26"/>', [43, 57, 55, 6, 15]],
};
// [cor, nome, cor dos olhos (escuros nas cores claras)]
const CORES = [['#0533d6', 'Azul'], ['#f4f4f5', 'Branco', '#1d1b2e'], ['#8b5a3c', 'Marrom'], ['#e5343d', 'Vermelho'], ['#f97316', 'Laranja'],
  ['#f5a524', 'Amarelo', '#1d1b2e'], ['#22a559', 'Verde'], ['#14b8a6', 'Verde-água', '#1d1b2e'], ['#3b82f6', 'Azul-claro'], ['#8b5cf6', 'Roxo'], ['#ec4899', 'Rosa'], ['#6b7280', 'Cinza', '#1d1b2e']];
// O agente branco ganha um contorno cinza fino (sem desfoque), senão some no fundo claro.
const contornoDe = (cor) => (cor === '#f4f4f5' ? 'drop-shadow(1px 0 0 rgba(100,106,120,.4)) drop-shadow(-1px 0 0 rgba(100,106,120,.4)) drop-shadow(0 1px 0 rgba(100,106,120,.4)) drop-shadow(0 -1px 0 rgba(100,106,120,.4))' : 'none');
// Na grade de formas o branco ganha sombra suave no lugar do contorno.
const sombraDe = (cor) => (cor === '#f4f4f5' ? 'drop-shadow(0 3px 5px rgba(16,24,40,.22))' : 'none');
const olhoDe = (cor) => (CORES.find((c) => c[0] === cor) || [])[2] || '#fff';
// Um agente salvo, limpo; o que faltar vira o padrão: o gato azul chamado Perseu.
function agenteDe(a = {}, id = 'principal') {
  return {
    id: typeof a.id === 'string' && /^[\w-]{1,40}$/.test(a.id) ? a.id : id,
    nome: typeof a.nome === 'string' && a.nome.trim() ? a.nome.trim().slice(0, 24) : 'Perseu',
    forma: FORMAS[a.forma] ? a.forma : 'gato',
    cor: CORES.some((c) => c[0] === a.cor) ? a.cor : '#0533d6',
  };
}
// Agentes da conta (dados.agentes); contas antigas têm só dados.agente, que vira o primeiro.
function agentesDe(dados = {}) {
  const lista = Array.isArray(dados && dados.agentes) ? dados.agentes.filter((a) => a && typeof a === 'object') : [];
  return lista.length ? lista.slice(0, 20).map((a, i) => agenteDe(a, 'a' + i)) : [agenteDe((dados && dados.agente) || {})];
}
let nBicho = 0; // ids de recorte únicos na página
function bicho(forma, cls = '') {
  const [, corpo, [x1, x2, y, w, h]] = FORMAS[forma];
  const olho = (cx) => `<rect class="olho" x="${cx - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${w / 2}"/>`;
  // .cara: camada vazia onde o script desenha as expressões (sempre só olhos, nunca boca).
  // Olhos e expressões ficam recortados no formato do corpo: nada passa da borda em nenhum modelo.
  const id = 'rc' + (nBicho = (nBicho + 1) % 1e6);
  return `<svg class="bicho ${cls}" viewBox="14 12 72 72" data-alcance="${ALCANCE[forma] || 1}" aria-hidden="true">${corpo}<clipPath id="${id}">${corpo}</clipPath><g clip-path="url(#${id})"><g class="olhos">${olho(x1)}${olho(x2)}<g class="cara"></g></g></g></svg>`;
}

// Ícones do menu interno dos Agentes (traço, 24x24).
const IA = {
  'seta-d': '<path d="m9.5 6 6 6-6 6"/>',
  busca: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  mais: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
  lixo: '<path d="M4.5 7h15M9.5 7V5h5v2M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5"/>',
  editar: '<path d="M11 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5V13"/><path d="M17.6 3.6a2 2 0 0 1 2.8 2.8L12.6 14.2 9 15l.8-3.6Z"/>',
  agente: '<path d="M6 10c0-3 1-6 2.5-6S11 7 11.5 8h1C13 7 14 4 15.5 4S18 7 18 10v4a6 6 0 0 1-12 0z"/><path d="M10 12.5v2M14 12.5v2"/>',
  agenda: '<rect x="3.5" y="5" width="14" height="14.5" rx="2.5"/><path d="M3.5 9.5h14M8 3v4M13 3v4M19 14v6M16 17h6"/>',
  rascunhos: '<path d="M7 3.5h10M5.5 6.5h13"/><rect x="4" y="9.5" width="16" height="11" rx="2.5"/><path d="M8 14h8M8 17h5"/>',
  memoria: '<path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h3.5l2 2.5H18a2.5 2.5 0 0 1 2.5 2.5v1.5"/><path d="M3.5 7.5V17A2.5 2.5 0 0 0 6 19.5h5"/><path d="M17.5 21s-3.5-2-3.5-4.5a1.9 1.9 0 0 1 3.5-1 1.9 1.9 0 0 1 3.5 1c0 2.5-3.5 4.5-3.5 4.5z"/>',
  inspiracoes: '<path d="M9 21v-3.5a7 7 0 1 1 7.5-1.7V21"/><path d="M12 6.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  integracoes: '<path d="M14 4.5H7A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-7"/><path d="M19 2.5v6M16 5.5h6"/>',
};
const ia = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${IA[n]}</svg>`;

// Página /painel/agentes: menu do agente à esquerda, conteúdo à direita.
// shortcut: só "Agente" tem conteúdo; os outros itens mostram o que vão fazer até existir o backend.
function paginaAgentes({ ws, redesConectadas, marca, dados, previa, inicio }) {
  // O agente escolhido fica salvo na conta (dados.agenteAtivo); sem escolha, é o primeiro.
  const agentes = agentesDe(dados), ativo = Math.max(0, agentes.findIndex((a) => a.id === (dados || {}).agenteAtivo)), ag = agentes[ativo];
  const nome = esc(ag.nome);
  const N = `<span data-nome>${nome}</span>`;
  const MENU = [
    ['agente', 'Agente', ''],
    ['agenda', 'Tarefas agendadas', `O que ${N} vai fazer e quando: posts, respostas e relatórios. Nada agendado ainda.`],
    ['rascunhos', 'Rascunhos', `Posts que ${N} preparou e esperam a sua aprovação antes de ir ao ar. Nenhum rascunho ainda.`],
    ['memoria', 'Memória da marca', marca ? `O que ${N} sabe da ${esc(marca.nome)}: tom de voz, produtos, público e o que evitar.` : `Conte a ${N} sobre a sua marca: tom de voz, produtos, público e o que evitar.`],
    ['inspiracoes', 'Inspirações', `Vídeos e perfis que você salva como referência para ${N} se inspirar. Nada salvo ainda.`],
    ['integracoes', 'Integrações', `Conecte o TikTok, o Instagram e outras ferramentas para ${N} trabalhar.`],
  ];
  const ponto = { memoria: !marca, integracoes: !redesConectadas };
  const item = ([id, t]) => `<button class="am-item${id === 'agente' ? ' on' : ''}" data-sub="${id}" type="button">${ia(id)}<span>${t}</span>${ponto[id] ? '<i class="am-ponto" title="Precisa de você"></i>' : ''}${ia('seta-d')}</button>`;
  const tela = ([id, t, d]) => id === 'agente' ? `
      <section class="am-tela am-vazio on" data-tela="nada"><h2>Não há nada acontecendo agora.</h2><p>Clique em um agente ao lado para abri-lo.</p></section>
      <section class="am-tela palco" data-tela="agente">
        <h1 class="so-leitor">Agentes</h1>
        <div class="palco-av" data-av="grande">${bicho(ag.forma, 'gato')}</div>
        <div class="palco-rotulo"><div class="palco-nome" data-nome>${nome}</div>
          <button class="editar" type="button" id="bt-editar" title="Personalizar o agente" aria-label="Personalizar o agente">${ia('editar')}</button></div>
      </section>` : `
      <section class="am-tela am-vazio" data-tela="${id}"><span class="am-vazio-ic">${ia(id)}</span><h2>${t}</h2><p>${d}</p></section>`;
  const opcoes = (sel) => Object.entries(FORMAS).map(([id, [rotulo]]) =>
    `<button type="button" class="op${id === sel ? ' on' : ''}" data-forma="${id}" aria-label="${rotulo}" aria-pressed="${id === sel}">${bicho(id)}</button>`).join('');
  const cores = (sel) => CORES.map(([c, rotulo, o]) =>
    `<button type="button" class="cor${c === sel ? ' on' : ''}" data-cor="${c}" data-olho="${o || '#fff'}" data-contorno="${contornoDe(c)}" data-sombra="${sombraDe(c)}" style="background:${c}" aria-label="${rotulo}" aria-pressed="${c === sel}"></button>`).join('');
  return `
    <div class="trilha"><a class="voltar" href="${inicio}" aria-label="Voltar ao início" title="Voltar ao início"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 7-5 5 5 5"/></svg></a><span class="ws">${ws}</span>${ic('seta')}<b>Agentes</b><button class="bt-novo" id="bt-novo" type="button"><span aria-hidden="true">+</span> Novo</button></div>
    <div class="am" style="--cor:${ag.cor};--olho:${olhoDe(ag.cor)};--contorno:${contornoDe(ag.cor)}">
      <nav class="am-menu" aria-label="Menu do agente">
        <button class="am-falar" type="button" data-sub="conversar"><span class="am-av" data-av="mini">${bicho(ag.forma)}</span><span>Falar com ${N}</span>${ia('busca')}</button>
        ${MENU.map(item).join('').replace('</button>', '</button><div class="am-lista" id="am-lista" aria-label="Seus agentes"></div>')}
      </nav>
      <div class="am-conteudo">
        ${MENU.map(tela).join('')}
        <section class="am-tela am-vazio" data-tela="conversar"><span class="am-vazio-ic am-av" data-av="mini">${bicho(ag.forma)}</span><h2>Falar com ${N}</h2><p>Em breve você pede posts, ideias e respostas direto para ${N} aqui.</p></section>
      </div>
      <dialog class="dlg" id="dlg-agente" aria-labelledby="dlg-tit" data-forma="${ag.forma}" data-cor="${ag.cor}">
        <form method="dialog" class="dlg-caixa" id="form-agente">
          <div class="dlg-palco">
            <div class="dlg-av" data-av="previa">${bicho(ag.forma, 'gato')}</div>
            <label class="dlg-rot" for="nome-agente">Nome do agente</label>
            <input id="nome-agente" class="dlg-nome" maxlength="10" value="${nome}" autocomplete="off" spellcheck="false">
          </div>
          <div class="dlg-painel">
            <div class="dlg-topo"><h2 id="dlg-tit">Escolha o seu agente</h2><button type="button" class="dlg-x" id="dlg-fechar" aria-label="Fechar">×</button></div>
            <div class="ops" role="group" aria-label="Agentes">${opcoes(ag.forma)}</div>
            <div class="cores" role="group" aria-label="Cores">${cores(ag.cor)}</div>
            <p class="dlg-erro" id="dlg-erro" role="alert"></p>
            <div class="dlg-acoes"><button type="button" class="bt-sec" id="dlg-cancelar">Cancelar</button><button type="submit" class="bt-pri" id="dlg-salvar">Salvar</button></div>
          </div>
        </form>
      </dialog>
      <dialog class="dlg dlg-novo" id="dlg-novo" aria-labelledby="novo-tit">
        <form method="dialog" id="form-novo">
          <div class="novo-topo"><h2 id="novo-tit">Criar novo agente</h2><button type="button" class="dlg-x" id="novo-fechar" aria-label="Fechar">×</button></div>
          <div class="novo-corpo">
            <div class="novo-av" data-av="novo"></div>
            <input id="novo-nome" class="novo-nome" maxlength="10" placeholder="Dê um nome ao seu agente" aria-label="Nome do agente" autocomplete="off" spellcheck="false">
            <div class="novo-ops" role="group" aria-label="Formas">${opcoes('gato')}</div>
            <div class="novo-cores" role="group" aria-label="Cores">${cores('#6b7280')}</div>
            <p class="dlg-erro" id="novo-erro" role="alert"></p>
          </div>
          <div class="novo-acoes"><button type="button" class="novo-bt" id="novo-cancelar">Cancelar</button><button type="submit" class="novo-bt novo-criar" id="novo-criar" disabled>Criar</button></div>
        </form>
      </dialog>
      <dialog class="dlg dlg-confirma" id="dlg-excluir" aria-labelledby="exc-tit">
        <div class="conf-caixa">
          <span class="conf-ic">${ia('lixo')}</span>
          <h2 id="exc-tit">Tem certeza que deseja excluir o agente “<span id="exc-nome"></span>”?</h2>
          <p>Essa ação não pode ser desfeita.</p>
          <p class="dlg-erro" id="exc-erro" role="alert"></p>
          <div class="conf-acoes"><button type="button" class="bt-nao" id="exc-nao">Não desejo isso</button><button type="button" class="bt-perigo" id="exc-sim">Tenho certeza disso</button></div>
        </div>
      </dialog>
      <script type="application/json" id="agentes-dados">${JSON.stringify(agentes).replace(/</g, '\\u003c')}</script>
    </div>
    <script>
    (function(){
      var $=function(s){return document.querySelector(s)},$$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
      var bts=$$('.am [data-sub]'),telas=$$('.am-tela');
      bts.forEach(function(b){b.addEventListener('click',function(){
        bts.forEach(function(x){x.classList.toggle('on',x===b)});
        mostra(b.dataset.sub==='agente'?'nada':b.dataset.sub);});});
      function mostra(id){telas.forEach(function(t){t.classList.toggle('on',t.dataset.tela===id)});}
      // Olhos seguem o mouse, com suavização feita aqui (transição CSS reiniciava a cada evento e travava).
      // Com a janela aberta só o agente dela se mexe: mexer no de trás obriga o blur do fundo a redesenhar.
      var pedido=0,mx=innerWidth/2,my=innerHeight/2;
      // Pisca de 5 a 8 segundos (nunca durante uma expressão), num intervalo sorteado a cada vez.
      (function pisca(){setTimeout(function(){if(!document.hidden){var dlgAberta=document.querySelector('dialog[open]');
        (dlgAberta||document).querySelectorAll('.gato .olhos:not(.expr)').forEach(function(o){o.classList.add('pisca');setTimeout(function(){o.classList.remove('pisca')},560);});}pisca();},5000+Math.random()*3000);})();
      // Expressões de vez em quando (só no agente grande): feliz ^ ^, apertado > <, fechado — —, sono, bravo,
      // óculos, entediado, surpreso, apaixonado e tonto (X X). Desenhadas a partir da posição e tamanho dos olhos de cada formato. Nunca boca.
      var NS='http://www.w3.org/2000/svg',EXPR=['feliz','aperta','fechado','sono','bravo','oculos','tedio','surpreso','apaixonado','tonto'],ultima='';
      function el(nome,at){var e=document.createElementNS(NS,nome);for(var k in at)e.setAttribute(k,at[k]);return e;}
      function desenhaCara(o,tipo){
        var c=o.querySelector('.cara'),rs=o.querySelectorAll('.olho');if(!c||rs.length<2)return;c.replaceChildren();
        var w=+rs[0].getAttribute('width'),h=+rs[0].getAttribute('height'),s=h*.5,sw=(w*.7).toFixed(2),
          pt=[].map.call(rs,function(r){return [+r.getAttribute('x')+w/2,+r.getAttribute('y')+h/2];}),gap=pt[1][0]-pt[0][0];
        function linha(d){c.appendChild(el('path',{d:d,'stroke-width':sw}));}
        pt.forEach(function(p,i){var x=p[0],y=p[1],m=i?-1:1;
          if(tipo==='feliz')linha('M'+(x-s*.42)+' '+(y+s*.2)+'Q'+x+' '+(y-s*.7)+' '+(x+s*.42)+' '+(y+s*.2));
          if(tipo==='aperta')linha('M'+(x-m*s*.45)+' '+(y-s*.5)+'L'+(x+m*s*.4)+' '+y+'L'+(x-m*s*.45)+' '+(y+s*.5));
          if(tipo==='fechado')linha('M'+(x-s*.4)+' '+y+'H'+(x+s*.4));
          if(tipo==='sono')linha('M'+(x-s*.42)+' '+(y-s*.05)+'Q'+x+' '+(y+s*.6)+' '+(x+s*.42)+' '+(y-s*.05));
          if(tipo==='bravo')c.appendChild(el('path',{'class':'corte',d:'M'+(x-m*w)+' '+(y-h*.62)+'H'+(x+m*w)+'V'+(y+h*.08)+'L'+(x-m*w)+' '+(y-h*.42)+'Z'}));
          if(tipo==='tedio')c.appendChild(el('path',{'class':'cheio',d:'M'+(x-w/2)+' '+(y+h*.02)+'H'+(x+w/2)+'V'+(y+h/2-w/2)+'A'+(w/2)+' '+(w/2)+' 0 0 1 '+(x-w/2)+' '+(y+h/2-w/2)+'Z'}));
          if(tipo==='surpreso')c.appendChild(el('circle',{'class':'cheio',cx:x,cy:y,r:w*.8}));
          if(tipo==='apaixonado'){var k=w*.95;c.appendChild(el('path',{'class':'cheio',d:'M'+x+' '+(y+k*.95)+'C'+(x-k*1.7)+' '+(y-k*.1)+' '+(x-k*.75)+' '+(y-k*1.35)+' '+x+' '+(y-k*.45)+'C'+(x+k*.75)+' '+(y-k*1.35)+' '+(x+k*1.7)+' '+(y-k*.1)+' '+x+' '+(y+k*.95)+'Z'}));}
          if(tipo==='tonto')linha('M'+(x-s*.38)+' '+(y-s*.38)+'L'+(x+s*.38)+' '+(y+s*.38)+'M'+(x+s*.38)+' '+(y-s*.38)+'L'+(x-s*.38)+' '+(y+s*.38));
          // óculos escuros: lente de topo reto e fundo arredondado, com reflexo
          if(tipo==='oculos'){var a=gap*.47,t=y-gap*.32,b=y+gap*.5,lw=(gap*.07).toFixed(2);
            c.appendChild(el('path',{'class':'lente','stroke-width':lw,d:'M'+(x-a)+' '+t+'H'+(x+a)+'C'+(x+a)+' '+b+' '+(x-a)+' '+b+' '+(x-a)+' '+t+'Z'}));
            c.appendChild(el('path',{'class':'brilho','stroke-width':lw,d:'M'+(x-a*.5)+' '+(t+gap*.12)+'L'+(x-a*.15)+' '+(t+gap*.12)}));}});
        if(tipo==='oculos'){var a2=gap*.47,t2=pt[0][1]-gap*.32;linha('M'+(pt[0][0]+a2)+' '+(t2+gap*.04)+'Q'+((pt[0][0]+pt[1][0])/2)+' '+(t2-gap*.06)+' '+(pt[1][0]-a2)+' '+(t2+gap*.04)+'M'+(pt[0][0]-a2)+' '+t2+'L'+(pt[0][0]-a2-gap*.1)+' '+(t2-gap*.03)+'M'+(pt[1][0]+a2)+' '+t2+'L'+(pt[1][0]+a2+gap*.1)+' '+(t2-gap*.03));c.lastChild.setAttribute('stroke-width',(gap*.08).toFixed(2));}
        o.classList.toggle('so-cara',tipo!=='bravo');
      }
      var rostoAtual=null;
      function rosto(t){var o=document.querySelector('[data-av=grande] .olhos');if(!o)return;rostoAtual=t;
        if(t){desenhaCara(o,t);o.classList.remove('pisca');o.classList.add('expr');}else o.classList.remove('expr');}
      function sorteia(){var t;do{t=EXPR[Math.floor(Math.random()*EXPR.length)];}while(t===ultima);return ultima=t;}
      // A cada 10 s mostra uma expressão por 5 s e volta ao normal (pula se houver janela aberta).
      setInterval(function(){if(document.hidden||document.querySelector('dialog[open]'))return;
        var t=sorteia();rosto(t);setTimeout(function(){if(rostoAtual===t)rosto(null);},5000);},10000);
      // Jeito de sono: os olhos só reagem ~0,16 s depois do mouse, andam devagar e vão mais longe;
      // o corpo inteiro anda um pouco na direção do mouse (sem inclinar). A posição é medida pela caixa de fora, que não se mexe.
      function olha(){pedido=0;var dlgAberta=document.querySelector('dialog[open]'),mexe=false;
        (dlgAberta||document).querySelectorAll('.gato .olhos').forEach(function(o){var svg=o.ownerSVGElement,r=svg.parentNode.getBoundingClientRect();if(!r.width)return;
          var dx=mx-(r.left+r.width/2),dy=my-(r.top+r.height*.55),d=Math.hypot(dx,dy)||1,f=Math.min(1,d/300),
            k=(+svg.getAttribute('data-alcance')||1)*(o.classList.contains('expr')?.5:1),ax=dx/d*9*f*k,ay=dy/d*6.5*f*k,bx=dx/d*18*f,by=dy/d*10*f,x=o._x||0,y=o._y||0,cx=svg._x||0,cy=svg._y||0;
          x+=(ax-x)*.11;y+=(ay-y)*.11;cx+=(bx-cx)*.045;cy+=(by-cy)*.045;
          if(Math.abs(ax-x)>.01||Math.abs(ay-y)>.01||Math.abs(bx-cx)>.05||Math.abs(by-cy)>.05)mexe=true;
          o._x=x;o._y=y;svg._x=cx;svg._y=cy;o.style.transform='translate('+x.toFixed(3)+'px,'+y.toFixed(3)+'px)';svg.style.translate=cx.toFixed(2)+'px '+cy.toFixed(2)+'px';});
        if(mexe)pedido=requestAnimationFrame(olha);}
      addEventListener('pointermove',function(e){var x=e.clientX,y=e.clientY;
        setTimeout(function(){mx=x;my=y;if(!pedido)pedido=requestAnimationFrame(olha);},160);},{passive:true});

      if(window.top!==window){var vt=$('.voltar');if(vt)vt.addEventListener('click',function(e){e.preventDefault();parent.postMessage('perseu:voltar',location.origin);});}
      // Agentes da conta: a lista no menu (3 à vista, o resto em "Mostrar mais") e o escolhido no palco.
      var dados=JSON.parse($('#agentes-dados').textContent),sel=${ativo},aberta=${ativo >= 3 ? 'true' : 'false'};
      // Escolher um agente: troca o palco e o "Falar com" e grava a escolha na conta (sem esperar a resposta).
      function escolhe(i){sel=i;aplica();$('.am [data-sub=agente]').click();mostra('agente');
        if(!${previa ? 'true' : 'false'})fetch('/api/onboarding',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({agenteAtivo:{id:dados[i].id}})}).catch(function(){});}
      // Nome: até 10 letras ou números (com acento), sem espaço nem símbolo.
      var NOME_OK=/^[\\p{L}\\p{N}]{1,10}$/u;
      function limpaNome(el){var v=el.value.replace(/[^\\p{L}\\p{N}]/gu,'').slice(0,10);if(v!==el.value)el.value=v;}
      var dlg=$('#dlg-agente'),am=$('.am'),nomeIn=$('#nome-agente'),erro=$('#dlg-erro'),salvar=$('#dlg-salvar'),esc={};
      function em(r,s){return Array.prototype.slice.call(r.querySelectorAll(s))}
      function desenho(forma,gato){var s=dlg.querySelector('.op[data-forma="'+forma+'"] svg').cloneNode(true);s.classList.toggle('gato',!!gato);
        var cp=s.querySelector('clipPath'),id='rc'+Math.random().toString(36).slice(2);if(cp){cp.id=id;cp.nextSibling.setAttribute('clip-path','url(#'+id+')');}return s;}
      function marca(r,s,attr,val){em(r,s).forEach(function(b){var on=b.dataset[attr]===val;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});}
      function pinta(el,cor){var b=dlg.querySelector('.cor[data-cor="'+cor+'"]');el.style.setProperty('--cor',cor);el.style.setProperty('--olho',b?b.dataset.olho:'#fff');el.style.setProperty('--contorno',b?b.dataset.contorno:'none');el.style.setProperty('--sombra',b?b.dataset.sombra:'none');}
      var pop=null,alvo=-1,PONTOS='${ia('mais')}',EDITAR='${ia('editar')}',LIXO='${ia('lixo')}';
      function fechaPop(){if(!pop)return;var op=pop.parentNode&&pop.parentNode.querySelector('.am-ag-op');if(op)op.setAttribute('aria-expanded','false');pop.remove();pop=null;}
      document.addEventListener('click',function(e){if(pop&&!pop.contains(e.target)&&!e.target.closest('.am-ag-op'))fechaPop();});
      document.addEventListener('keydown',function(e){if(e.key==='Escape'&&pop){var op=pop.parentNode.querySelector('.am-ag-op');fechaPop();if(op)op.focus();}});
      function abrePop(linha,op,a,i){
        var era=pop&&pop.parentNode===linha;fechaPop();if(era)return;
        pop=document.createElement('div');pop.className='am-ag-pop';pop.setAttribute('role','menu');
        var ed=document.createElement('button'),ex=document.createElement('button');
        ed.type=ex.type='button';ed.setAttribute('role','menuitem');ex.setAttribute('role','menuitem');
        ed.innerHTML=EDITAR+'<span>Editar</span>';ex.innerHTML=LIXO+'<span>Excluir</span>';ex.className='perigo';
        if(dados.length<=1){ex.disabled=true;ex.title='Você precisa de pelo menos um agente.';}
        ed.onclick=function(){fechaPop();escolhe(i);$('#bt-editar').click();};
        ex.onclick=function(){fechaPop();alvo=i;$('#exc-nome').textContent=a.nome;$('#exc-erro').textContent='';$('#dlg-excluir').showModal();$('#exc-nao').focus();};
        pop.append(ed,ex);linha.appendChild(pop);op.setAttribute('aria-expanded','true');ed.focus();
      }
      function lista(){
        var box=$('#am-lista');pop=null;box.replaceChildren();
        dados.forEach(function(a,i){if(i>=3&&!aberta)return;
          var linha=document.createElement('div'),b=document.createElement('button'),op=document.createElement('button'),av=document.createElement('span'),t=document.createElement('span');
          linha.className='am-ag-linha';
          b.type='button';b.className='am-ag'+(i===sel?' on':'');b.setAttribute('aria-pressed',i===sel);
          av.className='am-av';av.appendChild(desenho(a.forma));pinta(av,a.cor);t.textContent=a.nome;b.append(av,t);
          b.onclick=function(){escolhe(i);};
          op.type='button';op.className='am-ag-op';op.innerHTML=PONTOS;op.setAttribute('aria-label','Opções de '+a.nome);op.setAttribute('aria-haspopup','menu');op.setAttribute('aria-expanded','false');
          op.onclick=function(){abrePop(linha,op,a,i);};
          linha.append(b,op);box.appendChild(linha);});
        if(dados.length>3){var m=document.createElement('button');m.type='button';m.className='am-mais';
          m.textContent=aberta?'Mostrar menos':'Mostrar mais ('+(dados.length-3)+')';m.onclick=function(){aberta=!aberta;lista();};box.appendChild(m);}
      }
      function aplica(){
        var a=dados[sel];
        $$('[data-nome]').forEach(function(n){n.textContent=a.nome});
        pinta(am,a.cor);
        $$('[data-av=grande]').forEach(function(x){x.replaceChildren(desenho(a.forma,true))});
        $$('[data-av=mini]').forEach(function(x){x.replaceChildren(desenho(a.forma,false))});
        lista();
      }
      lista();

      var dx=$('#dlg-excluir'),exSim=$('#exc-sim');
      $('#exc-nao').onclick=function(){dx.close()};
      dx.addEventListener('click',function(e){if(e.target===dx)dx.close()});
      exSim.onclick=function(){
        var a=dados[alvo];if(!a)return;
        function pronto(){var i=dados.indexOf(a);if(i<0)return dx.close();dados.splice(i,1);if(sel===i)sel=0;else if(sel>i)sel--;aplica();dx.close();}
        if(${previa ? 'true' : 'false'})return pronto(); // prévia local: não salva
        exSim.disabled=true;$('#exc-erro').textContent='';
        fetch('/api/onboarding',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({excluirAgente:{id:a.id}})})
          .then(function(r){if(!r.ok)throw 0;pronto();})
          .catch(function(){$('#exc-erro').textContent='Não deu para excluir agora. Tente de novo.';})
          .then(function(){exSim.disabled=false;});
      };

      // Personalizar o agente do palco: nome, forma e cor.
      function previa(){var p=dlg.querySelector('[data-av=previa]');p.replaceChildren(desenho(esc.forma,true));pinta(dlg,esc.cor);marca(dlg,'.op','forma',esc.forma);marca(dlg,'.cor','cor',esc.cor);}
      $('#bt-editar').addEventListener('click',function(){var a=dados[sel];esc={forma:a.forma,cor:a.cor};nomeIn.value=a.nome;erro.textContent='';previa();dlg.showModal();nomeIn.select();});
      em(dlg,'.op').forEach(function(b){b.addEventListener('click',function(){esc.forma=b.dataset.forma;previa();})});
      em(dlg,'.cor').forEach(function(b){b.addEventListener('click',function(){esc.cor=b.dataset.cor;previa();})});
      $('#dlg-fechar').onclick=$('#dlg-cancelar').onclick=function(){dlg.close()};
      dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close()});
      $('#form-agente').addEventListener('submit',function(e){
        e.preventDefault();
        var nome=nomeIn.value.trim(),a=dados[sel];
        if(!NOME_OK.test(nome)){erro.textContent=nome?'Use até 10 letras ou números, sem espaços.':'Dê um nome ao seu agente.';nomeIn.focus();return;}
        var novo={id:a.id,nome:nome,forma:esc.forma,cor:esc.cor};
        function pronto(){dados[sel]=novo;aplica();dlg.close();}
        if(${previa ? 'true' : 'false'})return pronto(); // prévia local: não salva
        salvar.disabled=true;erro.textContent='';
        fetch('/api/onboarding',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({agente:novo})})
          .then(function(r){if(!r.ok)throw 0;pronto();})
          .catch(function(){erro.textContent='Não deu para salvar agora. Tente de novo.';})
          .then(function(){salvar.disabled=false;});
      });

      // Criar agente: começa cinza, no formato do Perseu e sem nome.
      var nv=$('#dlg-novo'),nvNome=$('#novo-nome'),nvCriar=$('#novo-criar'),nvErro=$('#novo-erro'),nesc={};
      function nprev(){var p=nv.querySelector('[data-av=novo]');p.replaceChildren(desenho(nesc.forma,true));pinta(nv,nesc.cor);marca(nv,'.op','forma',nesc.forma);marca(nv,'.cor','cor',nesc.cor);}
      $('#bt-novo').addEventListener('click',function(){nesc={forma:'gato',cor:'#6b7280'};nvNome.value='';nvErro.textContent='';nvCriar.disabled=true;nprev();nv.showModal();nvNome.focus();});
      nvNome.addEventListener('input',function(){limpaNome(nvNome);nvCriar.disabled=!NOME_OK.test(nvNome.value);});
      nomeIn.addEventListener('input',function(){limpaNome(nomeIn);erro.textContent='';});
      em(nv,'.op').forEach(function(b){b.addEventListener('click',function(){nesc.forma=b.dataset.forma;nprev();})});
      em(nv,'.cor').forEach(function(b){b.addEventListener('click',function(){nesc.cor=b.dataset.cor;nprev();})});
      $('#novo-fechar').onclick=$('#novo-cancelar').onclick=function(){nv.close()};
      nv.addEventListener('click',function(e){if(e.target===nv)nv.close()});
      $('#form-novo').addEventListener('submit',function(e){
        e.preventDefault();
        var nome=nvNome.value.trim();if(!NOME_OK.test(nome))return;
        var novo={nome:nome,forma:nesc.forma,cor:nesc.cor};
        function pronto(id){novo.id=id;dados.push(novo);lista();nv.close();}
        if(${previa ? 'true' : 'false'})return pronto('p'+Date.now());
        nvCriar.disabled=true;nvErro.textContent='';
        fetch('/api/onboarding',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({novoAgente:novo})})
          .then(function(r){if(!r.ok)throw 0;return r.json();})
          .then(function(j){pronto(j.id);})
          .catch(function(){nvErro.textContent='Não deu para criar agora. Tente de novo.';nvCriar.disabled=false;});
      });
    })();
    </script>`;
}

function render({ nome, foto, email, dados, pagina = 'inicio', base = '/painel' }) {
  dados = dados || {};
  const agentes = pagina === 'agentes';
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

  const LINKS = { inicio: base, agente: base + '/agentes' };
  const item = (id, t, extra = '') => {
    const ativo = id === (agentes ? 'agente' : 'inicio');
    return `<a class="nav${ativo ? ' ativo' : ''}" href="${LINKS[id] || '#'}"${ativo ? ' aria-current="page"' : ''}>${icf(id)}<span>${t}</span>${extra}</a>`;
  };
  const selo = (s) => `<span class="selo ${s === 'FEITO' ? 'ok' : s === 'PRÓXIMO' ? 'prox' : s === 'AGUARDANDO' ? 'esp' : ''}">${s}</span>`;

  return `<!DOCTYPE html>
<html lang="pt-BR"><head>${agentes ? `
<link rel="preload" href="/assets/fonts/yameno.otf" as="font" type="font/otf" crossorigin>` : ''}
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>try{if(localStorage.getItem('perseu:tema')==='claro')document.documentElement.dataset.tema='claro'}catch(e){}</script>
<title>${agentes ? 'Agentes' : 'Início'} — ${ws} · Perseu</title><link rel="icon" href="/icon.svg">
<style>
@font-face{font-family:Inter;font-weight:400 700;font-display:swap;src:url(/assets/fonts/inter-latin.woff2) format("woff2")}
/* shortcut: Yameno Demo é só para uso pessoal; comprar a licença comercial (ahweproject.com) antes de lançar. */
@font-face{font-family:Yameno;font-display:swap;src:url(/assets/fonts/yameno.otf) format("opentype")}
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
.perseu img{width:36px;height:36px;object-fit:contain;filter:brightness(0) invert(1)}[data-tema=claro] .perseu img{filter:none}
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
/* Brilho rosa-roxo-azul ao entrar em Agentes; some e volta ao azul */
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
/* Agentes */
.so-leitor{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.am{flex:1;display:grid;grid-template-columns:300px minmax(0,1fr);gap:22px;padding:22px;min-height:0}
.am-menu{align-self:stretch;display:flex;flex-direction:column;gap:4px;padding:4px 0}
.am-menu button{display:flex;align-items:center;gap:14px;width:100%;padding:11px 12px;border-radius:12px;color:var(--txt3);font-size:15px;text-align:left;border:1px solid transparent;transition:background .15s,color .15s}
.am-menu button span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.am-menu button:hover{background:var(--sup);color:var(--txt)}
.am-menu .ic{width:21px;height:21px}
.am-item>.ic:last-child{width:16px;height:16px;opacity:0;transition:opacity .15s}
.am-menu button.on{background:var(--sup);border-color:var(--linha2);color:var(--txt);font-weight:500}
.am-item.on>.ic:last-child{opacity:.8}
.am-falar{margin-bottom:6px}.am-falar>.ic{color:var(--sub)}
.am-av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;flex:none!important}
.am-av svg{width:88%;height:88%}
.am-ponto{width:9px;height:9px;border-radius:50%;background:#ef4444;flex:none}
.am-conteudo{min-width:0;display:flex;flex-direction:column}
.am-tela{display:none}.am-tela.on{display:flex}
.am-vazio{flex:1;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;padding:40px 22px;color:var(--sub)}
.am-vazio h2{margin:6px 0 0;color:var(--txt);font-size:20px;font-weight:500}
.am-vazio p{margin:0;max-width:420px;font-size:15px;line-height:1.55}
.am-vazio-ic{width:64px;height:64px;border-radius:18px;background:var(--sup);border:1px solid var(--linha);display:grid;place-items:center;color:var(--txt2)}
.am-vazio-ic .ic{width:28px;height:28px}.am-vazio-ic.am-av{border-radius:50%;border:0}
@media (max-width:1000px){.am{grid-template-columns:1fr}.am-menu{align-self:stretch}}
.palco.on{flex:1;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding:40px 22px 60px;min-height:0}
.gato{width:min(340px,58vw);height:auto;display:block;transform-origin:50% 85%;animation:boia 4.2s ease-in-out infinite}
@keyframes boia{0%,100%{transform:none}50%{transform:translateY(-6px) scale(1.012,.99)}}.palco-av,.dlg-av{position:relative;isolation:isolate}
.bicho{filter:var(--contorno,none)}.op .bicho{filter:var(--sombra,none)}.bicho .corpo{fill:var(--cor,#0533d6)}.bicho .arred{stroke:var(--cor,#0533d6);stroke-width:6;stroke-linejoin:round}
.bicho .traco{fill:none;stroke:var(--cor,#0533d6);stroke-width:7;stroke-linecap:round}.bicho .olho{fill:var(--olho,#fff)}
.palco-av{display:grid;place-items:center}
.palco-rotulo{position:relative;display:inline-block}.palco-rotulo .editar{position:absolute;left:100%;top:50%;transform:translateY(-50%);margin-left:12px}.palco-rotulo .editar:hover{transform:translateY(calc(-50% - 1px))}
.editar{justify-self:end;width:30px;height:30px;border-radius:9px;display:grid;place-items:center;color:var(--sub);border:1px solid var(--linha);background:var(--sup);transition:color .15s,background .15s,border-color .15s,transform .15s}
.editar:hover{color:var(--txt);border-color:var(--linha2);transform:translateY(-1px)}.editar .ic{width:15px;height:15px}
.dlg{padding:0;border:1px solid var(--linha);border-radius:24px;background:var(--app);color:var(--txt);width:min(860px,94vw);max-height:92vh;box-shadow:0 40px 90px -30px rgba(0,0,0,.7)}
.dlg::backdrop{background:rgba(5,6,10,.72)}
.dlg[open]{animation:dlg-entra .22s cubic-bezier(.2,.8,.2,1)}@keyframes dlg-entra{from{opacity:0;transform:translateY(10px) scale(.98)}}
.dlg-caixa{display:grid;grid-template-columns:minmax(0,1fr) 400px}
.dlg-palco{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:36px 28px}
.dlg-av svg{width:min(220px,40vw);height:auto;display:block}
.dlg-rot{margin-top:8px;color:var(--sub);font-size:12.5px;letter-spacing:.02em}
.dlg-nome{width:100%;max-width:320px;text-align:center;font-family:Yameno,Inter,sans-serif;font-size:40px;line-height:1.2;background:none;border:0;border-bottom:1.5px dashed var(--linha2);padding:4px 6px;outline:none;color:var(--txt)}
.dlg-nome:focus{border-bottom-color:var(--cor)}
.dlg-painel{display:flex;flex-direction:column;gap:16px;padding:18px;margin:12px;border-radius:20px;background:var(--app2);border:1px solid var(--linha)}
.dlg-topo{display:flex;align-items:center;justify-content:space-between}.dlg-topo h2{margin:0;font-size:16px;font-weight:600}
.dlg-x{width:30px;height:30px;border-radius:8px;color:var(--sub);font-size:20px;line-height:1}.dlg-x:hover{background:var(--sup);color:var(--txt)}
.ops{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.op{aspect-ratio:1;border-radius:14px;display:grid;place-items:center;border:1.5px solid transparent;transition:background .15s,border-color .15s,transform .15s}
.op:hover{background:var(--sup);transform:translateY(-2px)}.op.on{background:var(--sup);border-color:var(--txt3)}
.op svg{width:74%;height:74%}
.cores{display:flex;justify-content:space-between;gap:4px;padding-top:14px;border-top:1px solid var(--linha)}
.cor{flex:0 0 20px;width:20px;height:20px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);transition:transform .15s}
.cor:hover{transform:scale(1.12)}.cor.on{box-shadow:0 0 0 2px var(--app2),0 0 0 4px var(--txt2)}
.dlg-erro{margin:0;color:#f87171;font-size:13px}.dlg-erro:empty{display:none}
/* Lista de agentes no menu e botão Novo */
.bt-novo{margin-left:auto;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 16px;border-radius:11px;color:#fff;font-size:14px;font-weight:600;
  background:linear-gradient(120deg,#f05bd8 0%,#c26cf5 45%,#8b7cf8 75%,#9fb4ff 100%);box-shadow:0 6px 18px -6px rgba(194,108,245,.65),inset 0 1px 0 rgba(255,255,255,.25);transition:filter .15s,transform .15s}
.bt-novo:hover{filter:brightness(1.08);transform:translateY(-1px)}.bt-novo span{font-size:18px;font-weight:400;line-height:1}
.am-lista{display:flex;flex-direction:column;gap:2px;padding:2px 0 6px 18px}.am-lista:empty{display:none}
.am-item[data-sub=agente]:not(.on)+.am-lista{display:none}
.am-item[data-sub=agente].on>.ic:last-child{transform:rotate(90deg)}.am-item>.ic:last-child{transition:opacity .15s,transform .2s}
.am-menu .am-ag{gap:10px;padding:6px 10px;font-size:14px}.am-ag .am-av{width:26px;height:26px}
.am-menu .am-ag.on{background:none;border-color:transparent;color:var(--txt)}.am-menu .am-ag.on span:last-child{font-weight:600}
.am-menu .am-mais{padding:6px 10px;font-size:13px;color:var(--sub)}
.am-ag-linha{position:relative;display:flex;align-items:center;gap:2px}.am-ag-linha .am-ag{flex:1;min-width:0}
.am-menu .am-ag-op{flex:none;width:30px;height:30px;padding:0;gap:0;justify-content:center;border-radius:8px;color:var(--sub)}
.am-menu .am-ag-op[aria-expanded=true]{background:var(--sup);color:var(--txt)}.am-ag-op .ic{width:18px;height:18px}
.am-ag-pop{position:absolute;right:0;top:calc(100% + 4px);z-index:20;min-width:150px;padding:5px;border-radius:12px;background:var(--app2);border:1px solid var(--linha2);box-shadow:0 14px 34px -12px rgba(0,0,0,.5);display:flex;flex-direction:column;gap:2px;animation:pop-entra .14s ease-out}
@keyframes pop-entra{from{opacity:0;transform:translateY(-4px)}}
.am-menu .am-ag-pop button{padding:8px 10px;gap:10px;font-size:14px;border-radius:8px}.am-menu .am-ag-pop .ic{width:17px;height:17px}
.am-menu .am-ag-pop .perigo{color:#ef4444}.am-menu .am-ag-pop .perigo:hover{background:rgba(239,68,68,.1);color:#ef4444}
.am-menu .am-ag-pop button:disabled{opacity:.45;cursor:not-allowed}.am-menu .am-ag-pop button:disabled:hover{background:none}
.dlg-confirma{width:min(400px,92vw);border-radius:20px;background:var(--app2)}
.conf-caixa{display:flex;flex-direction:column;align-items:center;text-align:center;padding:26px 22px 20px}
.conf-ic{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:#ef4444;background:rgba(239,68,68,.12);margin-bottom:14px}.conf-ic .ic{width:22px;height:22px}
.conf-caixa h2{margin:0;font-size:17px;font-weight:600;line-height:1.4;overflow-wrap:anywhere}
.conf-caixa>p:not(.dlg-erro){margin:6px 0 0;color:var(--sub);font-size:14px}.conf-caixa .dlg-erro{margin-top:10px}
.conf-acoes{display:flex;gap:8px;width:100%;margin-top:22px}
.conf-acoes button{flex:1;height:40px;border-radius:12px;font-weight:600;font-size:14px}
.bt-nao{background:var(--sup);color:var(--txt2);border:1px solid var(--linha2)}.bt-nao:hover{color:var(--txt);border-color:var(--txt3)}
.bt-perigo{background:#e5343d;color:#fff}.bt-perigo:hover{filter:brightness(1.08)}.bt-perigo:disabled{opacity:.6}
/* Criar novo agente */
.dlg-novo{width:min(440px,94vw);border-radius:20px;background:var(--app2)}
.novo-topo{display:flex;align-items:center;justify-content:space-between;padding:16px 14px 14px 18px;border-bottom:1px solid var(--linha)}
.novo-topo h2{margin:0;font-size:17px;font-weight:600}
.novo-corpo{display:flex;flex-direction:column;align-items:center;padding:30px 18px 26px}
.novo-av{height:112px;display:grid;place-items:center}.novo-av svg.gato{width:112px}
.novo-nome{margin-top:26px;width:100%;height:36px;padding:0 12px;border-radius:10px;border:1px solid var(--linha2);background:transparent;color:var(--txt);text-align:center;font:inherit;font-size:14px;outline:none}
.novo-nome::placeholder{color:var(--sub)}.novo-nome:focus{border-color:var(--txt3)}
.novo-ops{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 12px;max-width:290px;margin-top:28px}
.novo-ops .op{width:46px;height:46px;border-radius:50%}.novo-ops .op:hover{background:none}.novo-ops .op.on{background:none;border-color:var(--txt3)}
.novo-ops .op svg{width:88%;height:88%}
.novo-cores{display:grid;grid-template-columns:repeat(6,24px);gap:16px;margin-top:26px}.novo-cores .cor{width:24px;height:24px}
.novo-cores .cor.on{box-shadow:0 0 0 2px var(--app2),0 0 0 4px var(--txt2)}
.novo-corpo .dlg-erro{margin-top:14px}
.novo-acoes{display:flex;justify-content:flex-end;gap:8px;padding:12px;border-top:1px solid var(--linha)}
.novo-bt{height:34px;padding:0 15px;border-radius:999px;font-size:14px;font-weight:500;color:var(--txt);border:1px solid var(--linha2)}
.novo-bt:hover{background:var(--sup)}
.novo-criar{border-color:transparent;background:var(--txt);color:var(--app2)}.novo-criar:hover{background:var(--txt);filter:brightness(.92)}
.novo-criar:disabled{background:var(--sup);color:var(--sub);filter:none;cursor:default}
.dlg-acoes{display:flex;justify-content:flex-end;gap:8px;margin-top:auto}
.bt-sec,.bt-pri{height:38px;padding:0 16px;border-radius:10px;font-weight:500}
.bt-sec{color:var(--txt2);border:1px solid var(--linha)}.bt-sec:hover{background:var(--sup)}
.bt-pri{background:#2f6bf5;color:#fff}.bt-pri:hover{filter:brightness(1.1)}.bt-pri:disabled{opacity:.6}
@media (max-width:760px){.dlg-caixa{grid-template-columns:1fr}.dlg-palco{padding:24px 18px 0}}
.palco-nome{font-family:Yameno,Inter,sans-serif;font-weight:400;font-size:clamp(40px,5vw,60px);line-height:1;letter-spacing:-.02em;color:var(--txt)}
.gato .olhos{will-change:transform}
.gato .olho{transform-box:fill-box;transform-origin:center;transition:opacity .18s}.gato .olhos.pisca .olho{animation:pisca .55s ease-in-out}
@keyframes pisca{0%{transform:scaleY(1)}40%,55%{transform:scaleY(.08)}100%{transform:scaleY(1)}}
.cara{opacity:0;transition:opacity .18s;pointer-events:none}.olhos.expr .cara{opacity:1}.olhos.expr.so-cara .olho{opacity:0}
.cara path,.cara circle{fill:none;stroke:var(--olho,#fff);stroke-linecap:round;stroke-linejoin:round}.cara .cheio{fill:var(--olho,#fff);stroke:none}.cara .corte{fill:var(--cor,#0533d6);stroke:none}.cara .lente{fill:#15132a;stroke:var(--olho,#fff)}.cara .brilho{stroke:rgba(255,255,255,.7)}
@media (max-width:1100px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi:nth-child(2){border-right:0}.kpi:nth-child(-n+2){border-bottom:1px solid var(--linha)}}
@media (max-width:800px){.app{grid-template-columns:1fr;padding:0;height:auto}.lado{display:none}.principal{border-radius:0}}
/* Agentes: a página fica pronta num iframe escondido fora da tela e só desliza no clique (animação só de transform, na GPU). */
.camada-ag{position:fixed;inset:0;width:100%;height:100%;border:0;z-index:50;background:var(--fundo);transform:translate3d(100%,0,0);will-change:transform;transition:transform .4s cubic-bezier(.22,1,.36,1)}
.camada-ag.aberta{transform:translate3d(0,0,0)}
.app.cheia{grid-template-columns:minmax(0,1fr)}.app.cheia .lado{display:none}
.voltar{width:34px;height:34px;margin-left:-6px;border-radius:50%;display:grid;place-items:center;flex:none;color:var(--txt2);border:1.5px solid var(--linha2);background:var(--sup);transition:color .15s,border-color .15s,transform .15s}
.voltar:hover{color:var(--txt);border-color:var(--txt3);transform:translateX(-2px)}.voltar svg{width:18px;height:18px}
</style></head>
<body>
<div class="app${agentes ? ' cheia' : ''}">
  <aside class="lado">
    <a class="perseu" href="/painel"><img src="/assets/perseu-simbolo-azul.png" alt=""><b>Perseu</b></a>
    <div class="conta"><span class="av">${avatar}</span><div><b>${esc(nome || primeiro)}</b><small>${esc(email)}</small></div><a href="/api/auth/sair" title="Sair" aria-label="Sair">${ic('sair')}</a></div>
    <div class="grupo">
      ${item('inicio', 'Início')}
      ${item('estudio', 'Estúdio')}
    </div>
    <div class="grupo">
      ${dmsPrimeiro ? item('conversas', 'Conversas') : ''}
      ${item('calendario', 'Calendário e publicação')}
      ${item('quadro', 'Quadro')}
      ${item('contas', 'Contas', `<span class="num">${redesConectadas}</span>`)}
      ${item('acervo', 'Acervo')}
    </div>
    <div class="grupo">
      ${item('agente', 'Agentes')}
      ${dmsPrimeiro ? '' : item('conversas', 'Conversas')}
      ${item('metricas', 'Métricas')}
    </div>
    <div class="rodape-lado"><div class="ajuda-wrap"><a class="ajuda" href="/ajuda">${ic('ajuda')}Ajuda</a></div><button class="tema" id="bt-tema" title="Mudar para modo claro" aria-label="Mudar para modo claro"><svg class="lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg><svg class="sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.5 12h-2M21.5 12h-2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg></button></div>
  </aside>

  <main class="principal">
    ${agentes ? paginaAgentes({ ws, redesConectadas, marca, dados, previa: base !== '/painel', inicio: base }) : `
    <div class="trilha">${ic('inicio')}<span class="ws">${ws}</span>${ic('seta')}<b>Início</b></div>
    <div class="cab"><div><h1>Início</h1><p>${saudacao(hora)}, ${primeiro} · ${esc(dataTxt)}</p></div>
      </div>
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
    </section>`}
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
  var linkAg=$('.nav[href$="/agentes"]');
  if(linkAg&&!$('.app.cheia')){
    var fr=null,pronta=false,quer=false,titulo=document.title;
    function prepara(){if(fr)return;fr=document.createElement('iframe');fr.className='camada-ag';fr.title='Agentes';fr.inert=true;fr.src=linkAg.href;
      fr.addEventListener('load',function(){pronta=true;if(quer)abreAg();});document.body.appendChild(fr);}
    function abreAg(){quer=false;fr.inert=false;fr.getBoundingClientRect();fr.classList.add('aberta');try{document.title=fr.contentDocument.title;fr.contentWindow.focus();}catch(e){}}
    function fechaAg(){if(!fr)return;fr.classList.remove('aberta');fr.inert=true;document.title=titulo;linkAg.focus();}
    linkAg.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;e.preventDefault();
      prepara();history.pushState({agentes:1},'',linkAg.href);if(pronta)abreAg();else quer=true;});
    addEventListener('popstate',function(e){if(e.state&&e.state.agentes){prepara();if(pronta)abreAg();else quer=true;}else fechaAg();});
    addEventListener('message',function(e){if(e.origin!==location.origin||!fr||e.source!==fr.contentWindow||e.data!=='perseu:voltar')return;
      if(history.state&&history.state.agentes)history.back();else fechaAg();});
    linkAg.addEventListener('pointerenter',prepara);
    setTimeout(prepara,1200);
  }
  var bt=$('#bt-tema'),H=document.documentElement;
  function rotula(){var c=H.dataset.tema==='claro',t=c?'Mudar para modo escuro':'Mudar para modo claro';bt.title=t;bt.setAttribute('aria-label',t)}
  rotula();bt.onclick=function(){if(H.dataset.tema==='claro'){delete H.dataset.tema;localStorage.setItem('perseu:tema','escuro')}else{H.dataset.tema='claro';localStorage.setItem('perseu:tema','claro')}rotula()};
  if(!$('#form-pedido'))return;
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

module.exports = { render, FORMAS, CORES, agentesDe };

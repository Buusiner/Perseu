// Página /painel (área logada). Gerada no servidor com os dados reais do usuário.
const { cssEscuro } = require('./painel-escuro');
const { css: cssLateral, botaoAbrir, lateral, secaoChats, scriptChats } = require('./painel-lateral');
const { dialogo } = require('./painel-excluir');
const { css: cssTransicoes, cabeca: cabecaTransicoes, script: scriptTransicoes } = require('./painel-transicoes');
const { rumoOlhar, andaOlhar, script: scriptOlhar } = require('./painel-olhar');
const { css: cssPassos, cartao: cartaoPassos, script: scriptPassos } = require('./painel-passos');
const { css: cssAvisos, script: scriptAvisos } = require('./painel-avisos');
const { script: scriptNuvem, MAX_NUVEM, MAX_ENTRADA } = require('./painel-nuvem');
const { css: cssMascote, defs: tintasMascote } = require('./painel-mascote');
const { FORMAS, bicho, css: cssBicho, defs: tintasBicho } = require('./painel-bicho');
const CALENDARIO = require('./painel-calendario');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Logo da marca salvo na criação de conta (data: URL). Só usa se os primeiros bytes forem de uma imagem de verdade:
// já apareceu logo salvo só com zeros, que o navegador mostra como imagem quebrada.
function logoValido(l) {
  const m = /^data:image\/[\w.+-]+;base64,([A-Za-z0-9+/]{16})/.exec(String(l || ''));
  if (!m) return false;
  const b = Buffer.from(m[1], 'base64');
  return b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) // PNG
    || (b[0] === 0xff && b[1] === 0xd8) // JPEG
    || b.subarray(0, 3).toString('latin1') === 'GIF'
    || (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP')
    || b.subarray(0, 4).equals(Buffer.from([0, 0, 1, 0])); // ICO
}
const SIMBOLO_PERSEU = '<img class="pm" src="/landing/perseu-marca.png" alt="">';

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
// Ícones da lateral: Hugeicons stroke-rounded (pacote @hugeicons/core-free-icons, licença MIT), copiados como SVG.
const L = {
  raio: '<path d="M13 3 5 13.5h6l-1 7.5 8-10.5h-6l1-7.5Z"/>',
  etiqueta: '<path d="M3.5 12.4V5a1.5 1.5 0 0 1 1.5-1.5h7.4l8.2 8.2a1.5 1.5 0 0 1 0 2.1l-7.4 7.4a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8.2" cy="8.2" r="1.3"/>',
  atualiza: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4v4.5H15"/>',
  fixar: '<path d="M9 4h6l-1 5.5 3 3V14H7v-1.5l3-3L9 4Z"/><path d="M12 14v6"/>',
  listar: '<path d="M8.5 6H20M8.5 12H20M8.5 18H20"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.2"/>',
  grade: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  baixar: '<path d="M12 4v11"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M4 15v2.5A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5V15"/>',
  editar: '<path d="M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
  desce: '<path d="M12 5v14"/><path d="m6.5 13.5 5.5 5.5 5.5-5.5"/>',
  videos: '<rect x="2.75" y="5.25" width="13.5" height="13.5" rx="3.25"/><path d="M16.25 10.4l3.6-2.3c.6-.4 1.4.05 1.4.8v6.2c0 .75-.8 1.2-1.4.8l-3.6-2.3"/>',
  lixo: '<path d="M4 7h16"/><path d="M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7"/><path d="M6 7l.9 11.2A2 2 0 0 0 8.9 20h6.2a2 2 0 0 0 2-1.8L18 7"/>',
  subir: '<path d="M12 15V4"/><path d="M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v2.5A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5V15"/>',
  grupo: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 19.5c.5-3.3 3.1-5.5 6.5-5.5s6 2.2 6.5 5.5"/><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4"/><path d="M18 14.6c2 .8 3.2 2.6 3.5 4.9"/>',
  tendencia: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  ticket: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v1.2a2.3 2.3 0 0 0 0 4.6v1.2a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 14.5v-1.2a2.3 2.3 0 0 0 0-4.6Z"/><path d="M14 5v12" stroke-dasharray="2 2"/>',
  bandeira: '<path d="M5 21V3.5"/><path d="M5 4h11.2c.6 0 1 .7.6 1.2L14.5 8.5l2.3 3.3c.4.5 0 1.2-.6 1.2H5"/>',
  losango: '<path d="M10.6 3.4a2 2 0 0 1 2.8 0l7.2 7.2a2 2 0 0 1 0 2.8l-7.2 7.2a2 2 0 0 1-2.8 0l-7.2-7.2a2 2 0 0 1 0-2.8Z"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
  pessoa: '<circle cx="12" cy="8" r="3.75"/><path d="M5 20c.6-3.4 3.4-5.5 7-5.5s6.4 2.1 7 5.5"/>',
  inicio: '<path d="M3 11.9896V14.5C3 17.7998 3 19.4497 4.02513 20.4749C5.05025 21.5 6.70017 21.5 10 21.5H14C17.2998 21.5 18.9497 21.5 19.9749 20.4749C21 19.4497 21 17.7998 21 14.5V11.9896C21 10.3083 21 9.46773 20.6441 8.74005C20.2882 8.01237 19.6247 7.49628 18.2976 6.46411L16.2976 4.90855C14.2331 3.30285 13.2009 2.5 12 2.5C10.7991 2.5 9.76689 3.30285 7.70242 4.90855L5.70241 6.46411C4.37533 7.49628 3.71179 8.01237 3.3559 8.74005C3 9.46773 3 10.3083 3 11.9896Z"/><path d="M10 17.5c1.2.75 2.8.75 4 0"/>',
  config: '<path d="M19.62 12.00L19.61 11.67L19.61 11.33L19.61 11.00L19.69 10.64L19.98 10.23L20.49 9.72L20.82 9.22L20.85 8.78L20.75 8.38L20.60 7.99L20.42 7.62L20.22 7.25L20.01 6.90L19.77 6.56L19.51 6.23L19.22 5.95L18.82 5.75L18.22 5.78L17.53 5.97L17.02 6.02L16.67 5.91L16.38 5.75L16.09 5.57L15.81 5.40L15.52 5.24L15.23 5.08L14.94 4.91L14.67 4.66L14.46 4.20L14.28 3.51L14.00 2.97L13.64 2.72L13.24 2.61L12.83 2.55L12.41 2.52L12.00 2.51L11.59 2.52L11.17 2.55L10.76 2.61L10.36 2.72L10.00 2.97L9.72 3.51L9.54 4.20L9.33 4.66L9.06 4.91L8.77 5.08L8.48 5.24L8.19 5.40L7.91 5.57L7.62 5.75L7.33 5.91L6.98 6.02L6.47 5.97L5.78 5.78L5.18 5.75L4.78 5.95L4.49 6.23L4.23 6.56L3.99 6.90L3.78 7.25L3.58 7.62L3.40 7.99L3.25 8.38L3.15 8.78L3.18 9.22L3.51 9.72L4.02 10.23L4.31 10.64L4.39 11.00L4.39 11.33L4.39 11.67L4.38 12.00L4.39 12.33L4.39 12.67L4.39 13.00L4.31 13.36L4.02 13.77L3.51 14.28L3.18 14.78L3.15 15.22L3.25 15.62L3.40 16.01L3.58 16.38L3.78 16.75L3.99 17.10L4.23 17.44L4.49 17.77L4.78 18.05L5.18 18.25L5.78 18.22L6.47 18.03L6.98 17.98L7.33 18.09L7.62 18.25L7.91 18.43L8.19 18.60L8.48 18.76L8.77 18.92L9.06 19.09L9.33 19.34L9.54 19.80L9.72 20.49L10.00 21.03L10.36 21.28L10.76 21.39L11.17 21.45L11.59 21.48L12.00 21.49L12.41 21.48L12.83 21.45L13.24 21.39L13.64 21.28L14.00 21.03L14.28 20.49L14.46 19.80L14.67 19.34L14.94 19.09L15.23 18.92L15.52 18.76L15.81 18.60L16.09 18.43L16.38 18.25L16.67 18.09L17.02 17.98L17.53 18.03L18.22 18.22L18.82 18.25L19.22 18.05L19.51 17.77L19.77 17.44L20.01 17.10L20.22 16.75L20.42 16.38L20.60 16.01L20.75 15.62L20.85 15.22L20.82 14.78L20.49 14.28L19.98 13.77L19.69 13.36L19.61 13.00L19.61 12.67L19.61 12.33Z"/><circle cx="12" cy="12" r="3.3"/>',
  conversas: '<path d="M2 6L8.91302 9.91697C11.4616 11.361 12.5384 11.361 15.087 9.91697L22 6"/><path d="M2.01577 13.4756C2.08114 16.5412 2.11383 18.0739 3.24496 19.2094C4.37608 20.3448 5.95033 20.3843 9.09883 20.4634C11.0393 20.5122 12.9607 20.5122 14.9012 20.4634C18.0497 20.3843 19.6239 20.3448 20.7551 19.2094C21.8862 18.0739 21.9189 16.5412 21.9842 13.4756C22.0053 12.4899 22.0053 11.5101 21.9842 10.5244C21.9189 7.45886 21.8862 5.92609 20.7551 4.79066C19.6239 3.65523 18.0497 3.61568 14.9012 3.53657C12.9607 3.48781 11.0393 3.48781 9.09882 3.53656C5.95033 3.61566 4.37608 3.65521 3.24495 4.79065C2.11382 5.92608 2.08114 7.45885 2.01576 10.5244C1.99474 11.5101 1.99475 12.4899 2.01577 13.4756Z"/>',
  calendario: '<path d="M16 2V6M8 2V6"/><path d="M13 4H11C7.22876 4 5.34315 4 4.17157 5.17157C3 6.34315 3 8.22876 3 12V14C3 17.7712 3 19.6569 4.17157 20.8284C5.34315 22 7.22876 22 11 22H13C16.7712 22 18.6569 22 19.8284 20.8284C21 19.6569 21 17.7712 21 14V12C21 8.22876 21 6.34315 19.8284 5.17157C18.6569 4 16.7712 4 13 4Z"/><path d="M3 10H21"/>',
  agente: '<path d="M12 7.5V4.6"/><circle cx="12" cy="3.6" r="1.1"/><rect x="4" y="7.5" width="16" height="12.5" rx="4.5"/><path d="M2 12.5v3M22 12.5v3"/><path d="M9.2 12.6v1.6M14.8 12.6v1.6" stroke-width="2"/><path d="M10.2 17h3.6"/>',
  contas: '<path d="M16 21C15.7668 18.0685 13.3422 15.7477 10.3085 15.5521L9.49999 15.5C9.21121 15.5076 8.94209 15.5178 8.68816 15.5298C5.68124 15.6723 3.23089 18.0974 3 21"/><path d="M12.75 9.75C12.75 11.5449 11.2949 13 9.5 13C7.70508 13 6.25 11.5449 6.25 9.75C6.25 7.95507 7.70508 6.5 9.5 6.5C11.2949 6.5 12.75 7.95507 12.75 9.75Z"/><path d="M21 17.501C20.7709 14.6314 18.4541 12.2748 15.5 11.9961"/><path d="M15.9877 9C16.8965 8.42434 17.5001 7.40788 17.5001 6.25C17.5001 4.45507 16.0496 3 14.2602 3C13.3811 3 12.5838 3.35121 12.0001 3.92139"/>',
  ajuda: '<circle cx="12" cy="12" r="10"/><path d="M9.5 9.5C9.5 8.11929 10.6193 7 12 7C13.3807 7 14.5 8.11929 14.5 9.5C14.5 10.3569 14.0689 11.1131 13.4117 11.5636C12.7283 12.0319 12 12.6716 12 13.5"/><path d="M12.125 16.75H12M12.25 16.75C12.25 16.8881 12.1381 17 12 17C11.8619 17 11.75 16.8881 11.75 16.75C11.75 16.6119 11.8619 16.5 12 16.5C12.1381 16.5 12.25 16.6119 12.25 16.75Z"/>',
  sair: '<path d="M15.5 8.04045C15.4588 6.87972 15.3216 6.15451 14.8645 5.58671C14.2114 4.77536 13.0944 4.52064 10.8605 4.01121L9.85915 3.78286C6.4649 3.00882 4.76777 2.6218 3.63388 3.51317C2.5 4.40454 2.5 6.1257 2.5 9.56803V14.432C2.5 17.8743 2.5 19.5955 3.63388 20.4868C4.76777 21.3782 6.4649 20.9912 9.85915 20.2171L10.8605 19.9888C13.0944 19.4794 14.2114 19.2246 14.8645 18.4133C15.3216 17.8455 15.4588 17.1203 15.5 15.9595"/><path d="M18.5 9.01172C18.5 9.01172 21.5 11.2212 21.5 12.0117C21.5 12.8023 18.5 15.0117 18.5 15.0117M21 12.0117H8.49998"/>',
  troca: '<path d="M18 14C18 14 13.5811 19 12 19C10.4188 19 6 14 6 14"/><path d="M18 9.99996C18 9.99996 13.5811 5.00001 12 5C10.4188 4.99999 6 10 6 10"/>',
  pontos: '<path d="M6.00449 12.5V12M18.0045 12.5V12M12.0045 12.5V12M7.00449 12.5C7.00449 11.9477 6.55677 11.5 6.00449 11.5C5.4522 11.5 5.00449 11.9477 5.00449 12.5C5.00449 13.0523 5.4522 13.5 6.00449 13.5C6.55677 13.5 7.00449 13.0523 7.00449 12.5ZM19.0045 12.5C19.0045 11.9477 18.5568 11.5 18.0045 11.5C17.4522 11.5 17.0045 11.9477 17.0045 12.5C17.0045 13.0523 17.4522 13.5 18.0045 13.5C18.5568 13.5 19.0045 13.0523 19.0045 12.5ZM13.0045 12.5C13.0045 11.9477 12.5568 11.5 12.0045 11.5C11.4522 11.5 11.0045 11.9477 11.0045 12.5C11.0045 13.0523 11.4522 13.5 12.0045 13.5C12.5568 13.5 13.0045 13.0523 13.0045 12.5Z"/>',
  mais: '<path d="M12.001 4.00101V20.001"/><path d="M20.001 12.001L4.00098 12.001"/>',
  estudio: '<path d="M2 11C2 7.70017 2 6.05025 3.02513 5.02513C4.05025 4 5.70017 4 9 4H10C13.2998 4 14.9497 4 15.9749 5.02513C17 6.05025 17 7.70017 17 11V13C17 16.2998 17 17.9497 15.9749 18.9749C14.9497 20 13.2998 20 10 20H9C5.70017 20 4.05025 20 3.02513 18.9749C2 17.9497 2 16.2998 2 13V11Z"/><path d="M17 8.90585L17.1259 8.80196C19.2417 7.05623 20.2996 6.18336 21.1498 6.60482C22 7.02628 22 8.42355 22 11.2181V12.7819C22 15.5765 22 16.9737 21.1498 17.3952C20.2996 17.8166 19.2417 16.9438 17.1259 15.198L17 15.0941"/><circle cx="11.5" cy="9.5" r="1.5"/>',
  quadro: '<path d="M13.6903 19.4567C13.5 18.9973 13.5 18.4149 13.5 17.25C13.5 16.0851 13.5 15.5027 13.6903 15.0433C13.944 14.4307 14.4307 13.944 15.0433 13.6903C15.5027 13.5 16.0851 13.5 17.25 13.5C18.4149 13.5 18.9973 13.5 19.4567 13.6903C20.0693 13.944 20.556 14.4307 20.8097 15.0433C21 15.5027 21 16.0851 21 17.25C21 18.4149 21 18.9973 20.8097 19.4567C20.556 20.0693 20.0693 20.556 19.4567 20.8097C18.9973 21 18.4149 21 17.25 21C16.0851 21 15.5027 21 15.0433 20.8097C14.4307 20.556 13.944 20.0693 13.6903 19.4567Z"/><path d="M13.6903 8.95671C13.5 8.49728 13.5 7.91485 13.5 6.75C13.5 5.58515 13.5 5.00272 13.6903 4.54329C13.944 3.93072 14.4307 3.44404 15.0433 3.1903C15.5027 3 16.0851 3 17.25 3C18.4149 3 18.9973 3 19.4567 3.1903C20.0693 3.44404 20.556 3.93072 20.8097 4.54329C21 5.00272 21 5.58515 21 6.75C21 7.91485 21 8.49728 20.8097 8.95671C20.556 9.56928 20.0693 10.056 19.4567 10.3097C18.9973 10.5 18.4149 10.5 17.25 10.5C16.0851 10.5 15.5027 10.5 15.0433 10.3097C14.4307 10.056 13.944 9.56928 13.6903 8.95671Z"/><path d="M3.1903 19.4567C3 18.9973 3 18.4149 3 17.25C3 16.0851 3 15.5027 3.1903 15.0433C3.44404 14.4307 3.93072 13.944 4.54329 13.6903C5.00272 13.5 5.58515 13.5 6.75 13.5C7.91485 13.5 8.49728 13.5 8.95671 13.6903C9.56928 13.944 10.056 14.4307 10.3097 15.0433C10.5 15.5027 10.5 16.0851 10.5 17.25C10.5 18.4149 10.5 18.9973 10.3097 19.4567C10.056 20.0693 9.56928 20.556 8.95671 20.8097C8.49728 21 7.91485 21 6.75 21C5.58515 21 5.00272 21 4.54329 20.8097C3.93072 20.556 3.44404 20.0693 3.1903 19.4567Z"/><path d="M3.1903 8.95671C3 8.49728 3 7.91485 3 6.75C3 5.58515 3 5.00272 3.1903 4.54329C3.44404 3.93072 3.93072 3.44404 4.54329 3.1903C5.00272 3 5.58515 3 6.75 3C7.91485 3 8.49728 3 8.95671 3.1903C9.56928 3.44404 10.056 3.93072 10.3097 4.54329C10.5 5.00272 10.5 5.58515 10.5 6.75C10.5 7.91485 10.5 8.49728 10.3097 8.95671C10.056 9.56928 9.56928 10.056 8.95671 10.3097C8.49728 10.5 7.91485 10.5 6.75 10.5C5.58515 10.5 5.00272 10.5 4.54329 10.3097C3.93072 10.056 3.44404 9.56928 3.1903 8.95671Z"/>',
  acervo: '<path d="M3.3902 21H14.7548C16.8059 21 17.8314 21 18.6101 20.449C19.3889 19.898 19.7302 18.931 20.4128 16.9969L21.8783 12.8448L21.8934 12.8015C21.9615 12.6013 21.9974 12.3916 21.9998 12.1802L21.9999 12.1344C21.9999 12.0096 21.9999 11.9472 21.9972 11.8945C21.9432 10.8729 21.127 10.0567 20.1054 10.0028C20.0527 10 19.9903 10 19.8655 10H11.7893C9.49251 10 8.3441 10 7.52307 10.6554C6.70204 11.3107 6.44753 12.4306 5.93851 14.6703L4.74588 19.9179C4.60203 20.5508 4.03931 21 3.3902 21ZM3.3902 21C2.62238 21 1.99994 20.3776 1.99994 19.6097V7C1.99994 5.11438 1.99994 4.17157 2.58573 3.58579C3.17151 3 4.11432 3 5.99994 3H6.51897C6.97961 3 7.20993 3 7.4115 3.09441C7.61307 3.18882 7.76052 3.36576 8.05541 3.71963L9.35603 5.28037C9.65092 5.63424 9.79837 5.81118 9.99994 5.90559C10.2015 6 10.4318 6 10.8925 6H11.1962"/><path d="M10.4999 10L11.7199 4.30666C11.8833 3.5445 12.5568 3 13.3363 3C13.4451 3 13.5537 3.01075 13.6604 3.0321L19.7211 4.24423C20.4647 4.39295 20.9999 5.04585 20.9999 5.80416C20.9999 5.93423 20.984 6.06381 20.9524 6.18999L19.9999 10"/>',
  metricas: '<path d="M12 21C7.75736 21 5.63604 21 4.31802 19.682C3 18.364 3 16.2426 3 12C3 7.75736 3 5.63604 4.31802 4.31802C5.63604 3 7.75736 3 12 3C16.2426 3 18.364 3 19.682 4.31802C21 5.63604 21 7.75736 21 12C21 16.2426 21 18.364 19.682 19.682C18.364 21 16.2426 21 12 21Z"/><path d="M8 17V10M12 17L12 7M16 17V13"/>',
  seta: '<path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18"/>',
  fechar: '<path d="M18.9991 19L5 5.00098"/><path d="M19 5L5.00092 18.999"/>',
  vert: '<path d="M11.9967 12.5V12M11.9967 6.5V6M11.9967 18.5V18M12.9967 12.5C12.9967 11.9477 12.549 11.5 11.9967 11.5C11.4444 11.5 10.9967 11.9477 10.9967 12.5C10.9967 13.0523 11.4444 13.5 11.9967 13.5C12.549 13.5 12.9967 13.0523 12.9967 12.5ZM12.9967 6.5C12.9967 5.94772 12.549 5.5 11.9967 5.5C11.4444 5.5 10.9967 5.94772 10.9967 6.5C10.9967 7.05228 11.4444 7.5 11.9967 7.5C12.549 7.5 12.9967 7.05228 12.9967 6.5ZM12.9967 18.5C12.9967 17.9477 12.549 17.5 11.9967 17.5C11.4444 17.5 10.9967 17.9477 10.9967 18.5C10.9967 19.0523 11.4444 19.5 11.9967 19.5C12.549 19.5 12.9967 19.0523 12.9967 18.5Z"/>',
  check: '<path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z"/><path d="M8 12.5L10.5 15L16 9"/>',
  circulo: '<circle cx="12" cy="12" r="10"/>',
  posts: '<path d="M3 16L7.46967 11.5303C7.80923 11.1908 8.26978 11 8.75 11C9.23022 11 9.69077 11.1908 10.0303 11.5303L14 15.5M15.5 17L14 15.5M21 16L18.5303 13.5303C18.1908 13.1908 17.7302 13 17.25 13C16.7698 13 16.3092 13.1908 15.9697 13.5303L14 15.5"/><path d="M15.5 8C15.7761 8 16 7.77614 16 7.5C16 7.22386 15.7761 7 15.5 7M15.5 8C15.2239 8 15 7.77614 15 7.5C15 7.22386 15.2239 7 15.5 7M15.5 8V7"/><path d="M3.69797 19.7472C2.5 18.3446 2.5 16.2297 2.5 12C2.5 7.77027 2.5 5.6554 3.69797 4.25276C3.86808 4.05358 4.05358 3.86808 4.25276 3.69797C5.6554 2.5 7.77027 2.5 12 2.5C16.2297 2.5 18.3446 2.5 19.7472 3.69797C19.9464 3.86808 20.1319 4.05358 20.302 4.25276C21.5 5.6554 21.5 7.77027 21.5 12C21.5 16.2297 21.5 18.3446 20.302 19.7472C20.1319 19.9464 19.9464 20.1319 19.7472 20.302C18.3446 21.5 16.2297 21.5 12 21.5C7.77027 21.5 5.6554 21.5 4.25276 20.302C4.05358 20.1319 3.86808 19.9464 3.69797 19.7472Z"/>',
  link: '<path d="M10 13.229C10.1416 13.4609 10.3097 13.6804 10.5042 13.8828C11.7117 15.1395 13.5522 15.336 14.9576 14.4722C15.218 14.3121 15.4634 14.1157 15.6872 13.8828L18.9266 10.5114C20.3578 9.02184 20.3578 6.60676 18.9266 5.11718C17.4953 3.6276 15.1748 3.62761 13.7435 5.11718L13.03 5.85978"/><path d="M10.9703 18.14L10.2565 18.8828C8.82526 20.3724 6.50471 20.3724 5.07345 18.8828C3.64218 17.3932 3.64218 14.9782 5.07345 13.4886L8.31287 10.1172C9.74413 8.62761 12.0647 8.6276 13.4959 10.1172C13.6904 10.3195 13.8584 10.539 14 10.7708"/>',
  pedido: '<path d="M12 21.5C17.2467 21.5 21.5 17.2467 21.5 12C21.5 6.75329 17.2467 2.5 12 2.5C6.75329 2.5 2.5 6.75329 2.5 12C2.5 13.3377 2.66372 14.5604 3.1189 15.6954C3.81756 17.4374 3.68195 18.9241 2.5 20.5C3.86146 21.1644 5.86811 21.1419 7 20.0725C8.45323 20.9748 10.1636 21.5 12 21.5Z"/><path d="M12.2 12.0002H12M7.69961 11.9999H7.49961M16.6996 11.9999H16.4996M12.4 12.0002C12.4 12.2212 12.2209 12.4002 12 12.4002C11.7791 12.4002 11.6 12.2212 11.6 12.0002C11.6 11.7793 11.7791 11.6002 12 11.6002C12.2209 11.6002 12.4 11.7793 12.4 12.0002ZM7.89961 11.9999C7.89961 12.2208 7.72052 12.3999 7.49961 12.3999C7.2787 12.3999 7.09961 12.2208 7.09961 11.9999C7.09961 11.7789 7.2787 11.5999 7.49961 11.5999C7.72052 11.5999 7.89961 11.7789 7.89961 11.9999ZM16.8996 11.9999C16.8996 12.2208 16.7205 12.3999 16.4996 12.3999C16.2787 12.3999 16.0996 12.2208 16.0996 11.9999C16.0996 11.7789 16.2787 11.5999 16.4996 11.5999C16.7205 11.5999 16.8996 11.7789 16.8996 11.9999Z"/>',
  alerta: '<path d="M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z"/><path d="M12 9V13"/><path d="M12.125 16.75H12M12.25 16.75C12.25 16.8881 12.1381 17 12 17C11.8619 17 11.75 16.8881 11.75 16.75C11.75 16.6119 11.8619 16.5 12 16.5C12.1381 16.5 12.25 16.6119 12.25 16.75Z"/>',
  tiktok: '<path d="M15.5 16C15.5 19.3137 12.8137 22 9.5 22C6.18629 22 3.5 19.3137 3.5 16C3.5 13.1988 5.41964 10.8459 8.01518 10.1851C8.32349 10.1067 8.47765 10.0674 8.70429 10.1147C8.96391 10.1689 9.28169 10.4159 9.39825 10.6541C9.5 10.8621 9.5 11.0747 9.5 11.5C9.5 11.9141 9.5 12.1212 9.46444 12.251C9.39434 12.5068 9.38565 12.5214 9.19494 12.7057C9.0982 12.7992 8.75264 12.9884 8.06154 13.3667C7.13101 13.8761 6.5 14.8644 6.5 16C6.5 17.6569 7.84315 19 9.5 19C11.1569 19 12.5 17.6569 12.5 16V3.5C12.5 3.03406 12.5 2.80109 12.5761 2.61732C12.6776 2.37229 12.8723 2.17761 13.1173 2.07612C13.3011 2 13.5341 2 14 2C14.4586 2 14.6879 2 14.8402 2.05007C15.0921 2.13294 15.1895 2.20479 15.3431 2.42104C15.4358 2.55169 15.5312 2.86045 15.722 3.47798C16.208 5.05079 17.4492 6.29199 19.022 6.77796C19.6395 6.96876 19.9483 7.06416 20.079 7.15694C20.2952 7.31049 20.3671 7.4079 20.4499 7.65983C20.5 7.81205 20.5 8.04137 20.5 8.5C20.5 8.93968 20.5 9.15952 20.4051 9.36157C20.2923 9.6016 20.007 9.83809 19.7502 9.90446C19.5341 9.96032 19.3589 9.92728 19.0085 9.86122C17.6981 9.61412 16.5006 9.04749 15.5 8.24537V16Z"/>',
  instagram: '<path d="M3 12C3 7.75736 3 5.63604 4.31802 4.31802C5.63604 3 7.75736 3 12 3C16.2426 3 18.364 3 19.682 4.31802C21 5.63604 21 7.75736 21 12C21 16.2426 21 18.364 19.682 19.682C18.364 21 16.2426 21 12 21C7.75736 21 5.63604 21 4.31802 19.682C3 18.364 3 16.2426 3 12Z"/><path d="M16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12Z"/><path d="M17.3748 6.75024H17.2498M17.4998 6.75024C17.4998 6.88832 17.3878 7.00024 17.2498 7.00024C17.1117 7.00024 16.9998 6.88832 16.9998 6.75024C16.9998 6.61217 17.1117 6.50024 17.2498 6.50024C17.3878 6.50024 17.4998 6.61217 17.4998 6.75024Z"/>',
  convidar: '<path d="M3 20.5002C3.28417 16.8058 6.3 13.7193 10.0008 13.5379C10.3134 13.5226 10.6446 13.5097 11 13.5L11.995 13.5663C12.6939 13.6129 13.3665 13.7543 14 13.9777"/><path d="M18 15.5V21.5M21 18.5L15 18.5"/><circle cx="11" cy="6.5" r="4"/>',
  views: '<path d="M21 21H10C6.70017 21 5.05025 21 4.02513 19.9749C3 18.9497 3 17.2998 3 14V3"/><path d="M5 20C5.43938 16.8438 7.67642 8.7643 10.4282 8.7643C12.3301 8.7643 12.8226 12.6353 14.6864 12.6353C17.8931 12.6353 17.4282 4 21 4"/>',
  passos: '<path d="M14.4961 2.00027H9.49609C8.66767 2.00027 7.99609 2.67185 7.99609 3.50027C7.99609 4.3287 8.66767 5.00027 9.49609 5.00027H14.4961C15.3245 5.00027 15.9961 4.3287 15.9961 3.50027C15.9961 2.67185 15.3245 2.00027 14.4961 2.00027Z"/><path d="M7.99609 15.0003H11.4247M7.99609 11.0003H15.9961"/><path d="M15.9961 3.50027C17.5496 3.54709 18.4761 3.72035 19.1174 4.36164C19.9961 5.24032 19.9961 6.65451 19.9961 9.4829L19.9961 15.9997C19.9961 18.8282 19.9961 20.2424 19.1174 21.1211C18.2387 21.9997 16.8245 21.9997 13.9961 21.9997L9.99609 21.9997C7.16767 21.9997 5.75346 21.9997 4.87478 21.1211C3.9961 20.2424 3.9961 18.8282 3.99609 15.9998L3.99611 9.48296C3.9961 6.65453 3.9961 5.24031 4.87478 4.36163C5.51606 3.72034 6.44261 3.54708 7.99599 3.50027"/>',
  enviar: '<path d="M21.0477 3.05293C18.8697 0.707363 2.48648 6.4532 2.50001 8.551C2.51535 10.9299 8.89809 11.6617 10.6672 12.1581C11.7311 12.4565 12.016 12.7625 12.2613 13.8781C13.3723 18.9305 13.9301 21.4435 15.2014 21.4996C17.2278 21.5892 23.1733 5.342 21.0477 3.05293Z"/><path d="M11.4999 12.5L14.9999 9"/>',
  magia: '<path d="M9.85267 4.8654L8.7579 8.69741C8.47317 9.69406 7.69412 10.4731 6.69747 10.7579L2.86538 11.8528C2.35315 11.9991 2 12.4673 2 13C2 13.5327 2.35315 14.0009 2.86538 14.1472L6.69747 15.2421C7.69412 15.5269 8.47317 16.3059 8.7579 17.3026L9.85267 21.1346C9.99902 21.6468 10.4672 22 10.9999 22C11.5327 22 12.0008 21.6469 12.1472 21.1347L13.2422 17.3025C13.527 16.3059 14.306 15.5269 15.3026 15.2421L19.1346 14.1473C19.6468 14.0009 20 13.5327 20 13C20 12.4673 19.6468 11.9991 19.1346 11.8527L15.3026 10.7579C14.306 10.4731 13.527 9.69411 13.2422 8.69753L12.1472 4.86535C12.0008 4.35313 11.5327 4 10.9999 4C10.4672 4 9.99902 4.35316 9.85267 4.8654Z"/><path d="M19.5 2.9375V4.5M19.5 4.5V6.0625M19.5 4.5H18.25M19.5 4.5H20.75M22 4.5L20.9156 4.13852C20.4179 3.97263 20.0274 3.58211 19.8615 3.08443L19.5 2L19.1385 3.08443C18.9726 3.58211 18.5821 3.97263 18.0844 4.13852L17 4.5L18.0844 4.86148C18.5821 5.02737 18.9726 5.41789 19.1385 5.91557L19.5 7L19.8615 5.91557C20.0274 5.41789 20.4179 5.02737 20.9156 4.86148L22 4.5Z"/>',
  abrir: '<path d="M8.25 8.25L12 4.5L15.75 8.25"/><path d="M8.25 15.75L12 19.5L15.75 15.75"/>',
  baixo: '<path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9"/>',
  lateral: '<path d="M2 12C2 8.31087 2 6.4663 2.81382 5.15877C3.1149 4.67502 3.48891 4.25427 3.91891 3.91554C5.08116 3 6.72077 3 10 3H14C17.2792 3 18.9188 3 20.0811 3.91554C20.5111 4.25427 20.8851 4.67502 21.1862 5.15877C22 6.4663 22 8.31087 22 12C22 15.6891 22 17.5337 21.1862 18.8412C20.8851 19.325 20.5111 19.7457 20.0811 20.0845C18.9188 21 17.2792 21 14 21H10C6.72077 21 5.08116 21 3.91891 20.0845C3.48891 19.7457 3.1149 19.325 2.81382 18.8412C2 17.5337 2 15.6891 2 12Z"/><path d="M9.5 3L9.5 21"/><path d="M5 7H6M5 10H6"/>',
  sino: '<path d="M15.5 18C15.5 19.933 13.933 21.5 12 21.5C10.067 21.5 8.5 19.933 8.5 18"/><path d="M19.2311 18H4.76887C3.79195 18 3 17.208 3 16.2311C3 15.762 3.18636 15.3121 3.51809 14.9803L4.12132 14.3771C4.68393 13.8145 5 13.0514 5 12.2558V9.5C5 5.63401 8.13401 2.5 12 2.5C15.866 2.5 19 5.634 19 9.5V12.2558C19 13.0514 19.3161 13.8145 19.8787 14.3771L20.4819 14.9803C20.8136 15.3121 21 15.762 21 16.2311C21 17.208 20.208 18 19.2311 18Z"/>',
  busca: '<path d="M17 17L21 21"/><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z"/>',
};
const icl = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${L[n]}</svg>`;
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

// Gráfico vazio: só a grade e as datas reais (sem conta conectada não há números).
function graficoVazio(rotulos, W = 900) {
  const H = 200, x0 = 40, x1 = W - 12, y0 = 14, y1 = 190, n = rotulos.length;
  const ys = [0, 1, 2, 3].map((k) => y1 - k * (y1 - y0) / 3);
  const grade = ys.map((y, k) => `<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" class="${k ? 'g-trac' : 'g-base'}"/><text x="${x0 - 12}" y="${y + 4}" text-anchor="end" class="g-txt">${k ? '—' : '0'}</text>`).join('');
  const xs = rotulos.map((t, i) => `<text x="${x0 + (i + 0.5) * (x1 - x0) / n}" y="${H - 6}" text-anchor="middle" class="g-txt">${t}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="graf">${grade}${xs}</svg>`;
}

// [cor, nome, cor dos olhos (escuros nas cores claras)]
const CORES = [['#0533d6', 'Azul'], ['#f4f4f5', 'Branco', '#1d1b2e'], ['#8b5a3c', 'Marrom'], ['#e5343d', 'Vermelho'], ['#f97316', 'Laranja'],
  ['#f5a524', 'Amarelo', '#1d1b2e'], ['#22a559', 'Verde'], ['#14b8a6', 'Verde-água', '#1d1b2e'], ['#3b82f6', 'Azul-claro'], ['#8b5cf6', 'Roxo'], ['#ec4899', 'Rosa'], ['#6b7280', 'Cinza', '#1d1b2e']];
// O agente branco ganha um contorno cinza fino (sem desfoque), senão some no fundo claro.
const contornoDe = (cor) => (cor === '#f4f4f5' ? 'drop-shadow(1px 0 0 rgba(100,106,120,.4)) drop-shadow(-1px 0 0 rgba(100,106,120,.4)) drop-shadow(0 1px 0 rgba(100,106,120,.4)) drop-shadow(0 -1px 0 rgba(100,106,120,.4))' : 'none');
// Na grade de formas o branco ganha sombra suave no lugar do contorno.
const sombraDe = (cor) => (cor === '#f4f4f5' ? 'drop-shadow(0 3px 5px rgba(16,24,40,.22))' : 'none');
const olhoDe = (cor) => (CORES.find((c) => c[0] === cor) || [])[2] || '#fff';
// A fala da pessoa no chat, na cor do agente: um pouco mais escura, até o texto claro ficar legível (4,5:1).
// Nas cores claras, a própria cor com texto escuro.
const FALA_CLARA = '#f5f5f5', FALA_ESCURA = '#1d1b2e';
const canais = (cor) => [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
function contraste(a, b) {
  const luz = (c) => canais(c).map((v) => v / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x + .05) / (y + .05);
}
function falaDe(cor) {
  if (olhoDe(cor) !== '#fff' && contraste(cor, FALA_ESCURA) >= 4.5) return { fundo: cor, texto: FALA_ESCURA };
  for (let k = .86; ; k -= .02) {
    const fundo = '#' + canais(cor).map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join('');
    if (contraste(fundo, FALA_CLARA) >= 4.5) return { fundo, texto: FALA_CLARA };
  }
}
// Um agente salvo, limpo; o que faltar vira o padrão: o gato azul chamado Perseu.
function agenteDe(a = {}, id = 'principal') {
  return {
    id: typeof a.id === 'string' && /^[\w-]{1,40}$/.test(a.id) ? a.id : id,
    nome: typeof a.nome === 'string' && a.nome.trim() ? a.nome.trim().slice(0, 24) : 'Perseu',
    forma: FORMAS[a.forma] ? a.forma : 'gato',
    cor: CORES.some((c) => c[0] === a.cor) ? a.cor : '#0533d6',
  };
}
// Agentes que a pessoa criou (dados.agentes; contas antigas têm só dados.agente). Conta nova não tem nenhum.
// Antes toda conta ganhava um "Perseu" automático, que ficou salvo em algumas: sem nenhuma mudança, ele não conta.
const automatico = (a) => a.id === 'principal' && a.nome === 'Perseu' && a.forma === 'gato' && a.cor === '#0533d6';
function agentesDe(dados) {
  const { agentes, agente } = dados || {};
  const lista = Array.isArray(agentes) ? agentes : agente ? [{ ...agente, id: 'principal' }] : [];
  return lista.filter((a) => a && typeof a === 'object').map((a, i) => agenteDe(a, 'a' + i)).filter((a) => !automatico(a));
}
// O agente com as cores dele, para as listas e a conversa.
// cls: 'ag-av' ou 'pl-av'; m-av deixa o personagem solto, sem círculo atrás, como o Perseu.
const avatarDe = (a, cls = 'ag-av') => `<span class="${cls} m-av" style="--cor:${a.cor};--olho:${olhoDe(a.cor)};--contorno:${contornoDe(a.cor)}">${bicho(a.forma)}</span>`;

// Ícones do menu interno dos Agentes (traço, 24x24).
const IA = {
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
// Trilha do topo da moldura, como na referência: casinha › projeto › página atual (em destaque)
function migalhas(base, ws, atual) {
  const chev = '<svg class="mg-sep" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg>';
  const casa = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.75 10.3 12 3.75l8.25 6.55v8.45a1.75 1.75 0 0 1-1.75 1.75h-13a1.75 1.75 0 0 1-1.75-1.75Z"/><path d="M9.75 20.5v-3.75a2.25 2.25 0 0 1 4.5 0v3.75"/></svg>';
  return `<nav class="mg" aria-label="Você está em"><a class="mg-casa" href="${base}" target="_top" aria-label="Novo chat" title="Novo chat">${casa}</a>${chev}<a class="mg-item" href="${base}" target="_top">${ws}</a>${chev}<span class="mg-atual" aria-current="page">${atual}</span></nav>`;
}

function paginaAgentes({ ws, redesConectadas, dados, previa, inicio, email }) {
  // O agente escolhido fica salvo na conta (dados.agenteAtivo); sem escolha, é o primeiro.
  const agentes = agentesDe(dados), ativo = Math.max(0, agentes.findIndex((a) => a.id === (dados || {}).agenteAtivo)), ag = agentes[ativo] || agenteDe();
  const nome = esc(ag.nome);
  const N = `<span data-nome>${nome}</span>`;
  const kpi = (i, t, sub, txt) => `<div class="agv-kpi"><span class="agv-kpi-rot">${icl(i)}${t}<small>${sub}</small></span><b>0</b><p>${txt}</p></div>`;
  const vazio = (i, t, txt) => `<div class="agv-vazio">${icl(i)}<b>${t}</b><p>${txt}</p></div>`;
  const ABAS = [['geral', 'Visão geral'], ['posts', 'Posts'], ['agenda', 'Agenda'], ['comentarios', 'Comentários']];
  const paineis = `
        <div class="agv">
          <div class="agv-topo"><a class="agv-conversar" id="bt-conversar" href="${inicio}/chat">Conversar</a><span class="agv-estado"><i></i>${redesConectadas ? 'Pronto' : 'Aguardando uma rede'}</span></div>
          <div class="agv-abas" role="tablist">${ABAS.map(([id, t], i) => `<button type="button" role="tab" data-aba="${id}" class="${i ? '' : 'on'}" aria-selected="${!i}">${t}</button>`).join('')}</div>
          <div class="agv-aba on" data-aba="geral" role="tabpanel">
            <div class="agv-kpis">${kpi('views', 'Views', 'últimos 7 dias', 'Conecte uma conta para ver as views.')}${kpi('posts', 'Publicados', 'últimos 7 dias', 'Nenhum post publicado ainda.')}${kpi('magia', 'Trends', 'mapeadas', 'Nenhuma trend mapeada ainda.')}</div>
            <div class="agv-sec"><div class="agv-sec-topo"><b>Próximos na fila</b><span class="agv-num">0</span></div>
              <div class="agv-fila">${'<i class="agv-slot"></i>'.repeat(5)}<p><span>Nada na fila ainda. Os posts que ${N} preparar aparecem aqui.</span></p></div></div>
            <div class="agv-sec"><div class="agv-sec-topo"><b>Últimos publicados</b><span class="agv-num">0</span></div>
              <div class="agv-fila">${'<i class="agv-slot"></i>'.repeat(5)}<p><span>Nenhum post publicado ainda.</span></p></div></div>
          </div>
          <div class="agv-aba" data-aba="posts" role="tabpanel">${vazio('posts', 'Nenhum post ainda', `Os posts que ${N} criar e publicar ficam aqui, com o status de cada um.`)}</div>
          <div class="agv-aba" data-aba="agenda" role="tabpanel">
            <div class="agv-dia"><div class="agv-dia-topo"><div><b>Posts do dia</b><small>Os horários em que ${N} publica todo dia.</small></div></div>
              <div class="agv-dia-corpo"><p>Nenhum horário definido ainda.</p><span class="agv-add" aria-disabled="true">${icl('mais')}Adicionar horário<em>Em breve</em></span></div></div>
          </div>
          <div class="agv-aba" data-aba="comentarios" role="tabpanel">${vazio('conversas', 'Nenhum comentário ainda', `Quando você conectar uma rede, ${N} responde os comentários e eles aparecem aqui.`)}</div>
        </div>`;
  // Sem nenhum agente, a tela é só o + que cria o primeiro; depois, a página abre no agente escolhido.
  // Os outros ficam em "Meus agentes", na barra do topo. O + mora na silhueta de um agente ainda sem cor.
  const telas = `
      <section class="am-tela am-inicio${agentes.length ? '' : ' on'}" data-tela="inicio">
        <button class="am-criar" type="button" data-criar aria-label="Criar um agente"><svg viewBox="14 12 72 72" aria-hidden="true">${FORMAS.gato[1]}<path class="am-mais" d="M50 43v22M39 54h22"/></svg></button>
        <h2>Crie o seu agente</h2>
        <p>Escolha o personagem, a cor e o nome.</p>
        <button class="am-criar-bt" type="button" data-criar>Criar agente</button>
      </section>
      <section class="am-tela palco${agentes.length ? ' on' : ''}" data-tela="agente">
        <div class="palco-ag"><div class="palco-av" data-av="grande">${bicho(ag.forma, 'gato')}</div>
        <div class="palco-rotulo"><div class="palco-nome" data-nome>${nome}</div>
          <button class="editar" type="button" id="bt-editar" title="Personalizar o agente" aria-label="Personalizar o agente">${ia('editar')}</button></div></div>${paineis}
      </section>`;
  const opcoes = (sel) => Object.entries(FORMAS).map(([id, [rotulo]]) =>
    `<button type="button" class="op${id === sel ? ' on' : ''}" data-forma="${id}" aria-label="${rotulo}" aria-pressed="${id === sel}">${bicho(id)}</button>`).join('');
  const cores = (sel) => CORES.map(([c, rotulo, o]) =>
    `<button type="button" class="cor${c === sel ? ' on' : ''}" data-cor="${c}" data-olho="${o || '#fff'}" data-contorno="${contornoDe(c)}" data-sombra="${sombraDe(c)}" style="background:${c}" aria-label="${rotulo}" aria-pressed="${c === sel}"></button>`).join('');
  const vars = `--cor:${ag.cor};--olho:${olhoDe(ag.cor)};--contorno:${contornoDe(ag.cor)}`;
  const html = `
    <header class="mg-barra">${botaoAbrir}${migalhas(inicio, ws, 'Agentes')}<details class="am-meus" id="am-meus" hidden><summary aria-label="Meus agentes"><span class="am-pilha" id="am-pilha"></span><span class="am-meus-txt">Meus agentes</span></summary><div class="am-lista" id="am-lista"></div></details><button class="am-novo" id="am-novo" type="button" data-criar aria-label="Novo agente" hidden>${icl('mais')}<span>Novo agente</span></button></header>
    <div class="am" style="${vars}">
      <div class="am-conteudo">
        <h1 class="so-leitor">Agentes</h1>${telas}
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
      </dialog>${dialogo({ lixo: ia('lixo'), email, base: inicio })}
      <script type="application/json" id="agentes-dados">${JSON.stringify(agentes).replace(/</g, '\\u003c')}</script>
    </div>
    <script>
    (function(){
      var $=function(s){return document.querySelector(s)},$$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
      function mostra(id){$$('.am-tela').forEach(function(t){t.classList.toggle('on',t.dataset.tela===id)});}
      function aba(id){$$('.agv-abas button').forEach(function(b){var on=b.dataset.aba===id;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
        $$('.agv-aba').forEach(function(p){p.classList.toggle('on',p.dataset.aba===id)});}
      $$('.agv-abas button').forEach(function(b){b.addEventListener('click',function(){aba(b.dataset.aba)})});
      // Olhos seguem o mouse, com suavização feita aqui (transição CSS reiniciava a cada evento e travava).
      // Com a janela aberta só o agente dela se mexe: mexer no de trás obriga o blur do fundo a redesenhar.
      var pedido=0,mx=innerWidth/2,my=innerHeight/2;
      // Pisca de 5 a 8 segundos (nunca durante uma expressão), num intervalo sorteado a cada vez.
      (function pisca(){setTimeout(function(){if(!document.hidden){var dlgAberta=document.querySelector('dialog[open]');
        (dlgAberta||document).querySelectorAll('.gato .rosto:not(.expr)').forEach(function(o){o.classList.add('pisca');setTimeout(function(){o.classList.remove('pisca')},560);});}pisca();},5000+Math.random()*3000);})();
      // Expressões de vez em quando (só no agente grande): feliz ^ ^, apertado > <, fechado — —, sono, bravo,
      // óculos, entediado, surpreso, apaixonado e tonto (X X). Desenhadas a partir da posição e tamanho dos olhos de cada formato. Nunca boca.
      var NS='http://www.w3.org/2000/svg',EXPR=['feliz','aperta','fechado','sono','bravo','oculos','tedio','surpreso','apaixonado','tonto'],ultima='';
      function el(nome,at){var e=document.createElementNS(NS,nome);for(var k in at)e.setAttribute(k,at[k]);return e;}
      function desenhaCara(o,tipo){
        var c=o.querySelector('.cara'),rs=o.querySelectorAll('.branco');if(!c||rs.length<2)return;c.replaceChildren();
        var r=+rs[0].getAttribute('r'),w=r*.8,h=r*2,s=r,sw=(w*.7).toFixed(2),
          pt=[].map.call(rs,function(b){return [+b.getAttribute('cx'),+b.getAttribute('cy')];}),gap=pt[1][0]-pt[0][0];
        function linha(d){c.appendChild(el('path',{d:d,'stroke-width':sw}));}
        pt.forEach(function(p,i){var x=p[0],y=p[1],m=i?-1:1;
          if(tipo==='feliz')linha('M'+(x-s*.42)+' '+(y+s*.2)+'Q'+x+' '+(y-s*.7)+' '+(x+s*.42)+' '+(y+s*.2));
          if(tipo==='aperta')linha('M'+(x-m*s*.45)+' '+(y-s*.5)+'L'+(x+m*s*.4)+' '+y+'L'+(x-m*s*.45)+' '+(y+s*.5));
          if(tipo==='fechado')linha('M'+(x-s*.4)+' '+y+'H'+(x+s*.4));
          if(tipo==='sono')linha('M'+(x-s*.42)+' '+(y-s*.05)+'Q'+x+' '+(y+s*.6)+' '+(x+s*.42)+' '+(y-s*.05));
          if(tipo==='bravo')c.appendChild(el('path',{'class':'corte','clip-path':o.querySelector('[clip-path]').getAttribute('clip-path'),d:'M'+(x-m*r*1.2)+' '+(y-r*1.3)+'H'+(x+m*r*1.2)+'V'+(y+r*.1)+'L'+(x-m*r*1.2)+' '+(y-r*.75)+'Z'}));
          if(tipo==='tedio')c.appendChild(el('path',{'class':'cheio',d:'M'+(x-w/2)+' '+(y+h*.02)+'H'+(x+w/2)+'V'+(y+h/2-w/2)+'A'+(w/2)+' '+(w/2)+' 0 0 1 '+(x-w/2)+' '+(y+h/2-w/2)+'Z'}));
          if(tipo==='surpreso')c.appendChild(el('circle',{'class':'cheio',cx:x,cy:y,r:w*.8}));
          if(tipo==='apaixonado'){var k=w*.95;c.appendChild(el('path',{'class':'cheio',d:'M'+x+' '+(y+k*.95)+'C'+(x-k*1.7)+' '+(y-k*.1)+' '+(x-k*.75)+' '+(y-k*1.35)+' '+x+' '+(y-k*.45)+'C'+(x+k*.75)+' '+(y-k*1.35)+' '+(x+k*1.7)+' '+(y-k*.1)+' '+x+' '+(y+k*.95)+'Z'}));}
          if(tipo==='tonto')linha('M'+(x-s*.38)+' '+(y-s*.38)+'L'+(x+s*.38)+' '+(y+s*.38)+'M'+(x+s*.38)+' '+(y-s*.38)+'L'+(x-s*.38)+' '+(y+s*.38));
          // óculos escuros: lente de topo reto e fundo arredondado, com reflexo
          if(tipo==='oculos'){var a=gap*.47,t=y-gap*.32,b=y+gap*.5,lw=(gap*.07).toFixed(2);
            c.appendChild(el('path',{'class':'lente',style:'fill:#15132a','stroke-width':lw,d:'M'+(x-a)+' '+t+'H'+(x+a)+'C'+(x+a)+' '+b+' '+(x-a)+' '+b+' '+(x-a)+' '+t+'Z'}));
            c.appendChild(el('path',{'class':'brilho','stroke-width':lw,d:'M'+(x-a*.5)+' '+(t+gap*.12)+'L'+(x-a*.15)+' '+(t+gap*.12)}));}});
        if(tipo==='oculos'){var a2=gap*.47,t2=pt[0][1]-gap*.32;linha('M'+(pt[0][0]+a2)+' '+(t2+gap*.04)+'Q'+((pt[0][0]+pt[1][0])/2)+' '+(t2-gap*.06)+' '+(pt[1][0]-a2)+' '+(t2+gap*.04)+'M'+(pt[0][0]-a2)+' '+t2+'L'+(pt[0][0]-a2-gap*.1)+' '+(t2-gap*.03)+'M'+(pt[1][0]+a2)+' '+t2+'L'+(pt[1][0]+a2+gap*.1)+' '+(t2-gap*.03));c.lastChild.setAttribute('stroke-width',(gap*.08).toFixed(2));}
        o.classList.toggle('so-cara',tipo!=='bravo');
      }
      var rostoAtual=null;
      function rosto(t){var o=document.querySelector('[data-av=grande] .rosto');if(!o)return;rostoAtual=t;
        if(t){desenhaCara(o,t);o.classList.remove('pisca');o.classList.add('expr');}else o.classList.remove('expr');}
      function sorteia(){var t;do{t=EXPR[Math.floor(Math.random()*EXPR.length)];}while(t===ultima);return ultima=t;}
      // A cada 10 s mostra uma expressão por 5 s e volta ao normal (pula se houver janela aberta).
      setInterval(function(){if(document.hidden||document.querySelector('dialog[open]'))return;
        var t=sorteia();rosto(t);setTimeout(function(){if(rostoAtual===t)rosto(null);},5000);},10000);
      // Jeito de sono: os olhos só reagem ~0,16 s depois do mouse, andam devagar e vão mais longe;
      // o corpo inteiro anda um pouco na direção do mouse (sem inclinar). O movimento vem de painel-olhar.js.
      ${rumoOlhar}${andaOlhar}
      function olha(){pedido=0;var dlgAberta=document.querySelector('dialog[open]'),mexe=false;
        (dlgAberta||document).querySelectorAll('.gato .olhos').forEach(function(o){var svg=o.ownerSVGElement;if(!svg.parentNode.offsetWidth)return;
          var k=(+svg.getAttribute('data-alcance')||1);
          if(andaOlhar(o,rumoOlhar(o,mx,my,1,k)))mexe=true;});
        if(mexe)pedido=requestAnimationFrame(olha);}
      addEventListener('pointermove',function(e){var x=e.clientX,y=e.clientY;
        setTimeout(function(){mx=x;my=y;if(!pedido)pedido=requestAnimationFrame(olha);},160);},{passive:true});

      // Agentes da conta: a lista em "Meus agentes" e o escolhido no palco.
      var dados=JSON.parse($('#agentes-dados').textContent),sel=${ativo},API=${JSON.stringify(previa ? '/api/onboarding-previa' : '/api/onboarding')},CHAT=${JSON.stringify(inicio + '/chat')};
      // Escolher um agente: abre o palco dele e grava a escolha na conta (sem esperar a resposta).
      function escolhe(i){sel=i;aplica();mostra('agente');surge();history.replaceState(null,'',location.pathname+'?a='+encodeURIComponent(dados[i].id));
        fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({agenteAtivo:{id:dados[i].id}})}).catch(function(){});}
      // Nome: até 10 letras ou números (com acento), sem espaço nem símbolo.
      var NOME_OK=/^[\\p{L}\\p{N}]{1,10}$/u;
      function limpaNome(el){var v=el.value.replace(/[^\\p{L}\\p{N}]/gu,'').slice(0,10);if(v!==el.value)el.value=v;}
      var dlg=$('#dlg-agente'),nomeIn=$('#nome-agente'),erro=$('#dlg-erro'),salvar=$('#dlg-salvar'),esc={};
      function em(r,s){return Array.prototype.slice.call(r.querySelectorAll(s))}
      function desenho(forma,gato){var s=dlg.querySelector('.op[data-forma="'+forma+'"] svg').cloneNode(true);s.classList.toggle('gato',!!gato);
        var cp=s.querySelector('clipPath'),id='rc'+Math.random().toString(36).slice(2);if(cp){cp.id=id;cp.nextSibling.setAttribute('clip-path','url(#'+id+')');}return s;}
      function marca(r,s,attr,val){em(r,s).forEach(function(b){var on=b.dataset[attr]===val;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});}
      function pinta(el,cor){var b=dlg.querySelector('.cor[data-cor="'+cor+'"]');el.style.setProperty('--cor',cor);el.style.setProperty('--olho',b?b.dataset.olho:'#fff');el.style.setProperty('--contorno',b?b.dataset.contorno:'none');el.style.setProperty('--sombra',b?b.dataset.sombra:'none');}
      var meus=$('#am-meus'),EDITAR='${ia('editar')}',LIXO='${ia('lixo')}';
      document.addEventListener('click',function(e){if(!meus.contains(e.target))meus.open=false;});
      document.addEventListener('keydown',function(e){if(e.key==='Escape'&&meus.open){meus.open=false;meus.firstChild.focus();}});
      function avatar(a){var av=document.createElement('span');av.className='am-av';av.appendChild(desenho(a.forma));pinta(av,a.cor);return av;}
      function acao(icone,rotulo,faz){var b=document.createElement('button');b.type='button';b.className='am-ag-op';b.innerHTML=icone;b.title=rotulo;b.setAttribute('aria-label',rotulo);b.onclick=function(){meus.open=false;faz();};return b;}
      function lista(){
        var box=$('#am-lista');box.replaceChildren();meus.hidden=$('#am-novo').hidden=!dados.length;
        $('#am-pilha').replaceChildren.apply($('#am-pilha'),dados.slice(0,3).map(avatar));
        dados.forEach(function(a,i){
          var linha=document.createElement('div'),b=document.createElement('button'),t=document.createElement('span');
          linha.className='am-ag-linha';b.type='button';b.className='am-ag';t.textContent=a.nome;b.append(avatar(a),t);
          b.onclick=function(){meus.open=false;escolhe(i);meus.firstChild.focus();};
          linha.append(b,acao(EDITAR,'Editar '+a.nome,function(){escolhe(i);$('#bt-editar').click();}),
            acao(LIXO,'Excluir '+a.nome,function(){excluiAgente(a,function(){saiu(a)});}));
          box.appendChild(linha);});
      }
      // Agente se desenhando: a linha percorre só a borda de fora (uma máscara apaga o que cai dentro do corpo,
      // então orelhas e peças sobrepostas não mostram linhas internas); a tinta sobe e os olhos entram por último.
      function surge(){var svg=$('[data-av=grande] svg');if(!svg)return;
        var NSv='http://www.w3.org/2000/svg',mk=function(n,a){var e=document.createElementNS(NSv,n);for(var k in a)e.setAttribute(k,a[k]);return e;};
        em(svg,'.risco,.risco-m').forEach(function(x){x.remove();});
        var tinta=svg.querySelector(':scope>.tinta');
        var id='rm'+Math.random().toString(36).slice(2),m=mk('mask',{id:id,'class':'risco-m',maskUnits:'userSpaceOnUse',x:0,y:0,width:100,height:100});
        m.appendChild(mk('rect',{width:100,height:100,fill:'#fff'}));
        var g=mk('g',{'class':'risco',mask:'url(#'+id+')'}),alca=mk('g',{'class':'risco'});
        em(tinta,'.corpo,.traco').forEach(function(c){var arred=c.classList.contains('arred'),traco=c.classList.contains('traco');
          var k=c.cloneNode();k.removeAttribute('class');k.setAttribute('pathLength','1');
          if(traco){k.style.strokeWidth=7;alca.appendChild(k);return;}
          k.style.strokeWidth=arred?8.6:2.6;g.appendChild(k);
          var p=c.cloneNode();p.removeAttribute('class');p.setAttribute('fill','#000');p.setAttribute('stroke',arred?'#000':'none');p.setAttribute('stroke-width',arred?6:0);p.setAttribute('stroke-linejoin','round');m.appendChild(p);});
        svg.insertBefore(alca,svg.firstChild);svg.insertBefore(g,svg.firstChild);svg.insertBefore(m,svg.firstChild);
        svg.classList.remove('surge');svg.getBoundingClientRect();svg.classList.add('surge');
        clearTimeout(surge.t);surge.t=setTimeout(function(){svg.classList.remove('surge');em(svg,'.risco,.risco-m').forEach(function(x){x.remove();});},1550);}
      function aplica(){
        var a=dados[sel];
        $$('[data-nome]').forEach(function(n){n.textContent=a.nome});
        $('#bt-conversar').href=CHAT+'?c=ag-'+encodeURIComponent(a.id);
        pinta($(".am"),a.cor);
        $$('[data-av=grande]').forEach(function(x){x.replaceChildren(desenho(a.forma,true))});
        lista();
      }
      if(dados.length)aplica();else lista();

      function saiu(a){var i=dados.indexOf(a);if(i<0)return;dados.splice(i,1);if(sel===i)sel=0;else if(sel>i)sel--;if(dados.length)aplica();else{lista();mostra('inicio');}}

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
        salvar.disabled=true;erro.textContent='';
        fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({agente:novo})})
          .then(function(r){if(!r.ok)throw 0;pronto();})
          .catch(function(){erro.textContent='Não deu para salvar agora. Tente de novo.';})
          .then(function(){salvar.disabled=false;});
      });

      // Criar agente: começa cinza, no formato do Perseu e sem nome.
      var nv=$('#dlg-novo'),nvNome=$('#novo-nome'),nvCriar=$('#novo-criar'),nvErro=$('#novo-erro'),nesc={};
      function nprev(){var p=nv.querySelector('[data-av=novo]');p.replaceChildren(desenho(nesc.forma,true));pinta(nv,nesc.cor);marca(nv,'.op','forma',nesc.forma);marca(nv,'.cor','cor',nesc.cor);}
      $$('[data-criar]').forEach(function(b){b.addEventListener('click',function(){nesc={forma:'gato',cor:'#6b7280'};nvNome.value='';nvErro.textContent='';nvCriar.disabled=true;nprev();nv.showModal();nvNome.focus();});});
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
        nvCriar.disabled=true;nvErro.textContent='';
        fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({novoAgente:novo})})
          .then(function(r){return r.json().then(function(j){if(!r.ok)throw r.status===409&&j.erro;return j;});})
          .then(function(j){location.href=CHAT+'?c=ag-'+j.id;}) // o chat abre com todos os agentes à esquerda e a conversa do novo ao lado
          .catch(function(e){nvErro.textContent=typeof e==='string'?e:'Não deu para criar agora. Tente de novo.';nvCriar.disabled=false;});
      });
      // Veio da conversa ("Ver agente"): já abre no palco dele.
      var pedidoA=new URLSearchParams(location.search).get('a');
      dados.forEach(function(a,i){if(a.id===pedidoA)escolhe(i);});
      // Veio do "Novo agente" do Novo chat ou do chat: já abre a janela de criar.
      if(new URLSearchParams(location.search).has('criar')){history.replaceState(null,'',location.pathname);$('[data-criar]').click();}
    })();
    </script>`;
  return html;
}

// Configurações: perfil + seus dados. Só mostra o que a conta tem de verdade; o resto fica vazio.
function paginaConfig({ nome, foto, email, ws, marca, plano, base }) {
  const partes = String(nome && nome !== email ? nome : '').trim().split(/\s+/).filter(Boolean);
  const pnome = partes[0] || '', snome = partes.slice(1).join(' ');
  const iniciais = ((pnome[0] || String(email || '?')[0]) + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
  const [u = '', dom = ''] = String(email || '').split('@');
  const mascara = u ? u.slice(0, 2) + '•'.repeat(Math.max(3, u.length - 2)) + '@' + dom : '';
  const campo = (id, rot, val, extra = '') => `<label class="cfg-campo" for="cfg-${id}"><span>${rot}</span><input id="cfg-${id}" value="${esc(val)}"${extra}></label>`;
  return `
    <header class="mg-barra"><button class="topo-bt" id="bt-mostrar" type="button" aria-label="Mostrar a barra lateral">${icl('lateral')}</button>${migalhas(base, ws, 'Configurações')}</header>
    <div class="inicio cfg">
      <header class="cfg-topo"><h1>Configurações</h1><p>Seus dados e o plano da sua conta.</p></header>
      <section class="card cfg-perfil">
        <span class="cfg-av">${foto ? `<img src="${esc(foto)}" alt="" referrerpolicy="no-referrer">` : esc(iniciais)}</span>
        <div class="cfg-quem"><p><b>${esc(nome || email)}</b><span class="cfg-tag">Dono</span></p>
          <p class="cfg-meta">${[marca ? esc(marca.nome) : '', esc(mascara)].filter(Boolean).join(' · ')}</p></div>
        <span class="cfg-plano${plano ? '' : ' sem'}">${plano ? 'Plano ' + plano : 'Sem plano'}</span>
      </section>
      <section class="card cfg-dados">
        <h2>Seus dados</h2>
        <div class="cfg-duas">${campo('nome', 'Nome', pnome, ' autocomplete="given-name"')}${campo('sobrenome', 'Sobrenome', snome, ' autocomplete="family-name"')}</div>
        <p class="cfg-dica" id="cfg-nome-ok" role="status">${icl('ajuda')}<span>É o nome que aparece na saudação do Novo chat.</span></p>
        ${campo('tel', 'Telefone', '', ' type="tel" placeholder="(00) 00000-0000" autocomplete="tel"')}
        <p class="cfg-dica">${icl('ajuda')}Para avisos da conta e códigos de acesso.</p>
        ${campo('email', 'E-mail', mascara, ' readonly aria-readonly="true"')}
        <p class="cfg-dica">${icl('ajuda')}É o e-mail do seu login; não dá para trocar por aqui.</p>
      </section>
    </div>
    <script>
    (function(){ // Nome e sobrenome ficam na conta (cadastro), então valem em qualquer navegador
      var API=${JSON.stringify(base === '/painel' ? '/api/onboarding' : '/api/onboarding-previa')},K=${JSON.stringify('perseu:nome:' + String(email || '')).replace(/</g, '\\u003c')};
      var i=document.getElementById('cfg-nome'),s=document.getElementById('cfg-sobrenome'),ok=document.querySelector('#cfg-nome-ok span'),t=0;
      i.maxLength=s.maxLength=40;
      function salva(){clearTimeout(t);t=setTimeout(function(){
        fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({nome:(i.value+' '+s.value).trim()})})
          .then(function(r){if(!r.ok)throw 0;ok.textContent=i.value.trim()?'Salvo na sua conta.':'Sem nome, a saudação usa o do seu login.';try{localStorage.removeItem(K)}catch(e){}},
            function(){ok.textContent='Não deu para salvar agora. Tente de novo.';});},600);}
      i.addEventListener('input',salva);s.addEventListener('input',salva);
      // Nome que versões antigas guardavam só neste navegador: vai para a conta
      var antigo='';try{antigo=localStorage.getItem(K)||''}catch(e){}
      if(antigo&&!i.value.trim()){i.value=antigo;salva();}
      if(location.hash==='#cfg-nome')i.focus();
    })();
    </script>`;
}

function render({ nome, foto, email, dados, pagina = 'novo', base = '/painel', tiktok, assinatura, admin = false }) {
  dados = dados || {};
  // O nome escrito em Configurações vale mais que o do login (que, no login por e-mail, é só o e-mail)
  if (dados.perfil && dados.perfil.nome) nome = dados.perfil.nome;
  const agentes = pagina === 'agentes';
  const videos = pagina === 'videos';
  const contasPag = pagina === 'contas';
  const chatPag = pagina === 'chat';
  const config = pagina === 'config', cal = pagina === 'calendario';
  const metricas = pagina === 'metricas', planosPag = pagina === 'planos', postados = pagina === 'postados';
  const novoChat = !agentes && !videos && !contasPag && !chatPag && !config && !cal && !metricas && !planosPag && !postados; // a tela inicial
  const marca = (dados.marca && dados.marca.nome) ? dados.marca : null;
  const ws = esc(marca ? marca.nome : 'Seu projeto');
  const auto = dados.automacao || {};
  const time = Array.isArray(dados.time) ? dados.time : [];
  const hosted = dados.hosted || {};
  const contasPedidas = !hosted.pulou && Array.isArray(hosted.contas) ? hosted.contas : [];
  const plano = dados.plano || {};
  const NOMES_PLANO = { basic: 'Basic', pro: 'Pro', plus: 'Plus', ultra: 'Business', agency: 'Agency' };
  const dmsPrimeiro = dados.objetivo === 'dms';
  // shortcut: só o TikTok tem login oficial; somar o Instagram quando ele existir.
  const redesConectadas = (tiktok || []).length ? 1 : 0;
  const postsMes = 0;

  const passos = [
    ['Criar a marca', !!marca, 'Nome, cores e tom de voz da sua marca.'],
    ['Escolher os agentes', agentesDe(dados).length > 0, 'A Lia cria os posts e o Téo atende.'],
    ['Ligar respostas automáticas', !!(auto.comentarios || auto.dms), 'O Téo responde comentários e DMs por você.'],
    ['Chamar o time', time.length > 0, time.length ? time.length + ' convite(s) enviado(s)' : 'Convide quem aprova, edita ou atende com você.'],
    ['Escolher o plano', !!plano.escolhido, plano.escolhido ? 'Plano ' + (NOMES_PLANO[plano.escolhido] || '') : 'Escolha como o Perseu continua.'],
    ['Conectar uma rede', redesConectadas > 0, 'Conecte o TikTok ou o Instagram da sua marca.'],
    ['Publicar o primeiro post', postsMes > 0, 'Peça o primeiro post para a Lia.'],
  ];
  const previa = base !== '/painel';
  // Tarefas do cartão da lateral (painel-passos.js). "post" é conferida no navegador; "rede" também, se não houver conta do login oficial.
  // Marca, respostas, time e plano são escolhidos na criação da conta.
  const comecar = previa ? '/comecar-previa' : '/comecar';
  const tarefas = [
    { id: 'marca', texto: 'Criar a marca', dica: 'Nome, cores e tom de voz da sua marca.', feito: !!marca, href: comecar },
    { id: 'agentes', texto: 'Escolher os agentes', dica: 'Quem cria, publica e responde por você.', feito: agentesDe(dados).length > 0, href: base + '/agentes' },
    { id: 'respostas', texto: 'Ligar respostas automáticas', dica: 'Comentários e DMs respondidos pelo Téo.', feito: !!(auto.comentarios || auto.dms), href: comecar },
    { id: 'time', texto: 'Chamar o time', dica: 'Quem cria, aprova ou atende com você.', feito: time.length > 0, href: comecar },
    { id: 'plano', texto: 'Escolher o plano', dica: 'O plano da sua conta.', feito: !!plano.escolhido, href: base + '/planos' },
    { id: 'rede', texto: 'Conectar uma conta', dica: 'Adicione o @ da sua conta do TikTok.', feito: redesConectadas > 0, href: base + '/contas#tiktok' },
    { id: 'post', texto: 'Agendar o primeiro post', dica: 'Escolha um vídeo e o horário no calendário.', href: base + '/calendario' },
  ];
  const feitos = passos.filter((p) => p[1]).length;
  const proximo = passos.find((p) => !p[1]);

  const faltamRedes = Math.max(0, 2 - (redesConectadas || 0));
  const pendencias = [];
  if (!redesConectadas) pendencias.push(['Conectar uma rede', 'Sem isso a Lia não consegue publicar', 'PENDENTE']);
  if (plano.status === 'aguardando_pagamento') pendencias.push(['Pagamento do plano ' + (NOMES_PLANO[plano.escolhido] || ''), 'Plano reservado, pagamento ainda não feito', 'PENDENTE']);
  const avisoPagamento = require('./painel-pagamento').pendencia(assinatura);
  if (avisoPagamento) pendencias.push(avisoPagamento);
  if (!plano.escolhido) pendencias.push(['Escolher um plano', 'Você pulou essa etapa na criação da conta', 'PENDENTE']);
  if (contasPedidas.length) pendencias.push([contasPedidas.length + ' contas Hosted pedidas', 'Aguardando criação pela equipe', 'AGUARDANDO']);

  const { hora, data } = agora();
  const primeiro = esc(String(nome || email || '').split(/[\s@]/)[0] || 'você');
  const dataTxt = fmt(data, { weekday: 'long', day: 'numeric', month: 'long' });
  const mes = fmt(data, { month: 'long' });
  const dia = (n) => fmt(addDias(data, n), { day: 'numeric', month: 'short' }).replace(' de ', ' ').replace('.', '');

  const pa = paginaAgentes({ ws, redesConectadas, dados, previa: base !== '/painel', inicio: base, email });
  const avatar = foto ? `<img src="${esc(foto)}" alt="" referrerpolicy="no-referrer">` : `<span>${esc(primeiro.charAt(0).toUpperCase())}</span>`;

  const LINKS = { novo: base, metricas: base + '/metricas', postados: base + '/conteudos', agente: base + (agentesDe(dados).length ? '/chat?agentes=1' : '/agentes'), videos: base + '/videos', contas: base + '/contas', planos: base + '/planos', config: base + '/configuracoes', calendario: base + '/calendario' };
  // Início em pipeline (referência "Development Pipeline"): pílula, contagem x/y, régua de traços e cards lado a lado.
  const anel = (r) => `<span class="pl-anel" style="--p:${Math.min(Math.max(+r || 0, 0), 1).toFixed(3)}" aria-hidden="true"></span>`;
  const regua = (feito, total, n = 24) => {
    const k = total ? Math.round(feito / total * n) : 0;
    return `<span class="pl-regua" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${feito}">${Array.from({ length: n }, (_, i) => `<i${i < k ? ' class="on"' : ''}></i>`).join('')}</span>`;
  };
  const secao = ({ id = '', cor, rotulo, a, b, mais = '#', cards, idCards = '' }) => `
      <section class="pl-sec"${id ? ` id="${id}"` : ''}>
        <div class="pl-sec-topo"><span class="pl-pilula pl-${cor}">${anel(typeof a === 'number' && b ? a / b : .3)}<span>${rotulo}</span></span><a class="pl-mais" href="${mais}" target="_top" aria-label="Adicionar em ${rotulo}">${icl('mais')}</a></div>
        <div class="pl-conta"><b>${a}/${b}</b></div>
        ${regua(typeof a === 'number' ? a : 0, typeof b === 'number' ? b : 0)}
        <div class="pl-cards"${idCards ? ` id="${idCards}"` : ''}>${cards}</div>
      </section>`;
  const cardPl = ({ logo, titulo, cod, linhas, pe, href = '', dica = '' }) => {
    const tag = href ? 'a' : 'div';
    return `<${tag} class="pl-card"${href ? ` href="${href}" target="_top"` : ''}${dica ? ` title="${dica}"` : ''}>${logo}<b class="pl-tit">${titulo}</b><span class="pl-cod">${cod}</span>` +
      `<dl class="pl-dados">${linhas.map(([i, k, v]) => `<div><dt>${icl(i)}<span>${k}</span></dt><dd>${v}</dd></div>`).join('')}</dl>` +
      `<div class="pl-pe">${pe.map(([i, t]) => `<span>${icl(i)}${t}</span>`).join('')}</div></${tag}>`;
  };
  const logoCor = (cor, i) => `<span class="pl-logo" style="background:${cor}">${icl(i)}</span>`;
  const logoMarca = (m) => `<span class="pl-logo pl-logo-m"><img src="/landing/marcas/${m}.svg" alt=""></span>`;
  const cod = (pre, n, d = 3) => `#${pre}-${String(n).padStart(d, '0')}`;

  // Precisa de você: resolvidas / total (rede e plano contam quando já resolvidas)
  const resolvidas = (redesConectadas > 0 ? 1 : 0) + (plano.escolhido ? 1 : 0);
  const META_PEND = (t) => /^Conectar/.test(t) ? ['Contas', 'Alta', 'Você', '~2 min', LINKS.contas || '', '#229C4B', 'link']
    : /^Pagamento/.test(t) ? ['Plano', 'Alta', 'Você', '~3 min', '', '#E0A100', 'passos']
    : /plano/i.test(t) ? ['Plano', 'Média', 'Você', '~1 min', '', '#E0A100', 'passos']
    : ['Equipe Perseu', 'Normal', 'Equipe Perseu', '1 a 2 dias', '', '#8E8E93', 'grupo'];
  const cardsPend = pendencias.map((pd, i) => {
    const [onde, prio, quem, tempo, href, cor, ic2] = META_PEND(pd[0]);
    return cardPl({ logo: logoCor(cor, ic2), titulo: esc(pd[0]), cod: cod('PND', i + 1), href, dica: esc(pd[1]),
      linhas: [['bandeira', 'Origem', onde], ['losango', 'Prioridade', prio], ['pessoa', 'Responsável', quem]],
      pe: [['ticket', pd[2] === 'PENDENTE' ? 'Pendente' : 'Aguardando'], ['relogio', tempo]] });
  }).join('') || '<div class="pl-card pl-vazio"><b>Nada pendente</b><span>Quando algo precisar de você, aparece aqui.</span></div>';

  // Primeiros passos
  const META_PASSO = [
    ['#F2642A', 'magia', 'Agentes', 'Alta', 'Você', '~3 min', LINKS.agente], ['#111111', 'agente', 'Agentes', 'Alta', 'Você', '~1 min', LINKS.agente],
    ['#8E5CE6', 'conversas', 'Agentes', 'Média', 'Téo', '~1 min', LINKS.agente], ['#1F83EE', 'convidar', 'Time', 'Baixa', 'Você', '~1 min', ''],
    ['#E0A100', 'passos', 'Plano', 'Média', 'Você', '~2 min', ''], ['#229C4B', 'link', 'Contas', 'Alta', 'Você', '~2 min', LINKS.contas || ''],
    ['#DF2B6B', 'posts', 'Estúdio', 'Alta', 'Lia', '~5 min', ''],
  ];
  const cardsPassos = passos.map((ps, i) => {
    const [cor, i2, onde, prio, quem, tempo, href] = META_PASSO[i] || META_PASSO[0];
    return cardPl({ logo: logoCor(cor, i2), titulo: esc(ps[0]), cod: cod('STP', i + 1), href, dica: esc(ps[2]),
      linhas: [['bandeira', 'Origem', onde], ['losango', 'Prioridade', prio], ['pessoa', 'Responsável', quem]],
      pe: [['ticket', ps[1] ? 'Feito' : ps === proximo ? 'Próximo' : 'Pendente'], ['relogio', tempo]] });
  }).join('');

  // Redes
  const cardsRedes = [['tiktok', 'TikTok'], ['instagram', 'Instagram']].map(([m, t], i) => cardPl({
    logo: logoMarca(m), titulo: t, cod: cod('NET', i + 1), href: LINKS.contas || '',
    linhas: [['bandeira', 'Origem', 'Contas'], ['losango', 'Status', redesConectadas ? 'Conectada' : 'Não conectada'], ['calendario', 'Posts no mês', String(postsMes)]],
    pe: [['ticket', String(postsMes)], ['relogio', redesConectadas ? 'Ativa' : '~2 min']] })).join('');

  // Equipe: você + agentes da conta
  const avs = `<span class="pl-av pl-av-eu" title="${esc(email)}">${avatar}</span>` + agentesDe(dados).slice(0, 4).map((a) => `<span class="pl-av" title="${esc(a.nome)}" style="--cor:${a.cor};--olho:${olhoDe(a.cor)};--contorno:${contornoDe(a.cor)}">${bicho(a.forma)}</span>`).join('');
  // Boas-vindas: quem ainda não soltou o primeiro vídeo vê esta tela no lugar do pipeline.
  const iniciais = esc((String(nome || email || '').replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((w) => w.charAt(0)).join('') || 'P').toUpperCase());
  const nomeExib = esc(String(nome || '').trim() || primeiro);
  // Arte das telas vazias: grade com a onda azul e, no centro, a pasta (Início) ou o botão de enviar (Vídeos).
  const arteGrade = (centro) => {
    const W = 600, H = 230, C = 38, cx = W / 2, cy = 128;
    const xs = [], ys = [];
    for (let x = cx - C / 2 - C * 7; x <= W; x += C) xs.push(x);
    for (let y = cy - C / 2 - C * 3; y <= H; y += C) ys.push(y);
    const linhas = xs.map((x) => `M${x} 0V${H}`).join('') + ys.map((y) => `M0 ${y}H${W}`).join('');
    const cel = [[-4, -2], [-1, -3], [2, -1], [5, -2], [-6, 0], [6, 0], [-3, 1], [3, 2]]
      .map(([c, r]) => `<rect x="${cx - C / 2 + c * C}" y="${cy - C / 2 + r * C}" width="${C}" height="${C}" fill="url(#bv-cel)"/>`).join('');
    // Onda azul: alguns quadrados acendem, um anel depois do outro, saindo da pasta para fora.
    const onda = [];
    for (let r = -3; r <= 2; r++) for (let c = -7; c <= 7; c++) {
      const h = Math.abs((c * 73 + r * 151 + c * r * 17) % 11);
      if (h > 4 || (Math.abs(c) < 2 && r > -2)) continue;
      const d = Math.hypot(c, r * 1.15);
      onda.push(`<rect class="bv-q" x="${cx - C / 2 + c * C + 1}" y="${cy - C / 2 + r * C + 1}" width="${C - 2}" height="${C - 2}" style="--d:${(d * 0.3).toFixed(2)}s;--o:${(0.4 + (h % 3) * 0.16).toFixed(2)}"/>`);
    }
    return `<svg class="bv-arte" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>
      <linearGradient id="bv-cel" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2B2B2B"/><stop offset="1" stop-color="#2B2B2B" stop-opacity="0"/></linearGradient>
      <linearGradient id="bv-frente" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2B2B2B"/><stop offset="1" stop-color="#212120"/></linearGradient>
      <linearGradient id="bv-fundo" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#262626"/><stop offset="1" stop-color="#212120"/></linearGradient>
      <linearGradient id="bv-azul" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#60A5FA"/><stop offset="1" stop-color="#93C5FD" stop-opacity=".55"/></linearGradient>
      <radialGradient id="bv-luz" cx=".5" cy=".55" r=".5"><stop stop-color="#1C1C1B"/><stop offset="1" stop-color="#1C1C1B" stop-opacity="0"/></radialGradient>
      <filter id="bv-sombra" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#111827" flood-opacity=".08"/></filter><filter id="bv-sombra-f" x="-20%" y="-40%" width="140%" height="180%"><feDropShadow dx="0" dy="-3" stdDeviation="4" flood-color="#111827" flood-opacity=".07"/><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#111827" flood-opacity=".07"/></filter></defs>
      <g class="bv-grade">${cel}<g class="bv-onda">${onda.join('')}</g><path d="${linhas}" fill="none" stroke="#333332" stroke-width="1"/></g>
      <ellipse cx="${cx}" cy="${cy}" rx="120" ry="92" fill="url(#bv-luz)"/>
${centro === 'subir' ? `
      <defs>
        <linearGradient id="bv-c-face" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2B2B2B"/><stop offset="1" stop-color="#212120"/></linearGradient>
        <linearGradient id="bv-c-borda" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity=".06"/></linearGradient>
        <linearGradient id="bv-c-brilho" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <radialGradient id="bv-c-glow" cx=".5" cy=".5" r=".5"><stop stop-color="#3B82F6" stop-opacity=".16"/><stop offset="1" stop-color="#3B82F6" stop-opacity="0"/></radialGradient>
        <filter id="bv-c-sombra" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="1" stdDeviation=".75" flood-color="#000" flood-opacity=".3"/>
          <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity=".25"/>
          <feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#000" flood-opacity=".35"/>
        </filter>
      </defs>
      <ellipse cx="300" cy="130" rx="70" ry="54" fill="url(#bv-c-glow)"/>
      <g filter="url(#bv-c-sombra)"><rect x="258" y="86" width="84" height="84" rx="22" fill="url(#bv-c-face)"/></g>
      <rect x="258.5" y="86.5" width="83" height="83" rx="21.5" fill="none" stroke="url(#bv-c-borda)"/>
      <rect x="259.5" y="87.5" width="81" height="81" rx="20.5" fill="none" stroke="url(#bv-c-brilho)"/>
      <g class="bv-sobe" fill="none" stroke="#4E9CF6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M300 137v-24"/><path d="M290.5 122.5 300 113l9.5 9.5"/>
        <path d="M284 134v4.5a5 5 0 0 0 5 5h22a5 5 0 0 0 5-5V134"/>
      </g>` : `
      <g filter="url(#bv-sombra)">
        <path d="M238 74a12 12 0 0 1 12-12h22a9 9 0 0 1 7.2 3.6l4.6 6.2a9 9 0 0 0 7.2 3.6H350a12 12 0 0 1 12 12V176a12 12 0 0 1-12 12H250a12 12 0 0 1-12-12Z" fill="url(#bv-fundo)" stroke="#DCDCE1"/>
        <path d="M250 75.5h22" stroke="#fff" stroke-opacity=".9" stroke-linecap="round"/>
      </g>
      <g transform="rotate(-7 280 118)"><path d="M258 90a6 6 0 0 1 6-6h24l13 13v50h-43Z" fill="#fff" stroke="#DCDCE1"/><path d="M288 84v8a5 5 0 0 0 5 5h8" fill="#EEEEF1" stroke="#DCDCE1" stroke-linejoin="round"/><rect x="265" y="95" width="24" height="4.5" rx="2.25" fill="#EBEBEE"/><rect x="265" y="104" width="16" height="4.5" rx="2.25" fill="#EBEBEE"/></g>
      <g transform="rotate(13 306 114)"><rect x="288" y="78" width="38" height="72" rx="7" fill="#1C1C1F"/><path d="M288 96l38-8v6l-38 8Z" fill="#fff" fill-opacity=".06"/><circle cx="307" cy="101" r="9" fill="#fff" fill-opacity=".13"/><path d="M304 96.5v9l7.5-4.5Z" fill="#fff"/></g>
      <g transform="rotate(30 332 118)"><rect x="318" y="88" width="28" height="52" rx="6" fill="#2563EB"/><path d="M329 104.5v7l5.5-3.5Z" fill="#fff"/></g>
      <g filter="url(#bv-sombra-f)">
        <rect x="234" y="116" width="132" height="74" rx="13" fill="url(#bv-frente)" stroke="#DCDCE1"/>
        <path d="M247 117.5h106" stroke="#fff" stroke-linecap="round"/>
      </g>`}</svg>`;
  };
  const arteBV = arteGrade('pasta');
  // Vídeos: só organização e envio. A pessoa sobe os vídeos, eles entram agrupados por dia, e aqui ela
  // busca, fixa, renomeia, baixa, remove e assiste. Cada linha mostra se o vídeo já foi publicado e qual agente publicou.
  // shortcut: os arquivos ficam neste navegador (IndexedDB) até existir o armazenamento no servidor;
  // aí trocar por upload ao Supabase Storage. v.publicado (quando, em ms) e v.publicadoPor (id do agente,
  // ou lista de ids) e v.publicadoEm (contas [{rede,user,foto}]) vêm do agente quando ele postar; até lá todo vídeo aparece como "Não publicado".
  const agsVid = agentesDe(dados).map((a) => ({ id: a.id, nome: a.nome, av: avatarDe(a, 'pl-av') }));
  const paginaVideos = () => `
    <div class="vid" id="vid">
      <section class="vx" aria-label="Seus vídeos">
        <div class="vx-barra">
          <button class="topo-bt" id="bt-mostrar" type="button" aria-label="Mostrar a barra lateral">${icl('lateral')}</button>
          <h1 class="sr">Vídeos</h1>${migalhas(base, ws, 'Vídeos')}
          <button type="button" class="vx-novo vx-enviar" aria-label="Enviar vídeo" aria-haspopup="dialog">${icl('mais')}<span>Novo vídeo</span></button>
          <input type="file" id="vid-arquivo" accept="video/mp4,video/quicktime,video/webm,video/*" multiple hidden>
        </div>
        <div class="vx-rola" id="vx-rola">
          <label class="vx-busca">${icl('busca')}<input id="vid-busca" type="search" placeholder="Buscar um vídeo…" autocomplete="off" aria-label="Buscar vídeo pelo nome"><kbd>⌘K</kbd></label>
          <div class="vx-abas" role="group" aria-label="Mostrar">
            <button type="button" data-f="todos" aria-pressed="true">Todos<span data-n="todos"></span></button>
            <button type="button" data-f="pend" aria-pressed="false">Não publicados<span data-n="pend"></span></button>
            <button type="button" data-f="ag" aria-pressed="false">Agendados<span data-n="ag"></span></button>
            <button type="button" data-f="pub" aria-pressed="false">Publicados<span data-n="pub"></span></button>
            <button type="button" data-f="fix" aria-pressed="false" hidden>Fixados<span data-n="fix"></span></button>
          </div>
          <div class="vx-painel"><div id="vx-lista" class="vx-grade"></div>
          <p class="vx-nada" id="vx-nada" hidden>Nenhum vídeo com esse filtro.</p></div>
        </div>
        <section class="bv vx-bv" id="vx-vazio" aria-labelledby="vx-bv-tit" hidden>
          <div class="bv-meio">
            ${arteGrade('subir')}
            <h2 id="vx-bv-tit">Envie seu primeiro vídeo</h2>
            <p>Arraste os vídeos para cá ou escolha no computador. Eles ficam guardados aqui, organizados por dia.</p>
            <div class="bv-bts">
              <button class="bv-bt bv-bt1" type="button" id="vx-bv-enviar">${icl('subir')}<span>Enviar vídeo</span></button>
            </div>
            <span class="bv-link vx-bv-nota">MP4, MOV ou WEBM, até 500 MB</span>
          </div>
        </section>
        <div class="vx-massa" id="vx-massa" hidden><span id="vx-massa-n"></span>
          <button type="button" class="vx-massa-pub" id="vx-massa-pub">${icl('subir')}Publicar vídeo</button>
          <button type="button" class="vx-massa-x vx-massa-ag" id="vx-massa-ag">${icl('calendario')}Agendar</button>
          <button type="button" class="vx-massa-x" id="vx-massa-baixa">${icl('baixar')}Baixar</button>
          <button type="button" class="vx-massa-x vx-massa-tira" id="vx-massa-tira">${icl('lixo')}Remover</button>
          <button type="button" class="vx-massa-x" id="vx-massa-limpa" aria-label="Desmarcar todos">${icl('fechar')}</button></div>
        <div class="vx-menu" id="vx-menu" role="menu" hidden></div>
      </section>
      <aside class="vx-lado" id="vx-lado" aria-label="Vídeo aberto" hidden>
        <div class="vx-lado-topo"><button type="button" class="vx-esc" id="vx-esc" title="Fechar">${icl('fechar')}<span>esc</span></button><b class="vx-lado-tit" id="vx-lado-tit"></b></div>
        <div class="vx-lado-c" id="vx-lado-c"></div>
      </aside>
    </div>
    <div class="vid-solta" id="vid-solta" hidden><div>${icl('subir')}<b>Solte para enviar para Vídeos</b></div></div>
    <p class="vid-toast" id="vid-toast" role="status" aria-live="polite"></p>`;

  const tk = videos ? require('./painel-tiktok').publicarTikTok({ contas: tiktok || [], contasUrl: base + '/contas' }) : null;
  const scriptVideos = `<script>
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var raiz=$('#vid');if(!raiz)return;
  var DONO=${JSON.stringify(String(email || '')).replace(/</g, '\\u003c')};
  var IC=${JSON.stringify({ seta: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 5.2v3.3C7.6 9.2 4.6 13 3.6 18.6c-.1.6.6.9 1 .5 2.3-2.6 5-3.8 8.9-3.8v3.5c0 .6.7.9 1.2.5l6.6-6.1c.3-.3.3-.8 0-1.1l-6.6-6.1c-.5-.4-1.2-.1-1.2.5Z"/></svg>', fixar: icl('fixar'), lixo: icl('lixo'), baixar: icl('baixar'), editar: icl('editar'), agenda: icl('calendario'), check: icl('check'), pontos: icl('pontos'), tiktok: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.7V9a7.3 7.3 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5z"/></svg>' }).replace(/</g, '\\u003c')};
  var AGS=${JSON.stringify(agsVid).replace(/</g, '\\u003c')};
  var MAX=${MAX_ENTRADA};
  // lido: só mostra a tela vazia depois de ler os vídeos guardados, para não piscar em quem já tem vídeos.
  var ENTROU=false,lido=false,vids=[],urls={},filtro='todos',busca='',sel=null,ladoSel=null,marc={},novos={};
  var solta=$('#vid-solta'),lado=$('#vx-lado');
  function escH(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function mb(n){n=n||0;return n>=1048576?(n/1048576).toFixed(n>=104857600?0:1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';}
  function tempo(s){s=Math.round(s||0);var m=Math.floor(s/60),r=s%60;return m+':'+(r<10?'0':'')+r;}
  function semExt(n){n=String(n||'');var i=n.lastIndexOf('.');return i>0&&n.length-i<=6?n.slice(0,i):n;}
  function ext(n){n=String(n||'');var i=n.lastIndexOf('.');return i>0&&n.length-i<=6?n.slice(i+1).toUpperCase():'';}
  // Nome para mostrar: o que a pessoa deu ao renomear, ou o nome do arquivo (sem a extensão).
  function titulo(v){return v.titulo||semExt(v.nome).trim()||'Vídeo sem nome';}
  var PLAY='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.2 2.6v6.8L9.6 6z" fill="currentColor"/></svg>',capas={};
  function capaUrl(v){return v.capa?(capas[v.id]||(capas[v.id]=URL.createObjectURL(v.capa))):'';}
  function meiaNoite(d){d=new Date(d);d.setHours(0,0,0,0);return d.getTime();}
  function dias(t){return Math.round((meiaNoite(Date.now())-meiaNoite(t))/864e5);}
  function hora(t){return new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});}
  function data(t){var n=dias(t);return n===0?'Hoje':n===1?'Ontem':new Date(t).toLocaleDateString('pt-BR',{day:'numeric',month:'short'}).replace('.','');}
  function grupo(v){if(v.fixado)return 'fixado';var n=dias(v.criado);return n<=0?'hoje':n===1?'ontem':n<7?'semana':'antes';}
  function porId(id){return vids.filter(function(v){return v.id===id})[0];}
  var tt;function toast(t){var el=$('#vid-toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){el.classList.remove('on')},4200);}
  // Guardado neste navegador (IndexedDB)
  function db(){return new Promise(function(ok,falha){if(!window.indexedDB)return falha(new Error('sem indexedDB'));var r=indexedDB.open('perseu-videos',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('videos',{keyPath:'id'});};r.onsuccess=function(){ok(r.result);};r.onerror=function(){falha(r.error);};});}
  function loja(modo,fn){return db().then(function(d){return new Promise(function(ok,falha){var t=d.transaction('videos',modo),q=fn(t.objectStore('videos'));t.oncomplete=function(){ok(q&&q.result);if(modo==='readwrite')dispatchEvent(new Event('perseu:passos'));};t.onerror=t.onabort=function(){falha(t.error);};});});}
  function guarda(v){return loja('readwrite',function(o){return o.put(v)}).then(function(r){perseuNuvem.salva([v]);return r;});}
  function url(v){return urls[v.id]||(urls[v.id]=v.arquivo?URL.createObjectURL(v.arquivo):perseuNuvem.url(v));}
  // Uma linha: marcar, hora grande, nome e detalhes, etiquetas, capa e o botão de fixar.
  // Publicação: se já foi ao ar, quando, e o agente que publicou (a carinha dele, como em Agentes).
  function agPorId(id){return AGS.filter(function(a){return a.id===id})[0];}
  function lista(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' e '+a[a.length-1];}
  function quemPublicou(v){var l=v.publicadoPor;l=Array.isArray(l)?l:(l?[l]:[]);return l.map(agPorId).filter(Boolean);}
  function quando(t){var n=dias(t);return n===0?'hoje às '+hora(t):n===1?'ontem às '+hora(t):'em '+data(t);}
  // Contas onde o vídeo saiu: fotos redondas sobrepostas e quantas são, como no card de referência.
  // v.publicadoEm = [{rede,user,foto}] vem do agente ao postar. shortcut: sem foto (redes ainda não conectadas), mostra a inicial do @.
  function contasPub(v){return (v.publicadoEm||[]).filter(function(c){return c&&c.user});}
  var CORES=['#64748B','#7C3AED','#0EA5E9','#F43F5E','#10B981','#F59E0B','#6366F1'];
  function contaAv(c){var u=String(c.user).replace(/^@+/,''),h=0;for(var i=0;i<u.length;i++)h=(h*31+u.charCodeAt(i))>>>0;
    return '<span class="vx-cav" style="--c:'+CORES[h%CORES.length]+'">'+(c.foto?'<img src="'+escH(c.foto)+'" alt="">':'<em>'+escH((u.charAt(0)||'?').toUpperCase())+'</em>')+'</span>';}
  // Agendado no Calendário: "hoje às 09:00", "amanhã às 09:00", "15 dez às 09:00"
  function quandoAg(t){var n=dias(t);return (n===0?'hoje':n===-1?'amanhã':data(t))+' às '+hora(t);}
  function vaiAgendar(ids){location.href=location.pathname.replace(/[/]videos[/]?$/,'/calendario')+'?agendar='+ids.map(encodeURIComponent).join(',');}
  // Cartão do mosaico: a capa na proporção do vídeo. Ao passar o mouse aparecem, por cima da imagem,
  // o nome (com as contas onde saiu, ou a situação), marcar e mais opções no topo, e Agendar e Baixar no pé.
  function prop(v){var r=v.ar||16/9;return Math.max(.75,Math.min(1.6,r));}
  function quandoCurto(t){var n=dias(t);return (n===0?'Hoje':n===-1?'Amanhã':data(t).replace(' de ',' '))+' '+hora(t);}
  function situacao(v){return v.publicado?'Publicado'+(typeof v.publicado==='number'?' '+quando(v.publicado):''):v.agendado?'Agendado para '+quandoAg(v.agendado):'Não publicado';}
  // Enquanto o vídeo não chega à conta: otimizando, enviando ou o motivo de não ter ido
  function pilula(v){var e=perseuNuvem.envio(v);return '<span class="vx-c-envio'+(e&&e.erro?' ruim':'')+'" data-envio="'+v.id+'"'+(e?'':' hidden')+'>'+(e?escH(e.erro?e.longo:e.curto):'')+'</span>';}
  addEventListener('perseu:envio',function(ev){var v=porId(ev.detail),p=v&&$('[data-envio="'+v.id+'"]',raiz);if(p)p.outerHTML=pilula(v);});
  function card(v,ix){var on=!!marc[v.id],u=capaUrl(v),cs=v.publicado?contasPub(v):[],t=escH(titulo(v));
    var av=cs.length?'<span class="vx-c-avs" title="Publicado em '+escH(lista(cs.map(function(c){return '@'+String(c.user).replace(/^@+/,'')})))+'">'+cs.slice(0,3).map(contaAv).join('')+'</span>':
      '<span class="vx-c-st'+(v.publicado?' pub':v.agendado?' ag':'')+'" title="'+escH(situacao(v))+'">'+(v.publicado?IC.check:v.agendado?IC.agenda:'<i></i>')+'</span>';
    var b1=v.publicado?'<span class="vx-c-bt vx-c-ok" title="'+escH(situacao(v))+'">'+IC.check+'<span>Publicado</span></span>':
      '<button type="button" class="vx-c-bt vx-c-bt1" data-acao="agenda" data-id="'+v.id+'" title="'+(v.agendado?'Agendado para '+quandoAg(v.agendado)+'. Clique para mudar':'Agendar no calendário')+'">'+IC.agenda+'<span>'+(v.agendado?quandoCurto(v.agendado):'Agendar')+'</span></button>';
    return '<article class="vx-card'+(on?' marc':'')+(sel===v.id?' sel':'')+(novos[v.id]?' novo':'')+(v.fixado?' fix':'')+'" style="--i:'+Math.min(ix||0,12)+'" tabindex="0" data-abre="'+v.id+'" aria-label="'+t+', '+escH(situacao(v))+'">'+
      '<div class="vx-c-m" style="aspect-ratio:1/'+prop(v).toFixed(3)+'">'+(u?'<img src="'+u+'" alt="" loading="lazy" data-ar="'+v.id+'">':'<span class="vx-c-sem">'+PLAY+'</span>')+'</div>'+
      '<div class="vx-c-topo"><span class="vx-c-quem">'+av+'<b class="vx-c-nome" title="'+t+'">'+t+'</b></span>'+
        '<span class="vx-c-dir"><label class="vx-marca" title="Selecionar"><input type="checkbox" data-marca="'+v.id+'"'+(on?' checked':'')+' aria-label="Selecionar '+t+'">'+IC.check+'</label>'+
        '<button type="button" class="vx-c-mais" data-menu="'+v.id+'" aria-label="Mais opções para '+t+'" aria-haspopup="menu" aria-expanded="false">'+IC.pontos+'</button></span></div>'+
      pilula(v)+
      (v.fixado?'<span class="vx-c-pin" title="Fixado no topo">'+IC.fixar+'</span>':'')+
      '<div class="vx-c-pe">'+b1+'<button type="button" class="vx-c-bt vx-c-b2" data-acao="baixar" data-id="'+v.id+'" title="Baixar">'+IC.baixar+'<span>Baixar</span></button></div>'+
    '</article>';}
  function semAcento(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
  function passa(v){
    if(filtro==='pend'&&(v.publicado||v.agendado))return false;if(filtro==='ag'&&(v.publicado||!v.agendado))return false;
    if(filtro==='pub'&&!v.publicado)return false;if(filtro==='fix'&&!v.fixado)return false;
    if(busca&&semAcento(titulo(v)+' '+v.nome+' '+quemPublicou(v).map(function(a){return a.nome}).join(' ')+' '+contasPub(v).map(function(c){return c.user}).join(' ')).indexOf(semAcento(busca))<0)return false;return true;}
  function pintaMassa(){var ids=Object.keys(marc).filter(function(id){return marc[id]&&porId(id)}),n=ids.length;
    $('#vx-massa').hidden=!n;$('#vx-massa-n').textContent=n+(n>1?' vídeos selecionados':' vídeo selecionado');$('#vx-lista').classList.toggle('marcando',n>0);}
  // Mosaico: quantas colunas cabem (cartões de ~240px) e cada vídeo vai para a coluna mais curta,
  // na ordem: fixados primeiro, depois do mais novo para o mais antigo.
  var COLS=0,tGrade;
  function colunas(W){var gap=W<560?10:14;return {n:Math.max(2,Math.floor((W+gap)/(210+gap))),gap:gap};}
  function pintaLista(){fechaMenu();
    var l=vids.filter(passa).sort(function(a,b){return (b.fixado?1:0)-(a.fixado?1:0)||b.criado-a.criado}),vazio=lido&&!vids.length;
    var g=$('#vx-lista'),c=colunas(g.clientWidth||900),n=c.n,cols=[],alt=[],i;COLS=n;
    for(i=0;i<n;i++){cols.push([]);alt.push(0);}
    l.forEach(function(v,ix){var k=0;for(var j=1;j<n;j++)if(alt[j]<alt[k]-0.01)k=j;cols[k].push(card(v,ix));alt[k]+=prop(v)+0.08;});
    g.style.setProperty('--gap',c.gap+'px');
    g.innerHTML=l.length?cols.map(function(x){return '<div class="vx-col">'+x.join('')+'</div>';}).join(''):'';
    if(!ENTROU&&l.length){ENTROU=true;g.classList.add('entra');setTimeout(function(){g.classList.remove('entra')},1400);}
    // Vídeos antigos sem a proporção guardada: lê da capa quando ela carrega e refaz o mosaico.
    $$('img[data-ar]',g).forEach(function(im){var v=porId(im.dataset.ar);if(!v||v.ar)return;
      function f(){if(!im.naturalWidth||v.ar)return;v.ar=im.naturalHeight/im.naturalWidth;guarda(v).catch(function(){});clearTimeout(tGrade);tGrade=setTimeout(pintaLista,80);}
      if(im.complete)f();else im.addEventListener('load',f);});
    $('#vx-vazio').hidden=!vazio;raiz.classList.toggle('vazia',vazio);$('#vx-nada').hidden=vazio||l.length>0;
    var N={todos:vids.length,pend:0,ag:0,pub:0,fix:0};vids.forEach(function(v){if(v.publicado)N.pub++;else if(v.agendado)N.ag++;else N.pend++;if(v.fixado)N.fix++;});
    if(filtro==='fix'&&!N.fix)filtro='todos';$('[data-f="fix"]').hidden=!N.fix;
    $$('[data-f]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.f===filtro)});
    $$('[data-n]').forEach(function(x){x.textContent=N[x.dataset.n]||'';});pintaMassa();
  }
  if(window.ResizeObserver)new ResizeObserver(function(){var g=$('#vx-lista');if(g.clientWidth&&colunas(g.clientWidth).n!==COLS)pintaLista();}).observe($('#vx-lista'));
  // Menu "mais opções" do cartão: renomear, fixar e remover
  var menu=$('#vx-menu'),menuDe=null;
  function abreMenu(b){var v=porId(b.dataset.menu);if(!v)return;if(menuDe===v.id)return fechaMenu();fechaMenu();menuDe=v.id;
    menu.innerHTML='<button type="button" role="menuitem" data-acao="tiktok" data-id="'+v.id+'">'+IC.tiktok+'Publicar no TikTok</button>'+'<button type="button" role="menuitem" data-acao="nome" data-id="'+v.id+'">'+IC.editar+'Renomear</button>'+
      '<button type="button" role="menuitem" data-acao="fixa" data-id="'+v.id+'">'+IC.fixar+(v.fixado?'Desafixar':'Fixar no topo')+'</button>'+
      '<button type="button" role="menuitem" data-acao="marca" data-id="'+v.id+'">'+IC.check+(marc[v.id]?'Desmarcar':'Selecionar')+'</button>'+
      '<button type="button" role="menuitem" class="vx-perigo" data-acao="tira" data-id="'+v.id+'">'+IC.lixo+'Remover</button>';
    menu.hidden=false;var r=b.getBoundingClientRect(),w=menu.offsetWidth,h=menu.offsetHeight,y=r.bottom+6;if(y+h>innerHeight-8)y=r.top-h-6;
    menu.style.top=y+'px';menu.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';
    var c=b.closest('.vx-card');if(c)c.classList.add('menu-on');b.setAttribute('aria-expanded','true');var p=$('button',menu);if(p)p.focus({preventScroll:true});}
  function fechaMenu(){if(!menuDe)return;menu.hidden=true;menuDe=null;$$('.vx-card.menu-on',raiz).forEach(function(c){c.classList.remove('menu-on');var b=$('[data-menu]',c);if(b)b.setAttribute('aria-expanded','false');});}
  document.addEventListener('click',function(e){if(menuDe&&!e.target.closest('#vx-menu,[data-menu]'))fechaMenu();});
  $('#vx-rola').addEventListener('scroll',fechaMenu,{passive:true});
  // Painel da direita: o vídeo dentro de um celular. Clique na tela para tocar ou pausar.
  var tFecha;
  function pintaCel(){var v=porId(sel);if(!v)return;$('#vx-lado-tit').textContent=titulo(v);
    $('#vx-lado-c').innerHTML='<div class="vx-cel-wrap"><div class="vx-cel"><div class="vx-cel-tela" role="button" tabindex="0" aria-label="Tocar ou pausar '+escH(titulo(v))+'"><span class="vx-cel-ilha" aria-hidden="true"></span>'+
      '<video class="vx-player vx-cel-v" src="'+url(v)+'" playsinline loop preload="metadata"></video>'+
      '<span class="vx-cel-play" aria-hidden="true">'+PLAY+'</span><span class="vx-cel-barra" aria-hidden="true"><i></i></span></div></div></div>'+
      '<div class="vx-tk-pe"><button type="button" class="vx-tk-bt" data-acao="tiktok" data-id="'+v.id+'">'+IC.tiktok+'Publicar no TikTok</button></div>';
    var c=$('#vx-lado-c');c.classList.remove('anima');void c.offsetWidth;c.classList.add('anima');
    var vv=$('.vx-cel-v',lado),tela=$('.vx-cel-tela',lado),bar=$('.vx-cel-barra i',lado);
    vv.onplay=function(){tela.classList.add('tocando')};vv.onpause=function(){tela.classList.remove('tocando')};
    vv.ontimeupdate=function(){bar.style.width=(vv.duration?vv.currentTime/vv.duration*100:0)+'%';};}
  function alterna(){var vv=$('.vx-cel-v',lado);if(!vv)return;if(vv.paused){var pr=vv.play();if(pr&&pr.catch)pr.catch(function(){});}else vv.pause();}
  function pintaLado(forca){var abre=!!(sel&&porId(sel));if(!abre)sel=null;
    if(abre){clearTimeout(tFecha);if(lado.hidden){lado.hidden=false;void lado.offsetWidth;}raiz.classList.add('com-lado','cel');}
    else if(raiz.classList.contains('com-lado')){raiz.classList.remove('com-lado','cel');clearTimeout(tFecha);tFecha=setTimeout(function(){if(!sel){lado.hidden=true;$('#vx-lado-c').innerHTML='';}},420);}
    else lado.hidden=true;
    if(abre&&(forca||ladoSel!==sel)){pintaCel();$('#vx-lado-c').scrollTop=0;}
    lado.classList.add('modo-cel');ladoSel=sel;}
  function pinta(forca){pintaLado(forca);pintaLista();}
  function carrega(){return loja('readonly',function(o){return o.getAll()}).then(function(l){lido=true;vids=(l||[]).filter(function(v){return v.dono===DONO&&(v.arquivo||v.remoto)});pinta(true);fazCapas();})
    .catch(function(){lido=true;vids=[];pinta(true);toast('Este navegador bloqueou o armazenamento local. Os vídeos não vão ficar salvos.');});}
  function abre(id,toca){if(sel===id&&!toca)return fecha();sel=id;pinta();if(toca){var pl=$('.vx-player',lado);if(pl){var pr=pl.play();if(pr&&pr.catch)pr.catch(function(){});}}}
  function fecha(){var id=sel;sel=null;pinta();var r=id&&$('[data-abre="'+id+'"]',raiz);if(r)r.focus();}
  // Ações num vídeo
  function abreTikTok(v){if(!window.PerseuTikTok)return;if(!v.arquivo)toast('Baixando o vídeo da sua conta…');else if(v.arquivo.size>${MAX_NUVEM})toast('Deixando o vídeo mais leve para o TikTok…');
    perseuNuvem.arquivo(v).then(function(arq){window.PerseuTikTok.abre({id:v.id,arquivo:arq,titulo:titulo(v),duracao:v.duracao},function(r){if(r.rascunho)return;
    v.publicado=Date.now();v.publicadoEm=(v.publicadoEm||[]).concat([{rede:'tiktok',user:r.user,foto:r.foto}]);guarda(v).then(function(){pintaLista();});});},function(e){toast(e&&e.motivo?perseuNuvem.motivo(e.motivo):'Não deu para baixar o vídeo agora. Tente de novo.');});}
  function fixa(v,on){v.fixado=on;guarda(v).then(function(){pintaLista();toast(v.fixado?'Vídeo fixado no topo.':'Vídeo desafixado.');});}
  function apaga(ids){return loja('readwrite',function(o){var q;ids.forEach(function(id){q=o.delete(id)});return q;}).then(function(){
    ids.forEach(function(id){if(urls[id]){URL.revokeObjectURL(urls[id]);delete urls[id];}if(capas[id]){URL.revokeObjectURL(capas[id]);delete capas[id];}delete marc[id];if(sel===id)sel=null;});
    vids=vids.filter(function(x){return ids.indexOf(x.id)<0});pinta(true);perseuNuvem.apaga(ids);});}
  // Confirmação de remover: modal próprio (no lugar do confirm do navegador). Resolve true só no "Remover".
  function confirmaRemover(l){return new Promise(function(ok){
    var d=document.getElementById('vx-rm');
    if(!d){d=document.createElement('dialog');d.id='vx-rm';d.className='vx-rm';d.setAttribute('aria-labelledby','vx-rm-tit');d.setAttribute('aria-describedby','vx-rm-txt');
      d.innerHTML='<div class="vx-rm-caixa"><div class="vx-rm-pv" id="vx-rm-pv"></div><span class="vx-rm-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M10 11v6M14 11v6"/></svg></span><b id="vx-rm-tit"></b><p id="vx-rm-txt"></p><small>O que já foi publicado no TikTok continua lá.</small><div class="vx-rm-bts"><button type="button" class="vx-rm-nao" value="nao">Cancelar</button><button type="button" class="vx-rm-sim" value="sim">Remover</button></div></div>';
      document.body.appendChild(d);
      d.addEventListener('click',function(e){if(e.target===d)d.close('nao');var b=e.target.closest('button[value]');if(b)d.close(b.value);});}
    var um=l.length===1;
    d.querySelector('#vx-rm-tit').textContent=um?'Remover este vídeo?':'Remover '+l.length+' vídeos?';
    d.querySelector('#vx-rm-txt').textContent=um?'“'+titulo(l[0])+'” sai dos seus vídeos no Perseu. Não dá para desfazer.':'Os '+l.length+' vídeos selecionados saem dos seus vídeos no Perseu. Não dá para desfazer.';
    d.querySelector('#vx-rm-pv').innerHTML=l.slice(0,3).map(function(v,i){return '<video muted playsinline preload="metadata" src="'+url(v)+'#t=0.5" style="--i:'+i+'"></video>'}).join('');
    d.returnValue='';d.onclose=function(){d.onclose=null;d.querySelectorAll('video').forEach(function(x){x.removeAttribute('src');});ok(d.returnValue==='sim');};
    d.showModal();d.querySelector('.vx-rm-nao').focus();});}
  function tira(v){confirmaRemover([v]).then(function(sim){if(!sim)return;
    apaga([v.id]).then(function(){toast('Vídeo removido.');},function(){toast('Não deu para remover. Tente de novo.');});});}
  function baixa(v){var a=document.createElement('a');a.href=url(v);a.download=v.nome;document.body.appendChild(a);a.click();a.remove();}
  function renomeia(v){var r=$('[data-abre="'+v.id+'"] .vx-c-nome',raiz);if(!r)return;r.closest('.vx-card').classList.add('renomeia');var i=document.createElement('input'),feito=false;i.className='vid-renome';i.value=titulo(v);i.setAttribute('aria-label','Novo nome do vídeo');r.replaceWith(i);i.focus();i.select();
    function fim(ok){if(feito)return;feito=true;var n=i.value.trim().slice(0,120);if(ok&&n&&n!==titulo(v)){v.titulo=n;guarda(v).then(function(){pinta(true)},function(){pinta(true)});}else pinta(true);}
    i.onclick=function(e){e.stopPropagation();};
    i.onkeydown=function(e){e.stopPropagation();if(e.key==='Enter'){e.preventDefault();fim(true);}else if(e.key==='Escape'){fim(false);}};i.onblur=function(){fim(true);};}
  function marcados(){return Object.keys(marc).filter(function(id){return marc[id]}).map(porId).filter(Boolean);}
  // Publicar: abre a janela do TikTok com o vídeo marcado (um por vez, porque cada post tem a sua legenda e privacidade).
  $('#vx-massa-pub').onclick=function(){var l=marcados();if(l.length!==1)return toast('Selecione um vídeo por vez para publicar.');abreTikTok(l[0]);};
  $('#vx-massa-ag').onclick=function(){var l=marcados().filter(function(v){return !v.publicado});if(!l.length)return toast('Esses vídeos já foram publicados.');vaiAgendar(l.map(function(v){return v.id}));};
  $('#vx-massa-limpa').onclick=function(){marc={};pintaLista();};
  $('#vx-massa-baixa').onclick=function(){marcados().forEach(function(v,i){setTimeout(function(){baixa(v)},i*250);});};
  $('#vx-massa-tira').onclick=function(){var l=marcados();if(!l.length)return;confirmaRemover(l).then(function(sim){if(!sim)return;
    apaga(l.map(function(v){return v.id})).then(function(){toast(l.length>1?l.length+' vídeos removidos.':'Vídeo removido.');},function(){toast('Não deu para remover. Tente de novo.');});});};
  lado.addEventListener('keydown',function(e){var i=e.target;if((e.key===' '||e.key==='Enter')&&i.classList.contains('vx-cel-tela')){e.preventDefault();alterna();}});
  lado.addEventListener('click',function(e){var b=e.target.closest('.vx-tk-bt'),v;if(b){if((v=porId(b.dataset.id)))abreTikTok(v);return;}if(e.target.closest('.vx-cel-tela'))alterna();});
  $('#vx-esc').onclick=fecha;
  // Cliques na lista
  raiz.addEventListener('change',function(e){var i=e.target,v;
    if(i.dataset.marca){marc[i.dataset.marca]=i.checked;var r=i.closest('.vx-card');if(r)r.classList.toggle('marc',i.checked);pintaMassa();}
    else if(i.dataset.fixa&&(v=porId(i.dataset.fixa)))fixa(v,i.checked);});
  raiz.addEventListener('click',function(e){var t=e.target,b,v;if(lado.contains(t))return;
    if(t.closest('.vx-marca')){e.stopPropagation();return;}
    if((b=t.closest('[data-menu]'))){e.stopPropagation();return abreMenu(b);}
    if((b=t.closest('[data-acao]'))){e.stopPropagation();fechaMenu();if(!(v=porId(b.dataset.id)))return;var a=b.dataset.acao;if(a==='agenda')vaiAgendar([v.id]);else if(a==='nome')renomeia(v);else if(a==='fixa')fixa(v,!v.fixado);else if(a==='marca'){marc[v.id]=!marc[v.id];pintaLista();}else if(a==='baixar')baixa(v);else if(a==='tira')tira(v);else if(a==='tiktok')abreTikTok(v);return;}
    if(t.closest('.vid-renome'))return;
    // Com algum vídeo marcado, clicar no cartão marca ou desmarca; sem nenhum, abre o vídeo no celular ao lado.
    if((b=t.closest('[data-abre]'))){var id=b.dataset.abre;if(marcados().length){marc[id]=!marc[id];b.classList.toggle('marc',marc[id]);var ck=$('[data-marca]',b);if(ck)ck.checked=marc[id];return pintaMassa();}
      return sel===id?fecha():abre(id,true);}
    if((b=t.closest('[data-f]'))){filtro=b.dataset.f;return pintaLista();}
  });
  raiz.addEventListener('keydown',function(e){var i=e.target;if((e.key==='Enter'||e.key===' ')&&i.classList&&i.classList.contains('vx-card')){e.preventDefault();i.click();}});
  $('#vid-busca').addEventListener('input',function(){busca=this.value.trim();pintaLista();});
  document.addEventListener('keydown',function(e){
    if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K')){e.preventDefault();$('#vid-busca').focus();return;}
    if(e.key==='Escape'&&menuDe){var mb=$('[data-menu="'+menuDe+'"]',raiz);fechaMenu();if(mb)mb.focus();return;}
    if(e.key==='Escape'){var a=document.activeElement;if(a&&a.id==='vid-busca')return a.blur();if(a&&a.classList&&a.classList.contains('vid-renome'))return;if(sel)fecha();}});
  $$('.vx-enviar').forEach(function(l){l.onclick=abreUp;});
  // Veio de "Enviar vídeo novo", no + do chat: já abre a janela de envio
  if(new URLSearchParams(location.search).has('enviar')){history.replaceState(null,'',location.pathname);abreUp();}
  // Novo vídeo: modal com área para arrastar o arquivo ou escolher do computador.
  function abreUp(){var d=document.getElementById('vx-up');
    if(!d){d=document.createElement('dialog');d.id='vx-up';d.className='vx-up';d.setAttribute('aria-labelledby','vx-up-tit');
      d.innerHTML='<div class="vx-up-caixa"><header><div><b id="vx-up-tit">Novo vídeo</b><small>MP4, MOV ou WEBM de até 500 MB, na vertical (9:16) de preferência.</small></div><button type="button" class="vx-up-x" aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></header>'+
        '<button type="button" class="vx-up-zona" id="vx-up-zona"><span class="vx-up-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg></span><b>Arraste o vídeo para cá</b><small>ou <u>escolha do computador</u></small></button>'+
        '<p class="vx-up-nota">O vídeo fica guardado na sua conta e os agentes já podem usar. Acima de 50 MB, o Perseu deixa ele mais leve antes de enviar.</p></div>';
      document.body.appendChild(d);
      d.querySelector('.vx-up-x').onclick=function(){d.close();};
      d.addEventListener('click',function(e){if(e.target===d)d.close();});
      d.querySelector('#vx-up-zona').onclick=function(){$('#vid-arquivo').click();};}
    d.classList.remove('sobre');d.showModal();d.querySelector('#vx-up-zona').focus();}
  function fechaUp(){var d=document.getElementById('vx-up');if(d&&d.open)d.close();}
  // Enviar: pelo botão ou arrastando para qualquer lugar da página
  // Lê a duração e tira uma imagem do vídeo (um quadro perto do começo) para a capa da linha
  function le(f){return new Promise(function(ok){var v=document.createElement('video'),u=URL.createObjectURL(f),feito=false,ar=0,t=setTimeout(function(){fim(null)},8000);
    function fim(c){if(feito)return;feito=true;clearTimeout(t);var d=v.duration;v.removeAttribute('src');v.load();URL.revokeObjectURL(u);ok({duracao:isFinite(d)?d:0,capa:c,ar:ar});}
    v.preload='auto';v.muted=true;v.playsInline=true;
    v.onloadeddata=function(){var d=v.duration;v.currentTime=isFinite(d)&&d>0?Math.min(1,d*0.2):0.01;};
    v.onseeked=function(){try{var w=v.videoWidth,h=v.videoHeight;if(!w||!h)return fim(null);var k=Math.min(1,720/Math.min(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);var x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
      x.drawImage(v,0,0,c.width,c.height);ar=h/w;c.toBlob(function(b){fim(b)},'image/jpeg',0.88);}catch(e){fim(null)}};
    v.onerror=function(){fim(null)};v.src=u;});}
  function fazCapas(){var falta=vids.filter(function(v){return v.arquivo&&!v.semCapa&&(!v.capa||(v.capaV||0)<2)});(function prox(){var v=falta.shift();if(!v)return;
    le(v.arquivo).then(function(r){if(r.capa){v.capa=r.capa;v.capaV=2;if(capas[v.id]){URL.revokeObjectURL(capas[v.id]);delete capas[v.id];}}else v.semCapa=1;if(r.ar)v.ar=r.ar;if(!v.duracao&&r.duracao)v.duracao=r.duracao;return guarda(v);}).then(function(){pintaLista();prox();},prox);})();}
  function envia(arqs){var fs=Array.prototype.slice.call(arqs||[]),ok=fs.filter(function(f){return String(f.type).indexOf('video')===0&&f.size<=MAX}),fora=fs.length-ok.length;
    if(!ok.length){if(fs.length)toast(fs.length>1?'Esses arquivos não são vídeos ou passam de 500 MB.':'Esse arquivo não é um vídeo ou passa de 500 MB.');return;}
    toast('Enviando '+ok.length+(ok.length>1?' vídeos…':' vídeo…'));novos={};var base=Date.now(),feitos=[],sobem=[];
    Promise.all(ok.map(function(f,i){return le(f).then(function(r){var v={id:'v'+(base+i).toString(36),dono:DONO,arquivo:f,nome:f.name,tamanho:f.size,duracao:r.duracao,criado:base+i};if(r.capa){v.capa=r.capa;v.capaV=2;}if(r.ar)v.ar=r.ar;
      return guarda(v).then(function(){vids.push(v);novos[v.id]=1;feitos.push(v);sobem.push(perseuNuvem.sobe(v));});});}))
    .then(function(){filtro='todos';busca='';$('#vid-busca').value='';pinta(true);
      var resto=(fora?' '+fora+(fora>1?' arquivos ficaram':' arquivo ficou')+' de fora.':'');
      toast((feitos.some(function(v){return v.arquivo.size>${MAX_NUVEM}})?'Deixando mais leve e guardando na sua conta. Mantenha esta página aberta.':'Guardando na sua conta…')+resto);
      Promise.all(sobem).then(function(r){var n=r.filter(function(x){return !x}).length;
        toast(n?(n>1?n+' vídeos não chegaram à sua conta. O motivo está em cada um.':(feitos.map(perseuNuvem.envio).filter(function(e){return e&&e.erro})[0]||{longo:'O vídeo não chegou à sua conta.'}).longo):(feitos.length>1?feitos.length+' vídeos enviados.':'Vídeo enviado.')+resto);});
      setTimeout(function(){novos={};$$('.novo',raiz).forEach(function(x){x.classList.remove('novo')});},2600);})
    .catch(function(){toast('Não deu para guardar o vídeo neste navegador. Tente um arquivo menor.');carrega();});}
  $('#vx-bv-enviar').onclick=function(){$('#vid-arquivo').click();};
  $('#vid-arquivo').addEventListener('change',function(){if(this.files.length)fechaUp();envia(this.files);this.value='';});
  var arrastando=0;function temArq(e){return e.dataTransfer&&Array.prototype.indexOf.call(e.dataTransfer.types||[],'Files')>=0;}
  function upAberto(){var d=document.getElementById('vx-up');return d&&d.open?d:null;}
  addEventListener('dragenter',function(e){if(!temArq(e))return;e.preventDefault();arrastando++;var d=upAberto();if(d)d.classList.add('sobre');else solta.hidden=false;});
  addEventListener('dragover',function(e){if(temArq(e))e.preventDefault();});
  addEventListener('dragleave',function(e){if(!temArq(e))return;arrastando=Math.max(0,arrastando-1);if(!arrastando){solta.hidden=true;var d=upAberto();if(d)d.classList.remove('sobre');}});
  addEventListener('drop',function(e){if(!temArq(e))return;e.preventDefault();arrastando=0;solta.hidden=true;fechaUp();envia(e.dataTransfer.files);});
  try{var qB=new URLSearchParams(location.search).get('busca');if(qB){busca=qB.trim();$('#vid-busca').value=busca;}}catch(e){}
  pinta(true);carrega();addEventListener('perseu:videos',function(){carrega();});
})();
</script>`;

  const FORMATOS = [['posts', 'Carrossel'], ['estudio', 'Slideshow'], ['magia', 'Vídeo UGC'], '-', ['pedido', 'Legenda'], ['conversas', 'Responder comentários']];
  // Novo chat: saudação, caixa de pedido e o que espera por você (painel-novo.js)
  const pagNovo = novoChat ? require('./painel-novo').paginaNovo({ icl, ags: agentesDe(dados).map((a) => ({ id: a.id, nome: a.nome, av: avatarDe(a, 'pl-av') })), formatos: FORMATOS, nome, email, base }) : null;
  const pagContas = contasPag ? require('./painel-contas').paginaContas({ icl, ags: agentesDe(dados).map((a) => ({ id: a.id, nome: a.nome, cor: a.cor })), plano, hosted: contasPedidas, email, base, tiktok }) : null;
  // Métricas (painel-metricas.js)
  const pagMetricas = metricas ? require('./painel-metricas').paginaMetricas({ email, base, ws, tiktok }) : null;
  const pagPostados = postados ? require('./painel-postados').paginaPostados({ email, base }) : null;
  const pagPlanos = planosPag ? require('./painel-planos').paginaPlanos({ plano, livre: require('./configuracoes').acessoLivre(), base, assinatura, nome: nome === email ? '' : nome, precoTeste: require('./configuracoes').precoTeste(email) }) : null;
  const agsChat = agentesDe(dados).map((a) => ({ id: a.id, nome: a.nome, cor: a.cor, fala: falaDe(a.cor), av: avatarDe(a) }));
  // Chat (painel-chat.js): todos os agentes e a conversa com cada um
  const pagChat = chatPag ? require('./painel-chat').paginaChat({ email, base, pedidas: contasPedidas.length, liberada: !!(dados && dados.permissao), ags: agsChat, chats: secaoChats({ base, links: LINKS, agentes: agsChat, comParados: true }), corpo: FORMAS.gato[1] }) : null;


  const html = `<!DOCTYPE html>
<html lang="pt-BR"><head>${agentes ? `
<link rel="preload" href="/assets/fonts/yameno.otf" as="font" type="font/otf" crossorigin>` : ''}
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${cabecaTransicoes}
<title>${agentes ? 'Agentes' : videos ? 'Vídeos' : contasPag ? 'Contas' : chatPag ? 'Chat' : config ? 'Configurações' : cal ? 'Calendário' : novoChat ? 'Novo chat' : planosPag ? 'Planos' : postados ? 'Conteúdos postados' : 'Métricas'} — ${ws} · Perseu</title><link rel="icon" href="/icon.svg">
<link rel="stylesheet" href="/landing/perseu-system.css">
<link rel="preload" href="/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face{font-family:Inter;font-weight:400 700;font-display:swap;src:url(/assets/fonts/inter-latin.woff2) format("woff2")}
/* shortcut: Yameno Demo é só para uso pessoal; comprar a licença comercial (ahweproject.com) antes de lançar. */
@font-face{font-family:Yameno;font-display:swap;src:url(/assets/fonts/yameno.otf) format("opentype")}
*{box-sizing:border-box}html,body{height:100%}
body{margin:0;background:var(--fundo);color:var(--txt);font-family:Inter,system-ui,sans-serif;font-size:14px;-webkit-font-smoothing:antialiased;
  letter-spacing:-.005em}
a{color:inherit;text-decoration:none}button,input,textarea{font:inherit;color:inherit}button{background:none;border:0;cursor:pointer;padding:0}
.ic{width:18px;height:18px;flex:none}
.app{display:grid;grid-template-columns:var(--lado) minmax(0,1fr);grid-template-rows:minmax(0,1fr);height:100vh;background:#fff}
/* Barra de cima (moldura): mesma cor da lateral, atravessa a tela toda */
.principal{position:relative}
.cab{position:sticky;top:0;z-index:20;flex:none;display:flex;align-items:center;gap:6px;height:56px;padding:0 14px 0 24px;background:#fff;border-bottom:1px solid #EDEDED}
.cab-tit{min-width:0;font-size:14px;font-weight:500;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cab-mais{margin-left:auto}.cab-mais summary{color:#8A8A93}.cab-mais[open] summary{background:#F0F1F3;color:#111827}
.cab.vazio{position:absolute;top:0;left:0;height:auto;padding:12px;border:0;background:none}.cab.vazio>:not(#bt-mostrar){display:none}
#bt-mostrar{display:none;margin-left:-10px}.app.sem-lado #bt-mostrar{display:grid}.cab.vazio #bt-mostrar{margin:0}.vx-barra #bt-mostrar{margin:0 4px 0 0}
.app{position:relative}
.topo-nome{display:flex;flex-direction:column;min-width:0;gap:1px}
.topo-nome b{font-size:14px;font-weight:600;line-height:17px;color:#09090B;letter-spacing:-.005em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.topo-nome small{font-size:11.5px;line-height:14px;color:#5B5B5D;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.topo-logo{width:33px;height:33px;border-radius:8px;background:#141518;display:grid;place-items:center;overflow:hidden;flex:none}
.topo-logo img{width:100%;height:100%;object-fit:cover}.topo-logo .pm{width:19px;height:19px;object-fit:contain;filter:brightness(0) invert(1)}
.topo-bt{position:relative;width:34px;height:34px;border-radius:9px;display:grid;place-items:center;color:#6B7280;transition:background .15s,color .15s}
.topo-bt:hover{background:#F0F1F3;color:#111827}.topo-bt .ic{width:18px;height:18px}
.topo-conta{position:relative}.topo-conta summary{list-style:none;cursor:pointer}.topo-conta summary::-webkit-details-marker{display:none}
.topo-menu{position:absolute;right:0;top:calc(100% + 8px);z-index:60;min-width:230px;padding:6px;background:#fff;border:1px solid #E8E9EC;border-radius:12px;box-shadow:0 10px 30px rgba(16,24,40,.12)}
.topo-menu p{margin:0 0 4px;padding:8px 10px 10px;border-bottom:1px solid #F0F0F0;font-size:12.5px;color:#6B7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.topo-menu a{display:flex;align-items:center;gap:10px;height:36px;padding:0 10px;border-radius:8px;font-size:14px;color:#3F3F46}
.topo-menu a:hover{background:#F1F2F4}.topo-menu .ic{width:18px;height:18px;color:#5F6164}
.app{overflow:clip}.principal{z-index:1}
.casca{display:contents}
.principal{background:var(--app)}
.principal{grid-column:2;grid-row:1;margin:0;border:0;border-radius:0;background:#fff;display:flex;flex-direction:column;min-width:0;min-height:0;overflow:auto}
/* Moldura (todas as páginas menos o Novo chat): a lateral fica no fundo e o conteúdo num painel de cantos arredondados */
.app.moldura{--alto:calc(100vh - 20px);background:var(--bg-fundo)}
.mg{display:flex;align-items:center;gap:4px;min-width:0;font-size:14px;line-height:20px;color:#737373}
.mg-sep{width:14px;height:14px;flex:none;margin:0 3px;color:#A3A3A3}
.mg-casa{display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:8px;color:#404040;transition:background .15s,color .15s}
.mg-casa:hover{background:#F2F2F2;color:#0A0A0A}.mg-casa svg{width:19px;height:19px}
.mg-item{min-width:0;max-width:220px;padding:4px 6px;border-radius:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:color .15s,background .15s}
.mg-item:hover{color:#0A0A0A;background:#F2F2F2}
.mg-atual{flex:none;padding:4px 10px;border-radius:8px;background:#F0F0F0;color:#0A0A0A;font-weight:450;white-space:nowrap}
.mg-barra{position:relative;z-index:6;display:flex;align-items:center;gap:8px;flex:none;height:56px;padding:0 16px 0 18px;background:#fff}
/* Sem linha embaixo da barra: o que rola some num esfumado */
:is(.mg-barra,.vx-barra)::after{content:"";position:absolute;inset:100% 0 auto;height:14px;background:linear-gradient(var(--bg),transparent);pointer-events:none}
.mg-barra>.mg{flex:1}.mg-barra #bt-mostrar{margin:0 2px 0 -6px}
.vx-barra{height:56px;padding:0 16px 0 18px}.vx-barra .mg{flex:1}
.ct>.ct-lado{display:none}
.app.moldura .principal{margin:10px 10px 10px 0;border-radius:18px}
.app.moldura.sem-lado .principal{margin-left:10px}
.app.moldura.anima-lado .principal{transition:margin .38s cubic-bezier(.22,1,.36,1)}


/* Início no estilo central de ajuda: hero com campo + mosaico de cards + lista final (tema claro) */
.principal:has(.inicio){background:#fff}
.principal{scrollbar-width:none}.principal::-webkit-scrollbar,.lado::-webkit-scrollbar{display:none}.lado{scrollbar-width:none}
.inicio{padding:28px 32px 48px;display:flex;flex-direction:column;min-width:0}
.inicio[hidden],.bv[hidden]{display:none}
.vid{display:grid;grid-template-columns:minmax(0,1fr) 0px;align-items:start;min-height:var(--alto,100vh);overflow-x:clip;transition:grid-template-columns .42s cubic-bezier(.22,.8,.24,1)}
.vid.com-lado{grid-template-columns:minmax(0,1fr) 440px}.vid.com-lado.cel{grid-template-columns:minmax(0,1fr) 472px}.vid.cel .vx-lado{width:460px}.vx-lado[hidden]{display:none}
.vx-lado{width:428px;justify-self:start;opacity:0;transform:translateX(24px) scale(.985);transform-origin:right center;transition:opacity .28s ease,transform .42s cubic-bezier(.22,.8,.24,1),width .42s cubic-bezier(.22,.8,.24,1)}
.vid.com-lado .vx-lado{opacity:1;transform:none}
@keyframes vx-entra{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.vx-lado-c.anima .vx-ia>*,.vx-lado-c.anima .vx-ia-it,.vx-lado-c.anima .vx-det>*,.vx-lado-pe.anima{animation:vx-entra .46s cubic-bezier(.22,.8,.24,1) both}
.vx-lado-c.anima .vx-ia>:nth-child(2),.vx-lado-c.anima .vx-det>:nth-child(2){animation-delay:.06s}
.vx-lado-c.anima .vx-ia>:nth-child(3),.vx-lado-c.anima .vx-det>:nth-child(3){animation-delay:.1s}
.vx-lado-c.anima .vx-det>:nth-child(4){animation-delay:.14s}.vx-lado-c.anima .vx-det>:nth-child(n+5){animation-delay:.18s}
.vx-lado-c.anima .vx-ia-it:nth-child(1){animation-delay:.14s}.vx-lado-c.anima .vx-ia-it:nth-child(2){animation-delay:.18s}.vx-lado-c.anima .vx-ia-it:nth-child(3){animation-delay:.22s}
.vx-lado-c.anima .vx-ia-it:nth-child(4){animation-delay:.26s}.vx-lado-c.anima .vx-ia-it:nth-child(n+5){animation-delay:.3s}
@keyframes vx-cel-entra{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}
.vx-lado-c.anima .vx-cel{animation:vx-cel-entra .55s cubic-bezier(.22,.8,.24,1) both}
.vx-cel-wrap{display:flex;align-items:center;justify-content:center;padding:4px 0 0}
.vx-cel{position:relative;height:min(760px,calc(var(--alto,100vh) - 168px));aspect-ratio:9/19.5;padding:9px;border-radius:46px;background:#0B0B0D;box-shadow:inset 0 0 0 1.5px #2C2C31,0 0 0 1px #D4D4D8,0 30px 60px -12px rgba(16,24,40,.28),0 12px 24px -8px rgba(16,24,40,.14)}
.vx-cel::before,.vx-cel::after{content:"";position:absolute;width:3px;border-radius:2px;background:#C9C9CE}
.vx-cel::before{left:-3px;top:22%;height:9%;box-shadow:0 64px 0 #C9C9CE}
.vx-cel::after{right:-3px;top:28%;height:14%}
.vx-cel-tela{position:relative;height:100%;border-radius:37px;overflow:hidden;background:#000;cursor:pointer;outline:none;isolation:isolate}
.vx-cel-tela:focus-visible{box-shadow:0 0 0 2px #93C5FD}
.vx-cel .vx-cel-v{display:block;width:100%;height:100%;max-height:none;aspect-ratio:auto;border-radius:0;background:#000;object-fit:cover}
.vx-cel-ilha{position:absolute;top:10px;left:50%;z-index:2;width:31%;height:24px;border-radius:14px;background:#000;transform:translateX(-50%)}
.vx-cel-play{position:absolute;left:50%;top:50%;z-index:2;display:grid;place-items:center;width:54px;height:54px;border-radius:50%;background:rgba(17,17,20,.42);color:#fff;transform:translate(-50%,-50%);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:opacity .2s,transform .2s}
.vx-cel-play svg{width:22px;height:22px;margin-left:3px}
.vx-cel-tela:hover .vx-cel-play{transform:translate(-50%,-50%) scale(1.06)}
.vx-cel-tela.tocando .vx-cel-play{opacity:0;transform:translate(-50%,-50%) scale(.9)}
.vx-cel-barra{position:absolute;left:18px;right:18px;bottom:14px;z-index:2;height:3px;border-radius:2px;background:rgba(255,255,255,.28);overflow:hidden}
.vx-cel-barra i{display:block;width:0;height:100%;border-radius:2px;background:#fff}
@media (max-width:1000px){.vid.cel .vx-lado{width:min(460px,calc(100vw - 16px))}}@media (max-width:640px){.vx-cel{height:min(600px,calc(100vh - 168px))}.vid.cel .vx-lado{width:100vw}}
@media (prefers-reduced-motion:reduce){.vid,.vx-lado{transition:none}.vx-lado-c.anima *,.vx-lado-pe.anima{animation:none!important}}@container vx (max-width:760px){.vx-avs{display:none}.vx-busca kbd{display:none}}@container vx (max-width:640px){.vx-enviar span{display:none}.vx-enviar{width:32px;padding:0;justify-content:center}}
.vid .ic{width:16px;height:16px}
.vid [hidden]{display:none!important}
.vid .sr,.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.vx{min-width:0;padding:0;container-type:inline-size;container-name:vx}
/* Topo: título grande com serifa e o botão de enviar, separados do conteúdo por uma linha fina */
.vx-barra{position:relative;z-index:6;display:flex;align-items:center;gap:10px;height:64px;min-width:0;padding:0 24px 0 14px;background:#fff}
.vx-barra>*{flex-shrink:0}
.vx-h1{margin:0 0 0 4px;font-family:ui-serif,"New York","Iowan Old Style",Charter,Georgia,serif;font-size:27px;font-weight:400;line-height:1;letter-spacing:-.015em;color:#0A0A0A}
.vx-rola{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:22px 24px 160px;scrollbar-width:thin;scrollbar-color:#E5E5E5 transparent}
/* Busca larga e os filtros em pílulas, como as sugestões da referência */
.vx-busca{display:flex;align-items:center;gap:11px;height:48px;padding:0 10px 0 16px;border:1px solid #EBEBEB;border-radius:13px;background:#FAFAFA;color:#8A8A8A;cursor:text;transition:background .15s,border-color .15s,box-shadow .15s}
.vx-busca:hover{border-color:#E0E0E0}
.vx-busca:focus-within{background:#fff;border-color:#93C5FD;box-shadow:0 0 0 3px rgba(37,99,235,.1)}
.vid .vx-busca .ic{width:18px;height:18px}
.vx-busca input{flex:1;min-width:0;border:0;outline:0;background:none;font:inherit;font-size:15px;color:#111827}
.vx-busca input::placeholder{color:#9A9A9A}.vx-busca input::-webkit-search-cancel-button{display:none}
.vx-busca kbd{height:22px;padding:0 7px;border-radius:7px;background:#fff;border:1px solid #E7E7E7;font:500 11.5px/20px inherit;color:#8A8A8A}
.vx-abas{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 22px}
.vx-abas button{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 14px;border:1px solid #EDEDED;border-radius:10px;background:#FAFAFA;font-size:13.5px;font-weight:400;color:#6B6B6B;white-space:nowrap;transition:background .15s,color .15s,border-color .15s}
.vx-abas button:hover{background:#F2F2F2;color:#0A0A0A}
.vx-abas button[aria-pressed=true]{border-color:#0A0A0A;background:#0A0A0A;color:#fff}
.vx-abas span{font-size:12.5px;color:#ADADAD;font-variant-numeric:tabular-nums}.vx-abas span:empty{display:none}
.vx-abas button[aria-pressed=true] span{color:#A3A3A3}
/* Busca e filtros no estilo da referência: campo largo e arredondado, filtros em pílulas cheias sem borda */
.vx-rola{display:flex;flex-direction:column;padding:22px 24px 24px}
.vx-busca{flex:none;height:44px;gap:10px;padding:0 14px;border:1px solid #ECECEC;border-radius:12px;background:#fff;color:#737373}
.vx-busca:hover{border-color:#DCDCDC}
.vx-busca:focus-within{background:#fff;border-color:#C7C7C7;box-shadow:0 1px 3px rgba(0,0,0,.05)}
.vid .vx-busca .ic{width:16px;height:16px;stroke-width:2}
.vx-busca input{font-size:15px;color:#0A0A0A}.vx-busca input::placeholder{color:#8F8F8F}
.vx-busca kbd{display:none}
.vx-abas{flex:none;gap:8px;margin:12px 0 20px}
.vx-abas button{height:30px;padding:0 13px;border:0;border-radius:999px;background:#F5F5F5;font-size:13.5px;color:#6B6B6B;gap:0}
.vx-abas button:hover{background:#EDEDED;color:#262626}
.vx-abas button[aria-pressed=true]{background:#E9E9E9;color:#0A0A0A;font-weight:400}
.vx-abas span{display:none}
/* Os vídeos ficam num painel próprio, como o mosaico da referência */
.vx-painel{flex:1 0 auto}
.vx-painel .vx-card{border-radius:14px}
/* Movimento discreto: o card entra com um leve fade, o hover só escurece a borda da imagem e mostra os controles */
.vx-card{transition:box-shadow .2s,transform .2s cubic-bezier(.2,.7,.3,1)}
.vx-card::after{background:linear-gradient(to bottom,rgba(0,0,0,.38),rgba(0,0,0,0) 30%,rgba(0,0,0,0) 62%,rgba(0,0,0,.42));transition:opacity .18s ease}
.vx-c-topo,.vx-c-pe{transform:none!important;transition:opacity .18s ease}
.vx-card:active{transform:scale(.99)}
.vx-grade.entra .vx-card{animation:vx-entra .5s cubic-bezier(.2,.7,.3,1) both;animation-delay:calc(var(--i,0) * 40ms)}
@keyframes vx-entra{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.vx-grade.entra .vx-card,.vx-card.novo{animation:none}.vx-card:active{transform:none}}
.vx-painel .vx-nada{margin:28px 0}
.vid:has(.vx-grade.marcando) .vx-painel{padding-bottom:110px}

.vx-novo{position:relative;display:inline-flex;align-items:center;gap:6px;height:34px;margin-left:6px;padding:0 15px 0 11px;border-radius:12px;background:#1D5CF5;color:#fff;font-size:13.5px;font-weight:600;letter-spacing:-.005em;cursor:pointer;user-select:none;transition:background .15s,transform .15s}
.vx-novo:hover{background:#174FDB}
.vx-novo:active{transform:scale(.98)}
.vx-novo:focus-visible{outline:2px solid #BFD3FE;outline-offset:2px}
.vid .vx-novo .ic{width:16px;height:16px;stroke-width:2.2}
/* Lista no centro da página, rolando por dentro e sumindo suavemente em cima e embaixo */
.vid:not(.vazia) .vx{position:relative;display:flex;flex-direction:column;height:var(--alto,100vh);padding-bottom:0}
.vx-barra{flex:none}.vx-barra .vx-novo{margin-left:auto}
.vid.vazia .vx-rola{display:none}
#vx-lista:empty{display:none}
/* Mosaico: colunas montadas no script, cada vídeo na coluna mais curta */
.vx-grade{display:flex;align-items:flex-start;gap:var(--gap,20px)}
.vx-col{display:flex;flex:1;flex-direction:column;gap:var(--gap,20px);min-width:0}
.vx-card{position:relative;isolation:isolate;container-type:inline-size;border-radius:16px;overflow:hidden;background:#EDEDED;cursor:pointer;outline:none;transition:box-shadow .2s}
.vx-card:focus-visible{box-shadow:0 0 0 2px #fff,0 0 0 4px #93C5FD}
.vx-card.sel{box-shadow:0 0 0 2px #fff,0 0 0 4px #0A0A0A}
.vx-card.marc{box-shadow:0 0 0 2px #fff,0 0 0 4px #1D5CF5}
.vx-c-m{position:relative;width:100%;overflow:hidden}
.vx-c-m img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover}
.vx-c-sem{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(160deg,#3F3F46,#18181B);color:#ffff}
.vx-c-sem svg{width:22px;height:22px}
/* Por cima da capa: sombra no topo e no pé só enquanto o mouse está em cima */
.vx-card::after{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(to bottom,rgba(0,0,0,.5),rgba(0,0,0,0) 34%,rgba(0,0,0,0) 58%,rgba(0,0,0,.5));opacity:0;pointer-events:none;transition:opacity .25s}
.vx-c-topo,.vx-c-pe{position:absolute;left:0;right:0;z-index:2;display:flex;align-items:center;gap:8px;opacity:0;transition:opacity .22s ease,transform .3s cubic-bezier(.22,.8,.24,1)}
.vx-c-topo{top:0;padding:12px 12px 0;transform:translateY(-6px)}
.vx-c-pe{bottom:0;padding:0 12px 12px;transform:translateY(6px)}
.vx-card:hover::after,.vx-card:focus-within::after,.vx-card.menu-on::after,.vx-card.renomeia::after{opacity:1}
.vx-card:hover .vx-c-topo,.vx-card:focus-within .vx-c-topo,.vx-card.menu-on .vx-c-topo,.vx-card.renomeia .vx-c-topo,
.vx-card:hover .vx-c-pe,.vx-card:focus-within .vx-c-pe,.vx-card.menu-on .vx-c-pe{opacity:1;transform:none}
/* Marcando vários: o círculo de marcar fica à vista em todos os cartões */
.vx-grade.marcando .vx-c-topo,.vx-card.marc .vx-c-topo{opacity:1;transform:none}
.vx-grade.marcando .vx-card:not(:hover):not(:focus-within) .vx-c-quem,.vx-grade.marcando .vx-card:not(:hover):not(:focus-within) .vx-c-mais{opacity:0}
.vx-c-quem{display:flex;align-items:center;gap:9px;flex:1;min-width:0;transition:opacity .2s}
.vx-c-nome{min-width:0;font-size:14.5px;font-weight:500;line-height:20px;letter-spacing:-.01em;color:#ffff;text-shadow:0 1px 3px rgba(0,0,0,.35);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vx-c-quem .vid-renome{height:30px;font-size:14px}
.vx-c-st,.vx-marca,.vx-c-mais,.vx-c-pin{display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.2);color:#ffff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.28);-webkit-backdrop-filter:blur(12px) saturate(1.4);backdrop-filter:blur(12px) saturate(1.4)}
.vid .vx-c-st .ic{width:15px;height:15px;stroke-width:2}
.vx-c-st i{width:8px;height:8px;border-radius:50%;background:#EF4444;box-shadow:0 0 0 2px rgba(239,68,68,.25)}
.vx-c-st.pub{background:#1D5CF5;box-shadow:none}
.vx-c-avs{display:flex;flex:none;padding-left:6px}
.vx-cav{position:relative;display:grid;place-items:center;flex:none;width:30px;height:30px;margin-left:-8px;border-radius:50%;overflow:hidden;background:var(--c);box-shadow:0 0 0 2px rgba(255,255,255,.9)}
.vx-cav img{width:100%;height:100%;object-fit:cover}
.vx-cav em{font-style:normal;font-size:12px;font-weight:600;color:#ffff}
.vx-c-dir{display:flex;gap:6px;flex:none;margin-left:auto}
.vx-marca{position:relative;cursor:pointer;color:transparent;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.8);transition:background .15s,color .15s,box-shadow .15s}
.vx-marca input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.vid .vx-marca .ic{width:15px;height:15px;stroke-width:2.4}
.vx-marca:hover{background:rgba(255,255,255,.32);color:rgba(255,255,255,.7)}
.vx-card.marc .vx-marca{background:#1D5CF5;color:#ffff;box-shadow:none}
.vx-marca:focus-within{outline:2px solid #ffff;outline-offset:1px}
.vx-c-mais{transition:background .15s}.vx-c-mais:hover,.vx-card.menu-on .vx-c-mais{background:rgba(255,255,255,.34)}
.vx-c-mais:focus-visible{outline:2px solid #ffff;outline-offset:1px}
.vid .vx-c-mais .ic{width:17px;height:17px}
.vx-c-envio{position:absolute;top:50%;left:50%;z-index:2;width:max-content;max-width:calc(100% - var(--s-6));padding:var(--s-2) var(--s-4);border-radius:var(--r-card);background:var(--bg-modal);color:var(--text-forte);font-size:var(--t-apoio);line-height:var(--t-apoio-lh);font-weight:600;font-variant-numeric:tabular-nums;text-align:center;transform:translate(-50%,-50%);pointer-events:none}.vx-c-envio[hidden]{display:none}.vx-c-envio.ruim{font-weight:400}
.vx-c-pin{position:absolute;top:12px;right:12px;z-index:2;background:rgba(0,0,0,.32);transition:opacity .2s}
.vid .vx-c-pin .ic{width:14px;height:14px}
.vx-card:hover .vx-c-pin,.vx-card:focus-within .vx-c-pin,.vx-grade.marcando .vx-c-pin{opacity:0}
/* Pé: botões de vidro, como o Like e o Save da referência */
.vx-c-bt{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:0;height:40px;padding:0 15px;border-radius:999px;background:rgba(255,255,255,.2);color:#ffff;font-size:14px;font-weight:500;letter-spacing:-.005em;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22);-webkit-backdrop-filter:blur(14px) saturate(1.5);backdrop-filter:blur(14px) saturate(1.5);transition:background .15s,transform .15s}
.vx-c-bt span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vid .vx-c-bt .ic{flex:none;width:16px;height:16px;stroke-width:1.8}
button.vx-c-bt:hover{background:rgba(255,255,255,.32)}button.vx-c-bt:active{transform:scale(.97)}
button.vx-c-bt:focus-visible{outline:2px solid #ffff;outline-offset:1px}
.vx-c-bt1,.vx-c-ok{flex:1}
.vx-c-bt1{background:rgba(29,92,245,.62);box-shadow:inset 0 0 0 1px rgba(147,180,250,.35)}
button.vx-c-bt1:hover{background:rgba(29,92,245,.8)}
.vx-c-ok{cursor:default;background:rgba(255,255,255,.2)}
.vx-c-ok .ic{color:#ffff}
.vx-c-b2{flex:none;margin-left:auto}
@container (max-width:280px){.vx-c-b2{width:40px;padding:0}.vx-c-b2 span{display:none}}
@container (max-width:210px){.vx-c-topo{padding:10px 10px 0;gap:6px}.vx-c-pe{padding:0 10px 10px;gap:6px}.vx-c-bt{height:34px;padding:0 10px;font-size:13px}.vx-c-b2{width:34px}.vx-c-bt1 .ic,.vx-c-ok .ic{display:none}.vx-c-nome{font-size:13.5px}.vx-c-quem{gap:7px}.vx-c-st,.vx-c-mais,.vx-marca{width:28px;height:28px}.vx-cav{width:26px;height:26px}.vx-grade:not(.marcando) .vx-card:not(.marc) .vx-marca{display:none}}
.vx-card.novo{animation:vx-entra .5s cubic-bezier(.2,.7,.3,1) both}@media (prefers-reduced-motion:reduce){.vx-card.novo{animation:none}}
@keyframes vx-novo{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}
@media (hover:none){.vx-card::after,.vx-c-topo,.vx-c-pe{opacity:1;transform:none}.vx-c-pin{display:none}}
@media (prefers-reduced-motion:reduce){.vx-card,.vx-card *,.vx-card::after{transition:none!important;animation:none!important}}
/* Mais opções */
.vx-menu{position:fixed;z-index:85;min-width:184px;padding:5px;border:1px solid #EBEBEB;border-radius:13px;background:#fff;box-shadow:0 18px 40px -10px rgba(16,24,40,.22),0 4px 10px -4px rgba(16,24,40,.08);animation:vx-menu .16s ease-out both}
.vx-menu button{display:flex;align-items:center;gap:10px;width:100%;height:36px;padding:0 10px;border-radius:9px;font-size:13.5px;color:#262626;text-align:left;outline:none}
.vx-menu button:hover,.vx-menu button:focus-visible{background:#F4F4F5}
.vid .vx-menu .ic{width:16px;height:16px;color:#737373}
.vx-menu .vx-perigo{color:#DC2626}.vid .vx-menu .vx-perigo .ic{color:#DC2626}.vx-menu .vx-perigo:hover,.vx-menu .vx-perigo:focus-visible{background:#FEF2F2}
@keyframes vx-menu{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}
.vx-massa-ag{color:#fff}
/* Modal Novo vídeo: visual escuro da landing, área de arrastar com brilho azul */
.vx-up{border:0;padding:0;background:none;max-width:none;max-height:none;color:var(--text);font-family:Inter,system-ui,sans-serif;color-scheme:dark}
.vx-up::backdrop{background:rgba(10,10,10,.6);backdrop-filter:blur(6px)}
.vx-up[open] .vx-up-caixa{animation:vx-rm-entra .34s cubic-bezier(.22,.8,.24,1) both}
.vx-up-caixa{width:min(520px,calc(100vw - 32px));padding:18px;border-radius:20px;background:radial-gradient(90% 60% at 50% 115%,rgba(58,122,236,.3),transparent 70%),var(--bg);border:1px solid rgba(255,255,255,.12);box-shadow:0 40px 90px -30px rgba(0,0,0,.85)}
.vx-up header{display:flex;align-items:flex-start;gap:12px;padding:2px 2px 16px}.vx-up header>div{flex:1}
.vx-up header b{display:block;font-size:16px;font-weight:600;color:var(--text-forte);letter-spacing:-.01em}.vx-up header small{display:block;margin-top:2px;color:var(--text-3);font-size:12.5px}
.vx-up-x{width:32px;height:32px;border-radius:9px;border:0;background:none;color:var(--text-3);display:grid;place-items:center;cursor:pointer;transition:background .15s,color .15s}.vx-up-x svg{width:16px;height:16px}.vx-up-x:hover{background:var(--bg-elev-2);color:var(--text-forte)}
.vx-up-zona{position:relative;width:100%;display:flex;flex-direction:column;align-items:center;gap:6px;padding:44px 20px 40px;border-radius:16px;border:1.5px dashed rgba(255,255,255,.16);background:rgba(255,255,255,.02);color:var(--text);font:inherit;cursor:pointer;transition:border-color .2s,background .2s,transform .25s cubic-bezier(.22,.8,.24,1)}
.vx-up-zona:hover{border-color:rgba(78,156,246,.55);background:rgba(78,156,246,.05)}
.vx-up-zona b{font-size:15px;font-weight:600;color:var(--text-forte)}.vx-up-zona small{font-size:13px;color:var(--text-3)}.vx-up-zona u{color:var(--azul);text-underline-offset:2px;text-decoration-color:rgba(78,156,246,.45)}
.vx-up-ic{width:52px;height:52px;margin-bottom:8px;border-radius:16px;display:grid;place-items:center;color:#fff;background:linear-gradient(165deg,var(--azul-fundo),var(--azul));box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 3px 3px rgba(24,74,184,.3),0 12px 24px -8px rgba(58,122,236,.6);transition:transform .3s cubic-bezier(.22,.8,.24,1)}
.vx-up-ic svg{width:22px;height:22px}
.vx-up.sobre .vx-up-zona{border-style:solid;border-color:var(--azul);background:rgba(78,156,246,.1);transform:scale(1.01)}
.vx-up.sobre .vx-up-ic{transform:translateY(-4px)}
.vx-up-zona:focus-visible,.vx-up-x:focus-visible{outline:2px solid var(--azul-gelo);outline-offset:2px}
.vx-up-nota{margin:12px 2px 2px;text-align:center;color:var(--text-3);font-size:12px}
@media (prefers-reduced-motion:reduce){.vx-up *{animation:none!important;transition:none!important}}
/* Modal de remover vídeo: visual escuro da landing */
.vx-rm{border:0;padding:0;background:none;max-width:none;max-height:none;color:var(--text);font-family:Inter,system-ui,sans-serif;color-scheme:dark}
.vx-rm::backdrop{background:rgba(10,10,10,.6);backdrop-filter:blur(6px)}
.vx-rm[open] .vx-rm-caixa{animation:vx-rm-entra .34s cubic-bezier(.22,.8,.24,1) both}
@keyframes vx-rm-entra{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}
.vx-rm-caixa{width:min(380px,calc(100vw - 32px));display:flex;flex-direction:column;align-items:center;text-align:center;padding:28px 24px 22px;border-radius:20px;background:radial-gradient(90% 55% at 50% 0,rgba(239,68,68,.12),transparent 70%),var(--bg);border:1px solid rgba(255,255,255,.12);box-shadow:0 40px 90px -30px rgba(0,0,0,.85)}
.vx-rm-pv{position:relative;height:92px;width:120px;margin-bottom:-14px}
.vx-rm-pv video{position:absolute;left:50%;top:0;width:52px;height:92px;object-fit:cover;border-radius:10px;background:#000;box-shadow:0 0 0 1px rgba(255,255,255,.14),0 10px 24px -8px rgba(0,0,0,.8);transform:translateX(calc(-50% + (var(--i) - 1) * 26px)) rotate(calc((var(--i) - 1) * 7deg))}
.vx-rm-pv video:only-child{transform:translateX(-50%)}
.vx-rm-pv video:first-child:nth-last-child(2){transform:translateX(calc(-50% - 14px)) rotate(-6deg)}.vx-rm-pv video:last-child:nth-child(2){transform:translateX(calc(-50% + 14px)) rotate(6deg)}
.vx-rm-ic{position:relative;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#2a1717;color:#FCA5A5;box-shadow:0 0 0 4px var(--bg),0 0 0 5px rgba(239,68,68,.35);margin-bottom:14px}
.vx-rm-ic svg{width:18px;height:18px}
.vx-rm b{font-size:17px;font-weight:600;color:var(--text-forte);letter-spacing:-.01em}
.vx-rm p{margin:8px 0 0;color:var(--text-2);font-size:13.5px;line-height:1.5;word-break:break-word}
.vx-rm small{display:block;margin-top:6px;color:var(--text-3);font-size:12.5px}
.vx-rm-bts{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;margin-top:22px}
.vx-rm-bts button{height:42px;border-radius:10px;border:0;font:inherit;font-size:14px;font-weight:500;cursor:pointer;transition:transform .2s cubic-bezier(.22,.8,.24,1),filter .2s,color .2s}
.vx-rm-nao{background:linear-gradient(180deg,rgba(39,39,39,.22),rgba(104,104,104,.22));color:var(--text);box-shadow:0 4px 5px rgba(22,22,22,.35),0 1px 2px rgba(22,22,22,.5)}
.vx-rm-sim{background:linear-gradient(165deg,#DC2626,#EF4444);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 3px 3px rgba(127,29,29,.35),0 8px 16px -6px rgba(220,38,38,.45)}
.vx-rm-bts button:hover{transform:translateY(-1px);filter:brightness(1.08);color:#fff}
.vx-rm-bts button:focus-visible{outline:2px solid var(--azul-gelo);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.vx-rm *{animation:none!important;transition:none!important}}
/* Selecionados: barra escura flutuando no pé da página */
.vx-massa{position:absolute;left:50%;bottom:28px;z-index:7;display:flex;align-items:center;gap:4px;width:max-content;margin:0;padding:6px 6px 6px 16px;border-radius:14px;background:#0A0A0A;color:#fff;font-size:13px;box-shadow:0 14px 30px -12px rgba(15,23,42,.5);transform:translateX(-50%);animation:vx-massa .3s cubic-bezier(.22,.8,.24,1) both}
.vx-massa>span{margin-right:10px}
.vx-massa-pub{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 14px;margin:0 6px 0 0;border-radius:9px;background:var(--acento);color:var(--acento-txt);font-size:13px;font-weight:600;transition:filter .15s}
.vx-massa-pub:hover{filter:brightness(1.06)}.vx-massa-pub:focus-visible{outline:2px solid var(--azul-gelo);outline-offset:2px}
.vx-massa-x{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 11px;border-radius:9px;font-size:13px;color:#D4D4D4;transition:background .15s,color .15s}
.vx-massa-x:hover{background:rgba(255,255,255,.1);color:#fff}.vx-massa-tira:hover{background:rgba(239,68,68,.18);color:#FCA5A5}
.vid .vx-massa .ic{width:15px;height:15px}
@keyframes vx-massa{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translateX(-50%)}}
@container vx (max-width:640px){.vx-novo span{display:none}.vx-novo{width:36px;padding:0;justify-content:center}.vx-busca kbd{display:none}}
.vx-lado-tit{min-width:0;font-size:13.5px;font-weight:500;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vx-nada{margin:40px 0 0;text-align:center;font-size:14px;color:#6B7280}
.vx-bv[hidden]{display:none}
/* Sem vídeos: a tela vazia ocupa a página toda e da barra só fica o botão da lateral */
.vid.vazia .vx{position:relative;display:flex;flex-direction:column;min-height:var(--alto,100vh)}
.vid.vazia .vx-barra{position:absolute;top:0;left:12px;background:none}.vid.vazia .vx-barra>:not(#bt-mostrar){display:none}
.vx-bv{flex:1}.vx-bv-nota{cursor:default}.vx-bv-nota:hover{color:#8A8A93;text-decoration:none}
.bv-sobe{animation:bv-sobe 2.8s cubic-bezier(.45,0,.25,1) infinite}
@keyframes bv-sobe{0%,55%,100%{transform:none}25%{transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.bv-sobe{animation:none}}
.vx-lado{position:sticky;top:8px;height:calc(var(--alto,100vh) - 16px);margin:8px 8px 8px 4px;display:flex;flex-direction:column;min-width:0;overflow:hidden;border-radius:14px;background:#F4F4F5}
.vx-lado-topo{display:flex;align-items:center;gap:8px;height:60px;padding:0 12px 0 14px;flex:none}
.vx-esc{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px 0 8px;border-radius:7px;background:#E7E7EA;font-size:12.5px;color:#52525B;transition:background .15s,color .15s}
.vx-esc:hover{background:#DDDDE1;color:#111827}.vid .vx-esc .ic{width:13px;height:13px}
.vx-lado-c{flex:1;min-height:0;overflow:auto;padding:0 14px 16px;scrollbar-width:none}.vx-lado-c::-webkit-scrollbar{display:none}
.vx-tk-pe{position:sticky;bottom:0;z-index:2;display:flex;justify-content:center;padding:12px 0 2px}
.vx-tk-bt{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 16px;border-radius:10px;border:0;background:var(--acento);color:var(--acento-txt);font:inherit;font-weight:600;cursor:pointer}
.vx-tk-bt .ic{width:16px;height:16px}.vx-tk-bt:hover{filter:brightness(1.06)}
@keyframes vx-pulso{0%,100%{box-shadow:0 0 0 0 rgba(34,197,94,.45)}60%{box-shadow:0 0 0 6px rgba(34,197,94,0)}}
@media (prefers-reduced-motion:reduce){.vx-ag.trabalha i{animation:none}}
.vx-itens{display:flex;flex-direction:column;gap:2px;width:100%}
.vx-player{display:block;width:100%;max-height:340px;aspect-ratio:9/16;border-radius:12px;background:#000;object-fit:contain}
.vid-renome{width:100%;min-width:0;height:30px;padding:0 8px;border:1px solid #93C5FD;border-radius:7px;font:inherit;font-size:14.5px;color:#111827;outline:none;box-shadow:0 0 0 3px rgba(37,99,235,.12)}
.vid-pop{position:fixed;z-index:80;width:340px;max-width:calc(100vw - 24px);padding:14px;background:#fff;border:1px solid #E7E7EA;border-radius:14px;box-shadow:0 16px 40px rgba(16,24,40,.14)}
.vid-pop[hidden],.vid-solta[hidden]{display:none}
.vid-pop .ic{width:16px;height:16px}
.vid-logo{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;flex:none;background:#111;color:#fff}
.vid-logo .ic{width:14px!important;height:14px!important}
.vid-solta{position:fixed;inset:12px;z-index:90;display:grid;place-items:center;border:2px dashed #2563EB;border-radius:20px;background:rgba(239,246,255,.88);pointer-events:none}
.vid-solta div{display:flex;flex-direction:column;align-items:center;gap:10px;color:#1D4ED8}
.vid-solta .ic{width:30px;height:30px}.vid-solta b{font-size:17px;font-weight:600}
.vid-toast{position:fixed;left:50%;bottom:24px;z-index:95;max-width:min(520px,calc(100vw - 32px));margin:0;padding:11px 16px;border-radius:12px;background:#18181B;color:#fff;font-size:13.5px;line-height:19px;box-shadow:0 12px 30px rgba(0,0,0,.2);opacity:0;transform:translate(-50%,16px);pointer-events:none;transition:opacity .2s,transform .2s}
.vid-toast.on{opacity:1;transform:translate(-50%,0)}
.vid-toast.com-acao{display:flex;align-items:center;gap:14px;padding:8px 8px 8px 16px}.vid-toast.com-acao.on{pointer-events:auto}
.vid-toast-bt{flex:none;height:28px;padding:0 11px;border:0;border-radius:8px;background:rgba(255,255,255,.12);color:#ffff;font:inherit;font-weight:500;cursor:pointer;transition:background .15s}
.vid-toast-bt:hover{background:rgba(255,255,255,.22)}
@media (max-width:1000px){.vid,.vid.com-lado{grid-template-columns:minmax(0,1fr)}.vx-lado{transform:translateX(32px)}.vx-lado{position:fixed;top:8px;right:8px;bottom:8px;z-index:70;width:min(440px,calc(100vw - 16px));height:auto;margin:0;box-shadow:0 20px 50px rgba(16,24,40,.18)}}@media (max-width:640px){.vx-lado{top:0;right:0;bottom:0;width:100vw;border-radius:0}}
@media (max-width:640px){.vx-barra{height:56px;padding:0 12px 0 8px}.vx-h1{font-size:23px}.vx-rola{padding:14px 12px 16px}.vx-busca{height:42px;padding:0 13px}.vx-abas{flex-wrap:nowrap;overflow-x:auto;margin:12px -12px 16px;padding:0 12px;scrollbar-width:none}.vx-abas::-webkit-scrollbar{display:none}.vx-card{border-radius:13px}}
.bv{flex:1;display:flex;flex-direction:column;min-height:100%}
.bv-av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;overflow:hidden;flex:none;background:#EDEDEF;color:#3F3F46;font-size:14px;font-weight:600;letter-spacing:.02em}
.bv-av img{width:100%;height:100%;object-fit:cover}
.bv-bt{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:36px;padding:0 14px;border-radius:9px;font-size:14px;font-weight:500;white-space:nowrap;transition:background .15s,border-color .15s,box-shadow .15s}
.bv-bt .ic{width:16px;height:16px}
.bv-bt1{background:#2563EB;color:#fff;box-shadow:0 1px 2px rgba(37,99,235,.25),inset 0 1px 0 rgba(255,255,255,.14)}
.bv-bt1:hover{background:#1D4ED8}
.bv-bt2{background:#fff;color:#111827;border:1px solid #E4E4E7;box-shadow:0 1px 2px rgba(16,24,40,.04)}
.bv-bt2:hover{background:#F8F8F9;border-color:#D9D9DE}.bv-bt2 .ic{color:#52525B}
.bv-meio{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 24px 64px;text-align:center}
.bv-arte{width:min(600px,100%);height:auto;display:block;margin-bottom:6px}
.bv-q{fill:url(#bv-azul);opacity:0;animation:bv-onda 5.5s ease-in-out var(--d) infinite}
@keyframes bv-onda{0%{opacity:0}6%{opacity:var(--o)}18%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.bv-q{animation:none}}
.bv-grade{-webkit-mask-image:radial-gradient(ellipse 50% 52% at 50% 52%,#000 30%,transparent 100%);mask-image:radial-gradient(ellipse 50% 52% at 50% 52%,#000 30%,transparent 100%)}
.bv h2{margin:0;font-size:19px;font-weight:600;line-height:26px;color:#111827;letter-spacing:-.01em}
.bv-meio>p{max-width:400px;margin:8px 0 0;font-size:14px;line-height:21px;color:#71717A}
.bv-bts{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:22px}
.bv-link{margin-top:16px;font-size:13px;color:#8A8A93;transition:color .15s}.bv-link:hover{color:#111827;text-decoration:underline;text-underline-offset:3px}
@media (max-width:640px){.bv-meio{padding:16px 16px 40px}.bv-bts .bv-bt{flex:1 1 100%}.bv-bts .bv-bt1{order:-1}}
.cfg{max-width:860px;width:100%;gap:16px}
.cfg-topo h1{margin:8px 0 4px;font-size:26px;font-weight:600;color:#111827;letter-spacing:-.02em}.cfg-topo p{margin:0 0 4px;color:#6B7280;font-size:14px}
.cfg-perfil{display:flex;align-items:center;gap:16px}
.cfg-av{flex:none;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:#F1F2F5;color:#111827;font-size:22px;font-weight:600}.cfg-av img{width:100%;height:100%;object-fit:cover}
.cfg-quem{flex:1;min-width:0}.cfg-quem p{margin:0;display:flex;align-items:center;gap:10px}.cfg-quem b{font-size:18px;font-weight:600;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cfg-tag{font-size:12px;color:#4B5563;background:#F1F2F5;border-radius:999px;padding:2px 9px}
.cfg-meta{margin-top:4px!important;color:#6B7280;font-size:13px}
.cfg-plano{flex:none;display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;font-size:12.5px;font-weight:500;color:#15803D;background:#ECFDF3}.cfg-plano.sem{color:#6B7280;background:#F1F2F5}
.cfg-dados h2{margin:4px 0 18px;font-size:17px;font-weight:600;color:#111827}
.cfg-duas{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.cfg-campo{display:flex;flex-direction:column;gap:8px;margin-bottom:16px}.cfg-campo span{font-size:13.5px;font-weight:500;color:#374151}
.cfg-campo input{height:46px;padding:0 14px;border-radius:12px;border:1px solid #E9EAED;background:#fff;font-size:14px;color:#111827;outline:none;transition:border-color .15s,box-shadow .15s}
.cfg-campo input:focus{border-color:#c7cbd3;box-shadow:0 0 0 3px rgba(17,24,39,.05)}.cfg-campo input::placeholder{color:#9CA3AF}
.cfg-campo input[readonly]{background:#F5F6F8;color:#6B7280}
.cfg-dica{display:flex;align-items:center;gap:6px;margin:-8px 0 18px;font-size:12.5px;color:#9CA3AF}.cfg-dica:last-child{margin-bottom:0}
@media (max-width:640px){.cfg-duas{grid-template-columns:1fr;gap:0}.cfg-perfil{flex-wrap:wrap}}
.inicio .ic{width:16px;height:16px}
.pl-cab h1{margin:0;font-size:22px;font-weight:600;line-height:30px;color:#111827;letter-spacing:-.01em}
.pl-cab p{margin:4px 0 0;font-size:15px;line-height:22px;color:#6B7280}
.pl-linha{display:flex;align-items:center;gap:10px;margin-top:16px}
.pl-chip{display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 12px;border-radius:10px;background:#F4F4F5;font-size:14px;font-weight:500;color:#111827;transition:background .15s}
.pl-chip:hover{background:#ECECEE}.inicio .pl-chip .ic{width:16px;height:16px;color:#374151}
.pl-avs{display:flex}
.pl-av{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:#F1F1F1;background:color-mix(in srgb,var(--cor) 16%,#fff);box-shadow:0 0 0 2px #FFFFFF;position:relative}
.pl-av+.pl-av{margin-left:-8px}.pl-av .bicho{width:21px;height:21px;display:block}
.pl-av-eu{background:#5b55d6;color:#fff;font-size:12.5px;font-weight:600}.pl-av-eu img{width:100%;height:100%;object-fit:cover}
.pl-filtro{position:relative;display:flex;align-items:center;gap:8px;height:46px;margin-top:14px;padding:6px;border:1px solid #ECECEE;border-radius:12px;background:#fff;transition:border-color .15s}
.pl-filtro:focus-within{border-color:#DCDCE0}
.pl-faisca{width:20px;height:20px;margin:0 4px 0 6px;flex:none}
.pl-grupo{display:flex;gap:4px;flex:none}
.pl-g{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 10px;border-radius:8px;background:#F4F4F5;font-size:14px;color:#111827;white-space:nowrap}
.inicio .pl-g .ic{width:16px;height:16px;color:#374151}
.pl-mono{font-family:"JetBrains Mono",ui-monospace,"SF Mono",SFMono-Regular,Menlo,monospace;font-size:14px;color:#6B7280}
button.pl-g{cursor:pointer;transition:background .15s}button.pl-g:hover,#pl-formato[aria-expanded=true]{background:#EAEAEC}
.pl-x{padding:0 9px}.inicio .pl-x .ic{width:14px;height:14px;color:#374151;stroke-width:1.8}
.pl-filtro input{flex:1;min-width:0;height:32px;padding:0 0 0 4px;border:0;outline:none;background:none;font-size:14px;color:#111827;caret-color:#111827}
.pl-filtro input::placeholder{color:#A1A1AA}
.pl-enviar{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;background:#111827;color:#fff;flex:none;transition:filter .15s}
.pl-enviar:hover{filter:brightness(1.3)}.pl-filtro input:placeholder-shown~.pl-enviar{display:none}
.pl-menu{position:absolute;z-index:30;left:300px;top:calc(100% + 4px);width:236px;padding:6px;background:#fff;border:1px solid #ECECEE;border-radius:12px;box-shadow:0 10px 30px rgba(16,24,40,.10)}
.pl-menu p{display:flex;align-items:center;gap:9px;margin:0 0 4px;padding:6px 8px 9px;border-bottom:1px solid #F0F0F2;font-size:14px;color:#A1A1AA}
.inicio .pl-menu p .ic{width:16px;height:16px;color:#374151}
.pl-menu hr{margin:4px 2px;border:0;border-top:1px solid #F0F0F2}
.pl-menu button{display:flex;align-items:center;gap:10px;width:100%;height:34px;padding:0 9px;border-radius:8px;font-size:14px;color:#111827;text-align:left;white-space:nowrap}
.pl-menu button:hover,.pl-menu button:focus-visible,.pl-menu button[aria-checked=true]{background:#F4F4F5;outline:none}
.inicio .pl-menu button .ic{width:16px;height:16px;color:#374151}
.hero-ok{min-height:0;margin:8px 0 0;font-size:12.5px;color:#16A34A}.hero-ok:empty{display:none}
.pl-sec{margin-top:28px;min-width:0}.pl-sec+.pl-sec{margin-top:36px}
.pl-sec-topo{display:flex;align-items:center;justify-content:space-between;gap:12px}
.pl-pilula{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px 0 10px;border-radius:999px;font-size:16px;font-weight:500;color:#111827}
.pl-anel{width:18px;height:18px;flex:none;border-radius:50%;padding:2px;border:2px solid #E5E7EB;border-color:color-mix(in srgb,var(--c) 35%,transparent);background:conic-gradient(var(--c) calc(var(--p,0) * 360deg),transparent 0) content-box}
.pl-laranja{background:#FDEEDC;--c:#F59E0B}
.pl-verde{background:#DFF5E8;--c:#22C55E}
.pl-azul{background:#E3EEFD;--c:#3B82F6}
.pl-roxo{background:#EEE8FD;--c:#8B5CF6}
.pl-mais{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:#6B7280;transition:background .15s,color .15s}
.pl-mais:hover{background:#F4F4F5;color:#111827}.inicio .pl-mais .ic{width:20px;height:20px}
.pl-conta{display:flex;align-items:center;gap:10px;margin:16px 0 0 2px}
.pl-conta b{font-family:"JetBrains Mono",ui-monospace,"SF Mono",SFMono-Regular,Menlo,monospace;font-size:20px;font-weight:500;line-height:26px;color:#111827}
.pl-regua{display:flex;gap:2px;margin:8px 0 0 2px}
.pl-regua i{width:4px;height:18px;border-radius:2px;background:#EDEDEF}.pl-regua i.on{background:#F97316}
.pl-cards{display:flex;gap:14px;margin:20px -32px 0 0;overflow-x:auto;padding:1px 32px 4px 1px;scroll-snap-type:x mandatory;scrollbar-width:none}
.pl-cards::-webkit-scrollbar{display:none}
.pl-card{flex:0 0 360px;display:flex;flex-direction:column;min-width:0;padding:14px;border:1px solid #EDEDEF;border-radius:16px;background:#FFFFFF;color:inherit;scroll-snap-align:start;transition:box-shadow .2s,border-color .2s}
.pl-card[hidden]{display:none}
a.pl-card:hover{border-color:#E2E2E5;box-shadow:0 4px 16px rgba(17,24,39,.05)}
.pl-logo{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;color:#fff;flex:none}
.inicio .pl-logo .ic{width:17px;height:17px;stroke-width:1.8}
.pl-logo-m{background:#111}.pl-logo-m img{width:18px;height:18px;object-fit:contain;filter:brightness(0) invert(1)}
.pl-tit{margin-top:12px;font-size:18px;font-weight:500;line-height:25px;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl-cod{margin-top:2px;font-family:"JetBrains Mono",ui-monospace,"SF Mono",SFMono-Regular,Menlo,monospace;font-size:14px;line-height:20px;color:#6B7280}
.pl-dados{margin:12px 0 0;padding:4px 14px;border-radius:12px;background:#F7F7F8}
.pl-dados div{display:grid;grid-template-columns:20px 112px minmax(0,1fr);gap:8px;align-items:center;height:42px}
.pl-dados dt{display:contents}
.inicio .pl-dados dt .ic{width:16px;height:16px;color:#6B7280}
.pl-dados dt span{font-size:14px;color:#6B7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl-dados dd{margin:0;font-size:14px;font-weight:500;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl-pe{display:flex;align-items:center;gap:16px;margin-top:12px;padding:0 4px;font-size:13.5px;color:#6B7280;min-width:0}
.pl-pe span{display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap}
.inicio .pl-pe .ic{flex:none;width:15px;height:15px;color:#6B7280}
.pl-vazio{justify-content:center;gap:4px;min-height:140px;border-style:dashed;background:#FCFCFC}
.pl-vazio b{font-size:15px;font-weight:500;color:#111827}.pl-vazio span{font-size:14px;color:#6B7280}
@media (max-width:640px){.inicio{padding:20px 14px 32px}.pl-cards{margin-right:-14px;padding-right:14px}.pl-card{flex-basis:300px}.pl-dados div{grid-template-columns:20px 100px minmax(0,1fr)}.pl-filtro{flex-wrap:wrap;height:auto}.pl-filtro input{flex-basis:100%;order:3}.pl-menu{left:8px}}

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
.am{flex:1;display:flex;min-height:0}
.am-av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;flex:none!important}
.am-av svg{width:88%;height:88%}
.am-conteudo{flex:1;min-width:0;display:flex;flex-direction:column}
.am-tela{display:none}.am-tela.on{display:flex}
.am-inicio{flex:1;flex-direction:column;align-items:center;justify-content:center;gap:var(--s-2);padding:var(--s-7) var(--s-5);text-align:center;color:var(--text-2)}
.am-inicio h2{margin:var(--s-4) 0 0;color:var(--text);font-size:24px;font-weight:500;letter-spacing:-.02em}
.am-inicio p{margin:0;font-size:var(--t-corpo);line-height:var(--t-corpo-lh)}
.am-criar{width:132px;height:132px;padding:0;border-radius:var(--r-moldura);transition:transform var(--dur-botao) var(--ease-botao)}
.am-criar svg{display:block;width:100%;height:100%}
.am-criar .corpo{fill:var(--bg-elev-2);transition:fill var(--dur-botao) var(--ease-botao)}
.am-criar .am-mais{fill:none;stroke:var(--text);stroke-width:5;stroke-linecap:round}
.am-criar:hover{transform:translateY(-3px)}.am-criar:hover .corpo,.am-criar:focus-visible .corpo{fill:var(--azul-fundo)}
.am-criar-bt{height:40px;margin-top:var(--s-3);padding:0 20px;border-radius:var(--r-chip);background:var(--grad-acento);color:#fff;font-size:var(--t-apoio);font-weight:600;transition:opacity var(--dur-botao) var(--ease-botao)}
.am-criar-bt:hover{opacity:.88}
.am-criar:focus-visible,.am-criar-bt:focus-visible,.am-meus summary:focus-visible,.am-ag:focus-visible,.am-ag-op:focus-visible,.am-novo:focus-visible,.agv-conversar:focus-visible{outline:none;box-shadow:var(--anel-foco)}
/* Meus agentes: só aparece depois que a pessoa cria o primeiro */
.am-meus{position:relative;z-index:1}
.am-meus summary{display:flex;align-items:center;gap:var(--s-2);height:34px;padding:0 12px 0 8px;border-radius:var(--r-botao);color:var(--text-2);font-size:var(--t-apoio);cursor:pointer;list-style:none;transition:background var(--dur-botao) var(--ease-botao),color var(--dur-botao) var(--ease-botao)}
.am-meus summary::-webkit-details-marker{display:none}
.am-meus summary:hover,.am-meus[open] summary{background:var(--bg-elev-2);color:var(--text)}
.am-pilha{display:flex}.am-pilha .am-av{width:22px;height:22px}.am-pilha .am-av+.am-av{margin-left:-4px}
.am-lista{position:absolute;right:0;top:calc(100% + 6px);width:248px;max-height:min(60vh,420px);overflow:auto;padding:6px;border-radius:var(--r-card);background:var(--bg-modal);box-shadow:0 14px 34px -12px rgba(0,0,0,.5)}
.am-novo{display:inline-flex;align-items:center;gap:6px;height:34px;margin-left:var(--s-2);padding:0 12px 0 10px;border-radius:var(--r-botao);background:var(--bg-elev-2);color:var(--text);font-size:var(--t-apoio);transition:background var(--dur-botao) var(--ease-botao)}
.am-novo[hidden]{display:none}.am-novo:hover{background:var(--bg-elev)}.am-novo .ic{width:16px;height:16px}
.am-ag-linha{display:flex;align-items:center;gap:2px}
.am-ag{flex:1;min-width:0;display:flex;align-items:center;gap:10px;height:40px;padding:0 var(--s-2);border-radius:var(--r-botao);color:var(--text);font-size:var(--t-apoio);text-align:left}
.am-ag span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.am-ag .am-av{width:26px;height:26px}
.am-ag-op{flex:none;width:30px;height:30px;display:grid;place-items:center;border-radius:var(--r-botao);color:var(--text-3)}.am-ag-op .ic{width:16px;height:16px}
.am-ag:hover,.am-ag-op:hover{background:var(--bg-elev-2);color:var(--text)}
@media (max-width:800px){.am-meus-txt,.am-novo span{display:none}.am-meus summary{padding:0 8px}}
@media (prefers-reduced-motion:reduce){.am-criar,.am-criar .corpo,.am-criar-bt,.am-meus summary{transition:none}.am-criar:hover{transform:none}}
.palco.on{flex:1;flex-direction:row;align-items:stretch;min-height:0}
.palco-ag{flex:none;width:300px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:32px 20px;border-right:1px solid var(--linha)}
.palco-av .gato{width:min(190px,40vw)}
/* Agente se desenhando: risco do contorno (0–0,9 s), tinta subindo (0,55–1,2 s), olhos riscados (1,15–1,5 s) */
.surge>.tinta{animation:ag-tinta .65s cubic-bezier(.45,0,.2,1) .55s both}
.risco>*{fill:none;stroke:var(--cor,#0533d6);stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 1;stroke-dashoffset:1;animation:ag-risco .9s cubic-bezier(.5,0,.3,1) forwards,ag-afina .3s ease-in 1.2s forwards}
/* olhos e expressões ficam escondidos até o corpo estar pronto (vale também se piscar no meio) */
.surge>.rosto{transform-box:fill-box;transform-origin:50% 0;animation:ag-olho .35s cubic-bezier(.3,0,.2,1) 1.15s both}
@keyframes ag-risco{to{stroke-dashoffset:0}}
@keyframes ag-tinta{from{clip-path:inset(100% -4px -4px -4px)}to{clip-path:inset(-4px)}}
@keyframes ag-afina{to{stroke-width:0}}
@keyframes ag-olho{from{transform:scaleY(0)}}
.agv{flex:1;min-width:0;padding:18px 24px 28px;display:flex;flex-direction:column;gap:18px;overflow:auto}
.agv-topo{display:flex;align-items:center;gap:10px}.agv-topo .agv-estado{order:-1;margin-right:auto}
.agv-conversar{display:inline-flex;align-items:center;height:34px;padding:0 16px;border-radius:var(--r-chip);background:var(--grad-acento);color:#fff;font-size:var(--t-apoio);font-weight:600}
.agv-estado{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:#6B7280}.agv-estado i{width:7px;height:7px;border-radius:50%;background:#9CA3AF}
.agv-abas{display:flex;gap:4px;flex-wrap:wrap}
.agv-abas button{height:32px;padding:0 12px;border-radius:8px;font-size:13.5px;color:#6B7280;transition:background .15s,color .15s}
.agv-abas button:hover{background:#F1F2F4;color:#111827}.agv-abas button.on{background:#E6EEFA;color:#111827}
.agv-aba{display:none;flex-direction:column;gap:24px}.agv-aba.on{display:flex}
.agv-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.agv-kpi{border:1px solid #E8E9EC;border-radius:14px;padding:16px 18px;background:#fff;display:flex;flex-direction:column;gap:6px}
.agv-kpi-rot{display:flex;align-items:center;gap:8px;font-size:13.5px;color:#3F3F46}.agv-kpi-rot .ic{width:16px;height:16px;color:#6B7280}.agv-kpi-rot small{color:#9CA3AF;font-size:12px}
.agv-kpi b{font-size:28px;font-weight:600;color:#111827;line-height:1.1}.agv-kpi p{margin:0;font-size:12.5px;color:#6B7280}
.agv-sec-topo{display:flex;align-items:center;gap:8px;margin-bottom:10px}.agv-sec-topo b{font-size:14.5px;font-weight:600;color:#111827}.agv-num{font-size:12.5px;color:#9CA3AF}
.agv-fila{position:relative;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
.agv-slot{aspect-ratio:9/13;border-radius:12px;border:1.5px dashed #E1E3E8;background:#FAFAFB}
.agv-fila p{position:absolute;inset:0;display:grid;place-items:center;margin:0;padding:0 20px;text-align:center}
.agv-fila p>span{max-width:360px;padding:9px 14px;border-radius:10px;background:#fff;border:1px solid #E8E9EC;font-size:13px;color:#6B7280}
.agv-vazio{border:1px solid #E8E9EC;border-radius:14px;padding:48px 24px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
.agv-vazio .ic{width:22px;height:22px;color:#9CA3AF}.agv-vazio b{color:#111827;font-size:15px;font-weight:600}.agv-vazio p{margin:0;max-width:420px;color:#6B7280;font-size:13.5px;line-height:1.5}
.agv-dia{border:1px solid #E8E9EC;border-radius:14px;overflow:hidden}
.agv-dia-topo{display:flex;justify-content:space-between;align-items:center;padding:14px 18px;border-bottom:1px solid #EEF0F3}
.agv-dia-topo b{font-size:14.5px;color:#111827;font-weight:600}.agv-dia-topo small{display:block;color:#6B7280;font-size:12.5px;margin-top:2px}
.agv-dia-corpo{padding:24px 18px;display:flex;flex-direction:column;align-items:flex-start;gap:14px}.agv-dia-corpo p{margin:0;color:#6B7280;font-size:13.5px}
.agv-add{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 12px;border-radius:8px;border:1px solid #E8E9EC;color:#9CA3AF;font-size:13.5px;cursor:not-allowed}.agv-add .ic{width:16px;height:16px}
.agv-add em{font-style:normal;font-size:11px;padding:1px 6px;border-radius:5px;background:#F1F2F4;color:#6B7280}
@media (max-width:1100px){.palco.on{flex-direction:column}.palco-ag{width:auto;border-right:0;border-bottom:1px solid var(--linha)}.agv-fila{grid-template-columns:repeat(3,minmax(0,1fr))}.agv-fila .agv-slot:nth-child(n+4){display:none}}
.gato{width:min(340px,58vw);height:auto;display:block;transform-origin:50% 85%;animation:boia 4.2s ease-in-out infinite}
@keyframes boia{0%,100%{transform:none}50%{transform:translateY(-6px) scale(1.012,.99)}}.palco-av,.dlg-av{position:relative;isolation:isolate}
.ag-av{display:grid;place-items:center;flex:none}.ag-av .bicho{display:block;width:100%;height:100%}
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
.palco-nome{font-family:Yameno,Inter,sans-serif;font-weight:400;font-size:clamp(30px,3vw,40px);line-height:1;letter-spacing:-.02em;color:var(--txt)}
.gato .olhos{will-change:transform}
.gato .vista{transform-box:fill-box;transform-origin:center;transition:opacity .18s}.gato .rosto.pisca .vista{animation:pisca .55s ease-in-out}
@keyframes pisca{0%{transform:scaleY(1)}40%,55%{transform:scaleY(.08)}100%{transform:scaleY(1)}}
.cara{opacity:0;transition:opacity .18s;pointer-events:none}.rosto.expr .cara{opacity:1}.rosto.expr.so-cara .vista{opacity:0}
.cara path,.cara circle{fill:none;stroke:var(--olho,#fff);stroke-linecap:round;stroke-linejoin:round}.cara .cheio{fill:var(--olho,#fff);stroke:none}.cara .corte{fill:color-mix(in srgb,var(--cor,#0533d6) 84%,#000);stroke:none}.cara .lente{stroke:var(--olho,#fff)}.cara .brilho{stroke:rgba(255,255,255,.7)}
@media (max-width:1100px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi:nth-child(2){border-right:0}.kpi:nth-child(-n+2){border-bottom:1px solid var(--linha)}}
@media (max-width:800px){.app.moldura{--alto:100vh}.app.moldura .principal,.app.moldura.sem-lado .principal{margin:0;border-radius:0}.app,.app.sem-lado{grid-template-columns:1fr;padding:0;height:auto}.lado{display:none}.principal{grid-column:1}.cab{padding:0 8px 0 16px}#bt-mostrar,.app.sem-lado #bt-mostrar{display:none}}
.voltar{width:34px;height:34px;margin-left:-6px;border-radius:50%;display:grid;place-items:center;flex:none;color:var(--txt2);border:1.5px solid var(--linha2);background:var(--sup);transition:color .15s,border-color .15s,transform .15s}
.voltar:hover{color:var(--txt);border-color:var(--txt3);transform:translateX(-2px)}.voltar svg{width:18px;height:18px}

.topo-menu{animation:pop-entra .16s ease-out}
${cssLateral}${cssBicho}${cssMascote}${cal ? CALENDARIO.css : ''}${cssPassos}${cssAvisos}${pagPostados ? pagPostados.css : ''}${pagContas ? pagContas.css : ''}${pagNovo ? pagNovo.css : ''}${pagMetricas ? pagMetricas.css : ''}${pagPlanos ? pagPlanos.css : ''}${pagChat ? pagChat.css : ''}${cssTransicoes}
@media (prefers-reduced-motion:reduce){.app.anima-lado,.app.anima-lado .lado,.anima-lado .lado *{transition:none}.nav:active{transform:none}.nav{transition:none}}
</style><script>${scriptNuvem(email, base)}</script></head>
<body>${tintasMascote}${tintasBicho}
<div class="app${novoChat ? '' : ' moldura'}${agentes ? ' cheia' : ''}${chatPag ? ' chat' : ''}${agentes || chatPag ? ' compacta' : ''}">
  ${lateral({
    base, links: LINKS, ws, email, icl,
    pagina: agentes ? 'agente' : videos ? 'videos' : contasPag ? 'contas' : config ? 'config' : planosPag ? 'planos' : cal ? 'calendario' : chatPag ? 'chat' : novoChat ? 'novo' : postados ? 'postados' : 'metricas',
    rodape: cartaoPassos(tarefas), agentes: agsChat, admin,
    logo: marca && logoValido(marca.logo) ? `<img src="${esc(marca.logo)}" alt="" onerror="this.outerHTML='${esc(SIMBOLO_PERSEU)}'">` : SIMBOLO_PERSEU,
    plano: plano.escolhido ? NOMES_PLANO[plano.escolhido] || '' : '',
  })}

  <main class="principal">
    ${!novoChat ? '' : `<header class="cab vazio" id="cab">
      <button class="topo-bt" id="bt-mostrar" type="button" aria-label="Mostrar a barra lateral">${icl('lateral')}</button>
      <b class="cab-tit">Novo chat</b>
      <details class="topo-conta cab-mais" id="topo-conta">
        <summary class="topo-bt" aria-label="Mais opções">${icl('pontos')}</summary>
        <div class="topo-menu"><p>${esc(email)}</p><a href="/ajuda" target="_top">${icl('ajuda')}<span>Ajuda</span></a><a href="/api/auth/sair" target="_top">${icl('sair')}<span>Sair</span></a></div>
      </details>
    </header>`}
    ${agentes ? pa : videos ? paginaVideos() : contasPag ? `<header class="mg-barra"><button class="topo-bt" id="bt-mostrar" type="button" aria-label="Mostrar a barra lateral">${icl('lateral')}</button>${migalhas(base, ws, 'Contas')}</header>` + pagContas.html : chatPag ? pagChat.html : cal ? CALENDARIO.pagina({ base, email, tiktok, permissao: dados && dados.permissao, pedidas: contasPedidas, ws, icl, migalhas, videosPorDia: require('./planos').limitesDe(plano).videos }) : config ? paginaConfig({ nome, foto, email, ws, marca, plano: NOMES_PLANO[plano.escolhido], base }) : planosPag ? `<header class="mg-barra"><button class="topo-bt" id="bt-mostrar" type="button" aria-label="Mostrar a barra lateral">${icl('lateral')}</button>${migalhas(base, ws, 'Planos')}</header>` + pagPlanos.html : postados ? `<header class="mg-barra"><button class="topo-bt" id="bt-mostrar" type="button" aria-label="Mostrar a barra lateral">${icl('lateral')}</button>${migalhas(base, ws, 'Conteúdos postados')}</header>` + pagPostados.html : metricas ? `<header class="mg-barra"><button class="topo-bt" id="bt-mostrar" type="button" aria-label="Mostrar a barra lateral">${icl('lateral')}</button>${migalhas(base, ws, 'Métricas')}<a class="mt-bt mt-chat" href="${LINKS.novo}" target="_top">Novo chat</a></header>` + pagMetricas.html : `${pagNovo.html}
    <div class="inicio" hidden>
      <header class="pl-cab">
        <h1>Pipeline de conteúdo</h1>
        <p>Acompanhe o que seus agentes criam e o andamento de cada etapa.</p>
      </header>
      <div class="pl-linha">
        <a class="pl-chip" href="${LINKS.agente}" target="_top">${icl('grupo')}<span>Equipe</span></a>
        <span class="pl-avs">${avs}</span>
      </div>
      <form class="pl-filtro" id="form-pedido">
        <svg class="pl-faisca" viewBox="0 0 24 24" fill="none" stroke="url(#pl-grad)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><linearGradient id="pl-grad" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse"><stop stop-color="#EF4444"/><stop offset="1" stop-color="#F97316"/></linearGradient></defs>${L.magia}</svg>
        <span class="pl-grupo">
          <span class="pl-g">${icl('grupo')}<span>Lia</span></span>
          <span class="pl-g pl-mono">cria</span>
          <button class="pl-g" type="button" id="pl-formato" aria-haspopup="menu" aria-expanded="false" aria-label="Formato do pedido">Carrossel</button>
          <button class="pl-g pl-x" type="button" id="pl-limpa" aria-label="Limpar o pedido">${icl('fechar')}</button>
        </span>
        <input id="pedido" maxlength="500" placeholder="sobre o quê?" autocomplete="off" aria-label="Sobre o que a Lia deve criar">
        <button class="pl-enviar" aria-label="Enviar pedido">${icl('enviar')}</button>
        <div class="pl-menu" id="pl-menu" role="menu" hidden>
          <p>${icl('busca')}<span>Formato</span></p>
          ${FORMATOS.map((f) => f === '-' ? '<hr>' : `<button type="button" role="menuitemradio" aria-checked="${f[1] === 'Carrossel'}" data-f="${f[1]}">${icl(f[0])}<span>${f[1]}</span></button>`).join('')}
        </div>
      </form>
      <p class="hero-ok" id="pedido-ok" role="status"></p>
${secao({ id: 'precisa', cor: 'laranja', rotulo: 'Precisa de você', a: resolvidas, b: resolvidas + pendencias.length, cards: cardsPend })}
${secao({ cor: 'verde', rotulo: 'Primeiros passos', a: feitos, b: passos.length, cards: cardsPassos })}
${secao({ cor: 'azul', rotulo: 'Pedidos à Lia', a: 0, b: '<span id="kpi-pedidos">0</span>', mais: '#pedido', cards: '', idCards: 'lista-pedidos' })}
${secao({ cor: 'roxo', rotulo: 'Redes', a: redesConectadas, b: 2, mais: LINKS.contas || '#', cards: cardsRedes })}
    </div>`}
  </main>
</div>
<script>${scriptPassos(email)}</script>
<script>${scriptAvisos(email, LINKS.postados)}</script>
<script data-pagina>
(function(){
  var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  function abre(id){$$('.abas button').forEach(function(b){b.classList.toggle('on',b.dataset.aba===id)});
    $$('.painel-aba').forEach(function(p){p.classList.toggle('on',p.id==='aba-'+id)});}
  $$('.abas button').forEach(function(b){b.onclick=function(){abre(b.dataset.aba)}});
  $$('[data-ir]').forEach(function(a){a.onclick=function(e){e.preventDefault();abre(a.dataset.ir)}});
  $$('#views .seg button').forEach(function(b){b.onclick=function(){$$('#views .seg button').forEach(function(x){x.classList.toggle('on',x===b)});$('#views').classList.toggle('trinta',b.dataset.p==='30')}});
  // Pedidos à Lia — shortcut: guardados no navegador até existir o backend do agente; depois salvar no Supabase.
  // Em Agentes e no chat a lateral encolhe para os ícones; nas outras páginas, o botão esconde ela inteira.
  // Lá ela começa encolhida ao abrir o site ou recarregar; quem a abre fica com ela aberta até recolher.
  var app=$('.app'),btL=$('#bt-lado'),encolhe=app.classList.contains('compacta'),FECHADA=encolhe?'compacta':'sem-lado',ABERTA='perseu:lado-agentes';
  function lado(esconde){app.classList.toggle(FECHADA,esconde);var r=encolhe?(esconde?'Abrir':'Recolher'):(esconde?'Mostrar':'Esconder');
    btL.setAttribute('aria-pressed',esconde?'true':'false');btL.setAttribute('aria-label',r+' a barra lateral');btL.title=r+' a barra lateral';
    $$('.lado [data-dica]').forEach(function(a){if(encolhe&&esconde)a.title=a.dataset.dica;else a.removeAttribute('title');});}
  function guarda(esconde){try{if(!encolhe)localStorage.setItem('perseu:lado',esconde?'fechada':'aberta');else if(esconde)sessionStorage.removeItem(ABERTA);else sessionStorage.setItem(ABERTA,'1');}catch(e){}}
  try{var nav=performance.getEntriesByType('navigation')[0];if(nav&&nav.type==='reload')sessionStorage.removeItem(ABERTA);
    lado(encolhe?!sessionStorage.getItem(ABERTA):localStorage.getItem('perseu:lado')==='fechada');}catch(e){lado(encolhe)}
  requestAnimationFrame(function(){requestAnimationFrame(function(){app.classList.add('anima-lado')})});
  btL.onclick=function(){var f=!app.classList.contains(FECHADA);lado(f);guarda(f);if(f&&$('#bt-mostrar'))$('#bt-mostrar').focus();};
  if($('#bt-mostrar'))$('#bt-mostrar').onclick=function(){lado(false);guarda(false);btL.focus()};
  // Busca da lateral: filtra os itens e os projetos; Enter abre o primeiro; sem nenhum, procura o nome em Vídeos. ⌘K foca.
  var bL=$('#lado-busca'),ladoEl=$('.lado'),buscaAbriu=false;
  function semAc(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
  function filtraLado(){var q=semAc(bL.value.trim()),vistos=[];ladoEl.classList.toggle('buscando',!!q);
    $$('.lado .grupo').forEach(function(g){var n=0;
      $$('a.nav',g).forEach(function(a){if(a.closest('#lado-parados[hidden]'))return;var ok=!q||semAc(a.textContent).indexOf(q)>=0;a.hidden=!ok;if(ok){n++;if(a.getAttribute('href')!=='#')vistos.push(a);}});
      var r=$('.rot',g);g.hidden=!!q&&!n&&!g.contains(bL);if(r)r.hidden=g.hidden;});
    var v=$('.lado-vazio');if(q&&!vistos.length){if(!v){v=document.createElement('p');v.className='lado-nota lado-vazio';bL.parentNode.insertAdjacentElement('afterend',v);}v.textContent='Enter para buscar “'+bL.value.trim()+'” nos vídeos';}else if(v)v.remove();
    return vistos;}
  function abreBusca(){if(app.classList.contains(FECHADA)){lado(false);buscaAbriu=encolhe;}ladoEl.classList.add('com-busca');bL.focus();bL.select();}
  if(bL){bL.addEventListener('input',filtraLado);
    bL.addEventListener('blur',function(){if(bL.value.trim())return;ladoEl.classList.remove('com-busca');if(buscaAbriu){buscaAbriu=false;lado(true);}});
    $('#bt-acoes').onclick=abreBusca;
    bL.addEventListener('keydown',function(e){if(e.key==='Escape'){bL.value='';filtraLado();bL.blur();}
      else if(e.key==='Enter'){e.preventDefault();var l=filtraLado(),q=bL.value.trim();if(!q)return;if(l.length)l[0].click();else location.href=${JSON.stringify(base + '/videos')}+'?busca='+encodeURIComponent(q);}});
    document.addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K')&&!document.querySelector('#vid-busca,#cal-busca')){e.preventDefault();abreBusca();}});}
${require('./painel-conversas').script(email, agsChat)}${scriptChats(email, base)}
${scriptOlhar}
  // Menus que abrem num clique (o do projeto na lateral e o de mais opções): fecham ao clicar fora ou no Esc
  [$('#topo-conta'),$('#ws-menu')].forEach(function(conta){if(!conta)return;
    document.addEventListener('click',function(e){if(conta.open&&!conta.contains(e.target))conta.open=false});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&conta.open){conta.open=false;conta.querySelector('summary').focus()}});});
  if(!$('#form-pedido'))return;
  var CH='perseu:pedidos:${esc(email)}';
  var IC=${JSON.stringify({ ped: icl('pedido'), fmt: icl('bandeira'), ag: icl('pessoa'), cal: icl('calendario'), rel: icl('relogio'), st: icl('ticket') })};
  var lista=function(){try{return JSON.parse(localStorage.getItem(CH)||'[]')}catch(e){return []}};
  var escH=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  function quando(t){var m=Math.round((Date.now()-t)/6e4);if(m<1)return 'agora';if(m<60)return 'há '+m+' min';var h=Math.round(m/60);if(h<24)return 'há '+h+' h';return 'há '+Math.round(h/24)+' d';}
  function linha(i,k,v){return '<div><dt>'+i+'<span>'+k+'</span></dt><dd>'+v+'</dd></div>';}
  function mostra(){var l=lista();$('#kpi-pedidos').textContent=l.length;
    $('#lista-pedidos').innerHTML=l.length?l.slice(-8).reverse().map(function(p,i){var n=l.length-i;
      return '<div class="pl-card"><span class="pl-logo" style="background:#2F7BEB">'+IC.ped+'</span><b class="pl-tit" title="'+escH(p.t)+'">'+escH(p.t)+'</b><span class="pl-cod">#REQ-'+String(n).padStart(3,'0')+'</span>'+
        '<dl class="pl-dados">'+linha(IC.fmt,'Formato',escH(p.f||'Pedido'))+linha(IC.ag,'Responsável','Lia')+linha(IC.cal,'Data',new Date(p.em).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'}))+'</dl>'+
        '<div class="pl-pe"><span>'+IC.st+'Na fila</span><span>'+IC.rel+quando(p.em)+'</span></div></div>';}).join('')
      :'<div class="pl-card pl-vazio"><b>Nenhum pedido ainda</b><span>Escreva no campo acima o que a Lia deve criar.</span></div>';}
  mostra();
  var ta=$('#pedido'),fb=$('#pl-formato'),menu=$('#pl-menu'),itens=$$('#pl-menu button');
  // Boas-vindas: some quando já existe um pedido, ao abrir "Precisa de você" ou ao escolher ver o painel.
  var bv=$('#boas-vindas'),ini=$('.inicio');
  function painel(){if(!bv)return;bv.hidden=true;ini.hidden=false;var cb=$('#cab');if(cb)cb.classList.remove('vazio');}
  if(bv){
    if(location.hash==='#precisa')painel();
    addEventListener('hashchange',function(){if(location.hash==='#precisa'){painel();var pr=$('#precisa');if(pr)pr.scrollIntoView();}});
    if($('#bv-painel'))$('#bv-painel').onclick=function(e){e.preventDefault();painel();};
  }
  $$('[data-criar-video]').forEach(function(b){b.onclick=function(){painel();var v=itens.filter(function(x){return x.dataset.f==='Vídeo UGC'})[0];if(v)v.click();else ta.focus();ta.scrollIntoView({block:'center'});};});
  $('#form-pedido').onsubmit=function(e){e.preventDefault();var t=ta.value.trim();if(!t)return;var l=lista();l.push({t:t,f:fb.textContent,em:Date.now()});localStorage.setItem(CH,JSON.stringify(l.slice(-50)));ta.value='';mostra();var ok=$('#pedido-ok');ok.textContent='Pedido salvo para a Lia. Ele aparece em Pedidos à Lia.';clearTimeout(ok._t);ok._t=setTimeout(function(){ok.textContent=''},4000);};
  function abreMenu(v){if(v&&innerWidth>640)menu.style.left=Math.max(0,ta.offsetLeft-6)+'px';menu.hidden=!v;fb.setAttribute('aria-expanded',v?'true':'false');if(v)(menu.querySelector('[aria-checked=true]')||itens[0]).focus();}
  fb.onclick=function(e){e.stopPropagation();abreMenu(menu.hidden)};
  itens.forEach(function(b){b.onclick=function(){fb.textContent=b.dataset.f;itens.forEach(function(x){x.setAttribute('aria-checked',x===b?'true':'false')});abreMenu(false);ta.focus();}});
  document.addEventListener('click',function(e){if(!menu.hidden&&!menu.contains(e.target))abreMenu(false)});
  menu.addEventListener('keydown',function(e){if(e.key==='Escape'){abreMenu(false);fb.focus();}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();var k=itens.indexOf(document.activeElement);itens[(k+(e.key==='ArrowDown'?1:-1)+itens.length)%itens.length].focus();}});
  $('#pl-limpa').onclick=function(){ta.value='';ta.focus();};
  $$('.pl-mais[href="#pedido"]').forEach(function(a){a.onclick=function(e){e.preventDefault();ta.focus();}});
})();
</script>
${videos ? scriptVideos + tk.css + tk.html + tk.script : ''}${contasPag ? pagContas.js : ''}${pagNovo ? pagNovo.js : ''}${pagMetricas ? pagMetricas.js : ''}${pagPostados ? pagPostados.js : ''}${pagPlanos ? pagPlanos.js : ''}${pagChat ? pagChat.js : ''}
<script>${scriptTransicoes}</script>
<script src="/assets/visita.js" defer></script>
<i id="fim" hidden></i>
</body></html>`;
  return html.replace(/(<style>)([\s\S]*?)(<\/style>)/, (m, abre, css, fecha) => abre + cssEscuro(css) + fecha);
}

module.exports = { render, FORMAS, CORES, agentesDe };

// Página /painel (área logada). Gerada no servidor com os dados reais do usuário.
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
const SIMBOLO_PERSEU = '<img class="pm" src="/assets/perseu-simbolo-azul.png" alt="">';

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
  const kpi = (i, t, sub, txt) => `<div class="agv-kpi"><span class="agv-kpi-rot">${icl(i)}${t}<small>${sub}</small></span><b>0</b><p>${txt}</p></div>`;
  const vazio = (i, t, txt) => `<div class="agv-vazio">${icl(i)}<b>${t}</b><p>${txt}</p></div>`;
  const ABAS = [['geral', 'Visão geral'], ['posts', 'Posts'], ['agenda', 'Agenda'], ['comentarios', 'Comentários']];
  const paineis = `
        <div class="agv">
          <div class="agv-topo"><span class="am-av" data-av="mini">${bicho(ag.forma)}</span><b data-nome>${nome}</b><span class="agv-estado"><i></i>${redesConectadas ? 'Pronto' : 'Aguardando uma rede'}</span></div>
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
  const tela = ([id, t, d]) => id === 'agenda' ? '' : id === 'agente' ? `
      <section class="am-tela am-vazio on" data-tela="nada"><h2>Não há nada acontecendo agora.</h2><p>Clique em um agente ao lado para abri-lo.</p></section>
      <section class="am-tela palco" data-tela="agente">
        <h1 class="so-leitor">Agentes</h1>
        <div class="palco-ag"><div class="palco-av" data-av="grande">${bicho(ag.forma, 'gato')}</div>
        <div class="palco-rotulo"><div class="palco-nome" data-nome>${nome}</div>
          <button class="editar" type="button" id="bt-editar" title="Personalizar o agente" aria-label="Personalizar o agente">${ia('editar')}</button></div></div>${paineis}
      </section>` : `
      <section class="am-tela am-vazio" data-tela="${id}"><span class="am-vazio-ic">${ia(id)}</span><h2>${t}</h2><p>${d}</p></section>`;
  const opcoes = (sel) => Object.entries(FORMAS).map(([id, [rotulo]]) =>
    `<button type="button" class="op${id === sel ? ' on' : ''}" data-forma="${id}" aria-label="${rotulo}" aria-pressed="${id === sel}">${bicho(id)}</button>`).join('');
  const cores = (sel) => CORES.map(([c, rotulo, o]) =>
    `<button type="button" class="cor${c === sel ? ' on' : ''}" data-cor="${c}" data-olho="${o || '#fff'}" data-contorno="${contornoDe(c)}" data-sombra="${sombraDe(c)}" style="background:${c}" aria-label="${rotulo}" aria-pressed="${c === sel}"></button>`).join('');
  const vars = `--cor:${ag.cor};--olho:${olhoDe(ag.cor)};--contorno:${contornoDe(ag.cor)}`;
  const aberta0 = ativo >= 3;
  const linhas = agentes.map((a, i) => (i >= 3 && !aberta0) ? '' : `<div class="am-ag-linha"><button type="button" class="am-ag${i === ativo ? ' on' : ''}" aria-pressed="${i === ativo}">` +
    `<span class="am-av" style="--cor:${a.cor};--olho:${olhoDe(a.cor)};--contorno:${contornoDe(a.cor)};--sombra:${sombraDe(a.cor)}">${bicho(a.forma)}</span><span>${esc(a.nome)}</span></button>` +
    `<button type="button" class="am-ag-op" aria-label="Opções de ${esc(a.nome)}" aria-haspopup="menu" aria-expanded="false">${ia('mais')}</button></div>`).join('') +
    (agentes.length > 3 ? `<button type="button" class="am-mais">${aberta0 ? 'Mostrar menos' : 'Mostrar mais (' + (agentes.length - 3) + ')'}</button>` : '');
  const menu = `
      <nav class="am-menu" aria-label="Menu do agente" style="${vars}">
        <button class="am-falar" type="button" data-sub="conversar"><span class="am-av" data-av="mini">${bicho(ag.forma)}</span><span>Falar com ${N}</span>${ia('busca')}</button>
        ${MENU.map(item).join('').replace('</button>', () => `</button><div class="am-lista" id="am-lista" aria-label="Seus agentes">${linhas}</div>`)}
      </nav>`;
  const html = `
    <div class="trilha"><a class="voltar" href="${inicio}" aria-label="Voltar ao início" title="Voltar ao início"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 7-5 5 5 5"/></svg></a><span class="ws">${ws}</span>${ic('seta')}<b>Agentes</b><button class="bt-novo" id="bt-novo" type="button"><span aria-hidden="true">+</span> Novo</button></div>
    <div class="am" style="${vars}">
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
      var bts=$$('.am-menu [data-sub]'),telas=$$('.am-tela');
      bts.forEach(function(b){b.addEventListener('click',function(){
        bts.forEach(function(x){x.classList.toggle('on',x===b)});
        mostra(b.dataset.sub==='agente'?'nada':b.dataset.sub);});});
      function mostra(id){var so=id==='agenda';telas.forEach(function(t){t.classList.toggle('on',t.dataset.tela===(so?'agente':id))});
        $('.palco').classList.toggle('so-telas',so);if(so)aba('agenda');}
      function aba(id){$$('.agv-abas button').forEach(function(b){var on=b.dataset.aba===id;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
        $$('.agv-aba').forEach(function(p){p.classList.toggle('on',p.dataset.aba===id)});}
      $$('.agv-abas button').forEach(function(b){b.addEventListener('click',function(){aba(b.dataset.aba)})});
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

      // Agentes da conta: a lista no menu (3 à vista, o resto em "Mostrar mais") e o escolhido no palco.
      var dados=JSON.parse($('#agentes-dados').textContent),sel=${ativo},aberta=${ativo >= 3 ? 'true' : 'false'};
      // Escolher um agente: troca o palco e o "Falar com" e grava a escolha na conta (sem esperar a resposta).
      function escolhe(i){sel=i;aplica();$('.am-menu [data-sub=agente]').click();mostra('agente');surge();
        if(!${previa ? 'true' : 'false'})fetch('/api/onboarding',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({agenteAtivo:{id:dados[i].id}})}).catch(function(){});}
      // Nome: até 10 letras ou números (com acento), sem espaço nem símbolo.
      var NOME_OK=/^[\\p{L}\\p{N}]{1,10}$/u;
      function limpaNome(el){var v=el.value.replace(/[^\\p{L}\\p{N}]/gu,'').slice(0,10);if(v!==el.value)el.value=v;}
      var dlg=$('#dlg-agente'),nomeIn=$('#nome-agente'),erro=$('#dlg-erro'),salvar=$('#dlg-salvar'),esc={};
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
      // Agente se desenhando: a linha percorre só a borda de fora (uma máscara apaga o que cai dentro do corpo,
      // então orelhas e peças sobrepostas não mostram linhas internas); a tinta sobe e os olhos entram por último.
      function surge(){var svg=$('[data-av=grande] svg');if(!svg)return;
        var NSv='http://www.w3.org/2000/svg',mk=function(n,a){var e=document.createElementNS(NSv,n);for(var k in a)e.setAttribute(k,a[k]);return e;};
        em(svg,'.risco,.risco-m').forEach(function(x){x.remove();});
        var tinta=svg.querySelector(':scope>.tinta');
        if(!tinta){tinta=mk('g',{'class':'tinta'});em(svg,':scope>.corpo,:scope>.traco').forEach(function(c){tinta.appendChild(c);});svg.insertBefore(tinta,svg.firstChild);}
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
        pinta($(".am"),a.cor);pinta($(".am-menu"),a.cor);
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
  return { menu, html };
}

// Calendário e publicação: mini calendário + fixados à esquerda, visão Dia/Semana/Mês/Ano à direita.
// shortcut: ainda não há posts agendados no Supabase, então as colunas ficam vazias; ligar quando a publicação existir.
function paginaCalendario({ ws, base, contas }) {
  return `
    <div class="trilha">${ic('inicio')}<span class="ws">${ws}</span>${ic('seta')}<b>Calendário e publicação</b></div>
    <div class="cal">
      <aside class="cal-lado">
        <button type="button" class="cal-contas"><i></i><span>Todas as contas</span><em>${contas}</em>${icl('seta')}</button>
        <div class="cal-mini">
          <div class="cal-mini-topo"><b data-mini-mes></b><span class="cal-ano" data-mini-ano></span>
            <button type="button" data-mini="-1" aria-label="Mês anterior">${icl('seta')}</button><button type="button" data-mini="1" aria-label="Próximo mês">${icl('seta')}</button></div>
          <div class="cal-mini-grade" data-mini-grade></div>
        </div>
        <div class="cal-bloco"><p class="cal-rot">Fixados</p><p class="cal-nada">Nada fixado ainda. Fixe um post para ele aparecer aqui.</p></div>
        <details class="cal-bloco cal-vistos"><summary class="cal-rot">Vistos recentemente${icl('seta')}</summary><p class="cal-nada">Nada por aqui ainda.</p></details>
      </aside>
      <section class="cal-meio">
        <div class="cal-barra">
          <div class="cal-vis" role="tablist">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']].map(([v, t]) => `<button type="button" role="tab" data-vis="${v}">${t}</button>`).join('')}</div>
          <a class="cal-novo" href="${base}" title="Pedir um post para a Lia" aria-label="Novo post">${icl('mais')}</a>
        </div>
        <div class="cal-topo"><h1 data-titulo></h1>
          <div class="cal-nav"><button type="button" data-passo="-1" aria-label="Anterior">${icl('seta')}</button><button type="button" data-hoje>Hoje</button><button type="button" data-passo="1" aria-label="Próximo">${icl('seta')}</button></div></div>
        <div class="cal-corpo" data-corpo></div>
      </section>
    </div>
    <script>
    (function(){
      var $=function(s){return document.querySelector(s)},$$=function(s){return [].slice.call(document.querySelectorAll(s))};
      var MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
      var DIA=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'],INI=['S','T','Q','Q','S','S','D'];
      var hoje=new Date();hoje.setHours(0,0,0,0);
      var sel=new Date(hoje),vis='semana',mini=new Date(hoje.getFullYear(),hoje.getMonth(),1);
      var cap=function(s){return s.charAt(0).toUpperCase()+s.slice(1)};
      var igual=function(a,b){return a.getTime()===b.getTime()};
      var soma=function(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x};
      var seg=function(d){return soma(d,-((d.getDay()+6)%7))};
      var chave=function(d){return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
      function coluna(d,extra){return '<div class="cal-col'+(igual(d,hoje)?' hoje':'')+(extra||'')+'" data-d="'+chave(d)+'"><div class="cal-cab"><span>'+DIA[d.getDay()]+'</span><b>'+d.getDate()+'</b></div></div>';}
      function mesHtml(ano,m,cls,cab){var p=new Date(ano,m,1),i=seg(p),h=cab||'';(cls==='cal-cel'?['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']:INI).forEach(function(l){h+='<span class="cal-ds">'+l+'</span>'});
        for(var k=0;k<42;k++){var d=soma(i,k);h+='<button type="button" class="'+cls+(d.getMonth()!==m?' fora':'')+(igual(d,hoje)?' hoje':'')+(igual(d,sel)?' sel':'')+'" data-d="'+chave(d)+'">'+d.getDate()+'</button>';}return h;}
      function de(k){var p=k.split('-');return new Date(+p[0],p[1]-1,+p[2]);}
      function pinta(){
        $$('[data-vis]').forEach(function(b){var on=b.dataset.vis===vis;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
        $('[data-titulo]').textContent=vis==='ano'?sel.getFullYear():cap(MES[sel.getMonth()])+' '+sel.getFullYear();
        var c=$('[data-corpo]'),h='';c.className='cal-corpo v-'+vis;
        if(vis==='semana'){var i=seg(sel);for(var k=0;k<7;k++)h+=coluna(soma(i,k));}
        else if(vis==='dia')h=coluna(sel,' unica');
        else if(vis==='mes')h=mesHtml(sel.getFullYear(),sel.getMonth(),'cal-cel');
        else for(var m=0;m<12;m++)h+='<div class="cal-ano-mes" data-m="'+m+'"><p>'+cap(MES[m])+'</p><div class="cal-mini-grade">'+mesHtml(sel.getFullYear(),m,'cal-md')+'</div></div>';
        c.innerHTML=h;
        if(vis==='semana'){var alvo=c.querySelector('.hoje')||c.firstChild;c.scrollLeft=Math.max(0,alvo.offsetLeft-c.offsetLeft-48);}
        $('[data-mini-mes]').textContent=cap(MES[mini.getMonth()]);$('[data-mini-ano]').textContent=mini.getFullYear();
        $('[data-mini-grade]').innerHTML=mesHtml(mini.getFullYear(),mini.getMonth(),'cal-md');
      }
      function vai(d){sel=d;mini=new Date(d.getFullYear(),d.getMonth(),1);pinta();}
      document.querySelector('.cal').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
        if(b.dataset.vis){vis=b.dataset.vis;pinta();}
        else if(b.dataset.passo){var n=+b.dataset.passo,d=new Date(sel);
          if(vis==='dia')d=soma(d,n);else if(vis==='semana')d=soma(d,7*n);else if(vis==='mes')d=new Date(d.getFullYear(),d.getMonth()+n,1);else d=new Date(d.getFullYear()+n,0,1);vai(d);}
        else if(b.hasAttribute('data-hoje'))vai(new Date(hoje));
        else if(b.dataset.mini){mini=new Date(mini.getFullYear(),mini.getMonth()+(+b.dataset.mini),1);pinta();}
        else if(b.dataset.d){var d2=de(b.dataset.d),cel=b.closest('.cal-ano-mes');
          if(cel&&vis==='ano'){vis='mes';}else if(vis==='mes'&&b.classList.contains('cal-cel'))vis='dia';vai(d2);}
      });
      pinta();
    })();
    </script>`;
}

// Configurações: perfil + seus dados. Só mostra o que a conta tem de verdade; o resto fica vazio.
function paginaConfig({ nome, foto, email, ws, marca, plano }) {
  const partes = String(nome && nome !== email ? nome : '').trim().split(/\s+/).filter(Boolean);
  const pnome = partes[0] || '', snome = partes.slice(1).join(' ');
  const iniciais = ((pnome[0] || String(email || '?')[0]) + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
  const [u = '', dom = ''] = String(email || '').split('@');
  const mascara = u ? u.slice(0, 2) + '•'.repeat(Math.max(3, u.length - 2)) + '@' + dom : '';
  const campo = (id, rot, val, extra = '') => `<label class="cfg-campo" for="cfg-${id}"><span>${rot}</span><input id="cfg-${id}" value="${esc(val)}"${extra}></label>`;
  return `
    <div class="trilha">${ic('inicio')}<span class="ws">${ws}</span>${ic('seta')}<b>Configurações</b></div>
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
        ${campo('tel', 'Telefone', '', ' type="tel" placeholder="(00) 00000-0000" autocomplete="tel"')}
        <p class="cfg-dica">${icl('ajuda')}Para avisos da conta e códigos de acesso.</p>
        ${campo('email', 'E-mail', mascara, ' readonly aria-readonly="true"')}
        <p class="cfg-dica">${icl('ajuda')}É o e-mail do seu login; não dá para trocar por aqui.</p>
      </section>
    </div>`;
}

// Tema escuro (teste): em vez de reescrever o CSS de cada página, as cores do <style> são convertidas na saída.
// Cinzas e tons claros têm a luminosidade invertida para a faixa escura da referência (fundo ~#141415, texto ~#EDEDED);
// cores vivas (azul, vermelho, verde médio) ficam como estão; sombras e cores com transparência não mudam.
// Versão noturna: o padrão é o tema claro; render({ tema: 'noturno' }) liga o escuro (prévia em /painel-noturno).
function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, sat, l];
}
function rgbDe(h, sat, l) {
  if (!sat) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255));
}
function corEscura(r, g, b) {
  const [h, sat, l] = hsl(r, g, b);
  const neutra = sat < 0.3, clara = l > 0.88, escura = l < 0.4;
  if (!neutra && !clara && !escura) return null; // cor viva: fica igual
  const nl = 0.075 + (1 - l) * 0.865, ns = clara && !neutra ? sat * 0.5 : neutra ? Math.min(sat, 0.08) : sat * 0.85;
  const [R, G, B] = rgbDe(h, ns, nl);
  return '#' + [R, G, B].map((v) => v.toString(16).padStart(2, '0')).join('');
}
function escureceCss(css) {
  const COR = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)|(?<![-\w])(white|black)(?![-\w])/g;
  const troca = (m, hex, r, g, b, nome) => {
    if (nome) return corEscura(...(nome === 'white' ? [255, 255, 255] : [0, 0, 0])) || m;
    if (hex) {
      if (hex.length === 4 || hex.length === 8) return m; // com transparência: fica igual
      const x = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
      return corEscura(parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)) || m;
    }
    return corEscura(+r, +g, +b) || m;
  };
  // só dentro dos blocos de declaração, para não tocar em seletores como #cab
  return css.replace(/\{([^{}]*)\}/g, (m, corpo) => '{' + corpo.replace(COR, troca) + '}');
}
const CSS_ESCURO_FIXO = `
html{color-scheme:dark}
.topo-logo{background:#1C1C1F!important;box-shadow:inset 0 0 0 1px #2A2A2D}.topo-logo .pm{filter:none!important}
.nav-barra{background:#3B82F6}
.card-int mark{background:rgba(250,204,21,.14)!important;color:#FCD34D!important}`;
function escurecePagina(html) {
  return html.replace(/<style>([\s\S]*?)<\/style>/g, (m, css) => '<style>' + escureceCss(css) + CSS_ESCURO_FIXO + '</style>');
}

function render({ nome, foto, email, dados, pagina = 'inicio', base = '/painel', tema }) {
  const TEMA_ESCURO = tema === 'noturno';
  dados = dados || {};
  const agentes = pagina === 'agentes';
  const videos = pagina === 'videos';
  const contasPag = pagina === 'contas';
  const chatPag = pagina === 'chat';
  const config = pagina === 'config', cal = pagina === 'calendario';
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

  const faltamRedes = Math.max(0, 2 - (redesConectadas || 0));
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

  const pa = paginaAgentes({ ws, redesConectadas, marca, dados, previa: base !== '/painel', inicio: base });
  const avatar = foto ? `<img src="${esc(foto)}" alt="" referrerpolicy="no-referrer">` : `<span>${esc(primeiro.charAt(0).toUpperCase())}</span>`;

  const LINKS = { inicio: base, agente: base + '/agentes', videos: base + '/videos', contas: base + '/contas', config: base + '/configuracoes', calendario: base + '/calendario' };
  const item = (id, t, extra = '') => {
    const ativo = id === (agentes ? 'agente' : videos ? 'videos' : contasPag ? 'contas' : config ? 'config' : cal ? 'calendario' : 'inicio');
    return `<a class="nav${ativo ? ' ativo' : ''}" href="${LINKS[id] || '#'}"${ativo ? ' aria-current="page"' : ''}>${ativo ? '<i class="nav-barra" aria-hidden="true"></i>' : ''}${icl(id)}<span>${t}</span>${extra}</a>`;
  };
  const IC_PROJ = {
    rodando: '<path fill-rule="evenodd" d="M11.25 4.6a1.6 1.6 0 1 1 1.5 0V7.5H16a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4h3.25ZM9 11.9a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2ZM15 11.9a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2ZM10.25 16.5a.75.75 0 0 0 0 1.5h3.5a.75.75 0 0 0 0-1.5Z"/><rect x="1.5" y="12" width="2" height="4" rx="1"/><rect x="20.5" y="12" width="2" height="4" rx="1"/>',
    tarefas: '<path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Z"/><path d="M7.8 12.3l2.9 2.9 5.6-6.1" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    postados: '<path d="M21.6 2.4a.6.6 0 0 0-.7-.1L2.9 9.4c-.7.3-.7 1.3 0 1.6l7 2.9 2.9 7c.3.7 1.3.7 1.6 0l7.1-18a.6.6 0 0 0 .1-.5Z"/><path d="M10.2 13.8l4.6-4.6" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>',
    agendados: '<circle cx="12" cy="12" r="9.75"/><path d="M12 7v5.2l3.3 2.1" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  const proj = (href, t, cor, ic) => `<a class="nav proj" href="${href || '#'}" target="_top"><span class="alca" aria-hidden="true"></span><span class="ic-cor" style="color:${cor}"><svg class="marca" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${IC_PROJ[ic]}</svg></span><span>${t}</span></a>`;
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
  const novo = postsMes === 0;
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
      <linearGradient id="bv-cel" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#E4E4E9"/><stop offset="1" stop-color="#E4E4E9" stop-opacity="0"/></linearGradient>
      <linearGradient id="bv-frente" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#FBFBFC"/><stop offset="1" stop-color="#EEEEF1"/></linearGradient>
      <linearGradient id="bv-fundo" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#E7E7EA"/><stop offset="1" stop-color="#F1F1F3"/></linearGradient>
      <linearGradient id="bv-azul" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#60A5FA"/><stop offset="1" stop-color="#93C5FD" stop-opacity=".55"/></linearGradient>
      <radialGradient id="bv-luz" cx=".5" cy=".55" r=".5"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <filter id="bv-sombra" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#111827" flood-opacity=".08"/></filter><filter id="bv-sombra-f" x="-20%" y="-40%" width="140%" height="180%"><feDropShadow dx="0" dy="-3" stdDeviation="4" flood-color="#111827" flood-opacity=".07"/><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#111827" flood-opacity=".07"/></filter></defs>
      <g class="bv-grade">${cel}<g class="bv-onda">${onda.join('')}</g><path d="${linhas}" fill="none" stroke="#E1E1E6" stroke-width="1"/></g>
      <ellipse cx="${cx}" cy="${cy}" rx="120" ry="92" fill="url(#bv-luz)"/>
${centro === 'subir' ? `
      <defs>
        <linearGradient id="bv-c-face" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#F8F8FA"/></linearGradient>
        <linearGradient id="bv-c-borda" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0B0B12" stop-opacity=".05"/><stop offset="1" stop-color="#0B0B12" stop-opacity=".11"/></linearGradient>
        <linearGradient id="bv-c-brilho" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <radialGradient id="bv-c-glow" cx=".5" cy=".5" r=".5"><stop stop-color="#3B82F6" stop-opacity=".16"/><stop offset="1" stop-color="#3B82F6" stop-opacity="0"/></radialGradient>
        <filter id="bv-c-sombra" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="1" stdDeviation=".75" flood-color="#0B0B12" flood-opacity=".06"/>
          <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#0B0B12" flood-opacity=".05"/>
          <feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#0B0B12" flood-opacity=".07"/>
        </filter>
      </defs>
      <ellipse cx="300" cy="130" rx="70" ry="54" fill="url(#bv-c-glow)"/>
      <g filter="url(#bv-c-sombra)"><rect x="258" y="86" width="84" height="84" rx="22" fill="url(#bv-c-face)"/></g>
      <rect x="258.5" y="86.5" width="83" height="83" rx="21.5" fill="none" stroke="url(#bv-c-borda)"/>
      <rect x="259.5" y="87.5" width="81" height="81" rx="20.5" fill="none" stroke="url(#bv-c-brilho)"/>
      <g class="bv-sobe" fill="none" stroke="#2563EB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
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
  // Vídeos: caixa de entrada dos vídeos. A pessoa envia, eles entram agrupados por dia, e em cada um
  // ela escolhe para quais contas ele vai. Clicar num vídeo abre ele no painel da direita, onde se escolhem as contas.
  // shortcut: os arquivos e as contas ficam neste navegador (IndexedDB/localStorage) até existir o armazenamento
  // no servidor e a conexão com TikTok/Instagram; aí trocar por upload ao Supabase Storage e contas reais.
  const avDe = (a) => `<span class="pl-av" title="${esc(a.nome)}" style="--cor:${a.cor};--olho:${olhoDe(a.cor)};--contorno:${contornoDe(a.cor)}">${bicho(a.forma)}</span>`;
  const agsTodos = agentesDe(dados).map((a) => ({ id: a.id, nome: a.nome, av: avDe(a) }));
  const agsVid = agsTodos.slice(0, 4);
  // Agente criado no painel dos vídeos: começa cinza e no formato do Perseu, como em Agentes.
  const AG_NOVO = { forma: 'gato', cor: '#6b7280' };
  const avNovo = avDe({ nome: '', ...AG_NOVO });
  const paginaVideos = () => `
    <div class="vid" id="vid">
      <h1 class="sr">Vídeos</h1>
      <section class="vx" aria-label="Seus vídeos">
        <div class="vx-barra">
          <button class="topo-bt" id="bt-mostrar" type="button" aria-label="Mostrar a barra lateral">${icl('lateral')}</button>
          <label class="vx-sel-l" id="vx-rede-l" title="Filtrar por rede"><span class="vx-sel-ic" id="vx-rede-ic">${icl('etiqueta')}</span><span class="vx-sel-seta">${icl('baixo')}</span><select class="vx-sel" id="vx-rede" aria-label="Filtrar por rede"><option value="">Todas as redes</option><option value="tiktok">TikTok</option><option value="instagram">Instagram</option></select></label>
          <div class="vx-ics" role="group" aria-label="Filtrar">
            <button type="button" data-f="todos" aria-pressed="true" title="Todos">${icl('raio')}</button>
            <button type="button" data-f="pede" aria-pressed="false" title="Precisam de conta">${icl('alerta')}</button>
            <button type="button" data-f="ok" aria-pressed="false" title="Com conta">${icl('contas')}</button>
            <button type="button" data-f="hoje" aria-pressed="false" title="Enviados hoje">${icl('relogio')}</button>
            <button type="button" data-f="fixado" aria-pressed="false" title="Fixados">${icl('fixar')}</button>
          </div>
          <label class="vx-busca">${icl('busca')}<input id="vid-busca" type="search" placeholder="Buscar" autocomplete="off" aria-label="Buscar vídeo"><kbd>⌘K</kbd></label>
          <span class="vx-ib-g">
            <button type="button" class="vx-ib" id="vx-atualiza" title="Atualizar" aria-label="Atualizar a lista">${icl('atualiza')}</button>
            <label class="vx-ib vx-enviar" for="vid-arquivo" role="button" tabindex="0" title="Enviar vídeo" aria-label="Enviar vídeo">${icl('subir')}</label>
          </span>
          <input type="file" id="vid-arquivo" accept="video/mp4,video/quicktime,video/webm,video/*" multiple hidden>
        </div>
        <div id="vx-lista"></div>
        <p class="vx-nada" id="vx-nada" hidden>Nenhum vídeo com esse filtro.</p>
        <section class="bv vx-bv" id="vx-vazio" aria-labelledby="vx-bv-tit" hidden>
          <div class="bv-meio">
            ${arteGrade('subir')}
            <h2 id="vx-bv-tit">Envie seu primeiro vídeo</h2>
            <p>Arraste os vídeos para cá ou escolha no computador. Depois é só dizer para quais contas cada um vai, e o agente cuida do resto.</p>
            <div class="bv-bts">
              <a class="bv-bt bv-bt2" href="${LINKS.contas}" target="_top">${icl('link')}<span>Conectar uma rede</span></a>
              <button class="bv-bt bv-bt1" type="button" id="vx-bv-enviar">${icl('subir')}<span>Enviar vídeo</span></button>
            </div>
            <span class="bv-link vx-bv-nota">MP4, MOV ou WEBM, até 500 MB</span>
          </div>
        </section>
      </section>
      <aside class="vx-lado" id="vx-lado" aria-label="Vídeo aberto" hidden>
        <div class="vx-lado-topo"><button type="button" class="vx-esc" id="vx-esc" title="Fechar">${icl('fechar')}<span>esc</span></button><span class="vx-lado-ac">
          <button type="button" class="vx-ib2" id="vx-novo-ag" title="Criar agente" aria-label="Criar agente">${icl('mais')}</button></span></div><div class="vx-lado-c" id="vx-lado-c"></div><div class="vx-lado-pe" id="vx-lado-pe" hidden></div>
      </aside>
    </div>
    <div class="vid-solta" id="vid-solta" hidden><div>${icl('subir')}<b>Solte para enviar para Vídeos</b></div></div>
    <p class="vid-toast" id="vid-toast" role="status" aria-live="polite"></p>`;

  const scriptVideos = `<script>
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var raiz=$('#vid');if(!raiz)return;
  var DONO=${JSON.stringify(String(email || '')).replace(/</g, '\\u003c')};
  var AG=${JSON.stringify(agsVid.length ? agsVid : [{ nome: 'Perseu', av: '' }]).replace(/</g, '\\u003c')};
  var AGS=${JSON.stringify(agsTodos).replace(/</g, '\\u003c')},AV_NOVO=${JSON.stringify(avNovo).replace(/</g, '\\u003c')},AG_NOVO=${JSON.stringify(AG_NOVO)};
  var NOME=${JSON.stringify(String(primeiro || '')).replace(/</g, '\\u003c')},PREVIA=${base !== '/painel' ? 'true' : 'false'},NOME_OK=/^[\\p{L}\\p{N}]{1,10}$/u;
  var EU=${JSON.stringify({ nome: 'Você', av: `<span class="pl-av pl-av-eu">${avatar}</span>` }).replace(/</g, '\\u003c')};
  var IC=${JSON.stringify({ x: icl('fechar'), tiktok: icl('tiktok'), instagram: icl('instagram'), fixar: icl('fixar'), contas: icl('contas'), lixo: icl('lixo'), baixar: icl('baixar'), editar: icl('editar'), enviar: icl('enviar'), etiqueta: icl('etiqueta'), mais: icl('mais'), check: icl('check') }).replace(/</g, '\\u003c')};
  var KC='perseu:contas-destino:'+DONO,REDES={tiktok:'TikTok',instagram:'Instagram'},MAX=500*1048576;
  var POSTA=AG[1]||AG[0];
  // lido: só mostra a tela vazia depois de ler os vídeos guardados, para não piscar em quem já tem vídeos.
  var lido=false,vids=[],urls={},filtro='todos',rede='',busca='',sel=null,ladoSel=null,modo='contas',ladoModo=null,marcD={},novos={};
  var solta=$('#vid-solta'),lado=$('#vx-lado'),pe=$('#vx-lado-pe');
  function escH(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function mb(n){n=n||0;return n>=1048576?(n/1048576).toFixed(n>=104857600?0:1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';}
  function tempo(s){s=Math.round(s||0);var m=Math.floor(s/60),r=s%60;return m+':'+(r<10?'0':'')+r;}
  function semExt(n){n=String(n||'');var i=n.lastIndexOf('.');return i>0&&n.length-i<=6?n.slice(0,i):n;}
  // Nome para mostrar: o que a pessoa deu ao renomear, ou o nome do arquivo (sem a extensão).
  function titulo(v){return v.titulo||semExt(v.nome).trim()||'Vídeo sem nome';}
  var PLAY='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.2 2.6v6.8L9.6 6z" fill="currentColor"/></svg>',capas={};
  function capaUrl(v){return v.capa?(capas[v.id]||(capas[v.id]=URL.createObjectURL(v.capa))):'';}
  function capa(v){var u=capaUrl(v);return '<button type="button" class="vx-capa'+(u?'':' sem')+'" data-play="'+v.id+'" title="Assistir" aria-label="Assistir '+escH(titulo(v))+'">'+(u?'<img src="'+u+'" alt="" loading="lazy">':'')+'<i>'+PLAY+'</i></button>';}
  function meiaNoite(d){d=new Date(d);d.setHours(0,0,0,0);return d.getTime();}
  function dias(t){return Math.round((meiaNoite(Date.now())-meiaNoite(t))/864e5);}
  function hora(t){var d=new Date(t);return dias(t)===0?d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString('pt-BR',{day:'numeric',month:'short'}).replace('.','');}
  function grupo(v){if(v.fixado)return 'fixado';var n=dias(v.criado);return n<=0?'hoje':n===1?'ontem':n<7?'semana':'antes';}
  function contas(){try{return JSON.parse(localStorage.getItem(KC)||'[]')}catch(e){return []}}
  function salvaContas(l){try{localStorage.setItem(KC,JSON.stringify(l))}catch(e){}}
  function porId(id){return vids.filter(function(v){return v.id===id})[0];}
  function tem(v){return !!(v.contas&&v.contas.length);}
  function users(v){return (v.contas||[]).map(function(c){return c.user});}
  function lista(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' e '+a[a.length-1];}
  var tt;function toast(t){var el=$('#vid-toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){el.classList.remove('on')},4200);}
  // Guardado neste navegador (IndexedDB)
  function db(){return new Promise(function(ok,falha){if(!window.indexedDB)return falha(new Error('sem indexedDB'));var r=indexedDB.open('perseu-videos',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('videos',{keyPath:'id'});};r.onsuccess=function(){ok(r.result);};r.onerror=function(){falha(r.error);};});}
  function loja(modo,fn){return db().then(function(d){return new Promise(function(ok,falha){var t=d.transaction('videos',modo),q=fn(t.objectStore('videos'));t.oncomplete=function(){ok(q&&q.result);};t.onerror=t.onabort=function(){falha(t.error);};});});}
  function guarda(v){return loja('readwrite',function(o){return o.put(v)});}
  function url(v){return urls[v.id]||(urls[v.id]=URL.createObjectURL(v.arquivo));}
  // Uma linha da caixa de entrada
  function tags(v){if(!tem(v))return '';
    var c=v.contas;return '<span class="vx-tag t-'+c[0].rede+'" title="'+escH(users(v).join(', '))+'">'+IC[c[0].rede]+'<em>'+escH(c[0].user)+'</em></span>'+(c.length>1?'<span class="vx-tag t-mais" title="'+escH(users(v).slice(1).join(', '))+'">+'+(c.length-1)+'</span>':'');}
  // Estado do vídeo. "Publicado" só aparece quando o servidor marcar v.publicado (ainda não há conexão com as redes).
  function estado(v){if(v.publicado)return {k:'ok',t:'Publicado',d:'Já foi postado'};
    if(!agsDe(v).length)return {k:'agente',t:'Falta agente',d:'Crie ou escolha um agente para cuidar deste vídeo'};
    if(!tem(v))return {k:'falta',t:'Falta conta',d:'Escolha para quais contas este vídeo vai'};
    return {k:'fila',t:'Na fila',d:agsDe(v)[0].nome+' posta assim que a conta estiver conectada'};}
  function pede(v){var k=estado(v).k;return k==='falta'||k==='agente';}
  function previa(v){if(v.legenda)return v.legenda;var e=estado(v);
    if(e.k==='ok')return 'Postado em '+lista(users(v))+'.';if(e.k==='falta')return 'Escolha para quais contas este vídeo vai.';
    if(e.k==='agente')return tem(v)?'Vai para '+lista(users(v))+'. Falta escolher quem cuida dele.':'Crie ou escolha o agente que cuida deste vídeo.';
    return 'Vai para '+lista(users(v))+' assim que a conta estiver conectada.';}
  function status(v){var e=estado(v);return '<span class="vx-st st-'+e.k+'" title="'+escH(e.d)+'"><i></i>'+e.t+'</span>';}
  // Foto da conta para onde o vídeo vai. shortcut: sem conexão com as redes ainda não há foto, então usa a inicial do @ (c.foto entra quando conectar).
  function contaAv(v){if(!tem(v))return '<button type="button" class="vx-conta-av vazio" data-contas="'+v.id+'" title="Escolher conta" aria-label="Escolher conta">'+IC.mais+'</button>';
    var c=v.contas[0],ini=String(c.user||'').replace(/^@+/,'').charAt(0).toUpperCase()||'?';
    return '<span class="vx-conta-av r-'+c.rede+'" title="'+escH(users(v).join(', '))+'">'+(c.foto?'<img src="'+escH(c.foto)+'" alt="">':'<em>'+escH(ini)+'</em>')+'<span class="vx-conta-rede">'+IC[c.rede]+'</span></span>';}
  function agsDe(v){return (v.agentes||[]).map(agPorId).filter(Boolean);}
  function agPorId(id){return AGS.filter(function(a){return a.id===id})[0];}
  function linha(v){var ja=agsDe(v),p=pede(v);
    return '<div class="vx-linha'+(p?' pede':'')+(sel===v.id?' sel':'')+(novos[v.id]?' novo':'')+'" role="row" tabindex="0" data-abre="'+v.id+'" aria-label="'+escH(titulo(v))+'">'+
      '<span class="vx-ponto" title="'+(p?'Precisa de você':'Tudo certo')+'"></span>'+
      (tem(v)?'<span class="vx-quem" title="'+escH(users(v).join(', '))+'">'+contaAv(v)+'<b>'+escH(v.contas[0].user)+'</b>'+(v.contas.length>1?'<small>+'+(v.contas.length-1)+'</small>':'')+'</span>'
        :'<span class="vx-quem vazio">'+contaAv(v)+'<b>Sem conta</b></span>')+capa(v)+
      '<span class="vx-tit"><b>'+escH(titulo(v))+'</b></span><span class="vx-n">'+tempo(v.duracao)+'</span>'+
      '<span class="vx-prev">'+escH(previa(v))+'</span>'+
      '<span class="vx-donos" title="'+(ja.length?'Cuida deste vídeo: '+escH(lista(ja.map(function(a){return a.nome}))):'Ainda sem agente')+'">'+
        (ja.length?ja.slice(0,2).map(function(a){return a.av}).join('')+(ja.length>2?'<small>+'+(ja.length-2)+'</small>':''):'<i class="vx-dono-vazio"></i>')+'</span>'+
      status(v)+'<span class="vx-hora">'+hora(v.criado)+'</span>'+
      '<span class="vx-acoes"><button type="button" data-fixa="'+v.id+'" title="'+(v.fixado?'Desafixar':'Fixar')+'" aria-label="'+(v.fixado?'Desafixar':'Fixar')+'">'+IC.fixar+'</button>'+
      '<button type="button" data-contas="'+v.id+'" title="Escolher contas" aria-label="Escolher contas">'+IC.contas+'</button>'+
      '<button type="button" class="vx-perigo" data-tira="'+v.id+'" title="Remover" aria-label="Remover">'+IC.lixo+'</button></span></div>';}
  function passa(v){
    if(filtro==='pede'&&!pede(v))return false;if(filtro==='ok'&&!tem(v))return false;if(filtro==='hoje'&&dias(v.criado)!==0)return false;if(filtro==='fixado'&&!v.fixado)return false;
    if(rede&&!(v.contas||[]).some(function(c){return c.rede===rede}))return false;
    if(busca&&(titulo(v)+' '+v.nome+' '+users(v).join(' ')).toLowerCase().indexOf(busca)<0)return false;return true;}
  function pintaLista(){
    var l=vids.filter(passa).sort(function(a,b){return b.criado-a.criado}),vazio=lido&&!vids.length;
    var G=[['fixado','Fixados'],['hoje','Hoje'],['ontem','Ontem'],['semana','Últimos 7 dias'],['antes','Anteriores']];
    $('#vx-lista').innerHTML=G.map(function(g){var it=l.filter(function(v){return grupo(v)===g[0]});if(!it.length)return '';
      return '<section class="vx-grupo"><h2>'+g[1]+'<span aria-label="'+it.length+(it.length>1?' vídeos':' vídeo')+'">'+it.length+'</span></h2><div role="rowgroup">'+it.map(linha).join('')+'</div></section>';}).join('');
    $('#vx-vazio').hidden=!vazio;raiz.classList.toggle('vazia',vazio);$('#vx-nada').hidden=vazio||l.length>0;
    $$('[data-f]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.f===filtro)});
  }
  // Painel da direita: só aparece com um vídeo aberto
  function contasHTML(){var l=contas();
    return l.length?l.map(function(c){return '<label class="vp-conta"><input type="checkbox" value="'+c.id+'"'+(marcD[c.id]?' checked':'')+'><span class="vid-logo">'+IC[c.rede]+'</span><span class="vp-t"><b>'+escH(c.user)+'</b><small>'+REDES[c.rede]+' · ainda não conectada</small></span><button type="button" class="vp-tira" data-tira-conta="'+c.id+'" aria-label="Tirar '+escH(c.user)+' da lista">'+IC.x+'</button></label>';}).join('')
      :'<p class="vp-vazio">Nenhuma conta ainda. Adicione o @ da sua conta do TikTok ou do Instagram aqui embaixo.</p>';}
  function marcaDe(v){var m={};contas().forEach(function(c){m[c.id]=(v.contas||[]).some(function(x){return x.rede===c.rede&&x.user.toLowerCase()===c.user.toLowerCase()});});return m;}
  // Painel do vídeo em 2 passos: 1) o agente que cuida dele (criar ou escolher), 2) as contas para onde ele vai.
  function chipsAg(v){return '<div class="vx-ag-l" role="group" aria-label="Seus agentes">'+AGS.map(function(a){var on=(v.agentes||[]).indexOf(a.id)>=0;
      return '<label class="vx-ag-op"><input type="checkbox" data-ag="'+escH(a.id)+'"'+(on?' checked':'')+' aria-label="'+escH(a.nome)+' cuida deste vídeo">'+a.av+'<span>'+escH(a.nome)+'</span><i class="vx-ag-ok">'+IC.check+'</i></label>';}).join('')+'</div>';}
  function formAg(){return '<form class="vx-ag-novo" id="vx-ag-form" autocomplete="off" hidden><input id="vx-ag-nome" maxlength="10" placeholder="Nome do agente, ex.: Lia" aria-label="Nome do novo agente"><button type="submit" class="bv-bt bv-bt1" disabled>Criar</button></form>'+
      '<p class="vx-ia-erro" id="vx-ag-erro" role="alert"></p>';}
  // Sem agente: só o Perseu, uma frase e o botão de criar. Com agente: uma linha com quem cuida e "Trocar".
  function passoAg(v){var ja=agsDe(v);
    if(!ja.length)return '<section class="vx-cria" id="vx-passo-ag"><img class="vx-cria-ic" src="/assets/perseu-simbolo-azul.png" alt="" width="64" height="64">'+
      '<h3>Crie seu agente</h3><p>Ele cuida de publicar este vídeo nas suas contas do TikTok.</p>'+
      '<button type="button" class="bv-bt bv-bt1 vx-cria-bt" id="vx-cria-bt">Criar agente</button>'+formAg()+
      (AGS.length?'<button type="button" class="vx-cria-ja" id="vx-cria-ja">Usar um agente que já tenho</button><div class="vx-cria-l" hidden>'+chipsAg(v)+'</div>':'')+'</section>';
    return '<section class="vx-passo feito" id="vx-passo-ag"><div class="vx-ag-feito">'+ja[0].av+'<span><b>'+escH(lista(ja.map(function(a){return a.nome})))+'</b> cuida deste vídeo</span>'+
      '<button type="button" class="vx-trocar" id="vx-trocar">Trocar</button></div><div class="vx-cria-l" hidden>'+chipsAg(v)+'<p class="vx-ag-ou">ou crie um novo</p>'+formAg().replace(' hidden>','>')+'</div></section>';}
  function passoContas(v){var okAg=agsDe(v).length>0,ok=tem(v);
    return '<section class="vx-passo'+(ok?' feito':' agora')+'" id="vx-det-sec"><div class="vx-passo-cab">'+(ok?'<span class="vx-n1">'+IC.check+'</span>':'')+'<div><h3>Para quais contas?</h3>'+
      '<p>'+(ok?'Vai para <b>'+escH(lista(users(v)))+'</b>.':'Marque uma ou mais. O mesmo vídeo vai para todas.')+'</p></div></div>'+
      '<div class="vp-lista" id="vx-det-contas">'+contasHTML()+'</div>'+
      '<div class="vp-add"><select aria-label="Rede"><option value="tiktok">TikTok</option><option value="instagram">Instagram</option></select><input placeholder="@suaconta" maxlength="31" autocomplete="off" aria-label="Usuário da conta"><button type="button" class="vp-add-bt">Adicionar</button></div><p class="vp-erro" role="alert"></p>'+
      '<button type="button" class="bv-bt bv-bt1 vx-salva" id="vx-det-salva">Salvar contas</button></section>';}
  // manter: repinta sem perder as contas marcadas e ainda não salvas
  function pintaDetalhe(manter){var v=porId(sel);if(!v){sel=null;return;}
    if(!manter)marcD=marcaDe(v);
    $('#vx-lado-c').innerHTML='<div class="vx-det">'+
      '<div class="vx-det-cab"><b id="vx-det-nome">'+escH(titulo(v))+'</b><small>'+(titulo(v)!==semExt(v.nome)?escH(v.nome)+' · ':'')+mb(v.tamanho)+' · '+tempo(v.duracao)+' · enviado '+(dias(v.criado)===0?'hoje às ':'em ')+hora(v.criado)+'</small></div>'+
      passoAg(v)+(agsDe(v).length?passoContas(v):'')+
      '<div class="vx-det-pe">'+
      '<button type="button" class="vx-ib2" data-acao="nome" title="Renomear" aria-label="Renomear">'+IC.editar+'</button>'+
      '<button type="button" class="vx-ib2'+(v.fixado?' on':'')+'" data-acao="fixa" title="'+(v.fixado?'Desafixar':'Fixar')+'" aria-label="'+(v.fixado?'Desafixar':'Fixar')+'">'+IC.fixar+'</button>'+
      '<button type="button" class="vx-ib2" data-acao="baixar" title="Baixar" aria-label="Baixar">'+IC.baixar+'</button>'+
      '<button type="button" class="vx-ib2 vx-perigo" data-acao="tira" title="Remover" aria-label="Remover">'+IC.lixo+'</button></div></div>';
  }
  // Agentes do vídeo: a lista dos agentes da conta, para marcar quem cuida deste vídeo, e um campo para criar um novo
  function nVids(a){return vids.filter(function(x){return (x.agentes||[]).indexOf(a.id)>=0}).length;}
  function itemAg(a,v){var on=(v.agentes||[]).indexOf(a.id)>=0,n=nVids(a),outros=n-(on?1:0);
    var sub=on?(tem(v)?'Posta em '+lista(users(v)):'Cuida deste vídeo'):(outros?'Cuida de '+outros+(outros>1?' outros vídeos':' outro vídeo'):'Ainda sem vídeos');
    var ics=on?(v.contas||[]).map(function(c){return c.rede}).filter(function(r,k,l){return l.indexOf(r)===k}).map(function(r){return '<span class="r-'+r+'" title="'+REDES[r]+'">'+IC[r]+'</span>'}).join(''):'';
    return '<label class="vx-ia-it'+(on?' on':'')+'"><input type="checkbox" data-ag="'+escH(a.id)+'"'+(on?' checked':'')+' aria-label="'+escH(a.nome)+' cuida deste vídeo">'+a.av+
      '<span class="vx-ia-t"><span class="vx-ia-l1"><b>'+escH(a.nome)+'</b>'+(on?'<em>Neste vídeo</em>':'')+'</span>'+
      '<span class="vx-ia-l2"><small>'+escH(sub)+'</small>'+(ics?'<span class="vx-ia-ics">'+ics+'</span>':'')+'</span></span></label>';}
  function rodapeAg(v){var k=agsDe(v).length;
    return '<div class="vx-ia-sel'+(k?' on':'')+'"><span class="vx-ia-box" aria-hidden="true"></span><span>'+(k?k+(k>1?' agentes cuidam':' agente cuida')+' deste vídeo':'Nenhum agente neste vídeo')+'</span></div>'+
      '<form class="vx-ia-form" id="vx-ia-form" autocomplete="off"><input id="vx-ia-nome" maxlength="10" placeholder="Criar agente: escreva o nome" aria-label="Nome do novo agente"><button type="submit" aria-label="Criar agente" disabled>'+IC.enviar+'</button></form>'+
      '<p class="vx-ia-erro" id="vx-ia-erro" role="alert"></p>';}
  function pintaAgentes(){var v=porId(sel);if(!v)return;
    $('#vx-lado-c').innerHTML='<div class="vx-ia">'+
      '<p class="vx-resp">'+(AGS.length?'Aqui estão seus agentes'+(NOME?', '+escH(NOME):''):'Você ainda não tem agentes. Crie o primeiro aqui embaixo.')+'</p>'+
      '<div class="vx-ia-l" role="group" aria-label="Agentes">'+AGS.map(function(a){return itemAg(a,v)}).join('')+'</div></div>';
    pe.innerHTML=rodapeAg(v);}
  function repintaAgentes(){var v=porId(sel);if(!v)return;var y=$('#vx-lado-c').scrollTop,f=document.activeElement,nome=$('#vx-ia-nome'),txt=nome?nome.value:'';
    pintaAgentes();$('#vx-lado-c').scrollTop=y;var n=$('#vx-ia-nome');n.value=txt;n.nextElementSibling.disabled=!txt.trim();if(f&&f.id==='vx-ia-nome')n.focus();
    else if(f&&f.dataset&&f.dataset.ag){var c=$('[data-ag="'+f.dataset.ag+'"]',lado);if(c)c.focus();}}
  function marcaAg(id,on){var v=porId(sel);if(!v)return;var l=(v.agentes||[]).filter(function(x){return x!==id});if(on)l.push(id);v.agentes=l;
    guarda(v).then(function(){if(modo==='agentes')repintaAgentes();else{var y=$('#vx-lado-c').scrollTop;pintaDetalhe(true);$('#vx-lado-c').scrollTop=y;}pintaLista();},function(){toast('Não deu para salvar. Tente de novo.');});}
  function criaAg(f){var inp=$('input',f),erro=f.nextElementSibling,bt=$('button',f),nome=inp.value.trim();
    if(!NOME_OK.test(nome)){erro.textContent=nome?'Use até 10 letras ou números, sem espaços.':'Dê um nome ao agente.';inp.focus();return;}
    if(AGS.some(function(a){return a.nome.toLowerCase()===nome.toLowerCase()})){erro.textContent='Você já tem um agente com esse nome.';inp.focus();return;}
    if(AGS.length>=20){erro.textContent='Você chegou ao limite de 20 agentes.';return;}
    function pronto(id){AGS.push({id:id,nome:nome,av:AV_NOVO.replace('title=""','title="'+escH(nome)+'"')});inp.value='';marcaAg(id,true);toast(nome+' foi criado e já cuida deste vídeo.');}
    if(PREVIA)return pronto('p'+Date.now().toString(36)); // prévia local: não salva
    bt.disabled=true;inp.disabled=true;erro.textContent='';
    fetch('/api/onboarding',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({novoAgente:{nome:nome,forma:AG_NOVO.forma,cor:AG_NOVO.cor}})})
      .then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){if(!j||!j.id)throw 0;inp.disabled=false;pronto(j.id);})
      .catch(function(){inp.disabled=false;bt.disabled=false;erro.textContent='Não deu para criar agora. Tente de novo.';inp.focus();});}
  lado.addEventListener('input',function(e){var t=e.target;if(t.id==='vx-ia-nome'||t.id==='vx-ag-nome'){t.nextElementSibling.disabled=!t.value.trim();t.form.nextElementSibling.textContent='';}});
  lado.addEventListener('submit',function(e){e.preventDefault();criaAg(e.target);});
  // Abrir e fechar com animação: o painel entra deslizando e o conteúdo aparece em cascata; ao fechar, sai e só depois some.
  var tFecha,tAnima;
  function animaConteudo(){var c=$('#vx-lado-c');[c,pe].forEach(function(x){x.classList.remove('anima');void x.offsetWidth;x.classList.add('anima');});
    clearTimeout(tAnima);tAnima=setTimeout(function(){c.classList.remove('anima');pe.classList.remove('anima');},1100);}
  // Assistir: só o vídeo, dentro de um celular. Clique na tela para tocar ou pausar.
  function pintaCel(){var v=porId(sel);if(!v)return;
    $('#vx-lado-c').innerHTML='<div class="vx-cel-wrap"><div class="vx-cel"><div class="vx-cel-tela" role="button" tabindex="0" aria-label="Tocar ou pausar '+escH(titulo(v))+'"><span class="vx-cel-ilha" aria-hidden="true"></span>'+
      '<video class="vx-player vx-cel-v" src="'+url(v)+'" playsinline loop preload="metadata"></video>'+
      '<span class="vx-cel-play" aria-hidden="true">'+PLAY+'</span><span class="vx-cel-barra" aria-hidden="true"><i></i></span></div></div></div>';
    var vv=$('.vx-cel-v',lado),tela=$('.vx-cel-tela',lado),bar=$('.vx-cel-barra i',lado);
    vv.onplay=function(){tela.classList.add('tocando')};vv.onpause=function(){tela.classList.remove('tocando')};
    vv.ontimeupdate=function(){bar.style.width=(vv.duration?vv.currentTime/vv.duration*100:0)+'%';};}
  function alterna(){var vv=$('.vx-cel-v',lado);if(!vv)return;if(vv.paused){var pr=vv.play();if(pr&&pr.catch)pr.catch(function(){});}else vv.pause();}
  function pintaLado(forca){var abre=!!(sel&&porId(sel));if(!abre)sel=null;
    if(abre){clearTimeout(tFecha);if(lado.hidden){lado.hidden=false;void lado.offsetWidth;}raiz.classList.add('com-lado');}
    else if(raiz.classList.contains('com-lado')){raiz.classList.remove('com-lado');clearTimeout(tFecha);tFecha=setTimeout(function(){if(!sel)lado.hidden=true;},420);}
    else lado.hidden=true;
    if(abre&&(forca||ladoSel!==sel||ladoModo!==modo)){if(modo==='agentes'){pe.hidden=false;pintaAgentes();}else{pe.hidden=true;pe.innerHTML='';if(modo==='video')pintaCel();else pintaDetalhe();}$('#vx-lado-c').scrollTop=0;animaConteudo();}
    $$('[data-modo]',lado).forEach(function(b){b.classList.toggle('on',b.dataset.modo===modo);b.setAttribute('aria-pressed',b.dataset.modo===modo)});
    lado.classList.toggle('modo-ag',modo==='agentes');lado.classList.toggle('modo-cel',modo==='video');raiz.classList.toggle('cel',!!sel&&modo==='video');ladoSel=sel;ladoModo=modo;}
  function pinta(forca){pintaLado(forca);pintaLista();}
  function carrega(){return loja('readonly',function(o){return o.getAll()}).then(function(l){lido=true;vids=(l||[]).filter(function(v){return v.dono===DONO&&v.arquivo});pinta(true);fazCapas();})
    .catch(function(){lido=true;vids=[];pinta(true);toast('Este navegador bloqueou o armazenamento local. Os vídeos não vão ficar salvos.');});}
  function abre(id,contasJa,m){m=contasJa?'contas':(m||'contas');if(sel===id&&modo===m&&!contasJa)return fecha();sel=id;modo=m;pinta();var s=$('#vx-det-sec');if(contasJa&&s){s.scrollIntoView({block:'nearest'});var i=$('input',s);if(i)i.focus();}}
  function fecha(){var id=sel;sel=null;pinta();var r=id&&$('[data-abre="'+id+'"]',raiz);if(r)r.focus();}
  // Ações num vídeo
  function fixa(v){v.fixado=!v.fixado;guarda(v).then(function(){pinta(true);toast(v.fixado?'Vídeo fixado no topo.':'Vídeo desafixado.');});}
  function tira(v){if(!confirm('Remover “'+titulo(v)+'” dos seus vídeos?'))return;var id=v.id;
    loja('readwrite',function(o){return o.delete(id)}).then(function(){if(urls[id]){URL.revokeObjectURL(urls[id]);delete urls[id];}if(capas[id]){URL.revokeObjectURL(capas[id]);delete capas[id];}vids=vids.filter(function(x){return x.id!==id});if(sel===id)sel=null;pinta(true);toast('Vídeo removido.');})
      .catch(function(){toast('Não deu para remover. Tente de novo.');});}
  function baixa(v){var a=document.createElement('a');a.href=url(v);a.download=v.nome;document.body.appendChild(a);a.click();a.remove();}
  function renomeia(v){var b=$('#vx-det-nome');if(!b)return;var i=document.createElement('input'),feito=false;i.className='vid-renome';i.value=titulo(v);i.setAttribute('aria-label','Novo nome do vídeo');b.replaceWith(i);i.focus();i.select();
    function fim(ok){if(feito)return;feito=true;var n=i.value.trim().slice(0,120);if(ok&&n&&n!==titulo(v)){v.titulo=n;guarda(v).then(function(){pinta(true)},function(){pinta(true)});}else pinta(true);}
    i.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();fim(true);}else if(e.key==='Escape'){e.stopPropagation();fim(false);}};i.onblur=function(){fim(true);};}
  function salvaContasDoVideo(v){var esc=contas().filter(function(c){return marcD[c.id]}).map(function(c){return {rede:c.rede,user:c.user}});v.contas=esc;
    guarda(v).then(function(){pintaLista();pintaDetalhe();
      toast(esc.length?'“'+titulo(v)+'” vai para '+lista(esc.map(function(c){return c.user}))+' assim que a conta estiver conectada.':'“'+titulo(v)+'” ficou sem conta.');})
      .catch(function(){toast('Não deu para salvar. Tente de novo.');});}
  function addConta(caixa){var s=$('select',caixa),inp=$('input',caixa),erro=caixa.nextElementSibling,u=inp.value.trim().replace(/^@+/,''),r=s.value;
    if(!/^[A-Za-z0-9._]{1,30}$/.test(u)){erro.textContent='Escreva o usuário só com letras, números, ponto e sublinhado.';inp.focus();return;}
    var l=contas(),ja=l.filter(function(c){return c.rede===r&&c.user.toLowerCase()==='@'+u.toLowerCase()})[0];
    if(ja)marcD[ja.id]=true;else{var c={id:'c'+Date.now().toString(36),rede:r,user:'@'+u};l.push(c);salvaContas(l);marcD[c.id]=true;}
    inp.value='';erro.textContent='';$('#vx-det-contas').innerHTML=contasHTML();inp.focus();}
  lado.addEventListener('change',function(e){var i=e.target;if(i.closest('#vx-det-contas'))marcD[i.value]=i.checked;else if(i.dataset.ag)marcaAg(i.dataset.ag,i.checked);});
  lado.addEventListener('keydown',function(e){var i=e.target;if((e.key===' '||e.key==='Enter')&&i.classList.contains('vx-cel-tela')){e.preventDefault();return alterna();}if(e.key==='Enter'&&i.matches('.vp-add input')){e.preventDefault();addConta(i.parentNode);}});
  lado.addEventListener('click',function(e){var t=e.target,b,v=porId(sel);if(!v)return;
    if((b=t.closest('[data-modo]'))){modo=b.dataset.modo;return pintaLado();}
    if(t.closest('.vx-cel-tela'))return alterna();
    if(t.closest('#vx-novo-ag')){if(modo!=='contas'){modo='contas';pintaLado();}var f=$('#vx-ag-form'),cb=$('#vx-cria-bt'),cl=$('.vx-cria-l',lado);if(cb)cb.hidden=true;if(f){if(f.parentNode.classList.contains('vx-cria-l'))cl.hidden=false;f.hidden=false;$('input',f).focus();}return;}
    if((b=t.closest('[data-tira-conta]'))){e.preventDefault();var id=b.dataset.tiraConta;salvaContas(contas().filter(function(c){return c.id!==id}));delete marcD[id];$('#vx-det-contas').innerHTML=contasHTML();return;}
    if(t.closest('#vx-cria-bt')){var f=$('#vx-ag-form');t.closest('#vx-cria-bt').hidden=true;f.hidden=false;$('input',f).focus();return;}
    if((b=t.closest('#vx-cria-ja,#vx-trocar'))){var l=$('.vx-cria-l',lado);l.hidden=!l.hidden;if(b.id==='vx-trocar')b.textContent=l.hidden?'Trocar':'Fechar';return;}
    if((b=t.closest('.vp-add-bt')))return addConta(b.parentNode);
    if(t.closest('#vx-det-salva'))return salvaContasDoVideo(v);
    if((b=t.closest('[data-acao]'))){var a=b.dataset.acao;if(a==='nome')renomeia(v);else if(a==='fixa')fixa(v);else if(a==='baixar')baixa(v);else if(a==='tira')tira(v);}});
  $('#vx-esc').onclick=fecha;
  // Cliques na lista
  raiz.addEventListener('click',function(e){var t=e.target,b,v;if(lado.contains(t))return;
    if((b=t.closest('[data-fixa]'))){e.stopPropagation();if((v=porId(b.dataset.fixa)))fixa(v);return;}
    if((b=t.closest('[data-contas]'))){e.stopPropagation();return abre(b.dataset.contas,true);}
    if((b=t.closest('[data-tira]'))){e.stopPropagation();if((v=porId(b.dataset.tira)))tira(v);return;}
    if((b=t.closest('[data-play]'))){e.stopPropagation();if(sel!==b.dataset.play||modo!=='video')abre(b.dataset.play,false,'video');var pl=$('.vx-player',lado);if(pl){var pr=pl.play();if(pr&&pr.catch)pr.catch(function(){});}return;}
    if((b=t.closest('[data-abre]')))return abre(b.dataset.abre);
    if((b=t.closest('[data-f]'))){filtro=b.dataset.f;return pintaLista();}
  });
  raiz.addEventListener('keydown',function(e){var i=e.target;if(e.key==='Enter'&&i.classList&&i.classList.contains('vx-linha')){e.preventDefault();abre(i.dataset.abre);}});
  function poeRede(r){rede=r;$('#vx-rede').value=r;$('#vx-rede-ic').innerHTML=IC[r]||IC.etiqueta;$('#vx-rede-l').classList.toggle('on',!!r);$('#vx-rede-l').title=r?'Só '+REDES[r]:'Filtrar por rede';}
  $('#vx-rede').onchange=function(){poeRede(this.value);pintaLista();};
  $('#vx-atualiza').onclick=function(){var b=this;b.classList.add('gira');carrega().then(function(){setTimeout(function(){b.classList.remove('gira')},500);});};
  $('#vid-busca').addEventListener('input',function(){busca=this.value.trim().toLowerCase();pintaLista();});
  document.addEventListener('keydown',function(e){
    if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K')){e.preventDefault();$('#vid-busca').focus();return;}
    if(e.key==='Escape'){var a=document.activeElement;if(a&&a.id==='vid-busca')return a.blur();if(a&&a.id==='vx-ia-nome'&&a.value){a.value='';a.nextElementSibling.disabled=true;return;}if(sel&&!(a&&a.classList&&a.classList.contains('vid-renome')))fecha();}});
  $$('.vx-enviar').forEach(function(l){l.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#vid-arquivo').click();}});});
  // Enviar: pelo botão ou arrastando para qualquer lugar da página
  // Lê a duração e tira uma imagem do vídeo (um quadro perto do começo) para a capa da linha
  function le(f){return new Promise(function(ok){var v=document.createElement('video'),u=URL.createObjectURL(f),feito=false,t=setTimeout(function(){fim(null)},8000);
    function fim(c){if(feito)return;feito=true;clearTimeout(t);var d=v.duration;v.removeAttribute('src');v.load();URL.revokeObjectURL(u);ok({duracao:isFinite(d)?d:0,capa:c});}
    v.preload='auto';v.muted=true;v.playsInline=true;
    v.onloadeddata=function(){var d=v.duration;v.currentTime=isFinite(d)&&d>0?Math.min(1,d*0.2):0.01;};
    v.onseeked=function(){try{var w=v.videoWidth,h=v.videoHeight;if(!w||!h)return fim(null);var k=Math.min(1,320/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
      c.getContext('2d').drawImage(v,0,0,c.width,c.height);c.toBlob(function(b){fim(b)},'image/jpeg',0.8);}catch(e){fim(null)}};
    v.onerror=function(){fim(null)};v.src=u;});}
  function fazCapas(){var falta=vids.filter(function(v){return !v.capa&&!v.semCapa});(function prox(){var v=falta.shift();if(!v)return;
    le(v.arquivo).then(function(r){if(r.capa)v.capa=r.capa;else v.semCapa=1;if(!v.duracao&&r.duracao)v.duracao=r.duracao;return guarda(v);}).then(function(){pintaLista();prox();},prox);})();}
  function envia(arqs){var primeira=!vids.length,fs=Array.prototype.slice.call(arqs||[]),ok=fs.filter(function(f){return String(f.type).indexOf('video')===0&&f.size<=MAX}),fora=fs.length-ok.length;
    if(!ok.length){if(fs.length)toast(fs.length>1?'Esses arquivos não são vídeos ou passam de 500 MB.':'Esse arquivo não é um vídeo ou passa de 500 MB.');return;}
    toast('Enviando '+ok.length+(ok.length>1?' vídeos…':' vídeo…'));novos={};var base=Date.now(),feitos=[];
    Promise.all(ok.map(function(f,i){return le(f).then(function(r){var v={id:'v'+(base+i).toString(36),dono:DONO,arquivo:f,nome:f.name,tamanho:f.size,duracao:r.duracao,contas:[],criado:base+i};if(r.capa)v.capa=r.capa;
      return guarda(v).then(function(){vids.push(v);novos[v.id]=1;feitos.push(v);});});}))
    .then(function(){filtro='todos';busca='';$('#vid-busca').value='';poeRede('');
      if(feitos.length===1){sel=null;abre(feitos[0].id,true);}else pinta(true);
      if(window.PerseuTour)PerseuTour.primeiroVideo(feitos[0].id,capaUrl(feitos[0]),primeira);
      toast((feitos.length>1?feitos.length+' vídeos enviados. Clique em cada um para escolher o agente e as contas.':'Vídeo enviado. Crie o agente que vai cuidar dele.')+(fora?' '+fora+(fora>1?' arquivos ficaram':' arquivo ficou')+' de fora.':''));
      setTimeout(function(){novos={};$$('.novo',raiz).forEach(function(x){x.classList.remove('novo')});},2600);})
    .catch(function(){toast('Não deu para guardar o vídeo neste navegador. Tente um arquivo menor.');carrega();});}
  $('#vx-bv-enviar').onclick=function(){$('#vid-arquivo').click();};
  $('#vid-arquivo').addEventListener('change',function(){envia(this.files);this.value='';});
  var arrastando=0;function temArq(e){return e.dataTransfer&&Array.prototype.indexOf.call(e.dataTransfer.types||[],'Files')>=0;}
  addEventListener('dragenter',function(e){if(!temArq(e))return;e.preventDefault();arrastando++;solta.hidden=false;});
  addEventListener('dragover',function(e){if(temArq(e))e.preventDefault();});
  addEventListener('dragleave',function(e){if(!temArq(e))return;arrastando=Math.max(0,arrastando-1);if(!arrastando)solta.hidden=true;});
  addEventListener('drop',function(e){if(!temArq(e))return;e.preventDefault();arrastando=0;solta.hidden=true;envia(e.dataTransfer.files);});
  pinta(true);carrega().then(function(){
    // /painel/videos?boas-vindas mostra de novo o modal do primeiro vídeo (com o vídeo mais recente).
    if(/[?&]boas-vindas/.test(location.search)&&vids.length&&window.PerseuTour){var v=vids.slice().sort(function(a,b){return b.criado-a.criado})[0];PerseuTour.forca(v.id,capaUrl(v));}
  });
})();
</script>`;

  const FORMATOS = [['posts', 'Carrossel'], ['estudio', 'Slideshow'], ['magia', 'Vídeo UGC'], '-', ['pedido', 'Legenda'], ['conversas', 'Responder comentários']];
  // Início: título, caixa de pedido e atalhos (painel-inicio.js)
  const pagInicio = !agentes && !videos && !contasPag && !chatPag ? require('./painel-inicio').paginaInicio({ icl, ags: agentesDe(dados).map((a) => ({ id: a.id, nome: a.nome, av: `<span class="pl-av" style="--cor:${a.cor};--olho:${olhoDe(a.cor)};--contorno:${contornoDe(a.cor)}">${bicho(a.forma)}</span>` })), ativo: (dados || {}).agenteAtivo, formatos: FORMATOS, email, base }) : null;
  const pagContas = contasPag ? require('./painel-contas').paginaContas({ icl, ags: agentesDe(dados).map((a) => ({ id: a.id, nome: a.nome, cor: a.cor })), plano, hosted: contasPedidas, email, base }) : null;
  // Chat com o Perseu (painel-chat.js): abre quando se envia algo na caixa do Início
  const pagChat = chatPag ? require('./painel-chat').paginaChat({ icl, email, base }) : null;


  const pagina_html = `<!DOCTYPE html>
<html lang="pt-BR"><head>${agentes ? `
<link rel="preload" href="/assets/fonts/yameno.otf" as="font" type="font/otf" crossorigin>` : ''}
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>document.documentElement.dataset.tema='claro';document.documentElement.classList.add('entra');addEventListener('pagereveal',function(e){if(e.viewTransition)document.documentElement.classList.remove('entra')})</script>
<title>${agentes ? 'Agentes' : videos ? 'Vídeos' : contasPag ? 'Contas' : chatPag ? 'Conversa' : config ? 'Configurações' : cal ? 'Calendário' : 'Início'} — ${ws} · Perseu</title><link rel="icon" href="/icon.svg">
<style>
@font-face{font-family:Inter;font-weight:400 700;font-display:swap;src:url(/assets/fonts/inter-latin.woff2) format("woff2")}
/* shortcut: Yameno Demo é só para uso pessoal; comprar a licença comercial (ahweproject.com) antes de lançar. */
@font-face{font-family:Yameno;font-display:swap;src:url(/assets/fonts/yameno.otf) format("opentype")}
:root{--fundo:#0c0c0e;--app:#141416;--app2:#18181b;--linha:#25252a;--txt:#ececef;--sub:#8c8c95;--sub2:#62626b;
  --acento:#7cc8ff;--acento-bg:rgba(124,200,255,.09);--acento-borda:rgba(124,200,255,.22);--verde:#4ade80;
  --campo:#111113;--sup:#1b1b1f;--sup2:#232327;--linha2:#2e2e34;--txt2:#c9c9cf;--txt3:#9a9aa3;--acento-txt:#061523;color-scheme:dark}
[data-tema=claro]{--fundo:#ffffff;--app:#ffffff;--app2:#f7f8fa;--linha:#e6e8ec;--txt:#14161a;--sub:#667085;--sub2:#98a2b3;
  --acento:#1d7fc8;--acento-bg:rgba(29,127,200,.08);--acento-borda:rgba(29,127,200,.28);--verde:#16a34a;
  --campo:#f4f5f7;--sup:#f2f4f7;--sup2:#e9ecf1;--linha2:#d5d9e0;--txt2:#344054;--txt3:#667085;--acento-txt:#ffffff;color-scheme:light}
[data-tema=claro] [data-tema=claro] .graf-aviso span{background:rgba(255,255,255,.92)}[data-tema=claro] .selo.esp{color:#b45309}
.grupo:has(+.card-int){margin-bottom:20px}
.card-int{position:relative;margin-top:auto;flex:none;padding:13px 14px 14px;background:#fff;border:1px solid #EBEBEB;border-radius:10px;box-shadow:0 1px 3px rgba(16,24,40,.05)}
.ci-tit{display:flex;align-items:center;gap:9px;margin:0;padding-right:16px;font-size:14px;font-weight:500;line-height:20px;color:#373737}
.ci-tit svg{width:16px;height:16px;flex:none;color:#7C7C7C}
.ci-txt{margin:3px 0 0 25px;font-size:13.5px;line-height:20px;color:#9F9F9F}
.card-int mark{padding:0 3px;border-radius:3px;background:#FCEBC2;color:#6E5422}
.ci-link{display:inline-flex;align-items:center;gap:5px;margin:8px 0 0 25px;font-size:13.5px;font-weight:500;line-height:20px;color:#393939}
.ci-link:hover{color:#0D0D0D;text-decoration:underline;text-underline-offset:3px}
.ci-link svg{width:13px;height:13px}
.ci-fechar{position:absolute;top:9px;right:8px;width:24px;height:24px;border-radius:6px;display:grid;place-items:center;color:#A3A3A3;opacity:0;transition:opacity .15s,background .15s,color .15s}
.card-int:hover .ci-fechar,.ci-fechar:focus-visible{opacity:1}.ci-fechar:hover{background:#F3F3F3;color:#1A1A1A}.ci-fechar .ic{width:14px;height:14px}
@media (max-height:680px){.card-int{display:none}}
.tema{display:none!important;width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:var(--txt3);transition:background .15s,color .15s}
.tema:hover{background:var(--sup);color:var(--txt)}.tema svg{width:16px;height:16px}
.tema .sol{display:none}[data-tema=claro] .tema .sol{display:block}[data-tema=claro] .tema .lua{display:none}
*{box-sizing:border-box}html,body{height:100%}
body{margin:0;background:var(--fundo);color:var(--txt);font-family:Inter,system-ui,sans-serif;font-size:14px;-webkit-font-smoothing:antialiased;
  letter-spacing:-.005em}
a{color:inherit;text-decoration:none}button,input,textarea{font:inherit;color:inherit}button{background:none;border:0;cursor:pointer;padding:0}
.ic{width:18px;height:18px;flex:none}
.app{--lado:256px;display:grid;grid-template-columns:var(--lado) minmax(0,1fr);grid-template-rows:minmax(0,1fr);height:100vh;background:#fff}
/* Barra de cima (moldura): mesma cor da lateral, atravessa a tela toda */
.principal{position:relative}
.cab{position:sticky;top:0;z-index:20;flex:none;display:flex;align-items:center;gap:6px;height:56px;padding:0 14px 0 24px;background:#fff;border-bottom:1px solid #EDEDED}
.cab-tit{min-width:0;font-size:14px;font-weight:500;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cab-mais{margin-left:auto}.cab-mais summary{color:#8A8A93}.cab-mais[open] summary{background:#F0F1F3;color:#111827}
.cab.vazio{position:absolute;top:0;left:0;height:auto;padding:12px;border:0;background:none}.cab.vazio>:not(#bt-mostrar){display:none}
#bt-mostrar{display:none;margin-left:-10px}.app.sem-lado #bt-mostrar{display:grid}.cab.vazio #bt-mostrar{margin:0}.vx-barra #bt-mostrar{margin:0 4px 0 0}
.topo-ws{position:relative;display:flex;align-items:center;gap:11px;min-width:0;flex:1;padding:0;color:#111827}
.app{position:relative}
.topo-nome{display:flex;flex-direction:column;min-width:0;gap:1px}
.topo-nome b{font-size:14px;font-weight:600;line-height:17px;color:#09090B;letter-spacing:-.005em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.topo-nome small{font-size:11.5px;line-height:14px;color:#5B5B5D;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.topo-ws>.ic{width:16px;height:16px;color:#ABABAB;margin-left:auto;flex:none}
.topo-logo{width:33px;height:33px;border-radius:8px;background:#141518;display:grid;place-items:center;overflow:hidden;flex:none}
.topo-logo img{width:100%;height:100%;object-fit:cover}.topo-logo .pm{width:19px;height:19px;object-fit:contain;filter:brightness(0) invert(1)}
.topo-bt{position:relative;width:34px;height:34px;border-radius:9px;display:grid;place-items:center;color:#6B7280;transition:background .15s,color .15s}
.topo-bt:hover{background:#F0F1F3;color:#111827}.topo-bt .ic{width:18px;height:18px}
.lado-topo .topo-bt{color:#959595;flex:none}
.topo-conta{position:relative}.topo-conta summary{list-style:none;cursor:pointer}.topo-conta summary::-webkit-details-marker{display:none}
/* Menu do projeto: o nome do projeto na lateral abre as opções */
.ws-menu{flex:1;min-width:0;display:flex}
.ws-menu>summary.topo-ws{margin:-5px -6px;padding:5px 6px;border-radius:9px;transition:background .15s}
.ws-menu>summary.topo-ws:hover,.ws-menu[open]>summary.topo-ws{background:#EFEFEF}
.ws-menu>summary.topo-ws:focus-visible{outline:2px solid #0A7AFF;outline-offset:1px}
.ws-menu[open]>summary>.ic{color:#555}
.topo-menu.ws-pop{left:-6px;right:auto;top:calc(100% + 10px);width:236px;min-width:0}
.ws-pop hr{height:1px;margin:5px 4px;border:0;background:#F0F0F0}
.ws-pop a.ws-atual{height:auto;padding:7px 10px;gap:10px}
.ws-atual .topo-logo{width:28px;height:28px;border-radius:7px}.ws-atual .topo-logo .pm{width:16px;height:16px}
.ws-atual .topo-nome{flex:1}
.ws-ok{display:grid;color:#0A7AFF}.topo-menu .ws-ok .ic{width:16px;height:16px;color:#0A7AFF}
.topo-menu{position:absolute;right:0;top:calc(100% + 8px);z-index:60;min-width:230px;padding:6px;background:#fff;border:1px solid #E8E9EC;border-radius:12px;box-shadow:0 10px 30px rgba(16,24,40,.12)}
.topo-menu p{margin:0 0 4px;padding:8px 10px 10px;border-bottom:1px solid #F0F0F0;font-size:12.5px;color:#6B7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.topo-menu a{display:flex;align-items:center;gap:10px;height:36px;padding:0 10px;border-radius:8px;font-size:14px;color:#3F3F46}
.topo-menu a:hover{background:#F1F2F4}.topo-menu .ic{width:18px;height:18px;color:#5F6164}
.app{overflow:clip}.lado{position:relative;z-index:0;width:var(--lado)}.principal{z-index:1}
.app.sem-lado{grid-template-columns:0 minmax(0,1fr)}.app.sem-lado .lado{opacity:0;transform:translateX(-16px);visibility:hidden;pointer-events:none}
.app.anima-lado{transition:grid-template-columns .38s cubic-bezier(.22,1,.36,1)}
.app.anima-lado .lado{transition:opacity .26s ease,transform .38s cubic-bezier(.22,1,.36,1),visibility .38s}
.casca{display:contents}
.principal{background:var(--app)}
.lado{grid-column:1;grid-row:1/-1;background:#F9F9F9;border-right:1px solid #EDEDED;padding:0 14px 14px;display:flex;flex-direction:column;min-height:0;overflow:auto}
.lado-topo{position:sticky;top:0;z-index:2;flex:none;display:flex;align-items:center;gap:6px;height:56px;margin:0 -14px 16px;padding:0 10px 0 20px;background:#F9F9F9;border-bottom:1px solid #EDEDED}
.principal{grid-column:2;grid-row:1;margin:0;border:0;border-radius:0;background:#fff;display:flex;flex-direction:column;min-width:0;min-height:0;overflow:auto}

/* Lateral compacta, medida na referência: itens de 32px (passo de 33px), Inter 13.5px, Hugeicons 16px */
.ws-topo{display:flex;align-items:center;gap:10px;margin-bottom:32px;color:#111827}
.ws-logo{width:34px;height:34px;border-radius:9px;background:#141518;display:grid;place-items:center;overflow:hidden;flex:none}
.ws-logo img{width:100%;height:100%;object-fit:cover}.ws-logo .pm{width:20px;height:20px;object-fit:contain;filter:brightness(0) invert(1)}
.ws-txt{flex:1;min-width:0;line-height:1.3}.ws-txt b{display:block;font-size:14px;font-weight:600;color:#111827;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ws-txt small{display:block;color:#6B7280;font-size:11.5px}
.ws-topo>.ic{width:16px;height:16px;color:#9CA3AF}
.grupo{display:flex;flex-direction:column;gap:1px}
/* centro do rótulo → centro do 1º item ≈ 31px; passo entre itens = 37px (36 + 1 de gap) */
.rot{display:flex;align-items:center;justify-content:space-between;margin:22px 0 3px;padding:0 10px;color:#858585;font-size:13.5px;font-weight:400;line-height:18px}
.lado-topo+.grupo .rot{margin-top:0}
.rot-ac{display:grid;place-items:center;color:#959595}.rot-ac .ic{width:17px;height:17px}.rot-mais .ic{width:14px;height:14px}
.nav{position:relative;display:flex;align-items:center;gap:10px;height:36px;padding:0 10px;border-radius:8px;color:#0D0D0D;font-size:14px;font-weight:400;transition:background .15s}
.nav:hover{background:#F3F3F3}
.nav .ic{width:18px;height:18px;color:#8A8A8A}
.nav.ativo{background:#F0F0F0;color:#0D0D0D}.nav.ativo .ic{color:#1A1A1A}
.nav-barra{position:absolute;left:-4px;top:50%;width:3px;height:17px;margin-top:-8.5px;border-radius:2px;background:#0A7AFF;view-transition-name:nav-barra}
.nav .num{margin-left:auto;font-size:13.5px;color:#5D5D5D;font-variant-numeric:tabular-nums}
.nav .breve{margin-left:auto;font-size:10.5px;color:var(--sub2);letter-spacing:.04em}
.alca{width:6px;height:9px;flex:none;margin:0 3px 0 4px;background:radial-gradient(circle,#C4C4C4 .95px,transparent 1.2px) -1px -.75px/4px 3.5px}
.nav.ativo .alca{background-image:radial-gradient(circle,#ADADAD .95px,transparent 1.2px)}
.ic-cor{display:grid;place-items:center;flex:none;width:22px;height:22px;border-radius:50%;background:#F0F0F3;background:color-mix(in srgb,currentColor 14%,#fff)}
.ic-cor .marca{width:14px;height:14px;display:block}
.proj{color:#0D0D0D;font-size:14.5px}
.pessoa{display:flex;align-items:center;gap:10px;height:36px;padding:0 10px;color:#0D0D0D;font-size:14px;min-width:0}
.pessoa .av{width:22px;height:22px;font-size:11px}
.pessoa>span:last-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.av{width:20px;height:20px;border-radius:50%;background:#5b55d6;color:#fff;display:grid;place-items:center;font-weight:500;font-size:10px;overflow:hidden;flex:none}
.av img{width:100%;height:100%;object-fit:cover}
.nav-fraco{color:#9CA3AF}.nav-fraco .ic{width:16px;height:16px;color:#9CA3AF;margin:0 1px}
.trilha .ws{max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* Início no estilo central de ajuda: hero com campo + mosaico de cards + lista final (tema claro) */
.principal:has(.inicio){background:#fff}
.principal{scrollbar-width:none}.principal::-webkit-scrollbar,.lado::-webkit-scrollbar{display:none}.lado{scrollbar-width:none}
.inicio{padding:28px 32px 48px;display:flex;flex-direction:column;min-width:0}
.inicio[hidden],.bv[hidden]{display:none}
.vid{display:grid;grid-template-columns:minmax(0,1fr) 0px;align-items:start;min-height:100vh;overflow-x:clip;transition:grid-template-columns .42s cubic-bezier(.22,.8,.24,1)}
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
.vx-lado-pe.anima{animation-delay:.2s}
@keyframes vx-cel-entra{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}
.vx-lado-c.anima .vx-cel{animation:vx-cel-entra .55s cubic-bezier(.22,.8,.24,1) both}
.vx-cel-wrap{display:flex;align-items:center;justify-content:center;min-height:100%;padding:0 0 12px}
.vx-cel{position:relative;height:min(860px,calc(100vh - 92px));aspect-ratio:9/19.5;padding:9px;border-radius:46px;background:#0B0B0D;box-shadow:inset 0 0 0 1.5px #2C2C31,0 0 0 1px #D4D4D8,0 30px 60px -12px rgba(16,24,40,.28),0 12px 24px -8px rgba(16,24,40,.14)}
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
@media (max-width:1000px){.vid.cel .vx-lado{width:min(460px,calc(100vw - 16px))}}@media (max-width:640px){.vx-cel{height:min(640px,calc(100vh - 90px))}.vid.cel .vx-lado{width:100vw}}
@media (prefers-reduced-motion:reduce){.vid,.vx-lado{transition:none}.vx-lado-c.anima *,.vx-lado-pe.anima{animation:none!important}}@container vx (max-width:760px){.vx-avs{display:none}.vx-busca kbd{display:none}}@container vx (max-width:640px){.vx-enviar span{display:none}.vx-enviar{width:32px;padding:0;justify-content:center}}
.vid .ic{width:16px;height:16px}
.vid [hidden]{display:none!important}
.vid .sr,.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.vx{min-width:0;padding:0 24px 56px;container-type:inline-size;container-name:vx}
.vx-barra{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:6px;height:52px;min-width:0;background:#fff}
.vx-barra>*{flex-shrink:0}
.vx-avs{display:flex;margin-right:2px}.vx-avs .pl-av{width:28px;height:28px}.vx-avs .pl-av .bicho{width:20px;height:20px}.vx-avs .pl-av-eu{font-size:11.5px}
.vx-sel-l{position:relative;display:inline-flex;align-items:center;gap:1px;height:28px;padding:0 5px 0 7px;margin-right:6px;border-radius:7px;background:#F1F1F3;color:#52525B;cursor:pointer;transition:background .15s,color .15s}
.vx-sel-l:hover{background:#E9E9EC;color:#111827}.vx-sel-l:focus-within{box-shadow:0 0 0 2px #93C5FD}
.vx-sel-l.on{background:#EEF4FF;color:#1D4ED8}
.vx-sel-ic,.vx-sel-seta{display:grid;place-items:center}.vid .vx-sel-ic .ic{width:15px;height:15px}.vid .vx-sel-seta .ic{width:12px;height:12px;stroke-width:2}
.vx-sel{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;font-size:13px}
.vx-sel:hover{border-color:#D4D4D8}.vx-sel:focus-visible{border-color:#93C5FD;box-shadow:0 0 0 3px rgba(37,99,235,.1)}
.vx-ics{display:flex;gap:2px}
.vx-ics button{width:28px;height:28px;border-radius:7px;display:grid;place-items:center;color:#71717A;transition:background .15s,color .15s}
.vx-ics button:hover{color:#111827;background:#EBEBED}
.vx-ics button[aria-pressed=true]{background:#2563EB;color:#fff}
.vid .vx-ics .ic{width:15px;height:15px}
.vx-busca{display:flex;align-items:center;gap:7px;flex:0 1 240px;min-width:110px;height:30px;margin-left:auto;margin-right:4px;padding:0 5px 0 9px;border:1px solid transparent;border-radius:8px;background:#F4F4F5;color:#8A8A93;transition:background .15s,border-color .15s,box-shadow .15s}
.vx-busca:focus-within{background:#fff;border-color:#93C5FD;box-shadow:0 0 0 3px rgba(37,99,235,.1)}
.vx-busca input{flex:1;min-width:0;border:0;outline:0;background:none;font:inherit;font-size:13.5px;color:#111827}
.vx-busca input::placeholder{color:#8A8A93}.vx-busca input::-webkit-search-cancel-button{display:none}
.vx-busca kbd{height:19px;padding:0 5px;border-radius:5px;background:#fff;border:1px solid #E4E4E7;font:500 11px/18px inherit;color:#71717A}
.vx-ib,.vx-ib2{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;flex:none;color:#52525B;cursor:pointer;transition:background .15s,color .15s}
.vx-ib{background:#F4F4F5}.vx-ib:hover{background:#EBEBED;color:#111827}.vx-ib[aria-pressed=true]{color:#111827}
.vx-ib2:hover{background:#EDEDEF;color:#111827}.vx-ib2.on{color:#2563EB}
.vx-ib-g{display:flex;gap:6px}
.vx-barra .vx-ib{width:30px;height:30px;padding:0;border-radius:8px;background:#F1F1F3;color:#52525B}
.vx-barra .vx-ib:hover{background:#E9E9EC;color:#111827}.vx-barra .vx-ib:focus-visible{outline:2px solid #93C5FD;outline-offset:1px}
.vid .vx-barra .vx-ib .ic{width:16px;height:16px}
.vx-ib.gira .ic{animation:vx-gira .5s ease-in-out}@keyframes vx-gira{to{transform:rotate(360deg)}}
@media (max-width:640px){.vx-grupo h2{top:0}.vx-ib-g{margin-left:auto}.vx-busca{flex:1 1 100%;margin-right:0}}
.vx-grupo{margin-top:14px}
.vx-grupo h2{position:sticky;top:52px;z-index:2;display:flex;align-items:baseline;gap:7px;margin:0;padding:8px 12px 6px;background:#fff;font-size:13px;font-weight:600;line-height:20px;letter-spacing:-.005em;color:#18181B}
.vx-grupo h2 span{font-size:12px;font-weight:500;color:#A1A1AA;font-variant-numeric:tabular-nums}
.vx-linha{position:relative;display:grid;grid-template-columns:8px 150px 56px minmax(140px,1fr) 40px minmax(0,1.1fr) 44px 106px 60px 94px;align-items:center;gap:14px;height:52px;padding:0 12px;border-radius:10px;font-size:14px;color:#6B7280;cursor:pointer;outline:none;transition:background .12s}
.vx-linha:hover{background:#F6F6F7}.vx-linha:focus-visible{box-shadow:inset 0 0 0 2px #93C5FD}.vx-linha.sel{background:#EEF4FF}
.vx-ponto{width:7px;height:7px;border-radius:50%;background:#E4E4E7}.pede .vx-ponto{background:#2563EB}
.vx-quem{display:flex;align-items:center;gap:7px;min-width:0;color:#6B7280}
.vx-quem b{min-width:0;font-weight:400;color:#3F3F46;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vx-quem{gap:9px}.vx-quem.vazio b{color:#A1A1AA}
.vx-donos{display:flex;align-items:center;justify-content:center;min-width:0}
.vx-donos .pl-av{flex:none;width:30px;height:30px;margin:0 0 0 -10px;border-radius:0;background:none;box-shadow:none;overflow:visible}.vx-donos .pl-av:first-child{margin-left:0}
.vx-donos .pl-av .bicho{width:30px;height:30px;filter:drop-shadow(0 1px 1.5px rgba(16,24,40,.18))}
.vx-donos small{margin-left:2px;font-size:11.5px;color:#A1A1AA}
.vx-dono-vazio{width:22px;height:22px;border-radius:50%;border:1.5px dashed #D4D4D8;box-sizing:border-box}
.vx-quem small{flex:none;font-size:11.5px;color:#A1A1AA}
.vx-quem .pl-av{flex:none;width:20px;height:20px;margin:0;box-shadow:none}.vx-quem .pl-av .bicho{width:14px;height:14px}.vx-quem .pl-av-eu{font-size:9.5px}
.vx-conta-av{position:relative;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;flex:none}
.vx-conta-av img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.vx-conta-av em{font-style:normal;font-size:11px;font-weight:600;color:#fff}
.vx-conta-av.r-tiktok{background:#111113}.vx-conta-av.r-instagram{background:linear-gradient(45deg,#F9A825,#E1306C 55%,#7B3FE4)}
.vx-conta-rede{position:absolute;right:-3px;bottom:-3px;display:grid;place-items:center;width:13px;height:13px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px #E4E4E7}
.vx-conta-rede svg{width:8px;height:8px}.r-tiktok .vx-conta-rede{color:#111113}.r-instagram .vx-conta-rede{color:#DB2777}
.vx-conta-av.vazio{box-sizing:border-box;padding:0;background:none;border:1.5px dashed #D4D4D8;color:#A1A1AA;cursor:pointer;transition:border-color .15s,color .15s}
.vx-conta-av.vazio svg{width:12px;height:12px}.vx-conta-av.vazio:hover{border-color:#2563EB;color:#2563EB}
.vx-st{justify-self:start;display:inline-flex;align-items:center;gap:6px;height:22px;padding:0 8px;border-radius:6px;font-size:12px;font-weight:500;white-space:nowrap}
.vx-st i{width:6px;height:6px;border-radius:50%;background:currentColor}
.st-falta{background:#FDECEC;color:#B42318}.st-agente{background:#FEF3C7;color:#92400E}.st-fila{background:#EEF4FF;color:#1D4ED8}.st-ok{background:#E7F8EE;color:#15803D}
.pede .vx-quem{color:#111827}.pede .vx-quem b{font-weight:500}.pede .vx-quem.vazio b{font-weight:400}
.vx-capa{position:relative;justify-self:start;width:auto;min-width:24px;max-width:56px;height:36px;border-radius:7px;overflow:hidden;display:block;padding:0;background:linear-gradient(135deg,#2A2A31,#18181B);box-shadow:inset 0 0 0 1px rgba(0,0,0,.06);cursor:pointer}
.vx-capa img{display:block;width:auto;height:36px;min-width:24px;max-width:56px;object-fit:cover;transition:transform .25s}.vx-capa.sem{width:28px}
.vx-capa i{position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.18);color:#fff;transition:background .15s}
.vx-capa svg{width:10px;height:10px;padding:3px 2px 3px 4px;border-radius:50%;background:rgba(17,17,20,.55);box-sizing:content-box;transition:transform .15s,background .15s}
.vx-capa:hover i{background:rgba(0,0,0,.28)}.vx-capa:hover svg{transform:scale(1.15);background:#2563EB}
.vx-capa:focus-visible{outline:2px solid #2563EB;outline-offset:2px}.vx-av .pl-av{width:24px;height:24px;box-shadow:none}.vx-av .pl-av .bicho{width:17px;height:17px}.vx-av .pl-av-eu{font-size:10.5px}
.vx-tit{min-width:0}.vx-tit b{display:block;font-weight:400;color:#3F3F46;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pede .vx-tit b{color:#111827;font-weight:600}
.vx-n{font-size:13px;color:#A1A1AA;text-align:right;font-variant-numeric:tabular-nums}
.vx-prev{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#8A8A93}
.vx-tags{display:flex;justify-content:flex-end;gap:6px;min-width:0;overflow:hidden}
.vx-tag{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border-radius:6px;font-size:12.5px;font-weight:500;white-space:nowrap}.vx-tag{min-width:0}.vx-tag em{font-style:normal;overflow:hidden;text-overflow:ellipsis}.vx-tag svg{flex:none}
.vid .vx-tag .ic{width:12px;height:12px}
.t-tiktok{background:#F1F1F3;color:#27272A}.t-instagram{background:#FCE7F3;color:#9D174D}.t-pede{background:#FEF3C7;color:#92400E}.t-mais{background:#F1F1F3;color:#52525B}
.vx-hora{justify-self:end;text-align:right;font-size:13.5px;color:#8A8A93;font-variant-numeric:tabular-nums;white-space:nowrap}
.vx-acoes{display:flex;justify-self:end;gap:2px}
.vx-acoes button{width:30px;height:30px;border-radius:7px;display:grid;place-items:center;color:#A1A1AA;transition:background .15s,color .15s}
.vx-linha:hover .vx-acoes button,.vx-linha.sel .vx-acoes button{color:#71717A}
.vx-acoes button:hover{background:#E7E7EA;color:#111827}.vx-acoes .vx-perigo:hover,.vx-det-pe .vx-perigo:hover{background:#FEF2F2;color:#DC2626}
.vx-linha.novo{animation:vx-novo 2.4s ease-out}
@keyframes vx-novo{0%,45%{background:#EEF4FF}100%{background:transparent}}
.vx-nada{margin:40px 0 0;text-align:center;font-size:14px;color:#6B7280}
.vx-bv[hidden]{display:none}
/* Sem vídeos: a tela vazia ocupa a página toda e da barra só fica o botão da lateral */
.vid.vazia .vx{position:relative;display:flex;flex-direction:column;min-height:100vh}
.vid.vazia .vx-barra{position:absolute;top:0;left:12px;background:none}.vid.vazia .vx-barra>:not(#bt-mostrar){display:none}
.vx-bv{flex:1}.vx-bv-nota{cursor:default}.vx-bv-nota:hover{color:#8A8A93;text-decoration:none}
.bv-sobe{animation:bv-sobe 2.8s cubic-bezier(.45,0,.25,1) infinite}
@keyframes bv-sobe{0%,55%,100%{transform:none}25%{transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.bv-sobe{animation:none}}
.vx-lado{position:sticky;top:8px;height:calc(100vh - 16px);margin:8px 8px 8px 4px;display:flex;flex-direction:column;min-width:0;overflow:hidden;border-radius:14px;background:#F4F4F5}
.vx-lado-topo{display:flex;align-items:center;gap:8px;height:60px;padding:0 12px 0 14px;flex:none}
.vx-esc{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px 0 8px;border-radius:7px;background:#E7E7EA;font-size:12.5px;color:#52525B;transition:background .15s,color .15s}
.vx-esc:hover{background:#DDDDE1;color:#111827}.vid .vx-esc .ic{width:13px;height:13px}
.vx-lado-ac{display:flex;gap:2px;margin-left:auto}
.vx-lado-c{flex:1;min-height:0;overflow:auto;padding:0 14px 16px}
.vx-lado-ac{display:flex;align-items:center;gap:2px;margin-left:auto}
.vx-lado-ac .vx-ib2{width:30px;height:30px;border-radius:8px;color:#71717A}
.vx-lado-ac .vx-ib2:hover{background:#E7E7EA;color:#111827}.vx-lado-ac .vx-ib2.on{background:#E7E7EA;color:#111827}
.vx-lado-ac svg{width:17px;height:17px}
.vx-ia{display:flex;flex-direction:column;gap:6px;padding-top:4px}
.vx-resp{align-self:flex-start;max-width:92%;margin:0;padding:6px 10px;border-radius:9px;background:#fff;font-size:12.5px;line-height:17px;color:#111827}
.vx-ia-l{display:flex;flex-direction:column;margin:6px -8px 0}
.vx-ia-it{display:grid;grid-template-columns:17px 30px minmax(0,1fr);align-items:center;gap:10px;padding:8px;border-radius:9px;cursor:pointer;transition:background .12s}
.vx-ia-it:hover{background:#EBEBEE}
.vx-ia-it .pl-av{width:30px;height:30px;margin:0;box-shadow:none}.vx-ia-it .pl-av .bicho{width:21px;height:21px}
.vx-ia-t{display:flex;flex-direction:column;gap:1px;min-width:0}
.vx-ia-l1,.vx-ia-l2{display:flex;align-items:center;gap:8px;min-width:0}
.vx-ia-l1 b{flex:1;min-width:0;font-size:13px;font-weight:600;line-height:18px;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vx-ia-l1 em{flex:none;font-style:normal;font-size:11.5px;font-weight:500;line-height:18px;color:#2563EB}
.vx-ia-l2 small{flex:1;min-width:0;font-size:12px;line-height:17px;color:#8A8A93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vx-ia-ics{flex:none;display:flex;gap:4px}.vx-ia-ics span{display:grid}.vx-ia-ics svg{width:13px;height:13px}
.vx-ia-ics .r-tiktok{color:#27272A}.vx-ia-ics .r-instagram{color:#DB2777}
.vx-lado-pe{flex:none;padding:10px 14px 14px}
.vx-ia-sel{display:flex;align-items:center;gap:8px;height:30px;padding:0 10px;border:1px solid #E4E4E7;border-bottom:0;border-radius:10px 10px 0 0;background:#EBEBEE;font-size:12px;color:#71717A}
.vx-ia-sel.on{color:#111827}
.vx-ia-box{position:relative;width:14px;height:14px;border-radius:4px;border:1.5px solid #D4D4D8;background:#fff}
.vx-ia-sel.on .vx-ia-box{border-color:#2563EB;background:#2563EB}.vx-ia-sel.on .vx-ia-box::after{content:"";position:absolute;left:2px;right:2px;top:50%;height:1.5px;margin-top:-.75px;border-radius:1px;background:#fff}
.vx-ia-form{display:flex;align-items:center;gap:6px;padding:4px 4px 4px 10px;border:1px solid #E4E4E7;border-radius:0 0 10px 10px;background:#fff;transition:border-color .15s,box-shadow .15s}
.vx-ia-form:focus-within{border-color:#93C5FD;box-shadow:0 0 0 3px rgba(37,99,235,.1)}
.vx-ia-form input{flex:1;min-width:0;height:26px;border:0;outline:0;background:none;font:inherit;font-size:13px;color:#111827}
.vx-ia-form input::placeholder{color:#9CA3AF}
.vx-ia-form button{width:26px;height:26px;flex:none;border-radius:7px;display:grid;place-items:center;background:#2563EB;color:#fff;transition:background .15s}
.vx-ia-form button:disabled{background:#F1F1F3;color:#A1A1AA;cursor:default}.vx-ia-form button svg{width:15px;height:15px}
.vx-ia-erro{margin:6px 2px 0;font-size:12px;line-height:16px;color:#DC2626}.vx-ia-erro:empty{display:none}
.vx-quem small{font-size:11.5px;color:#A1A1AA}
.vx-ags{display:flex;flex-direction:column;gap:10px;margin-bottom:18px;padding:12px;border:1px solid #EDEDEF;border-radius:12px;background:#fff}
.vx-ag{display:flex;align-items:center;gap:10px;font-size:13px;line-height:18px;color:#52525B}
.vx-ag>span{flex:1;min-width:0}.vx-ag b{font-weight:600;color:#111827}
.vx-ag .pl-av{width:26px;height:26px;flex:none;box-shadow:none}.vx-ag .pl-av .bicho{width:18px;height:18px}
.vx-ag i{width:7px;height:7px;border-radius:50%;flex:none;background:#D4D4D8}
.vx-ag.espera i{background:#F59E0B;box-shadow:0 0 0 3px #FEF3C7}
.vx-ag.trabalha i{background:#22C55E;animation:vx-pulso 1.8s ease-in-out infinite}
@keyframes vx-pulso{0%,100%{box-shadow:0 0 0 0 rgba(34,197,94,.45)}60%{box-shadow:0 0 0 6px rgba(34,197,94,0)}}
@media (prefers-reduced-motion:reduce){.vx-ag.trabalha i{animation:none}}
.vx-itens{display:flex;flex-direction:column;gap:2px;width:100%}
.vx-item{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:10px;transition:background .12s}
.vx-item:hover{background:#F1F1F3}.vx-item.on{background:#EEF4FF}
.vx-item input,.vp-conta input,.vx-ia-it input{appearance:none;-webkit-appearance:none;width:17px;height:17px;margin:0;border:1.5px solid #D4D4D8;border-radius:5px;background:#fff center/13px no-repeat;flex:none;cursor:pointer}
.vx-item input:checked,.vp-conta input:checked,.vx-ia-it input:checked{border-color:#2563EB;background-color:#2563EB;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E")}
.vx-item input:focus-visible,.vp-conta input:focus-visible,.vx-ia-it input:focus-visible{outline:2px solid #93C5FD;outline-offset:2px}
.vx-item-c{flex:1;display:flex;align-items:center;gap:10px;min-width:0;text-align:left}
.vx-th{width:32px;height:32px;border-radius:50%;overflow:hidden;flex:none;background:#18181B}
.vx-th video{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}
.vx-item-t{flex:1;display:flex;flex-direction:column;min-width:0}
.vx-item-t b{font-size:13.5px;font-weight:500;line-height:19px;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vx-item-t small{font-size:12.5px;line-height:17px;color:#8A8A93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vx-item-d{display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:none}
.vx-item-d small{font-size:12px;color:#8A8A93}
.vx-item-d .vx-ics{display:flex;gap:3px;background:none;padding:0}
.vx-item-d .vx-ics span{display:grid}.vid .vx-item-d .ic{width:13px;height:13px}
.c-tiktok{color:#18181B}.c-instagram{color:#DB2777}.c-alerta{color:#F59E0B}
.vx-massa{position:sticky;bottom:0;display:flex;align-items:center;gap:10px;margin-top:12px;padding:8px 8px 8px 14px;border-radius:12px;background:#111827;color:#fff;font-size:13px;box-shadow:0 10px 24px rgba(16,24,40,.18)}
.vx-massa>span{flex:1}
.vx-massa-x{height:30px;padding:0 10px;border-radius:8px;font-size:13px;color:#D4D4D8}.vx-massa-x:hover{background:rgba(255,255,255,.1);color:#fff}
.vx-massa .bv-bt{height:32px;padding:0 12px;font-size:13px}
.vx-todos{margin-top:10px;padding:0 8px;height:28px;border-radius:7px;font-size:13px;font-weight:500;color:#2563EB}.vx-todos:hover{background:#EEF4FF}
.vx-pede{flex:none;display:flex;align-items:center;gap:6px;margin:0 14px;padding:5px 5px 5px 12px;border:1px solid #E4E4E7;border-radius:12px;background:#fff;transition:border-color .15s,box-shadow .15s}
.vx-pede:focus-within{border-color:#93C5FD;box-shadow:0 0 0 3px rgba(37,99,235,.1)}
.vx-pede input{flex:1;min-width:0;height:30px;border:0;outline:0;background:none;font:inherit;font-size:13.5px;color:#111827}
.vx-pede input::placeholder{color:#9CA3AF}
.vx-pede button{width:30px;height:30px;border-radius:8px;display:grid;place-items:center;background:#2563EB;color:#fff;transition:background .15s,opacity .15s}
.vx-pede button:disabled{background:#E4E4E7;color:#A1A1AA;cursor:default}
.vx-sugs{flex:none;display:flex;flex-wrap:wrap;gap:6px;padding:10px 14px 14px}
.vx-sugs button{height:26px;padding:0 10px;border:1px solid #E4E4E7;border-radius:999px;background:#fff;font-size:12.5px;color:#52525B;transition:border-color .15s,color .15s}
.vx-sugs button:hover{border-color:#BFD3FE;color:#1D4ED8}
.vx-det{display:flex;flex-direction:column;gap:12px}
.vx-passo{padding:16px;border:1px solid #EDEDEF;border-radius:14px;background:#fff;transition:opacity .2s,border-color .2s,box-shadow .2s}
.vx-passo.agora{border-color:#BFD3FE;box-shadow:0 0 0 3px rgba(37,99,235,.06)}
.vx-passo.espera{opacity:.62}
.vx-passo-cab{display:flex;align-items:flex-start;gap:12px;margin-bottom:14px}
.vx-cria{display:flex;flex-direction:column;align-items:center;padding:28px 22px 22px;border:1px solid #EDEDEF;border-radius:16px;background:#fff;text-align:center}
.vx-cria-ic{width:64px;height:64px;margin-bottom:14px;object-fit:contain}
.vx-cria h3{margin:0 0 6px;font-size:17px;font-weight:600;line-height:22px;color:#111827}
.vx-cria>p{max-width:290px;margin:0 0 18px;font-size:13.5px;line-height:20px;color:#71717A}
.vx-cria-bt{width:100%;height:42px;font-size:14.5px}
.vx-cria .vx-ag-novo{width:100%}.vx-cria .vx-ia-erro{align-self:stretch;text-align:left}
.vx-cria-ja{margin-top:12px;padding:4px 6px;border-radius:6px;font-size:13px;color:#2563EB}.vx-cria-ja:hover{background:#EEF4FF}
.vx-cria-l{width:100%;margin-top:12px}.vx-cria .vx-ag-l{justify-content:center}
.vx-cria-l[hidden],.vx-ag-novo[hidden],.vx-cria-bt[hidden]{display:none}
.vx-ag-feito{display:flex;align-items:center;gap:10px;font-size:13.5px;color:#52525B}.vx-ag-feito>span:not(.pl-av){flex:1;min-width:0}.vx-ag-feito b{font-weight:600;color:#111827}
.vx-ag-feito .pl-av{width:30px;height:30px;margin:0;flex:none;box-shadow:none}.vx-ag-feito .pl-av .bicho{width:21px;height:21px}
.vx-trocar{height:28px;padding:0 10px;border-radius:7px;font-size:13px;font-weight:500;color:#2563EB}.vx-trocar:hover{background:#EEF4FF}
.vx-passo.feito .vx-cria-l{margin-top:14px}
.vx-n1{display:grid;place-items:center;width:26px;height:26px;flex:none;border-radius:50%;background:#2563EB;color:#fff;font-size:13px;font-weight:700}
.vx-n1 svg{width:14px;height:14px}.vx-passo.feito .vx-n1{background:#22C55E}.vx-passo.espera .vx-n1{background:#E4E4E7;color:#71717A}
.vx-passo h3{margin:2px 0 3px;font-size:15px;font-weight:600;line-height:20px;color:#111827}
.vx-passo-cab p{margin:0;font-size:13px;line-height:19px;color:#71717A}.vx-passo-cab p b{font-weight:600;color:#111827}
.vx-ag-l{display:flex;flex-wrap:wrap;gap:8px}
.vx-ag-op{position:relative;display:flex;align-items:center;gap:8px;height:40px;padding:0 12px 0 6px;border:1px solid #E4E4E7;border-radius:999px;background:#fff;font-size:13.5px;font-weight:500;color:#111827;cursor:pointer;transition:border-color .15s,background .15s}
.vx-ag-op:hover{border-color:#D4D4D8;background:#FAFAFA}
.vx-ag-op input{position:absolute;opacity:0;pointer-events:none}
.vx-ag-op .pl-av{width:28px;height:28px;margin:0;box-shadow:none}.vx-ag-op .pl-av .bicho{width:19px;height:19px}
.vx-ag-ok{display:none;place-items:center;width:18px;height:18px;margin-left:2px;border-radius:50%;background:#2563EB;color:#fff}.vx-ag-ok svg{width:11px;height:11px}
.vx-ag-op:has(input:checked){border-color:#2563EB;background:#F5F8FF;color:#1D4ED8}.vx-ag-op:has(input:checked) .vx-ag-ok{display:grid}
.vx-ag-op:has(input:focus-visible){outline:2px solid #93C5FD;outline-offset:2px}
.vx-ag-ou{display:flex;align-items:center;gap:10px;margin:14px 0 10px;font-size:12px;color:#A1A1AA}.vx-ag-ou::before,.vx-ag-ou::after{content:"";flex:1;height:1px;background:#F0F0F2}
.vx-ag-novo{display:flex;gap:8px}
.vx-ag-novo input{flex:1;min-width:0;height:38px;padding:0 12px;border:1px solid #E4E4E7;border-radius:10px;background:#fff;font:inherit;font-size:14px;color:#111827;outline:none;transition:border-color .15s,box-shadow .15s}
.vx-ag-novo input:focus{border-color:#93C5FD;box-shadow:0 0 0 3px rgba(37,99,235,.1)}.vx-ag-novo input::placeholder{color:#A1A1AA}
.vx-ag-novo .bv-bt{height:38px;padding:0 14px;flex:none}.vx-ag-novo .bv-bt:disabled{opacity:.45;cursor:default}
.vx-passo .vp-add select,.vx-passo .vp-add input,.vx-passo .vp-add-bt{height:38px}
.vx-salva{width:100%;height:40px;margin-top:14px}
.vx-player{display:block;width:100%;max-height:340px;aspect-ratio:9/16;border-radius:12px;background:#000;object-fit:contain}
.vx-det-cab{display:flex;flex-direction:column;gap:2px;min-width:0}
.vx-det-cab b{font-size:15px;font-weight:600;line-height:21px;color:#111827;word-break:break-word}
.vx-det-cab small{font-size:12.5px;color:#8A8A93}
.vx-det-sec{padding:12px;border:1px solid #EDEDEF;border-radius:12px;background:#fff}
.vx-det-sec h3{margin:0;font-size:14px;font-weight:600;color:#111827}
.vx-det-sec>p{margin:2px 0 10px;font-size:12.5px;line-height:17px;color:#8A8A93}
.vx-det-pe{display:flex;align-items:center;justify-content:flex-end;gap:4px}
.vx-det-pe .bv-bt{height:34px;margin-right:auto}
.vid-renome{width:100%;min-width:0;height:30px;padding:0 8px;border:1px solid #93C5FD;border-radius:7px;font:inherit;font-size:14.5px;color:#111827;outline:none;box-shadow:0 0 0 3px rgba(37,99,235,.12)}
.vid-pop{position:fixed;z-index:80;width:340px;max-width:calc(100vw - 24px);padding:14px;background:#fff;border:1px solid #E7E7EA;border-radius:14px;box-shadow:0 16px 40px rgba(16,24,40,.14)}
.vid-pop[hidden],.vid-solta[hidden]{display:none}
.vid-pop .ic{width:16px;height:16px}
.vp-cab{display:flex;flex-direction:column;gap:2px;margin-bottom:10px;min-width:0}
.vp-cab b{font-size:14.5px;font-weight:600;color:#111827}
.vp-cab small{font-size:12.5px;color:#8A8A93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vp-lista{display:flex;flex-direction:column;gap:6px;max-height:240px;overflow:auto}
.vp-conta{display:flex;align-items:center;gap:10px;padding:8px 6px 8px 10px;border:1px solid #EDEDEF;border-radius:10px;background:#fff;cursor:pointer;transition:border-color .15s,background .15s}
.vp-conta:hover{border-color:#DCDCE0}.vp-conta:has(input:checked){border-color:#2563EB;background:#F5F8FF}
.vid-logo{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;flex:none;background:#111;color:#fff}
.vid-logo .ic{width:14px!important;height:14px!important}
.vp-t{flex:1;display:flex;flex-direction:column;min-width:0}
.vp-t b{font-size:13.5px;font-weight:500;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vp-t small{font-size:12px;color:#8A8A93}
.vp-tira{width:26px;height:26px;border-radius:7px;display:grid;place-items:center;flex:none;color:#A1A1AA;transition:background .15s,color .15s}
.vp-tira:hover{background:#F1F1F3;color:#111827}.vp-tira .ic{width:13px!important;height:13px!important}
.vp-vazio{margin:0;padding:12px;border:1px dashed #E4E4E7;border-radius:10px;font-size:13px;line-height:19px;color:#6B7280}
.vp-add{display:flex;gap:6px;margin-top:10px}
.vp-add select,.vp-add input{height:34px;padding:0 8px;border:1px solid #E4E4E7;border-radius:8px;background:#fff;font:inherit;font-size:13.5px;color:#111827;outline:none;transition:border-color .15s,box-shadow .15s}
.vp-add input{flex:1;min-width:0}
.vp-add select:focus,.vp-add input:focus{border-color:#93C5FD;box-shadow:0 0 0 3px rgba(37,99,235,.1)}
.vp-add-bt{height:34px;padding:0 10px;border-radius:8px;font-size:13.5px;font-weight:500;color:#2563EB;transition:background .15s}.vp-add-bt:hover{background:#EEF4FF}
.vp-erro{margin:6px 0 0;font-size:12.5px;line-height:17px;color:#DC2626}.vp-erro:empty{display:none}
.vp-pe{display:flex;justify-content:flex-end;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid #F0F0F2}
.vp-pe .bv-bt{height:34px}
.vid-solta{position:fixed;inset:12px;z-index:90;display:grid;place-items:center;border:2px dashed #2563EB;border-radius:20px;background:rgba(239,246,255,.88);pointer-events:none}
.vid-solta div{display:flex;flex-direction:column;align-items:center;gap:10px;color:#1D4ED8}
.vid-solta .ic{width:30px;height:30px}.vid-solta b{font-size:17px;font-weight:600}
.vid-toast{position:fixed;left:50%;bottom:24px;z-index:95;max-width:min(520px,calc(100vw - 32px));margin:0;padding:11px 16px;border-radius:12px;background:#18181B;color:#fff;font-size:13.5px;line-height:19px;box-shadow:0 12px 30px rgba(0,0,0,.2);opacity:0;transform:translate(-50%,16px);pointer-events:none;transition:opacity .2s,transform .2s}
.vid-toast.on{opacity:1;transform:translate(-50%,0)}
@container vx (max-width:980px){.vx-linha{grid-template-columns:8px 130px 56px minmax(120px,1fr) minmax(0,1fr) 44px 106px 56px 94px;gap:12px}.vx-n{display:none}}@container vx (max-width:780px){.vx-linha{grid-template-columns:8px 130px 56px minmax(120px,1fr) 44px 106px 56px 94px}.vx-prev{display:none}}
@container vx (max-width:700px){.vx-linha{grid-template-columns:8px 24px 56px minmax(0,1fr) 44px 106px 56px 94px}.vx-n{display:none}.vx-quem b,.vx-quem small{display:none}.vx-avs{display:none}}
@container vx (max-width:560px){.vx-linha{grid-template-columns:8px 24px 56px minmax(0,1fr) 44px 106px}.vx-hora{display:none}.vx-acoes{position:absolute;top:50%;right:8px;display:none;padding-left:20px;transform:translateY(-50%);background:linear-gradient(90deg,rgba(246,246,247,0),#F6F6F7 18px)}.vx-linha:hover .vx-acoes,.vx-linha:focus-within .vx-acoes{display:flex}.vx-linha.sel .vx-acoes{background:linear-gradient(90deg,rgba(238,244,255,0),#EEF4FF 18px)}.vx-ics button:nth-child(n+4){display:none}.vx-sel{max-width:130px}}
@media (max-width:1000px){.vid,.vid.com-lado{grid-template-columns:minmax(0,1fr)}.vx-lado{transform:translateX(32px)}.vx-lado{position:fixed;top:8px;right:8px;bottom:8px;z-index:70;width:min(440px,calc(100vw - 16px));height:auto;margin:0;box-shadow:0 20px 50px rgba(16,24,40,.18)}}@media (max-width:640px){.vx-lado{top:0;right:0;bottom:0;width:100vw;border-radius:0}}
@media (max-width:640px){.vx{padding:0 12px 32px}.vx-barra{position:static;flex-wrap:wrap;height:auto;padding:12px 0 4px;gap:6px}.vx-busca{order:9;width:100%;margin-left:0}.vx-busca kbd{display:none}.vx-avs{display:none}.vx-enviar{margin-left:auto}.vx-enviar span{display:none}.vx-enviar{width:32px;padding:0}.vx-linha{grid-template-columns:8px 44px minmax(0,1fr) 34px auto;gap:10px;padding:0 8px}.vx-quem,.vx-n,.vx-hora{display:none}.vx-acoes{position:absolute;top:50%;right:8px;display:none;padding-left:20px;transform:translateY(-50%);background:linear-gradient(90deg,rgba(246,246,247,0),#F6F6F7 18px)}.vx-linha:hover .vx-acoes,.vx-linha:focus-within .vx-acoes{display:flex}.vx-linha.sel .vx-acoes{background:linear-gradient(90deg,rgba(238,244,255,0),#EEF4FF 18px)}}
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
.principal:has(.cal){background:#fff;overflow:hidden}.principal:has(.cal) .trilha{border-bottom-color:#EEF0F2}
.cal{flex:1;min-height:0;display:grid;grid-template-columns:264px minmax(0,1fr)}.cal button{font:inherit;cursor:pointer}
.cal .ic{width:16px;height:16px}
.cal-lado{border-right:1px solid #EEF0F2;padding:16px;overflow:auto;display:flex;flex-direction:column;gap:18px;background:#FCFCFD}
.cal-contas{display:flex;align-items:center;gap:10px;height:42px;padding:0 14px;border-radius:12px;border:1px solid #E9EAED;background:#fff;color:#111827;font-size:13.5px;font-weight:500}
.cal-contas i{width:8px;height:8px;border-radius:50%;background:#9CA3AF}.cal-contas span{flex:1;text-align:left}.cal-contas em{font-style:normal;color:#9CA3AF;font-weight:400}.cal-contas .ic{transform:rotate(90deg);color:#9CA3AF}
.cal-mini-topo{display:flex;align-items:center;gap:8px;margin-bottom:10px}.cal-mini-topo b{font-size:14px;font-weight:500;color:#111827}
.cal-ano{font-size:12.5px;color:#374151;background:#F1F2F5;border-radius:999px;padding:2px 10px}
.cal-mini-topo button{width:26px;height:26px;border:0;border-radius:8px;background:none;color:#6B7280;display:grid;place-items:center}.cal-mini-topo button:hover{background:#F1F2F5}
.cal-mini-topo button:first-of-type{margin-left:auto}.cal-mini-topo button:first-of-type .ic,.cal-nav button:first-child .ic{transform:rotate(180deg)}
.cal-mini-grade{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;justify-items:center}
.cal-ds{font-size:10.5px;color:#9CA3AF;padding:4px 0}
.cal-md{width:30px;height:30px;border:0;border-radius:50%;background:none;font-size:13px;color:#111827}.cal-md:hover{background:#F5F6F8}
.cal-md.fora{color:#C4C7CE}.cal-md.hoje{color:#DC2626;font-weight:600}.cal-md.sel{background:#F1F2F5;box-shadow:inset 0 0 0 1px #E4E6EA}
.cal-bloco{border-top:1px solid #EEF0F2;padding-top:16px}
.cal-rot{margin:0 0 10px;font-size:13px;color:#6B7280;display:flex;align-items:center;justify-content:space-between}
.cal-nada{margin:0;padding:12px 14px;border-radius:12px;background:#F5F6F8;font-size:12.5px;line-height:1.45;color:#9CA3AF}
.cal-vistos summary{list-style:none;cursor:pointer;margin:0}.cal-vistos summary::-webkit-details-marker{display:none}
.cal-vistos summary .ic{transform:rotate(90deg);transition:transform .2s}.cal-vistos[open] summary{margin-bottom:10px}.cal-vistos[open] summary .ic{transform:rotate(-90deg)}
.cal-meio{display:flex;flex-direction:column;min-width:0;min-height:0}
.cal-barra{position:relative;display:flex;justify-content:center;padding:14px 16px 2px}
.cal-vis{display:flex;gap:2px;padding:3px;border:1px solid #E9EAED;border-radius:999px;background:#fff}
.cal-vis button{border:0;background:none;padding:7px 20px;border-radius:999px;font-size:14px;color:#6B7280;transition:background .15s,color .15s}
.cal-vis button:hover{color:#111827}.cal-vis button.on{background:#F1F2F5;color:#111827;font-weight:500}
.cal-novo{position:absolute;right:16px;top:14px;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#111827;color:#fff;transition:filter .15s}.cal-novo:hover{filter:brightness(1.3)}
.cal-topo{display:flex;align-items:center;justify-content:space-between;padding:10px 20px 14px}
.cal-topo h1{margin:0;font-size:20px;font-weight:500;color:#111827;letter-spacing:-.01em}
.cal-nav{display:flex;gap:8px}.cal-nav button{height:34px;min-width:34px;border:0;border-radius:999px;background:#F5F6F8;color:#374151;display:grid;place-items:center;font-size:14px;padding:0}
.cal-nav [data-hoje]{padding:0 14px}.cal-nav button:hover{background:#ECEDF0}
.cal-corpo{flex:1;min-height:0;overflow:auto;border-top:1px solid #EEF0F2}
.cal-corpo.v-semana{display:flex;scroll-behavior:smooth}
.cal-col{flex:0 0 210px;border-right:1px solid #EEF0F2;padding:16px 12px;min-height:100%}.cal-col.unica{flex:1}
.cal-cab{display:flex;align-items:center;justify-content:space-between}.cal-cab span{font-size:13.5px;font-weight:500;color:#374151}
.cal-cab b{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#F5F6F8;font-size:16px;font-weight:500;color:#111827}
.cal-col.hoje .cal-cab b{background:#FEE2E2;color:#DC2626}
.cal-corpo.v-mes{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:32px;grid-auto-rows:minmax(84px,1fr)}
.v-mes .cal-ds{display:flex;align-items:center;padding:0 10px;font-size:12px;border-bottom:1px solid #EEF0F2}
.cal-cel{border:0;border-right:1px solid #EEF0F2;border-bottom:1px solid #EEF0F2;background:none;text-align:left;vertical-align:top;padding:8px 10px;font-size:13px;color:#374151;display:flex;align-items:flex-start}
.cal-cel:nth-child(7n){border-right:0}.cal-cel:hover{background:#FAFAFB}.cal-cel.fora{color:#C4C7CE}.cal-cel.hoje{color:#DC2626;font-weight:600}.cal-cel.sel{background:#F7F8FA}
.cal-corpo.v-ano{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:24px;padding:20px;align-content:start}
.cal-ano-mes p{margin:0 0 8px;font-size:14px;font-weight:600;color:#111827}.cal-ano-mes .cal-md.fora{visibility:hidden}
@media (max-width:900px){.cal{grid-template-columns:1fr}.cal-lado{display:none}}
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
.am{flex:1;display:grid;grid-template-columns:300px minmax(0,1fr);gap:22px;padding:22px;min-height:0}
.am-menu{display:flex;flex-direction:column;gap:1px}
.am-menu button{display:flex;align-items:center;gap:10px;width:100%;height:32px;padding:0 10px;border-radius:8px;color:#3F3F46;font-size:13.5px;text-align:left;border:0;transition:background .15s}
.am-menu button span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.am-menu button:hover{background:#F1F2F4}
.am-menu .ic{width:16px;height:16px;color:#6B7280}
.am-item>.ic:last-child{width:16px;height:16px;opacity:0;transition:opacity .15s}
.am-menu button.on{background:#E6EEFA;color:#111827}
.am-item.on>.ic:last-child{opacity:.8}
.am-falar{margin-bottom:4px}.am-menu .am-falar .am-av{width:20px;height:20px}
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
.palco.on{flex:1;flex-direction:row;align-items:stretch;min-height:0}
.palco-ag{flex:none;width:300px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:32px 20px;border-right:1px solid var(--linha)}
.palco-av .gato{width:min(190px,40vw)}
/* Agente se desenhando: risco do contorno (0–0,9 s), tinta subindo (0,55–1,2 s), olhos riscados (1,15–1,5 s) */
.surge>.tinta{animation:ag-tinta .65s cubic-bezier(.45,0,.2,1) .55s both}
.risco>*{fill:none;stroke:var(--cor,#0533d6);stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 1;stroke-dashoffset:1;animation:ag-risco .9s cubic-bezier(.5,0,.3,1) forwards,ag-afina .3s ease-in 1.2s forwards}
/* olhos e expressões ficam escondidos até o corpo estar pronto (vale também se piscar no meio) */
.surge>g[clip-path]{transform-box:fill-box;transform-origin:50% 0;animation:ag-olho .35s cubic-bezier(.3,0,.2,1) 1.15s both}
@keyframes ag-risco{to{stroke-dashoffset:0}}
@keyframes ag-tinta{from{clip-path:inset(100% -4px -4px -4px)}to{clip-path:inset(-4px)}}
@keyframes ag-afina{to{stroke-width:0}}
@keyframes ag-olho{from{transform:scaleY(0)}}.palco.so-telas .palco-ag{display:none}
.agv{flex:1;min-width:0;padding:18px 24px 28px;display:flex;flex-direction:column;gap:18px;overflow:auto}
.agv-topo{display:none;align-items:center;gap:10px}.so-telas .agv-topo{display:flex}.agv-topo .am-av{width:26px;height:26px}
.agv-topo b{font-size:16px;font-weight:600;color:#111827}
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
.am-lista{display:flex;flex-direction:column;gap:1px;padding:1px 0 4px 16px}.am-lista:empty{display:none}
.am-item[data-sub=agente]:not(.on)+.am-lista{display:none}
.am-item[data-sub=agente].on>.ic:last-child{transform:rotate(90deg)}.am-item>.ic:last-child{transition:opacity .15s,transform .2s}
.am-menu .am-ag{gap:9px;padding:0 8px}.am-ag .am-av{width:20px;height:20px}
.am-menu .am-ag.on{background:none;color:#111827}.am-menu .am-ag.on span:last-child{font-weight:600}
.am-menu .am-mais{height:28px;padding:0 8px;font-size:12.5px;color:#6B7280}
.am-ag-linha{position:relative;display:flex;align-items:center;gap:2px}.am-ag-linha .am-ag{flex:1;min-width:0}
.am-menu .am-ag-op{flex:none;width:28px;height:28px;padding:0;gap:0;justify-content:center;border-radius:7px;color:#9CA3AF}
.am-menu .am-ag-op[aria-expanded=true]{background:var(--sup);color:var(--txt)}.am-ag-op .ic{width:16px;height:16px}
.am-ag-pop{position:absolute;right:0;top:calc(100% + 4px);z-index:20;min-width:150px;padding:5px;border-radius:12px;background:var(--app2);border:1px solid var(--linha2);box-shadow:0 14px 34px -12px rgba(0,0,0,.5);display:flex;flex-direction:column;gap:2px;animation:pop-entra .14s ease-out}
@keyframes pop-entra{from{opacity:0;transform:translateY(-4px)}}
.am-menu .am-ag-pop button{height:32px;padding:0 10px;gap:10px;font-size:13.5px;border-radius:7px}.am-menu .am-ag-pop .ic{width:17px;height:17px}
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
.palco-nome{font-family:Yameno,Inter,sans-serif;font-weight:400;font-size:clamp(30px,3vw,40px);line-height:1;letter-spacing:-.02em;color:var(--txt)}
.gato .olhos{will-change:transform}
.gato .olho{transform-box:fill-box;transform-origin:center;transition:opacity .18s}.gato .olhos.pisca .olho{animation:pisca .55s ease-in-out}
@keyframes pisca{0%{transform:scaleY(1)}40%,55%{transform:scaleY(.08)}100%{transform:scaleY(1)}}
.cara{opacity:0;transition:opacity .18s;pointer-events:none}.olhos.expr .cara{opacity:1}.olhos.expr.so-cara .olho{opacity:0}
.cara path,.cara circle{fill:none;stroke:var(--olho,#fff);stroke-linecap:round;stroke-linejoin:round}.cara .cheio{fill:var(--olho,#fff);stroke:none}.cara .corte{fill:var(--cor,#0533d6);stroke:none}.cara .lente{fill:#15132a;stroke:var(--olho,#fff)}.cara .brilho{stroke:rgba(255,255,255,.7)}
@media (max-width:1100px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi:nth-child(2){border-right:0}.kpi:nth-child(-n+2){border-bottom:1px solid var(--linha)}}
@media (max-width:800px){.app,.app.sem-lado{grid-template-columns:1fr;padding:0;height:auto}.lado{display:none}.principal{grid-column:1}.cab{padding:0 8px 0 16px}#bt-mostrar,.app.sem-lado #bt-mostrar{display:none}}
/* Agentes: a página fica pronta num iframe escondido fora da tela e só desliza no clique (animação só de transform, na GPU). */
/* Agentes dentro da sidebar: a lista principal sobe e some, o menu dos agentes surge embaixo */
.lado-meio{position:relative}
/* mesma caixa visível ou escondida: sem margem colapsando (senão o menu pula 20px no início da troca) */
.lado-nav,.lado-ag{display:flow-root}.lado-nav>.grupo:first-child .rot,.lado-ag>.rot{margin-top:0}
.lado-nav,.lado-ag{will-change:transform,opacity;backface-visibility:hidden;transition:transform .42s cubic-bezier(.22,1,.36,1),opacity .3s cubic-bezier(.22,1,.36,1)}
.lado.modo-ag .lado-nav{position:absolute;inset:0 0 auto;transform:translate3d(0,-44px,0);opacity:0;pointer-events:none}
.lado:not(.modo-ag) .lado-ag{position:absolute;inset:0 0 auto;transform:translate3d(0,56px,0);opacity:0;pointer-events:none}
.principal.chega{will-change:opacity;animation:main-chega .22s ease-out both}
@keyframes main-chega{from{opacity:0}}
.lado-ag .nav-volta .ic{transform:rotate(180deg)}.lado-ag .nav-volta{margin-bottom:6px;color:#6B7280}
.app.ag .am{display:flex;padding:0}.app.ag .am-conteudo{flex:1}
@media (max-width:800px){.app.ag .lado{display:flex;overflow:visible}.app.ag .rodape-lado{display:none}}
.app.ag #bt-lado{visibility:hidden}
.voltar{width:34px;height:34px;margin-left:-6px;border-radius:50%;display:grid;place-items:center;flex:none;color:var(--txt2);border:1.5px solid var(--linha2);background:var(--sup);transition:color .15s,border-color .15s,transform .15s}
.voltar:hover{color:var(--txt);border-color:var(--txt3);transform:translateX(-2px)}.voltar svg{width:18px;height:18px}

/* Transição entre páginas: a lateral fica parada, a barrinha azul desliza, o conteúdo troca com fade suave */
@view-transition{navigation:auto}
.lado{view-transition-name:lado}.principal{view-transition-name:principal}
::view-transition-old(root),::view-transition-new(root){animation:none}
::view-transition-group(lado){animation-duration:.22s}
::view-transition-group(nav-barra){animation-duration:.38s;animation-timing-function:cubic-bezier(.22,1,.36,1)}
::view-transition-old(principal){animation:vt-sai .14s ease-in both}
::view-transition-new(principal){animation:vt-entra .36s cubic-bezier(.22,1,.36,1) .06s both}
@keyframes vt-sai{to{opacity:0;transform:translateY(-4px)}}
@keyframes vt-entra{from{opacity:0;transform:translateY(8px)}}
.entra .principal>*{animation:vt-entra .4s cubic-bezier(.22,1,.36,1) backwards}
.nav{transition:background .15s,transform .12s}.nav:active{transform:scale(.985)}.nav .ic{transition:color .15s}
.topo-menu{animation:pop-entra .16s ease-out}
${pagContas ? pagContas.css : ''}${pagInicio ? pagInicio.css : ''}${pagChat ? pagChat.css : ''}${videos ? require('./painel-tour').css : ''}
@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}.app.anima-lado,.app.anima-lado .lado{transition:none}.entra .principal>*{animation:none}.nav:active{transform:none}}
</style></head>
<body>
<div class="app${agentes ? ' cheia' : ''}${chatPag ? ' chat' : ''}${TEMA_ESCURO ? ' tema-escuro' : ''}">
  <aside class="lado">
    <div class="lado-topo">
      <details class="topo-conta ws-menu" id="ws-menu">
        <summary class="topo-ws" title="${ws}" aria-label="Opções do projeto ${ws}"><span class="topo-logo">${marca && logoValido(marca.logo) ? `<img src="${esc(marca.logo)}" alt="" onerror="this.outerHTML='${esc(SIMBOLO_PERSEU)}'">` : SIMBOLO_PERSEU}</span><span class="topo-nome"><b>${ws}</b><small>${plano.escolhido ? 'Plano ' + (NOMES_PLANO[plano.escolhido] || '') : 'Sem plano'}</small></span>${icl('abrir')}</summary>
        <div class="topo-menu ws-pop">
          <p>${esc(email)}</p>
          <a class="ws-atual" href="${base}" target="_top" aria-current="true"><span class="topo-logo">${marca && logoValido(marca.logo) ? `<img src="${esc(marca.logo)}" alt="" onerror="this.outerHTML='${esc(SIMBOLO_PERSEU)}'">` : SIMBOLO_PERSEU}</span><span class="topo-nome"><b>${ws}</b><small>${plano.escolhido ? 'Plano ' + (NOMES_PLANO[plano.escolhido] || '') : 'Sem plano'}</small></span><i class="ws-ok">${icl('check')}</i></a>
          <hr>
          <a href="${base}/contas" target="_top">${icl('contas')}<span>Contas e redes</span></a>
          <a href="/ajuda" target="_top">${icl('ajuda')}<span>Ajuda</span></a>
          <a href="/api/auth/sair" target="_top">${icl('sair')}<span>Sair</span></a>
        </div>
      </details>
      ${agentes ? '' : `<button class="topo-bt" id="bt-lado" type="button" aria-label="Esconder a barra lateral" aria-pressed="false">${icl('lateral')}</button>`}
    </div>
    <div class="grupo"><p class="rot">Geral<span class="rot-ac" aria-hidden="true">${icl('pontos')}</span></p>
      ${item('inicio', 'Início')}
      ${item('videos', 'Vídeos')}
      ${item('calendario', 'Calendário e publicação')}
      ${item('agente', 'Agentes')}
      ${item('contas', 'Contas', `<span class="num" id="nav-contas-n">${contasPedidas.length}</span>`)}
    </div>
    <div class="grupo"><p class="rot">Projetos<span class="rot-ac rot-mais" aria-hidden="true">${icl('mais')}</span></p>
      ${proj(LINKS.agente, 'Agentes rodando', '#229C4B', 'rodando')}
      ${proj(base + '#precisa', 'Tarefas', '#1F83EE', 'tarefas')}
      ${proj('#', 'Conteúdos postados', '#DF7D2B', 'postados')}
      ${proj('#', 'Agendados', '#8E5CE6', 'agendados')}
    </div>
    <div class="grupo"><p class="rot">Time</p>
      ${(time.length ? time : [email]).slice(0, 5).map((e) => `<span class="pessoa"><span class="av">${e === email ? avatar : `<span>${esc(String(e).charAt(0).toUpperCase())}</span>`}</span><span>${esc(e)}</span></span>`).join('')}
      <a class="nav nav-fraco" href="#">${icl('mais')}<span>Convidar pessoa</span></a>
    </div>
    <section class="card-int" id="card-int" aria-label="Integrações">
      <p class="ci-tit"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 1.75C6.34 1.75 1.75 6.34 1.75 12S6.34 22.25 12 22.25 22.25 17.66 22.25 12 17.66 1.75 12 1.75ZM12 10.25c.55 0 1 .45 1 1v5.25a1 1 0 1 1-2 0v-5.25c0-.55.45-1 1-1Zm0-3.75a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z"/></svg><span>${faltamRedes ? 'Conecte suas redes' : 'Novas integrações'}</span></p>
      <p class="ci-txt">${faltamRedes ? `Faltam <mark>${faltamRedes} ${faltamRedes > 1 ? 'redes' : 'rede'}</mark> para os agentes postarem` : 'Conecte <mark>novas ferramentas</mark> aos seus agentes'}</p>
      <a class="ci-link" href="${LINKS.contas || '#'}" target="_top">${faltamRedes ? 'Conectar redes' : 'Ver integrações'}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8.5 7H17v8.5"/></svg></a>
      <button class="ci-fechar" type="button" id="ci-fechar" aria-label="Fechar">${icl('fechar')}</button>
    </section>
    <div class="rodape-lado"><p class="rot">Sistema</p>
      <a class="nav${config ? ' ativo' : ''}" href="${LINKS.config}"${config ? ' aria-current="page"' : ''}>${icl('config')}<span>Configurações</span></a>
      <a class="nav" href="/ajuda">${icl('ajuda')}<span>Ajuda</span></a>
      <a class="nav" href="/api/auth/sair">${icl('sair')}<span>Sair</span></a>
    </div>
  </aside>

  <main class="principal">
    ${agentes || videos || contasPag || chatPag || config || cal ? '' : `<header class="cab vazio" id="cab">
      <button class="topo-bt" id="bt-mostrar" type="button" aria-label="Mostrar a barra lateral">${icl('lateral')}</button>
      <b class="cab-tit">${videos ? 'Vídeos' : 'Início'}</b>
      <details class="topo-conta cab-mais" id="topo-conta">
        <summary class="topo-bt" aria-label="Mais opções">${icl('pontos')}</summary>
        <div class="topo-menu"><p>${esc(email)}</p><a href="/ajuda" target="_top">${icl('ajuda')}<span>Ajuda</span></a><a href="/api/auth/sair" target="_top">${icl('sair')}<span>Sair</span></a></div>
      </details>
    </header>`}
    ${agentes ? paginaAgentes({ ws, redesConectadas, marca, dados, previa: base !== '/painel', inicio: base }) : videos ? paginaVideos() : contasPag ? pagContas.html : chatPag ? pagChat.html : cal ? paginaCalendario({ ws, base, contas: redesConectadas }) : config ? paginaConfig({ nome, foto, email, ws, marca, plano: NOMES_PLANO[plano.escolhido] }) : `${novo ? `
    ${pagInicio.html}` : `${pagInicio.html}`}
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
<script data-pagina>
(function(){
  var $=function(s){return document.querySelector(s)}, $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
  function abre(id){$$('.abas button').forEach(function(b){b.classList.toggle('on',b.dataset.aba===id)});
    $$('.painel-aba').forEach(function(p){p.classList.toggle('on',p.id==='aba-'+id)});}
  $$('.abas button').forEach(function(b){b.onclick=function(){abre(b.dataset.aba)}});
  $$('[data-ir]').forEach(function(a){a.onclick=function(e){e.preventDefault();abre(a.dataset.ir)}});
  $$('#views .seg button').forEach(function(b){b.onclick=function(){$$('#views .seg button').forEach(function(x){x.classList.toggle('on',x===b)});$('#views').classList.toggle('trinta',b.dataset.p==='30')}});
  // Pedidos à Lia — shortcut: guardados no navegador até existir o backend do agente; depois salvar no Supabase.
  var app=$('.app'),btL=$('#bt-lado');
  function lado(esconde){app.classList.toggle('sem-lado',esconde);if(btL){btL.setAttribute('aria-pressed',esconde?'true':'false');btL.setAttribute('aria-label',esconde?'Mostrar a barra lateral':'Esconder a barra lateral');}}
  try{lado(localStorage.getItem('perseu:lado')==='fechada')}catch(e){}
  requestAnimationFrame(function(){requestAnimationFrame(function(){app.classList.add('anima-lado')})});
  if(btL)btL.onclick=function(){var f=!app.classList.contains('sem-lado');lado(f);try{localStorage.setItem('perseu:lado',f?'fechada':'aberta')}catch(e){}};
  if($('#bt-mostrar'))$('#bt-mostrar').onclick=function(){lado(false);try{localStorage.setItem('perseu:lado','aberta')}catch(e){}if(btL)btL.focus()};
  // Contas na lateral: as pedidas à equipe (servidor) + as adicionadas neste navegador (Contas e Vídeos).
  var nC=$('#nav-contas-n');
  if(nC&&!$('#ct'))try{var vistas={};${JSON.stringify(contasPedidas.map((c) => String(c && c.rede) + ':' + String(c && c.handle || '').replace(/^@+/, '').toLowerCase())).replace(/</g, '\\u003c')}.forEach(function(k){vistas[k]=1});
    JSON.parse(localStorage.getItem(${JSON.stringify('perseu:contas-destino:' + String(email || '')).replace(/</g, '\\u003c')})||'[]').forEach(function(c){if(c&&c.user)vistas[c.rede+':'+String(c.user).replace(/^@+/,'').toLowerCase()]=1});
    nC.textContent=Object.keys(vistas).length;}catch(e){}
  var cardI=$('#card-int');
  try{if(cardI&&localStorage.getItem('perseu:card-int')==='fechado')cardI.remove()}catch(e){}
  if($('#ci-fechar'))$('#ci-fechar').onclick=function(){cardI.remove();try{localStorage.setItem('perseu:card-int','fechado')}catch(e){}};
  // Menus que abrem num clique (o do projeto na lateral e o de mais opções): fecham ao clicar fora ou no Esc
  [$('#topo-conta'),$('#ws-menu')].forEach(function(conta){if(!conta)return;
    document.addEventListener('click',function(e){if(conta.open&&!conta.contains(e.target))conta.open=false});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&conta.open){conta.open=false;conta.querySelector('summary').focus()}});});
  var linkAg=$('.nav[href$="/agentes"]');
  if(linkAg&&!$('.app.cheia')){
    var fr=null,pronta=false,quer=false,titulo=document.title;
    function prepara(){if(fr)return;fr=document.createElement('iframe');fr.className='camada-ag';fr.title='Agentes';fr.inert=true;fr.src=linkAg.href;
      fr.addEventListener('load',function(){pronta=true;if(quer)abreAg();});document.body.appendChild(fr);}
    function abreAg(){quer=false;fr.inert=false;fr.getBoundingClientRect();fr.classList.add('aberta');try{document.title=fr.contentDocument.title;fr.contentWindow.focus();}catch(e){}}
    function fechaAg(){if(!fr)return;fr.classList.remove('aberta');fr.inert=true;document.title=titulo;linkAg.focus();}
    // Todo link para /agentes (Geral e "Agentes rodando") abre a mesma camada
    document.querySelectorAll('.lado a[href$="/agentes"]').forEach(function(a){
      a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;e.preventDefault();
        prepara();history.pushState({agentes:1},'',linkAg.href);if(pronta)abreAg();else quer=true;});
      a.addEventListener('pointerenter',prepara);
    });
    addEventListener('popstate',function(e){if(e.state&&e.state.agentes){prepara();if(pronta)abreAg();else quer=true;}else fechaAg();});
    addEventListener('message',function(e){if(e.origin!==location.origin||!fr||e.source!==fr.contentWindow||e.data!=='perseu:voltar')return;
      if(history.state&&history.state.agentes)history.back();else fechaAg();});
    setTimeout(prepara,1200);
  }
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
${videos ? require('./painel-tour').js({ ic: { tiktok: icl('tiktok'), fechar: icl('fechar'), check: icl('check'), enviar: icl('enviar'), subir: icl('subir'), alvo: icl('link') }, dono: email }) + scriptVideos : ''}${contasPag ? pagContas.js : ''}${pagInicio ? pagInicio.js : ''}${pagChat ? pagChat.js : ''}
<script src="/assets/visita.js" defer></script>
</body></html>`;
  return TEMA_ESCURO ? escurecePagina(pagina_html) : pagina_html;
}

module.exports = { render, FORMAS, CORES, agentesDe };

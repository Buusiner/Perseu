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
// Ícones da lateral: Hugeicons stroke-rounded (pacote @hugeicons/core-free-icons, licença MIT), copiados como SVG.
const L = {
  inicio: '<path d="M3 11.9896V14.5C3 17.7998 3 19.4497 4.02513 20.4749C5.05025 21.5 6.70017 21.5 10 21.5H14C17.2998 21.5 18.9497 21.5 19.9749 20.4749C21 19.4497 21 17.7998 21 14.5V11.9896C21 10.3083 21 9.46773 20.6441 8.74005C20.2882 8.01237 19.6247 7.49628 18.2976 6.46411L16.2976 4.90855C14.2331 3.30285 13.2009 2.5 12 2.5C10.7991 2.5 9.76689 3.30285 7.70242 4.90855L5.70241 6.46411C4.37533 7.49628 3.71179 8.01237 3.3559 8.74005C3 9.46773 3 10.3083 3 11.9896Z"/>',
  conversas: '<path d="M2 6L8.91302 9.91697C11.4616 11.361 12.5384 11.361 15.087 9.91697L22 6"/><path d="M2.01577 13.4756C2.08114 16.5412 2.11383 18.0739 3.24496 19.2094C4.37608 20.3448 5.95033 20.3843 9.09883 20.4634C11.0393 20.5122 12.9607 20.5122 14.9012 20.4634C18.0497 20.3843 19.6239 20.3448 20.7551 19.2094C21.8862 18.0739 21.9189 16.5412 21.9842 13.4756C22.0053 12.4899 22.0053 11.5101 21.9842 10.5244C21.9189 7.45886 21.8862 5.92609 20.7551 4.79066C19.6239 3.65523 18.0497 3.61568 14.9012 3.53657C12.9607 3.48781 11.0393 3.48781 9.09882 3.53656C5.95033 3.61566 4.37608 3.65521 3.24495 4.79065C2.11382 5.92608 2.08114 7.45885 2.01576 10.5244C1.99474 11.5101 1.99475 12.4899 2.01577 13.4756Z"/>',
  calendario: '<path d="M16 2V6M8 2V6"/><path d="M13 4H11C7.22876 4 5.34315 4 4.17157 5.17157C3 6.34315 3 8.22876 3 12V14C3 17.7712 3 19.6569 4.17157 20.8284C5.34315 22 7.22876 22 11 22H13C16.7712 22 18.6569 22 19.8284 20.8284C21 19.6569 21 17.7712 21 14V12C21 8.22876 21 6.34315 19.8284 5.17157C18.6569 4 16.7712 4 13 4Z"/><path d="M3 10H21"/><path d="M12.1258 14H12.0008M12.1258 18H12.0008M7.625 14H7.5M7.625 18H7.5M16.625 14H16.5M12.2508 14C12.2508 14.1381 12.1389 14.25 12.0008 14.25C11.8628 14.25 11.7508 14.1381 11.7508 14C11.7508 13.8619 11.8628 13.75 12.0008 13.75C12.1389 13.75 12.2508 13.8619 12.2508 14ZM12.2508 18C12.2508 18.1381 12.1389 18.25 12.0008 18.25C11.8628 18.25 11.7508 18.1381 11.7508 18C11.7508 17.8619 11.8628 17.75 12.0008 17.75C12.1389 17.75 12.2508 17.8619 12.2508 18ZM7.75 14C7.75 14.1381 7.63807 14.25 7.5 14.25C7.36193 14.25 7.25 14.1381 7.25 14C7.25 13.8619 7.36193 13.75 7.5 13.75C7.63807 13.75 7.75 13.8619 7.75 14ZM7.75 18C7.75 18.1381 7.63807 18.25 7.5 18.25C7.36193 18.25 7.25 18.1381 7.25 18C7.25 17.8619 7.36193 17.75 7.5 17.75C7.63807 17.75 7.75 17.8619 7.75 18ZM16.75 14C16.75 14.1381 16.6381 14.25 16.5 14.25C16.3619 14.25 16.25 14.1381 16.25 14C16.25 13.8619 16.3619 13.75 16.5 13.75C16.6381 13.75 16.75 13.8619 16.75 14Z"/>',
  agente: '<path d="M15 2L15.5387 4.39157C15.9957 6.42015 17.5798 8.00431 19.6084 8.46127L22 9L19.6084 9.53873C17.5798 9.99569 15.9957 11.5798 15.5387 13.6084L15 16L14.4613 13.6084C14.0043 11.5798 12.4202 9.99569 10.3916 9.53873L8 9L10.3916 8.46127C12.4201 8.00431 14.0043 6.42015 14.4613 4.39158L15 2Z"/><path d="M7 12L7.38481 13.7083C7.71121 15.1572 8.84275 16.2888 10.2917 16.6152L12 17L10.2917 17.3848C8.84275 17.7112 7.71121 18.8427 7.38481 20.2917L7 22L6.61519 20.2917C6.28879 18.8427 5.15725 17.7112 3.70827 17.3848L2 17L3.70827 16.6152C5.15725 16.2888 6.28879 15.1573 6.61519 13.7083L7 12Z"/>',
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
  const g7 = graficoVazio([-6, -5, -4, -3, -2, -1, 0].map(dia), 420);
  const g30 = graficoVazio([-28, -21, -14, -7, 0].map(dia), 420);

  const avatar = foto ? `<img src="${esc(foto)}" alt="" referrerpolicy="no-referrer">` : `<span>${esc(primeiro.charAt(0).toUpperCase())}</span>`;

  const LINKS = { inicio: base, agente: base + '/agentes' };
  const item = (id, t, extra = '') => {
    const ativo = id === (agentes ? 'agente' : 'inicio');
    return `<a class="nav${ativo ? ' ativo' : ''}" href="${LINKS[id] || '#'}"${ativo ? ' aria-current="page"' : ''}>${icl(id)}<span>${t}</span>${extra}</a>`;
  };
  const proj = (id, t, cor) => `<a class="nav proj" href="${LINKS[id] || '#'}"><span class="alca" aria-hidden="true"></span><span class="ic-cor" style="color:${cor}">${icl(id)}</span><span>${t}</span></a>`;
  // Início: card do mosaico (ícone + rótulo, ⋮, meio, título + seta)
  const cartao = ({ cls = '', estilo = '', ic: i, rotulo, topoDir, meio, titulo, href = '#', id = '' }) =>
    `<div class="card mc ${cls}"${id ? ` id="${id}"` : ''}${estilo ? ` style="${estilo}"` : ''}><div class="mc-topo"><span class="mc-rot">${icl(i)}${rotulo}</span>${topoDir || `<span class="mc-vert" aria-hidden="true">${icl('vert')}</span>`}</div>` +
    `<div class="mc-meio">${meio}</div><a class="mc-pe" href="${href}"><b>${titulo}</b><span class="mc-seta">${icl('seta')}</span></a></div>`;
  const pilula = (i, t, cls, href = '#') => `<a class="pilula ${cls}" href="${href}">${icl(i)}<span>${t}</span>${icl('seta')}</a>`;
  const ilus = (i) => `<span class="ilus" aria-hidden="true">${icl(i)}</span>`;
  const selo = (s) => `<span class="selo ${s === 'FEITO' ? 'ok' : s === 'PRÓXIMO' ? 'prox' : s === 'AGUARDANDO' ? 'esp' : ''}">${s}</span>`;

  return `<!DOCTYPE html>
<html lang="pt-BR"><head>${agentes ? `
<link rel="preload" href="/assets/fonts/yameno.otf" as="font" type="font/otf" crossorigin>` : ''}
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>document.documentElement.dataset.tema='claro'</script>
<title>${agentes ? 'Agentes' : 'Início'} — ${ws} · Perseu</title><link rel="icon" href="/icon.svg">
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
[data-tema=claro] .nav.ativo::before{box-shadow:none}[data-tema=claro] .kpi .bt-ic,[data-tema=claro] .abas button.on{box-shadow:0 1px 2px rgba(16,24,40,.08)}
[data-tema=claro] .graf-aviso span{background:rgba(255,255,255,.92)}[data-tema=claro] .selo.esp{color:#b45309}
.rodape-lado{margin-top:auto;display:flex;flex-direction:column;gap:2px;padding-top:12px;border-top:1px solid #ECEDEF}
.grupo:has(+.rodape-lado){margin-bottom:20px}.rodape-lado .rot{margin-top:0}
.tema{display:none!important;width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:var(--txt3);transition:background .15s,color .15s}
.tema:hover{background:var(--sup);color:var(--txt)}.tema svg{width:16px;height:16px}
.tema .sol{display:none}[data-tema=claro] .tema .sol{display:block}[data-tema=claro] .tema .lua{display:none}
*{box-sizing:border-box}html,body{height:100%}
body{margin:0;background:var(--fundo);color:var(--txt);font-family:Inter,system-ui,sans-serif;font-size:14px;-webkit-font-smoothing:antialiased;
  letter-spacing:-.005em}
a{color:inherit;text-decoration:none}button,input,textarea{font:inherit;color:inherit}button{background:none;border:0;cursor:pointer;padding:0}
.ic{width:18px;height:18px;flex:none}
.app{display:grid;grid-template-columns:272px minmax(0,1fr);height:100vh;background:#F4F5F7}
.casca{display:contents}
.principal{background:var(--app)}
.lado{background:#FAFAFA;padding:18px 14px 14px;display:flex;flex-direction:column;min-height:0;overflow:auto}
.principal{margin:8px 8px 8px 0;border:1px solid #E8E9EC;border-radius:16px;display:flex;flex-direction:column;min-width:0;min-height:0;overflow:auto}

/* Lateral compacta, medida na referência: itens de 32px (passo de 33px), Inter 13.5px, Hugeicons 16px */
.ws-topo{display:flex;align-items:center;gap:10px;margin-bottom:32px;color:#111827}
.ws-logo{width:34px;height:34px;border-radius:9px;background:#141518;display:grid;place-items:center;overflow:hidden;flex:none}
.ws-logo img{width:100%;height:100%;object-fit:cover}.ws-logo .pm{width:20px;height:20px;object-fit:contain;filter:brightness(0) invert(1)}
.ws-txt{flex:1;min-width:0;line-height:1.3}.ws-txt b{display:block;font-size:14px;font-weight:600;color:#111827;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ws-txt small{display:block;color:#6B7280;font-size:11.5px}
.ws-topo>.ic{width:16px;height:16px;color:#9CA3AF}
.grupo{display:flex;flex-direction:column;gap:1px}
/* 7px + 1px do gap da coluna = 8px até o primeiro item */
.rot{display:flex;align-items:center;justify-content:space-between;margin:20px 0 7px;padding:0 10px;color:#8B8F97;font-size:12.5px;font-weight:400;line-height:16px}
.ws-topo+.grupo .rot{margin-top:0}
.rot-ac{display:grid;place-items:center;color:#9CA3AF}.rot-ac .ic{width:16px;height:16px}
.nav{position:relative;display:flex;align-items:center;gap:10px;height:32px;padding:0 10px;border-radius:8px;color:#3F3F46;font-size:13.5px;font-weight:400;transition:background .15s}
.nav:hover{background:#F1F2F4}
.nav .ic{width:16px;height:16px;color:#6B7280}
.nav.ativo{background:#E6EEFA;color:#111827}
.nav.ativo::before{content:"";position:absolute;left:-14px;top:50%;width:3px;height:18px;margin-top:-9px;border-radius:2px;background:#2563EB}
.nav .num{margin-left:auto;font-size:12.5px;color:#9CA3AF;font-variant-numeric:tabular-nums}
.nav .breve{margin-left:auto;font-size:10.5px;color:var(--sub2);letter-spacing:.04em}
.proj{gap:10px}
.alca{width:12px;height:12px;flex:none;margin-right:-2px;background:radial-gradient(circle,#D1D5DB 1px,transparent 1.25px) 2px 0/4.4px 4px no-repeat,radial-gradient(circle,#D1D5DB 1px,transparent 1.25px) 2px 4px/4.4px 4px no-repeat,radial-gradient(circle,#D1D5DB 1px,transparent 1.25px) 2px 8px/4.4px 4px no-repeat,radial-gradient(circle,#D1D5DB 1px,transparent 1.25px) 6.4px 0/4.4px 4px no-repeat,radial-gradient(circle,#D1D5DB 1px,transparent 1.25px) 6.4px 4px/4.4px 4px no-repeat,radial-gradient(circle,#D1D5DB 1px,transparent 1.25px) 6.4px 8px/4.4px 4px no-repeat}
.ic-cor{display:grid;place-items:center;flex:none}.proj .ic-cor .ic{width:16px;height:16px;color:inherit}
.pessoa{display:flex;align-items:center;gap:10px;height:32px;padding:0 10px;color:#3F3F46;font-size:13.5px;min-width:0}
.pessoa>span:last-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.av{width:20px;height:20px;border-radius:50%;background:#5b55d6;color:#fff;display:grid;place-items:center;font-weight:500;font-size:10px;overflow:hidden;flex:none}
.av img{width:100%;height:100%;object-fit:cover}
.nav-fraco{color:#9CA3AF}.nav-fraco .ic{width:14px;height:14px;color:#9CA3AF;margin:0 1px}
.trilha .ws{max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* Início no estilo central de ajuda: hero com campo + mosaico de cards + lista final (tema claro) */
.principal:has(.inicio){background:#F5F6F8}
.principal:has(.inicio) .trilha{background:#fff}
.inicio{padding:20px;display:flex;flex-direction:column;gap:16px}
.card{background:#fff;border:1px solid #E9EAED;border-radius:16px;padding:20px;transition:box-shadow .2s}
.card:hover{box-shadow:0 4px 16px rgba(17,24,39,.06)}
.inicio .ic{width:16px;height:16px}
.hero{padding:48px 32px;text-align:center}
.hero h1{margin:0 0 22px;font-size:26px;font-weight:600;color:#111827;letter-spacing:-.02em}
.hero-campo{display:flex;align-items:center;gap:8px;max-width:560px;height:48px;margin:0 auto;padding:0 6px 0 16px;border-radius:12px;background:#F5F6F8;border:1px solid #E9EAED;transition:border-color .15s,box-shadow .15s}
.hero-campo:focus-within{border-color:#c7cbd3;box-shadow:0 0 0 3px rgba(17,24,39,.05)}
.hero-campo input{flex:1;min-width:0;height:100%;border:0;background:none;outline:none;font-size:14px;color:#111827}
.hero-campo input::placeholder{color:#9CA3AF}
.hero-campo button{height:36px;padding:0 16px;border-radius:9px;background:#111827;color:#fff;font-size:13.5px;font-weight:500;transition:filter .15s}
.hero-campo button:hover{filter:brightness(1.25)}
.hero-ok{min-height:0;margin:8px 0 0;font-size:12.5px;color:#16A34A}.hero-ok:empty{display:none}
.hero-chips{display:flex;justify-content:center;flex-wrap:wrap;gap:16px;margin-top:16px}
.hero-chips a,.hero-chips button{font-size:12.5px;color:#6B7280;transition:color .15s}.hero-chips a:hover,.hero-chips button:hover{color:#111827}
.mosaico{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:start}
.col{display:flex;flex-direction:column;gap:16px;min-width:0}
.mc{display:flex;flex-direction:column;min-width:0}
.alt-160{min-height:160px}.alt-180{min-height:180px}.alt-200{min-height:200px}.alt-260{min-height:260px}.alt-300{min-height:300px}.alt-340{min-height:340px}
.mc-topo{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:24px}
.mc-rot{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#6B7280}
.mc-vert{display:grid;color:#9CA3AF}
.mc-meio{flex:1;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 0;min-width:0}
.mc-pe{display:flex;align-items:center;justify-content:space-between;gap:12px;color:#111827}
.mc-pe b{font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mc-seta{width:32px;height:32px;border-radius:50%;background:#F5F6F8;display:grid;place-items:center;flex:none;transition:transform .15s}
.mc-pe:hover .mc-seta{transform:translateX(2px)}
.mc-valor{display:flex;flex-direction:column;gap:6px;min-width:0}
.valor{font-size:40px;font-weight:600;line-height:1;color:#111827;letter-spacing:-.02em}.valor-m{font-size:28px}
.valor-sub{font-size:12.5px;color:#6B7280}
.ilus{display:grid;place-items:center;color:#c9d6f5;flex:none}.inicio .ilus .ic{width:64px;height:64px;stroke-width:1.2}
.pilula{display:flex;align-items:center;gap:10px;height:56px;padding:0 18px;border-radius:14px;font-size:14px;font-weight:500;transition:filter .15s}
.pilula span{flex:1}.pilula:hover{filter:brightness(.97)}
.p-verde{background:#D1FAE5;color:#065F46}.p-azul{background:#E0E7FF;color:#3730A3}.p-rosa{background:#FCE7F3;color:#9D174D}
.grad{border:0;color:#fff}
.grad .mc-rot,.grad .mc-vert,.grad .mc-pe{color:#fff}.grad .mc-seta{background:rgba(255,255,255,.24)}
.grad .ilus{color:rgba(255,255,255,.75);margin-left:auto}
.g-laranja{background:linear-gradient(135deg,#FDBA74 0%,#F472B6 55%,#FB7185 100%)}
.g-azul{background:linear-gradient(135deg,#93C5FD 0%,#6366F1 60%,#312E81 100%)}
.g-roxo{background:linear-gradient(135deg,#C4B5FD 0%,#A855F7 50%,#EC4899 100%)}
.grad-txt{margin:0;font-size:12.5px;line-height:1.5;color:rgba(255,255,255,.9)}
.ped-lista{list-style:none;margin:0;padding:0;align-self:stretch;display:flex;flex-direction:column;gap:6px;max-width:55%;min-width:0}
.ped-lista:empty{display:none}
.ped-lista li{font-size:12.5px;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ped-lista small{display:block;color:#9CA3AF;font-size:11.5px}
#views .mc-meio{display:block}
#views .seg{background:#F5F6F8;border-color:#E9EAED}#views .seg button.on{background:#fff;color:#111827;box-shadow:0 1px 2px rgba(16,24,40,.08)}
#views .legenda{margin:0 0 6px}
#views .g-txt{font-size:14px}
#views .graf-aviso{left:36px;right:6px;top:4px;bottom:26px;font-size:12.5px}
#views .graf-aviso span{background:#fff;border-color:#E9EAED;color:#6B7280}
.passos-c{flex:1;display:flex;flex-direction:column;gap:10px;min-width:0}
.barra{height:6px;border-radius:3px;background:#EEF0F2;overflow:hidden}.barra i{display:block;height:100%;border-radius:3px;background:#111827}
.passos-l{list-style:none;margin:4px 0 0;padding:0;display:flex;flex-direction:column;gap:7px}
.passos-l li{display:flex;align-items:center;gap:8px;font-size:13px;color:#3F3F46}
.passos-l .ic{color:#D1D5DB}
.passos-l li.ok{color:#9CA3AF;text-decoration:line-through}.passos-l li.ok .ic{color:#16A34A}
.passos-l li.prox{color:#111827;font-weight:500}.passos-l li.prox .ic{color:#2563EB}
.passos-l em{margin-left:auto;font-style:normal;font-size:11px;font-weight:500;color:#2563EB;background:#EFF6FF;border-radius:6px;padding:2px 7px}
.precisa h2{display:flex;align-items:center;gap:8px;margin:0 0 16px;font-size:15px;font-weight:600;color:#111827}
.precisa h2 .ic{color:#6B7280}
.precisa-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 28px}
.pend{display:flex;align-items:flex-start;gap:10px;min-width:0}
.pend::before{content:"•";color:#9CA3AF;line-height:20px}
.pend div{flex:1;min-width:0}.pend b{display:block;font-size:13.5px;font-weight:500;color:#111827}.pend small{display:block;margin-top:2px;font-size:12.5px;color:#6B7280}
.status{flex:none;font-size:10.5px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#6B7280;background:#F3F4F6;border-radius:6px;padding:3px 7px}
.vazio-p{margin:0;color:#6B7280;font-size:13.5px}
@media (max-width:1023px){.mosaico{grid-template-columns:repeat(2,minmax(0,1fr))}.col3{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.col3 .alt-300{grid-row:span 2}.precisa-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:640px){.inicio{padding:12px;gap:12px}.hero{padding:32px 18px}.hero h1{font-size:21px}.mosaico{grid-template-columns:1fr}.col3{display:flex}.precisa-grid{grid-template-columns:1fr}.hero-chips{gap:12px}}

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
@media (max-width:800px){.app{grid-template-columns:1fr;padding:0;height:auto}.lado{display:none}.principal{border-radius:0;margin:0;border:0}}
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
    <a class="ws-topo" href="${base}" title="${ws}"><span class="ws-logo">${marca && marca.logo ? `<img src="${esc(marca.logo)}" alt="">` : '<img class="pm" src="/assets/perseu-simbolo-azul.png" alt="">'}</span><span class="ws-txt"><b>${ws}</b><small>${plano.escolhido ? 'Plano ' + (NOMES_PLANO[plano.escolhido] || '') : 'Perseu'}</small></span>${icl('troca')}</a>
    <div class="grupo"><p class="rot">Geral<span class="rot-ac" aria-hidden="true">${icl('pontos')}</span></p>
      ${item('inicio', 'Início')}
      ${item('conversas', 'Conversas')}
      ${item('calendario', 'Calendário e publicação')}
      ${item('agente', 'Agentes')}
      ${item('contas', 'Contas', `<span class="num">${redesConectadas}</span>`)}
    </div>
    <div class="grupo"><p class="rot">Conteúdo<span class="rot-ac" aria-hidden="true">${icl('mais')}</span></p>
      ${proj('estudio', 'Estúdio', '#16A34A')}
      ${proj('quadro', 'Quadro', '#2563EB')}
      ${proj('acervo', 'Acervo', '#EA580C')}
      ${proj('metricas', 'Métricas', '#7C3AED')}
    </div>
    <div class="grupo"><p class="rot">Time</p>
      ${(time.length ? time : [email]).slice(0, 5).map((e) => `<span class="pessoa"><span class="av">${e === email ? avatar : `<span>${esc(String(e).charAt(0).toUpperCase())}</span>`}</span><span>${esc(e)}</span></span>`).join('')}
      <a class="nav nav-fraco" href="#">${icl('mais')}<span>Convidar pessoa</span></a>
    </div>
    <div class="rodape-lado"><p class="rot">Sistema</p>
      <a class="nav" href="/ajuda">${icl('ajuda')}<span>Ajuda</span></a>
      <a class="nav" href="/api/auth/sair">${icl('sair')}<span>Sair</span></a>
    </div>
  </aside>

  <main class="principal">
    ${agentes ? paginaAgentes({ ws, redesConectadas, marca, dados, previa: base !== '/painel', inicio: base }) : `
    <div class="trilha">${ic('inicio')}<span class="ws">${ws}</span>${ic('seta')}<b>Início</b></div>
    <div class="inicio">
      <section class="card hero">
        <h1>${saudacao(hora)}, ${primeiro}. O que vamos fazer hoje?</h1>
        <form class="hero-campo" id="form-pedido"><input id="pedido" maxlength="500" placeholder="Peça algo à Lia…" autocomplete="off" aria-label="Peça algo à Lia"><button>Enviar</button></form>
        <p class="hero-ok" id="pedido-ok" role="status"></p>
        <div class="hero-chips">
          <button type="button" data-modelo="Crie um post sobre ">Criar post</button>
          <a href="${LINKS.contas || '#'}">Conectar conta</a>
          <a href="${LINKS.metricas || '#'}">Ver métricas</a>
          <a href="${LINKS.time || '#'}">Chamar o time</a>
        </div>
      </section>

      <div class="mosaico">
        <div class="col">
          ${cartao({ cls: 'alt-260', ic: 'posts', rotulo: 'Posts publicados', titulo: 'Ver posts', href: LINKS.estudio || '#',
            meio: `<div class="mc-valor"><b class="valor">${postsMes}</b><span class="valor-sub">em ${esc(mes)}</span></div>${ilus('posts')}` })}
          ${pilula('tiktok', 'Conectar TikTok', 'p-verde', LINKS.contas || '#')}
          ${pilula('instagram', 'Conectar Instagram', 'p-azul', LINKS.contas || '#')}
          ${pilula('convidar', 'Chamar o time', 'p-rosa', LINKS.time || '#')}
          ${cartao({ cls: 'alt-200', ic: 'pedido', rotulo: 'Pedidos à Lia', titulo: 'Fazer um pedido', href: '#pedido',
            meio: `<div class="mc-valor"><b class="valor" id="kpi-pedidos">0</b><span class="valor-sub">salvos neste navegador</span></div><ul class="ped-lista" id="lista-pedidos"></ul>` })}
        </div>
        <div class="col">
          ${cartao({ cls: 'grad g-laranja alt-160', ic: 'estudio', rotulo: 'Criar conteúdo', titulo: 'Estúdio', href: LINKS.estudio || '#', meio: ilus('magia') })}
          ${cartao({ cls: 'alt-340', id: 'views', ic: 'views', rotulo: 'Views das contas', titulo: 'Ver métricas', href: LINKS.metricas || '#',
            topoDir: '<div class="seg"><button class="on" data-p="7" type="button">7 dias</button><button data-p="30" type="button">30 dias</button></div>',
            meio: `<div class="mc-graf"><div class="legenda"><span style="--c:#7cc8ff">TikTok</span><span style="--c:#c084fc">Instagram</span></div><div class="graf-box"><div class="g7">${g7}</div><div class="g30">${g30}</div><div class="graf-aviso"><span>Conecte uma conta para ver as views aqui.</span></div></div></div>` })}
          ${cartao({ cls: 'grad g-azul alt-160', ic: 'agente', rotulo: 'Lia e Téo', titulo: 'Agentes', href: LINKS.agente || '#',
            meio: `<p class="grad-txt">Lia ${redesConectadas ? 'publicando' : 'aguardando uma rede'} · Téo com comentários ${auto.comentarios ? 'ligados' : 'desligados'} e DMs ${auto.dms ? 'ligadas' : 'desligadas'}</p>` })}
        </div>
        <div class="col col3">
          ${cartao({ cls: 'alt-200', ic: 'link', rotulo: 'Contas conectadas', titulo: 'Conectar conta', href: LINKS.contas || '#',
            meio: `<div class="mc-valor"><b class="valor">${redesConectadas}</b><span class="valor-sub">Conecte o TikTok ou o Instagram</span></div>${ilus('link')}` })}
          ${cartao({ cls: 'grad g-roxo alt-180', ic: 'acervo', rotulo: 'Guardar e reutilizar', titulo: 'Acervo', href: LINKS.acervo || '#', meio: ilus('acervo') })}
          ${cartao({ cls: 'alt-300', ic: 'passos', rotulo: 'Primeiros passos', titulo: proximo ? 'Próximo: ' + esc(proximo[0]) : 'Tudo pronto', href: '#',
            meio: `<div class="passos-c"><b class="valor valor-m">${feitos}/${passos.length}</b><div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${passos.length}" aria-valuenow="${feitos}"><i style="width:${Math.round(feitos / passos.length * 100)}%"></i></div>
              <ul class="passos-l">${passos.map((p) => `<li class="${p[1] ? 'ok' : p === proximo ? 'prox' : ''}">${icl(p[1] ? 'check' : 'circulo')}<span>${esc(p[0])}</span>${p === proximo ? '<em>Próximo</em>' : ''}</li>`).join('')}</ul></div>` })}
        </div>
      </div>

      <section class="card precisa">
        <h2>${icl('alerta')}Precisa de você</h2>
        <div class="precisa-grid">
          ${pendencias.map((p) => `<div class="pend"><div><b>${esc(p[0])}</b><small>${esc(p[1])}</small></div><span class="status">${esc(p[2])}</span></div>`).join('') || '<p class="vazio-p">Nada pendente.</p>'}
        </div>
      </section>
    </div>`}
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
  if(!$('#form-pedido'))return;
  var CH='perseu:pedidos:${esc(email)}';
  var lista=function(){try{return JSON.parse(localStorage.getItem(CH)||'[]')}catch(e){return []}};
  var escH=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  function mostra(){var l=lista();$('#kpi-pedidos').textContent=l.length;
    $('#lista-pedidos').innerHTML=l.slice(-2).reverse().map(function(p){return '<li>'+escH(p.t)+'<small>'+new Date(p.em).toLocaleString('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'</small></li>'}).join('');}
  mostra();
  var ta=$('#pedido');
  $('#form-pedido').onsubmit=function(e){e.preventDefault();var t=ta.value.trim();if(!t)return;var l=lista();l.push({t:t,em:Date.now()});localStorage.setItem(CH,JSON.stringify(l.slice(-50)));ta.value='';mostra();var ok=$('#pedido-ok');ok.textContent='Pedido salvo para a Lia. Ele aparece em Pedidos à Lia.';clearTimeout(ok._t);ok._t=setTimeout(function(){ok.textContent=''},4000);};
  ta.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#form-pedido').requestSubmit();}});
  $$('[data-modelo]').forEach(function(b){b.onclick=function(){ta.value=b.dataset.modelo;ta.focus();}});
})();
</script>
<script src="/assets/visita.js" defer></script>
</body></html>`;
}

module.exports = { render, FORMAS, CORES, agentesDe };

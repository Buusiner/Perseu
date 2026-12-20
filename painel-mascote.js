// O mascote do Perseu no mesmo traço dos agentes: corpo chapado azul e dois olhos brancos (sem boca).
// Mesmo formato de bicho() em painel.js, então a carinha anima e a expressão funcionam igual às dos agentes.
const CORPO = '<path class="corpo" d="M23 45C22 37 25 31 31 31L40 38L41 26C41.5 23 44 21.5 48 21.5H55C71 21.5 80 33 80 49C80 66 68 77 52 78.5L36 79.5C30 80 27 77 26 71Z"/>';
const olho = (cx) => `<rect class="olho" x="${cx - 3.25}" y="43.5" width="6.5" height="15" rx="3.25"/>`;
const svg = (cls = '') => `<svg class="bicho ${cls}" viewBox="14 12 72 72" data-alcance=".8" aria-hidden="true">${CORPO}<clipPath id="rc-perseu">${CORPO}</clipPath><g clip-path="url(#rc-perseu)"><g class="olhos">${olho(50)}${olho(63)}<g class="cara"></g></g></g></svg>`;
// Avatar redondo como o dos agentes (.ag-av), na cor do Perseu
const avatar = (cls = 'ag-av') => `<span class="${cls}" style="--cor:#0533d6;--olho:#fff;--contorno:none">${svg()}</span>`;

module.exports = { svg, avatar };

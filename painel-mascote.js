// O mascote do Perseu no traço chapado dos agentes, mas mais vivo que eles: olhos grandes (branco e pupila) e boca.
// As pupilas ficam em .olhos, então seguem o mouse como os olhos dos agentes (painel-olhar.js); o branco fica parado.
const CORPO = 'M20 36C19.3 31 21.8 28.2 25 28.3C27.3 28.4 29.4 30.4 31.6 34.4L32.4 26.5C32.7 24 33.8 23 36.5 23H54C69 23 80.5 34 80.5 49.5C80.5 63 71 71 60 73C52 74.5 40 75.5 31 76C28 76.2 26.4 74.5 26 71.5Z';
const OLHOS = [[44.5, 51.2, 7.6, 43.1, 52.3, 5.4], [60.5, 47.8, 7.9, 59.1, 49, 5.7]]; // branco: x, y, raio; pupila: x, y, raio
const brancos = OLHOS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
const svg = (cls = '') => `<svg class="bicho mascote ${cls}" viewBox="14 12 72 72" data-alcance=".3" aria-hidden="true">`
  + `<path class="corpo" d="${CORPO}"/>`
  + `<g fill="#fff">${brancos}</g>`
  + `<clipPath id="rc-perseu">${brancos}</clipPath>`
  + `<g clip-path="url(#rc-perseu)"><g class="olhos">${OLHOS.map(([, , , x, y, r]) => `<circle class="pupila" cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g></g>`
  + '<path class="boca" d="M51.6 57.4h3.8c0 1.7-.9 2.9-1.9 2.9s-1.9-1.2-1.9-2.9Z"/>'
  + '</svg>';
// Avatar redondo como o dos agentes (.ag-av ou .pl-av), na cor do Perseu
const avatar = (cls = 'ag-av') => `<span class="${cls}" style="--cor:#0533d6;--olho:#fff;--contorno:none;--boca:#011c78">${svg()}</span>`;
// Pupila na cor do corpo e boca num azul mais fundo. A cor da boca vem do style (o tema escuro reescreve as cores do CSS)
const css = '.mascote .pupila{fill:var(--cor,#0533d6)}.mascote .boca{fill:var(--boca)}';

module.exports = { svg, avatar, css };

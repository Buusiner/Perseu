// O mascote do Perseu no traço dos agentes, mas mais vivo que eles: olhos grandes (branco e pupila), boca,
// acabamento liso e suave como a figura de pelúcia e animação: respira, pisca e dá um pulinho.
// As pupilas ficam em .olhos, então seguem o mouse como os olhos dos agentes (painel-olhar.js); o branco fica parado.
const CORPO = 'M20 36C19.3 31 21.8 28.2 25 28.3C27.3 28.4 29.4 30.4 31.6 34.4L32.4 26.5C32.7 24 33.8 23 36.5 23H54C69 23 80.5 34 80.5 49.5C80.5 63 71 71 60 73C52 74.5 40 75.5 31 76C28 76.2 26.4 74.5 26 71.5Z';
// Branco: x, y, raio; pupila: x, y, raio. A pupila encosta no canto de baixo à esquerda (como na figura), longe o
// bastante do centro para continuar de lado mesmo no ícone de 30px; centrada, o olho vira um anel.
const OLHOS = [[44.5, 51.2, 7.6, 42.2, 52.8, 4.9], [60.5, 47.8, 7.9, 58.2, 49.4, 5.1]];
const brancos = OLHOS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
// Acabamento liso, como a figura: um azul que clareia para baixo, uma luz suave no pé, olhos e pupilas com um leve
// volume (claro em cima, mais fundo embaixo) e uma sombra macia sob os olhos. As cores ficam aqui, nos atributos do SVG,
// porque o tema escuro reescreve as cores do CSS.
const TINTAS = '<defs>'
  + '<linearGradient id="m-pele" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#2b7be0"/><stop offset=".55" stop-color="#3489e6"/><stop offset="1" stop-color="#4f9eef"/></linearGradient>'
  + '<radialGradient id="m-luz" cx=".28" cy=".8" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
  + '<radialGradient id="m-branco" cx=".4" cy=".32" r=".75"><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#dfe8f6"/></radialGradient>'
  + '<radialGradient id="m-pupila" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#3487e6"/><stop offset="1" stop-color="#1c66cf"/></radialGradient>'
  + '<filter id="m-sombra" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx=".3" dy=".9" stdDeviation=".9" flood-color="#0d3f8f" flood-opacity=".35"/></filter>'
  + '</defs>';
const svg = (cls = '') => `<svg class="bicho mascote ${cls}" viewBox="14 12 72 72" data-alcance=".55" aria-hidden="true">${TINTAS}`
  + '<g class="m-corpo">'
  + `<path class="corpo" d="${CORPO}"/><path d="${CORPO}" fill="url(#m-luz)"/>`
  + `<g class="m-olhos"><g fill="url(#m-branco)" filter="url(#m-sombra)">${brancos}</g>`
  + `<clipPath id="rc-perseu">${brancos}</clipPath>`
  + `<g clip-path="url(#rc-perseu)"><g class="olhos">${OLHOS.map(([, , , x, y, r]) => `<circle class="pupila" cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g></g></g>`
  + '<path class="boca" d="M51.6 57.4h3.8c0 1.7-.9 2.9-1.9 2.9s-1.9-1.2-1.9-2.9Z"/>'
  + '</g></svg>';
// Avatar redondo como o dos agentes (.ag-av ou .pl-av), na cor do Perseu
const avatar = (cls = 'ag-av') => `<span class="${cls}" style="--cor:#2b7be0;--olho:#fff;--contorno:none;--boca:#123f8c">${svg()}</span>`;
// Corpo e pupila nos degradês acima; boca num azul mais fundo (a cor vem do style, pelo mesmo motivo).
// Respira (o corpo estica e encolhe a partir da base), pisca de vez em quando e, com o mouse em cima, pula e abre a boca.
// Na barra lateral os agentes olham para cima e para a direita; o Perseu continua com o olhar dele (a pupila já está de lado).
const css = `.mascote .corpo{fill:url(#m-pele)}.mascote .pupila{fill:url(#m-pupila)}.mascote .boca{fill:var(--boca)}
.mascote :is(.m-corpo,.m-olhos,.boca){transform-box:fill-box}
.mascote .m-corpo{transform-origin:50% 100%;animation:mascote-respira 3.8s ease-in-out infinite}
.mascote .m-olhos{transform-origin:50% 50%;animation:mascote-pisca 5.2s infinite}
.mascote .boca{transform-origin:50% 0;transition:transform .2s ease}
:hover>.mascote .m-corpo,:hover>.ag-av>.mascote .m-corpo,:hover>.pl-av>.mascote .m-corpo{animation:mascote-pula .6s cubic-bezier(.3,1.6,.5,1)}
:hover>.mascote .boca,:hover>.ag-av>.mascote .boca,:hover>.pl-av>.mascote .boca{transform:scale(1.25,1.6)}
.conversa .mascote .olhos{transform:none}
@keyframes mascote-respira{0%,100%{transform:scale(1,1)}50%{transform:scale(1.025,.975)}}
@keyframes mascote-pisca{0%,93%,100%{transform:scaleY(1)}95.5%{transform:scaleY(.08)}}
@keyframes mascote-pula{0%{transform:scale(1,1)}25%{transform:translateY(-6%) scale(.96,1.05)}55%{transform:translateY(0) scale(1.05,.95)}100%{transform:scale(1,1)}}
@media (prefers-reduced-motion:reduce){.mascote :is(.m-corpo,.m-olhos,.boca){animation:none;transition:none}}`;

module.exports = { svg, avatar, css };

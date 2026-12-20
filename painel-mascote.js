// O mascote do Perseu no traço chapado dos agentes, mas mais vivo que eles: olhos grandes (branco e pupila), boca,
// pelo de pelúcia (um ruído leve por cima da cor, como a figura de feltro) e animação: respira, pisca e dá um pulinho.
// As pupilas ficam em .olhos, então seguem o mouse como os olhos dos agentes (painel-olhar.js); o branco fica parado.
const CORPO = 'M20 36C19.3 31 21.8 28.2 25 28.3C27.3 28.4 29.4 30.4 31.6 34.4L32.4 26.5C32.7 24 33.8 23 36.5 23H54C69 23 80.5 34 80.5 49.5C80.5 63 71 71 60 73C52 74.5 40 75.5 31 76C28 76.2 26.4 74.5 26 71.5Z';
const OLHOS = [[44.5, 51.2, 7.6, 43.1, 52.3, 5.4], [60.5, 47.8, 7.9, 59.1, 49, 5.7]]; // branco: x, y, raio; pupila: x, y, raio
const brancos = OLHOS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
// Pelo: o ruído desfia a borda de leve e salpica fios claros e escuros só por dentro da forma
const PELO = '<filter id="pelo-perseu" x="-8%" y="-8%" width="116%" height="116%">'
  + '<feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="7" result="ruido"/>'
  + '<feDisplacementMap in="SourceGraphic" in2="ruido" scale="0.7" xChannelSelector="R" yChannelSelector="G" result="forma"/>'
  + '<feColorMatrix in="ruido" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -1.6 1" result="claros"/>'
  + '<feComposite in="claros" in2="forma" operator="in" result="claros"/>'
  + '<feColorMatrix in="ruido" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.6 -.9" result="escuros"/>'
  + '<feComposite in="escuros" in2="forma" operator="in" result="escuros"/>'
  + '<feComponentTransfer in="claros" result="claros"><feFuncA type="linear" slope=".12"/></feComponentTransfer>'
  + '<feComponentTransfer in="escuros" result="escuros"><feFuncA type="linear" slope=".1"/></feComponentTransfer>'
  + '<feMerge><feMergeNode in="forma"/><feMergeNode in="claros"/><feMergeNode in="escuros"/></feMerge></filter>';
const svg = (cls = '') => `<svg class="bicho mascote ${cls}" viewBox="14 12 72 72" data-alcance=".3" aria-hidden="true">${PELO}`
  + '<g class="m-corpo">'
  + `<path class="corpo" d="${CORPO}" filter="url(#pelo-perseu)"/>`
  + `<g class="m-olhos"><g fill="#fff">${brancos}</g>`
  + `<clipPath id="rc-perseu">${brancos}</clipPath>`
  + `<g clip-path="url(#rc-perseu)"><g class="olhos">${OLHOS.map(([, , , x, y, r]) => `<circle class="pupila" cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g></g></g>`
  + '<path class="boca" d="M51.6 57.4h3.8c0 1.7-.9 2.9-1.9 2.9s-1.9-1.2-1.9-2.9Z"/>'
  + '</g></svg>';
// Avatar redondo como o dos agentes (.ag-av ou .pl-av), na cor do Perseu
const avatar = (cls = 'ag-av') => `<span class="${cls}" style="--cor:#0533d6;--olho:#fff;--contorno:none;--boca:#011c78">${svg()}</span>`;
// Pupila na cor do corpo e boca num azul mais fundo (a cor da boca vem do style: o tema escuro reescreve as cores do CSS).
// Respira (o corpo estica e encolhe a partir da base), pisca de vez em quando e, com o mouse em cima, pula e abre a boca.
// Na barra lateral os agentes olham para cima e para a direita: o Perseu também, mas só o quanto cabe no branco do olho.
const css = `.mascote .pupila{fill:var(--cor,#0533d6)}.mascote .boca{fill:var(--boca)}
.mascote :is(.m-corpo,.m-olhos,.boca){transform-box:fill-box}
.mascote .m-corpo{transform-origin:50% 100%;animation:mascote-respira 3.8s ease-in-out infinite}
.mascote .m-olhos{transform-origin:50% 50%;animation:mascote-pisca 5.2s infinite}
.mascote .boca{transform-origin:50% 0;transition:transform .2s ease}
:hover>.mascote .m-corpo,:hover>.ag-av>.mascote .m-corpo,:hover>.pl-av>.mascote .m-corpo{animation:mascote-pula .6s cubic-bezier(.3,1.6,.5,1)}
:hover>.mascote .boca,:hover>.ag-av>.mascote .boca,:hover>.pl-av>.mascote .boca{transform:scale(1.25,1.6)}
.conversa .mascote .olhos{transform:translate(1.4px,-1.2px)}
@keyframes mascote-respira{0%,100%{transform:scale(1,1)}50%{transform:scale(1.025,.975)}}
@keyframes mascote-pisca{0%,93%,100%{transform:scaleY(1)}95.5%{transform:scaleY(.08)}}
@keyframes mascote-pula{0%{transform:scale(1,1)}25%{transform:translateY(-6%) scale(.96,1.05)}55%{transform:translateY(0) scale(1.05,.95)}100%{transform:scale(1,1)}}
@media (prefers-reduced-motion:reduce){.mascote :is(.m-corpo,.m-olhos,.boca){animation:none;transition:none}}`;

module.exports = { svg, avatar, css };

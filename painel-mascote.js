// O mascote do Perseu no traço dos agentes, mas mais vivo que eles: olhos grandes (branco e pupila), boca,
// acabamento liso e suave como a figura de pelúcia e animação: respira, pisca e dá um pulinho.
// As pupilas ficam em .olhos, então seguem o mouse como os olhos dos agentes (painel-olhar.js); o branco fica parado.
const CORPO = 'M20 36C19.3 31 21.8 28.2 25 28.3C27.3 28.4 29.4 30.4 31.6 34.4L32.4 26.5C32.7 24 33.8 23 36.5 23H54C69 23 80.5 34 80.5 49.5C80.5 63 71 71 60 73C52 74.5 40 75.5 31 76C28 76.2 26.4 74.5 26 71.5Z';
// Branco: x, y, raio; pupila: x, y, raio. A pupila encosta no canto de baixo à esquerda (como na figura), longe o
// bastante do centro para continuar de lado mesmo no ícone de 30px; centrada, o olho vira um anel.
const OLHOS = [[44.5, 51.2, 7.6, 42.2, 52.8, 4.9], [60.5, 47.8, 7.9, 58.2, 49.4, 5.1]];
const brancos = OLHOS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
// Acabamento em camadas, como a figura de pelúcia, sem textura: um azul vivo que clareia para baixo, uma luz grande no
// canto de baixo à esquerda, uma sombra leve no alto à direita e uma borda interna (escura embaixo, clara em cima) que dá
// volume à forma. Olhos com o branco macio e a pupila em relevo, com sombra sobre o branco.
// As cores ficam aqui, nos atributos do SVG, porque o tema escuro reescreve as cores do CSS.
const TINTAS = '<defs>'
  + '<linearGradient id="m-pele" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#1b76e8"/><stop offset=".5" stop-color="#2789f0"/><stop offset="1" stop-color="#3d9ef4"/></linearGradient>'
  + '<radialGradient id="m-luz" cx=".22" cy=".86" r=".62"><stop offset="0" stop-color="#86c8fb" stop-opacity=".75"/><stop offset=".55" stop-color="#6db7f8" stop-opacity=".3"/><stop offset="1" stop-color="#6db7f8" stop-opacity="0"/></radialGradient>'
  + '<radialGradient id="m-topo" cx=".86" cy=".12" r=".6"><stop offset="0" stop-color="#0c4cc0" stop-opacity=".4"/><stop offset="1" stop-color="#0c4cc0" stop-opacity="0"/></radialGradient>'
  + '<radialGradient id="m-branco" cx=".42" cy=".34" r=".72"><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#e2eaf6"/></radialGradient>'
  + '<radialGradient id="m-pupila" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#3092f4"/><stop offset=".7" stop-color="#1f7ce8"/><stop offset="1" stop-color="#176ad6"/></radialGradient>'
  + '<filter id="m-volume" x="-5%" y="-5%" width="110%" height="110%">'
  + '<feGaussianBlur in="SourceAlpha" stdDeviation="2.6" result="borrado"/>'
  + '<feOffset in="borrado" dx="-1.6" dy="-2.2" result="acima"/><feComposite in="SourceAlpha" in2="acima" operator="out" result="baixo"/>'
  + '<feFlood flood-color="#0a43a8" flood-opacity=".5"/><feComposite in2="baixo" operator="in" result="sombra"/>'
  + '<feOffset in="borrado" dx="1.4" dy="1.8" result="abaixo"/><feComposite in="SourceAlpha" in2="abaixo" operator="out" result="cima"/>'
  + '<feFlood flood-color="#9fd3ff" flood-opacity=".45"/><feComposite in2="cima" operator="in" result="brilho"/>'
  + '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sombra"/><feMergeNode in="brilho"/></feMerge></filter>'
  + '<filter id="m-sombra" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx=".2" dy="1" stdDeviation="1" flood-color="#0a3f99" flood-opacity=".4"/></filter>'
  + '<filter id="m-relevo" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="-.2" dy=".6" stdDeviation=".6" flood-color="#0a3f99" flood-opacity=".35"/></filter>'
  + `<clipPath id="rc-perseu">${brancos}</clipPath>`
  + '</defs>';
// As tintas ficam uma vez só na página, num SVG sem tamanho mas desenhado: um degradê dentro de algo escondido
// (a lista de conversas fechada, por exemplo) deixa de pintar todos os mascotes que apontam para ele.
const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${TINTAS}</svg>`;
// O fone de quem atende no suporte (painel-suporte-vigia.js), por cima do corpo
const FONE = '<g class="fone" fill="none" stroke="#e8eefc" stroke-linecap="round"><path stroke-width="5" d="M30 44C30 8 80 8 80 42"/><path stroke-width="3.6" d="M80 56C80 68 72 72.5 63 72.5"/><path stroke-width="10" d="M30 45v9M80 43v10"/><path stroke-width="7" d="M62 72.5h.01"/></g>';
const svg = (cls = '', extra = '') => `<svg class="bicho mascote ${cls}" viewBox="14 12 72 72" data-alcance=".55" aria-hidden="true">`
  + '<g class="m-corpo">'
  + `<g filter="url(#m-volume)"><path class="corpo" d="${CORPO}"/><path d="${CORPO}" fill="url(#m-luz)"/><path d="${CORPO}" fill="url(#m-topo)"/></g>`
  + `<g class="m-olhos"><g fill="url(#m-branco)" filter="url(#m-sombra)">${brancos}</g>`
  + `<g clip-path="url(#rc-perseu)"><g class="olhos" filter="url(#m-relevo)">${OLHOS.map(([, , , x, y, r]) => `<circle class="pupila" cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g></g></g>`
  + '<path class="boca" d="M51.6 57.4h3.8c0 1.7-.9 2.9-1.9 2.9s-1.9-1.2-1.9-2.9Z"/>'
  + `${extra}</g></svg>`;
// Avatar no lugar do dos agentes (.ag-av ou .pl-av), na cor do Perseu e sem o círculo de fundo: o mascote aparece solto
const avatar = (cls = 'ag-av', extra = '') => `<span class="${cls} m-av" style="--cor:#2789f0;--olho:#fff;--contorno:none;--boca:#0f4aa8">${svg('', extra)}</span>`;
const avatarSuporte = () => avatar('ag-av', FONE);
// Corpo e pupila nos degradês acima; boca num azul mais fundo (a cor vem do style, pelo mesmo motivo).
// Respira (o corpo estica e encolhe a partir da base), pisca de vez em quando e, com o mouse em cima, pula e abre a boca.
// Na barra lateral os agentes olham para a direita, para o texto: o Perseu também, com a pupila no canto direito do olho.
const css = `.mascote .corpo{fill:url(#m-pele)}.mascote .pupila{fill:url(#m-pupila)}.mascote .boca{fill:var(--boca)}
.mascote :is(.m-corpo,.m-olhos,.boca){transform-box:fill-box}
.mascote .m-corpo{transform-origin:50% 100%;animation:mascote-respira 3.8s ease-in-out infinite}
.mascote .m-olhos{transform-origin:50% 50%;animation:mascote-pisca 5.2s infinite}
.pl-av.m-av,.ln .pl-av.m-av{background:none;box-shadow:none;overflow:visible}.pl-av.m-av .bicho,.ln .pl-av.m-av .bicho{width:100%;height:100%}
.mascote .boca{transform-origin:50% 0;transition:transform .2s ease}
:hover>.mascote .m-corpo,:hover>.ag-av>.mascote .m-corpo,:hover>.pl-av>.mascote .m-corpo{animation:mascote-pula .6s cubic-bezier(.3,1.6,.5,1)}
:hover>.mascote .boca,:hover>.ag-av>.mascote .boca,:hover>.pl-av>.mascote .boca{transform:scale(1.25,1.6)}
@keyframes mascote-respira{0%,100%{transform:scale(1,1)}50%{transform:scale(1.025,.975)}}
@keyframes mascote-pisca{0%,93%,100%{transform:scaleY(1)}95.5%{transform:scaleY(.08)}}
@keyframes mascote-pula{0%{transform:scale(1,1)}25%{transform:translateY(-6%) scale(.96,1.05)}55%{transform:translateY(0) scale(1.05,.95)}100%{transform:scale(1,1)}}
@media (prefers-reduced-motion:reduce){.mascote :is(.m-corpo,.m-olhos,.boca){animation:none;transition:none}}`;

module.exports = { svg, avatar, avatarSuporte, css, defs };

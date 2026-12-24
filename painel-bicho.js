// O desenho dos agentes: a forma e a cor são de cada um; o acabamento é o do Perseu (painel-mascote.js).
// A cor vem de --cor e --olho no elemento de fora, então o mesmo desenho serve para qualquer cor.
// [nome, desenho do corpo, olhos: meio entre os dois, altura, raio]
const FORMAS = {
  gato: ['Gato', '<path class="corpo" d="M27 52C27 35 30 23 36 22C41 21 45 29 47 35H53C55 29 59 21 64 22C70 23 73 35 73 52C73 71 63 79 50 79C37 79 27 71 27 52Z"/>', [50, 55.5, 7.7]],
  fantasma: ['Fantasma', '<path class="corpo" d="M28 50C28 33 37.5 23 50 23S72 33 72 50V79L65.5 73.5 58 79 50 73.5 42 79 34.5 73.5 28 79Z"/>', [50, 48.5, 7.7]],
  caneca: ['Caneca', '<rect class="corpo" x="24" y="30" width="42" height="46" rx="9"/><path class="traco" d="M66 40h5a8 8 0 0 1 8 8v6a8 8 0 0 1-8 8h-5"/>', [45, 51.5, 7.4]],
  balao: ['Balão', '<path class="corpo" d="M22 32a11 11 0 0 1 11-11h34a11 11 0 0 1 11 11v24a11 11 0 0 1-11 11H46L31 79l3.5-12H33a11 11 0 0 1-11-11Z"/>', [50, 43.5, 7.7]],
  estrela: ['Estrela', '<path class="corpo arred" d="M50 20 59 40.5 81 42.5 64.5 57.5 69.5 79.5 50 68 30.5 79.5 35.5 57.5 19 42.5 41 40.5Z"/>', [50, 52.5, 6]],
  escudo: ['Escudo', '<path class="corpo" d="M50 20 76 29V52C76 68 65 78 50 82 35 78 24 68 24 52V29Z"/>', [50, 48.5, 7.6]],
  chapeu: ['Chapéu', '<path class="corpo arred" d="M52 16 69 62H31Z"/><ellipse class="corpo" cx="50" cy="66" rx="32" ry="8"/>', [50, 52, 5.8]],
  coelho: ['Coelho', '<ellipse class="corpo" cx="40" cy="32" rx="6.5" ry="15"/><ellipse class="corpo" cx="60" cy="32" rx="6.5" ry="15"/><circle class="corpo" cx="50" cy="60" r="23"/>', [50, 58, 7.6]],
  nuvem: ['Nuvem', '<path class="corpo" d="M31 74a13 13 0 0 1-1.5-25.9A19 19 0 0 1 66.5 42 15 15 0 0 1 69 74Z"/>', [49.5, 58, 7]],
  planta: ['Planta', '<path class="corpo" d="M30 48h40l-5 30a4 4 0 0 1-4 3.5H39a4 4 0 0 1-4-3.5Z"/><path class="corpo" d="M49 46C41 46 33 40 31 28c10-1 18 6 19 16ZM51 46c1-12 9-20 20-20-1 12-9 20-20 20Z"/>', [50, 61.5, 6.8]],
  cogumelo: ['Cogumelo', '<path class="corpo" d="M18 52C18 34 32 22 50 22S82 34 82 52Z"/><rect class="corpo" x="37" y="48" width="26" height="30" rx="9"/>', [50, 39, 7]],
  diabo: ['Diabinho', '<path class="corpo" d="M30 40 24 20 40 32ZM70 40 76 20 60 32Z"/><circle class="corpo" cx="50" cy="56" r="26"/>', [50, 54.5, 7.7]],
};

// Acabamento: uma luz grande no canto de baixo à esquerda, uma sombra no alto à direita e a borda que dá volume.
// É branco e preto por cima da cor do corpo (a saturação no fim devolve a cor viva), e segue a silhueta: serve para toda cor e para formas de várias peças.
const interna = (borrado, dx, dy, tom, forca, nome) => `<feOffset in="${borrado}" dx="${dx}" dy="${dy}"/><feComposite in="SourceAlpha" operator="out" result="${nome}-forma"/>`
  + `<feFlood flood-color="${tom}" flood-opacity="${forca}"/><feComposite in2="${nome}-forma" operator="in" result="${nome}"/>`;
const defs = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>'
  + '<filter id="tinta-agente" filterUnits="userSpaceOnUse" x="6" y="4" width="88" height="88" color-interpolation-filters="sRGB">'
  + '<feGaussianBlur in="SourceAlpha" stdDeviation="9" result="largo"/><feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="fino"/>'
  + interna('largo', 9, -11, '#fff', .42, 'luz') + interna('largo', -8, 9, '#000', .22, 'topo')
  + interna('fino', -1.6, -2.2, '#000', .34, 'baixo') + interna('fino', 1.4, 1.8, '#fff', .4, 'cima')
  + '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="luz"/><feMergeNode in="topo"/><feMergeNode in="baixo"/><feMergeNode in="cima"/></feMerge><feColorMatrix type="saturate" values="1.45"/></filter>'
  + '<filter id="sombra-agente" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx=".2" dy="1" stdDeviation="1" flood-color="#000" flood-opacity=".34"/></filter>'
  + '</defs></svg>';

let nBicho = 0; // ids de recorte únicos na página
// .olhos (as pupilas) anda com o mouse dentro do branco; .vista (os olhos inteiros) pisca;
// .cara é a camada vazia onde a página Agentes desenha as expressões (sempre só olhos, nunca boca).
function bicho(forma, cls = '') {
  const [, corpo, [meio, y, r]] = FORMAS[forma];
  const xs = [meio - r * 1.04, meio + r * 1.04], n = (v) => +v.toFixed(2);
  const circulos = (classe, dx, dy, raio) => xs.map((x) => `<circle class="${classe}" cx="${n(x + dx)}" cy="${n(y + dy)}" r="${n(raio)}"/>`).join('');
  const id = 'rc' + (nBicho = (nBicho + 1) % 1e6);
  return `<svg class="bicho ${cls}" viewBox="14 12 72 72" data-alcance="${n(r * .071)}" aria-hidden="true"><g class="tinta"><g class="pele">${corpo}</g></g>`
    + `<g class="rosto"><g class="vista"><g class="brancos">${circulos('branco', 0, 0, r)}</g><clipPath id="${id}">${circulos('', 0, 0, r)}</clipPath>`
    + `<g clip-path="url(#${id})"><g class="olhos">${circulos('pupila', -r * .3, r * .21, r * .645)}</g></g></g><g class="cara"></g></g></svg>`;
}

// Os filtros entram por classe: as cópias da barra lateral trocam os ids escritos no desenho.
const css = `.bicho{filter:var(--contorno,none)}.op .bicho{filter:var(--sombra,none)}
.bicho .corpo{fill:var(--cor,#0533d6)}.bicho .arred{stroke:var(--cor,#0533d6);stroke-width:6;stroke-linejoin:round}
.bicho .traco{fill:none;stroke:var(--cor,#0533d6);stroke-width:7;stroke-linecap:round}
.bicho .pele{filter:url(#tinta-agente)}.bicho .brancos{filter:url(#sombra-agente)}.bicho .branco{fill:url(#m-branco)}
.bicho .pupila{fill:color-mix(in srgb,var(--cor,#0533d6) 45%,#0b1026);fill:oklch(from var(--cor,#0533d6) min(l,.46) c h)}`;

module.exports = { FORMAS, bicho, css, defs };

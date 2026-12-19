// Tema preto do painel: o CSS do painel é escrito em tons claros e sai daqui com as cores
// do design system da landing (site/landing/perseu-system.css).
const CSS_BASE = `
:root{--fundo:var(--bg);--app:var(--bg);--app2:var(--bg-elev);--linha:var(--line-strong);--linha2:var(--line-strong);
  --txt:var(--text-forte);--txt2:var(--text);--txt3:var(--text-3);--sub:var(--text-3);--sub2:var(--text-3);
  --campo:var(--bg-elev);--sup:var(--bg-elev);--sup2:var(--bg-elev-2);
  --acento:var(--azul);--acento-bg:rgba(78,156,246,.12);--acento-borda:rgba(78,156,246,.3);--acento-txt:var(--bg);--verde:#4ade80;color-scheme:dark}`;

// O que a troca de cor sozinha não resolve: no preto, os botões pretos viram claros
// e o que flutua sobre a página precisa de uma superfície mais alta.
const CSS_AJUSTES = `
.app .pl-enviar,.vx-abas button[aria-pressed=true],.ct-bt.escuro{border-color:var(--text-forte);background:var(--text-forte);color:var(--bg)}
.ct-bt.escuro:hover{background:var(--text)}
.ct-vagas i::after{background:var(--text-forte)}
.topo-logo,.vid-logo{background:var(--bg-elev-2)}
.vx-cel{box-shadow:inset 0 0 0 1.5px var(--bg-elev-2),0 0 0 1px var(--line-strong),var(--sombra-neutra)}
.ct-sw::after{background:#fff}
.vid-solta{background:rgba(28,28,27,.88)}
.topo-menu,.vx-menu,.vid-pop,.pl-menu,.ch-menu,.ct-pop,.ln-pop{background:var(--bg-elev)}
.vx-massa,.vid-toast,.ct-toast{background:var(--bg-modal);box-shadow:0 0 0 1px var(--line-strong),var(--sombra-neutra)}`;

function lerHex(hex) {
  const x = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
  return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16));
}

function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return { h: 0, s: 0, l };
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn), l };
}

const ehNeutra = ({ s, l }) => s < 0.45 || l < 0.2;
const pct = (n) => Math.round(n * 100) + '%';

function corDeTexto(c) {
  if (ehNeutra(c)) {
    if (c.l > 0.97) return null; // branco sobre cor: quem decide é o bloco
    return c.l < 0.12 ? 'var(--text-forte)' : c.l < 0.3 ? 'var(--text)' : c.l < 0.42 ? 'var(--text-2)' : 'var(--text-3)';
  }
  if (c.h > 200 && c.h < 232) return 'var(--azul)';
  return c.l < 0.66 ? `hsl(${Math.round(c.h)} ${pct(Math.min(c.s, 0.85))} 68%)` : null;
}

function corDeFundo(c) {
  if (ehNeutra(c)) {
    if (c.l > 0.974) return 'var(--bg)';
    if (c.l > 0.955) return 'var(--bg-elev)';
    if (c.l > 0.9) return 'var(--bg-elev-2)';
    return c.l > 0.75 ? '#3A3A39' : null;
  }
  return c.l > 0.85 ? `hsl(${Math.round(c.h)} 34% 17%)` : null;
}

function corDeLinha(c) {
  if (ehNeutra(c)) {
    if (c.l > 0.97) return 'var(--bg)';
    if (c.l > 0.85) return 'var(--line-strong)';
    if (c.l > 0.6) return 'rgba(255,255,255,.2)';
    return c.l < 0.2 ? 'var(--text-forte)' : null;
  }
  return c.l > 0.75 ? `hsl(${Math.round(c.h)} 40% 34%)` : null;
}

const HEX = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b(?![0-9a-fA-F])/g;
const trocaHex = (valor, regra) => valor.replace(HEX, (m, hex) => regra(hsl(lerHex(hex))) || m);

// Anel de 1px feito com sombra vale como borda; sombra de profundidade continua escura.
const trocaSombra = (valor) => trocaHex(valor, corDeLinha)
  .replace(/((?:^|,)\s*(?:inset )?0 0 0 [\d.]+px )rgba\((?:16,24,40|15,23,42|17,24,39|0,0,0),[\d.]+\)/g, '$1var(--line-strong)');

const DECLARACAO = /([-\w]+)(\s*:\s*)((?:url\([^)]*\)|"[^"]*"|'[^']*'|[^;{}])+)/g;
function escureceBloco(bloco) {
  return bloco.replace(DECLARACAO, (m, prop, sep, valor) => {
    if (prop.startsWith('--') || prop.includes('mask')) return m;
    if (/^(color|fill|stroke|caret-color)$/.test(prop)) return prop + sep + trocaHex(valor, corDeTexto);
    if (prop.startsWith('background')) return prop + sep + trocaHex(valor, corDeFundo);
    if (prop === 'box-shadow') return prop + sep + trocaSombra(valor);
    if (/^(border|outline)/.test(prop)) return prop + sep + trocaHex(valor, corDeLinha);
    if (prop === 'scrollbar-color') return prop + sep + trocaHex(valor, corDeFundo);
    return m;
  });
}

// Só dentro dos blocos de declaração, para não tocar em seletores como #cab.
const escureceCss = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{([^{}]*)\}/g, (m, bloco) => '{' + escureceBloco(bloco) + '}');

const cssEscuro = (css) => CSS_BASE + escureceCss(css) + CSS_AJUSTES;

module.exports = { cssEscuro };

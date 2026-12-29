// Espiral do Perseu em pontos: os braços do símbolo giram devagar atrás da hero, saindo de trás do quadro.
// Cada ponto é um vértice; o tamanho e a cor dele são calculados na placa de vídeo. Sem WebGL, a hero fica sem os pontos.

const canvas = document.querySelector('.hero-espiral');
const texto = document.querySelector('.hero-texto');
const quadro = document.querySelector('.hero-moldura');
const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');
const telaEstreita = matchMedia('(max-width: 720px)');

const ABERTURA = 1.8;
// Quadro parado de quem pediu menos movimento: já aberto, sem onda
const INSTANTE_PARADO = 6;
const ONDAS = 4;

const VERTICES = `
attribute vec2 ponto;
uniform vec2 tela, centro, meioTexto, raioTexto, folga, piso, mouse;
uniform float densidade, tempo, passo, alcance, abertura, forcaMouse;
uniform float ondas[${ONDAS}];
uniform vec3 fundo, azul, ceu, gelo, neutro;
varying vec4 cor;
varying float diametro;

float acaso(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y);
}
float nuvem(vec2 p) { return ruido(p) * 0.6 + ruido(p * 2.1 + 7.3) * 0.28 + ruido(p * 4.3 + 1.9) * 0.12; }

void main() {
  // A espiral é vista um pouco deitada, por isso o eixo vertical é esticado
  vec2 d = (ponto - centro) / vec2(1.0, 0.72);
  float r = length(d) / alcance;
  float giro = atan(d.y, d.x) - log(r + 0.16) * 1.25;
  // O ruído acompanha o giro: os braços ondulam e falham em alguns trechos, sem virar manchas soltas
  float n = nuvem(vec2(cos(giro), sin(giro)) * 1.6 + r * 2.6 - tempo * 0.03);
  float braco = sin(giro * 7.0 - tempo * 0.2 + (n - 0.5) * 2.4);
  float forca = pow(smoothstep(-0.95, 1.0, braco), 1.7) * smoothstep(0.1, 0.75, n) * 1.15;

  float borda = smoothstep(0.0, 90.0, ponto.y) * (1.0 - smoothstep(piso.x, piso.y, ponto.y));
  borda *= 1.0 - smoothstep(0.85, 1.35, r);
  // Em volta do texto os pontos somem, para ele continuar fácil de ler
  float livre = smoothstep(folga.x, folga.y, length(max(abs(ponto - meioTexto) - raioTexto, 0.0)) + (n - 0.5) * folga.y * 0.8);
  float aberto = 1.0 - smoothstep(abertura - 0.25, abertura, r);

  float brilho = 0.0;
  for (int i = 0; i < ${ONDAS}; i++) {
    float idade = tempo - ondas[i];
    float dist = (r - idade * 0.55) / 0.1;
    brilho += exp(-dist * dist) * (1.0 - smoothstep(0.9, 2.8, idade)) * step(0.0, idade);
  }
  vec2 m = (ponto - mouse) / 95.0;
  brilho += exp(-dot(m, m)) * forcaMouse * 0.7;

  forca = clamp((forca + brilho * (0.6 + forca * 0.6)) * borda * livre * aberto, 0.0, 1.0);
  float base = borda * livre * aberto;

  vec3 tom = mix(fundo, azul, smoothstep(0.1, 0.5, forca));
  tom = mix(tom, ceu, smoothstep(0.5, 0.95, forca));
  tom = mix(tom, gelo, clamp(brilho * forca, 0.0, 0.85));
  float azulado = smoothstep(0.03, 0.14, forca);
  cor = vec4(mix(neutro, tom, azulado), mix(base * 0.8, 1.0, azulado));

  diametro = max(1.6, sqrt(forca) * passo * 1.02) * densidade;
  gl_PointSize = diametro + 1.0;
  gl_Position = vec4(ponto / tela * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`;

const PIXELS = `
precision mediump float;
varying vec4 cor;
varying float diametro;
void main() {
  float d = length(gl_PointCoord - 0.5) * (diametro + 1.0);
  float a = cor.a * (1.0 - smoothstep(diametro * 0.5 - 0.5, diametro * 0.5 + 0.5, d));
  gl_FragColor = vec4(cor.rgb * a, a);
}`;

const estilo = getComputedStyle(document.documentElement);
function rgb(nome) {
  const n = parseInt(estilo.getPropertyValue(nome).trim().slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

let gl = null;
let u = {};
let pontos = 0;
let tempo = 0;
let ultimo = null;
let pedido = 0;
let naTela = false;
let pausada = false;
let proximaOnda = 0;
const ondas = new Float32Array(ONDAS).fill(1e6);
const mouse = { x: 0, y: 0, forca: 0, alvo: 0 };

function montar() {
  gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const programa = gl.createProgram();
  for (const [tipo, codigo] of [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, PIXELS]]) {
    const parte = gl.createShader(tipo);
    gl.shaderSource(parte, codigo);
    gl.compileShader(parte);
    gl.attachShader(programa, parte);
  }
  gl.bindAttribLocation(programa, 0, 'ponto');
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
    gl = null;
    return;
  }
  gl.useProgram(programa);
  u = new Proxy({}, { get: (guardados, nome) => (guardados[nome] ??= gl.getUniformLocation(programa, nome)) });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform3fv(u.fundo, rgb('--azul-fundo'));
  gl.uniform3fv(u.azul, rgb('--azul'));
  gl.uniform3fv(u.ceu, rgb('--azul-ceu'));
  gl.uniform3fv(u.gelo, rgb('--azul-gelo'));
  gl.uniform3fv(u.neutro, rgb('--bg-elev-2'));
}

function medir() {
  if (!gl) return;
  const caixa = canvas.getBoundingClientRect();
  const { width: largura, height: altura } = caixa;
  if (!largura || !altura) return;
  const densidade = Math.min(devicePixelRatio || 1, 2);
  const estreita = telaEstreita.matches;
  const passo = estreita ? 8 : 11;
  canvas.width = Math.round(largura * densidade);
  canvas.height = Math.round(altura * densidade);
  gl.viewport(0, 0, canvas.width, canvas.height);

  // Grade centrada, para as duas bordas ficarem iguais
  const grade = [];
  for (let y = ((altura % passo) + passo) / 2; y < altura; y += passo) {
    for (let x = ((largura % passo) + passo) / 2; x < largura; x += passo) grade.push(x, y);
  }
  pontos = grade.length / 2;
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grade), gl.STATIC_DRAW);

  const q = quadro.getBoundingClientRect();
  const partes = [...texto.children].map((parte) => {
    const faixa = document.createRange();
    faixa.selectNodeContents(parte);
    return faixa.getBoundingClientRect();
  });
  const esquerda = Math.min(...partes.map((p) => p.left)) - caixa.left;
  const direita = Math.max(...partes.map((p) => p.right)) - caixa.left;
  const cima = partes[0].top - caixa.top;
  const baixo = partes[partes.length - 1].bottom - caixa.top;

  gl.uniform2f(u.tela, largura, altura);
  gl.uniform1f(u.densidade, densidade);
  gl.uniform1f(u.passo, passo);
  gl.uniform2f(u.centro, largura / 2, q.top - caixa.top + (estreita ? 40 : q.height * 0.2));
  gl.uniform1f(u.alcance, Math.max(largura * 0.5, 520));
  gl.uniform2f(u.meioTexto, (esquerda + direita) / 2, (cima + baixo) / 2);
  gl.uniform2f(u.raioTexto, (direita - esquerda) / 2, (baixo - cima) / 2);
  // No celular quase não há lateral: os pontos ficam em volta do texto e somem no começo do quadro
  const topo = q.top - caixa.top;
  gl.uniform2f(u.folga, ...(estreita ? [10, 52] : [30, 190]));
  gl.uniform2f(u.piso, ...(estreita ? [topo + 30, topo + 200] : [altura * 0.62, altura * 0.98]));
  desenhar();
}

function desenhar() {
  if (!gl) return;
  const parado = movimentoReduzido.matches;
  const t = parado ? INSTANTE_PARADO : tempo;
  const abre = Math.min(t / ABERTURA, 1);
  gl.uniform1f(u.tempo, t);
  gl.uniform1f(u.abertura, 1.7 * (1 - (1 - abre) ** 3));
  gl.uniform1fv(u['ondas[0]'], ondas);
  gl.uniform2f(u.mouse, mouse.x, mouse.y);
  gl.uniform1f(u.forcaMouse, parado ? 0 : mouse.forca);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.POINTS, 0, pontos);
}

function andar(agora) {
  pedido = 0;
  const dt = ultimo === null ? 0 : Math.min(agora - ultimo, 64) / 1000;
  ultimo = agora;
  tempo += dt;
  mouse.forca += (mouse.alvo - mouse.forca) * Math.min(dt * 6, 1);
  desenhar();
  ritmo();
}

function ritmo() {
  if (gl && naTela && !pausada && !document.hidden && !movimentoReduzido.matches) {
    pedido ||= requestAnimationFrame(andar);
  } else {
    cancelAnimationFrame(pedido);
    pedido = 0;
    ultimo = null;
  }
}

/** Solta uma onda do centro para fora. */
export function soltarOnda() {
  ondas[proximaOnda] = tempo;
  proximaOnda = (proximaOnda + 1) % ONDAS;
}

export function pausarEspiral(sim) {
  pausada = sim;
  ritmo();
}

montar();
if (gl) {
  new ResizeObserver(medir).observe(canvas);
  document.fonts.ready.then(medir);
  new IntersectionObserver(([entrada]) => {
    naTela = entrada.isIntersecting;
    ritmo();
  }).observe(canvas);
  document.addEventListener('visibilitychange', ritmo);
  movimentoReduzido.addEventListener('change', () => {
    desenhar();
    ritmo();
  });
  const hero = canvas.parentElement;
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const caixa = canvas.getBoundingClientRect();
    mouse.x = e.clientX - caixa.left;
    mouse.y = e.clientY - caixa.top;
    mouse.alvo = 1;
  });
  hero.addEventListener('pointerleave', () => { mouse.alvo = 0; });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    gl = null;
    ritmo();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    montar();
    medir();
    ritmo();
  });
}

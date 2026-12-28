// O que a pessoa muda em Configurações, gravado no cadastro (onboarding.dados): perfil e avisos em dados.perfil, marca em dados.marca.
// Cada função devolve o cadastro novo, ou null se algo veio fora do formato. Só muda os campos que vieram.
const IMAGEM = /^data:image\/(png;base64,iVBOR|jpeg;base64,\/9j\/)[A-Za-z0-9+/]+=*$/;
const MAX_FOTO = 6e4, MAX_LOGO = 9e4; // o pedido inteiro tem limite de 100 mil caracteres (readBody)
const TONS = ['próximo', 'direto', 'leve']; // os mesmos da criação da conta
const AVISOS = ['navegador', 'painel', 'publicado', 'erro', 'perdido'];

const limpo = (s, max) => String(s).replace(/\s+/g, ' ').trim().slice(0, max);
const imagem = (s, max) => s === '' || (typeof s === 'string' && s.length <= max && IMAGEM.test(s));
const objeto = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

// Nome vazio volta ao do login; foto vazia tira a do login; telefone vai com DDD
function comPerfil(dados, novo) {
  const perfil = { ...((dados && dados.perfil) || {}) };
  if ('nome' in novo) {
    perfil.nome = limpo(novo.nome, 60);
    if (!perfil.nome) delete perfil.nome;
  }
  if ('telefone' in novo) {
    if (!/^(\d{10,11})?$/.test(novo.telefone)) return null;
    perfil.telefone = String(novo.telefone);
  }
  if ('foto' in novo) {
    if (!imagem(novo.foto, MAX_FOTO)) return null;
    perfil.foto = novo.foto;
  }
  if ('avisos' in novo) {
    if (!objeto(novo.avisos) || Object.entries(novo.avisos).some(([k, v]) => !AVISOS.includes(k) || typeof v !== 'boolean')) return null;
    perfil.avisos = { ...perfil.avisos, ...novo.avisos };
  }
  return { ...(dados || {}), perfil };
}

function linkValido(s) {
  try { const u = new URL(s); return s.length <= 300 && /^https?:$/.test(u.protocol) && u.hostname.includes('.'); } catch { return false; }
}
function comMarca(dados, novo) {
  const marca = { ...((dados && dados.marca) || {}) };
  if ('nome' in novo) marca.nome = limpo(novo.nome, 40);
  if ('frase' in novo) marca.frase = limpo(novo.frase, 160);
  if ('link' in novo) {
    if (novo.link !== '' && !(typeof novo.link === 'string' && linkValido(novo.link))) return null;
    marca.link = novo.link;
  }
  if ('cores' in novo) {
    if (!Array.isArray(novo.cores) || novo.cores.length > 5 || novo.cores.some((c) => typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c))) return null;
    marca.cores = novo.cores;
  }
  if ('tom' in novo) {
    if (!Array.isArray(novo.tom) || novo.tom.some((t) => !TONS.includes(t))) return null;
    marca.tom = TONS.filter((t) => novo.tom.includes(t));
  }
  if ('logo' in novo) {
    if (!imagem(novo.logo, MAX_LOGO)) return null;
    marca.logo = novo.logo;
  }
  return marca.nome ? { ...(dados || {}), marca } : null; // sem nome, o painel entende que a marca não existe
}

// Os avisos vêm ligados até a pessoa desligar
const avisosDe = (dados) => { const a = (dados && dados.perfil && dados.perfil.avisos) || {}; return Object.fromEntries(AVISOS.map((k) => [k, a[k] !== false])); };

// Páginas abertas antes da troca ainda mandam só { nome }
const ehAjuste = (b) => objeto(b.perfil) || objeto(b.marca) || typeof b.nome === 'string';
const mudaAjustes = (dados, b) => (objeto(b.marca) ? comMarca(dados, b.marca) : comPerfil(dados, objeto(b.perfil) ? b.perfil : { nome: b.nome }));

module.exports = { TONS, avisosDe, mudaAjustes, ehAjuste };

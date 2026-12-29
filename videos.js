// /api/videos — os vídeos da conta, para aparecerem em qualquer navegador.
// O arquivo e a capa ficam no Storage do Supabase (bucket privado do TikTok, pasta <usuário>/biblioteca/);
// a lista com nome, agenda e publicação fica no cadastro (onboarding.dados.videos), que só esta API escreve.
//   GET  /api/videos                    { videos: [...] }
//   GET  /api/videos?ver=<id>           redireciona para o vídeo (link assinado, 1 hora)
//   GET  /api/videos?capa=<id>          redireciona para a capa
//   POST { envio: { id, tamanho, tipo, capaTipo } }  links assinados para o navegador subir o vídeo e a capa
//   POST { salva: [video, ...] }        grava (ou atualiza) os dados de cada vídeo
//   POST { apaga: [id, ...] }           tira da lista e apaga os arquivos
const { currentUser, readBody, lerOnboarding, salvarOnboarding, cookieGravou, env } = require('./auth');
const { storage, BUCKET, MAX_VIDEO } = require('./tiktok');
const { escolhas } = require('./publicacao');
const { dentro } = require('./permissoes');

const MAX_VIDEOS = 500;
const okId = (s) => /^[\w-]{1,48}$/.test(String(s || ''));
const EXT = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };
const EXT_CAPA = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' };
const pasta = (uid) => `${uid}/biblioteca`;
const caminho = (uid, v) => `${pasta(uid)}/${v.id}.${v.ext}`;
const caminhoCapa = (uid, v) => `${pasta(uid)}/${v.id}-capa.${v.capaExt}`;

// Só o que a página precisa para mostrar, agendar e marcar como publicado; o resto do objeto local fica no navegador.
const TEXTO = { nome: 200, titulo: 120, erro: 300, legenda: 2200 };
const NUMERO = ['tamanho', 'duracao', 'ar', 'criado', 'agendado', 'publicado', 'erroEm', 'mudou'];
// paraContas: contas do TikTok pedidas ao agendar pelo chat (chat-acoes.js) ou pelo Calendário
const LISTA = ['agendadoEm', 'publicadoEm', 'publicadoPor', 'paraContas'];
// O navegador manda o vídeo inteiro: o que ele não manda foi tirado (menos os arquivos, que só o envio troca)
function limpa(v, antes) {
  const o = { id: v.id };
  if (antes && antes.ext) o.ext = antes.ext;
  if (antes && antes.capaExt) o.capaExt = antes.capaExt;
  for (const [k, max] of Object.entries(TEXTO)) if (k in v) { if (typeof v[k] === 'string' && v[k]) o[k] = v[k].slice(0, max); else delete o[k]; }
  for (const k of NUMERO) if (k in v) { if (Number.isFinite(v[k]) && v[k]) o[k] = v[k]; else delete o[k]; }
  // publicado pode ser true (sem hora) nas versões antigas
  if (v.publicado === true) o.publicado = true;
  for (const k of LISTA) if (k in v) { const j = JSON.stringify(Array.isArray(v[k]) ? v[k] : typeof v[k] === 'string' ? [v[k]] : []); if (j.length <= 4000) o[k] = JSON.parse(j); }
  for (const k of ['fixado', 'semCapa']) if (k in v) { if (v[k]) o[k] = 1; else delete o[k]; }
  if (v.publicar) { const e = escolhas(v.publicar); if (e) o.publicar = e; }
  if (EXT[v.tipo]) o.ext = EXT[v.tipo];
  if (EXT_CAPA[v.capaTipo]) o.capaExt = EXT_CAPA[v.capaTipo];
  return o;
}

// O que o job de publicação grava (publicacao.js) o navegador não troca: a cópia dele pode ser de antes do envio.
const DO_JOB = ['tratado', 'publicando', 'publicado', 'publicadoEm', 'erro', 'erroEm'];
function protege(o, antes) {
  if (!antes || !antes.tratado) return o;
  // A conta fica mais nova que a cópia do navegador, para ele trazer o que o job gravou na próxima leitura
  const copia = (ks) => { ks.forEach((k) => { if (k in antes) o[k] = antes[k]; else delete o[k]; }); o.mudou = Math.max(o.mudou || 0, antes.mudou || 0) + 1; };
  // Enviando ou já publicado pelo job: o horário e as escolhas também ficam como estavam
  if (typeof antes.publicando === 'number' || antes.publicado) { copia([...DO_JOB, 'agendado', 'publicar']); return o; }
  // Deu erro: outro horário é uma tentativa nova, e publicar à mão vale
  if (o.agendado !== antes.tratado || (o.publicado && !antes.publicado)) { delete o.tratado; if (!o.publicado) { delete o.erro; delete o.erroEm; } return o; }
  copia(DO_JOB);
  return o;
}

// A lista com os vídeos mandados pelo navegador gravados por cima
function junta(lista, salva) {
  const novos = lista.slice();
  for (const v of salva.slice(0, 100)) {
    if (!v || !okId(v.id)) continue;
    const i = novos.findIndex((x) => x.id === v.id), o = protege(limpa(v, novos[i]), novos[i]);
    if (!o.ext) continue; // só entra na lista o vídeo cujo arquivo já subiu
    if (i > -1) novos[i] = o; else if (novos.length < MAX_VIDEOS) novos.push(o);
  }
  return novos;
}

const sj = (res, st, o, extra = {}) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra }); res.end(JSON.stringify(o)); };

async function assina(c) {
  const s = await storage(`/object/sign/${BUCKET}/${c}`, { method: 'POST', body: JSON.stringify({ expiresIn: 3600 }) });
  return s.ok && s.body && s.body.signedURL ? env().url + '/storage/v1' + s.body.signedURL : '';
}
async function linkEnvio(c) {
  const s = await storage(`/object/upload/sign/${BUCKET}/${c}`, { method: 'POST', headers: { 'x-upsert': 'true' }, body: '{}' });
  return s.ok && s.body && s.body.url ? env().url + '/storage/v1' + s.body.url : '';
}

async function api(req, res) {
  const cu = await currentUser(req);
  const cookies = cu && cu.cookie ? [cu.cookie] : [];
  if (!cu) return sj(res, 401, { erro: 'Sua sessão expirou. Entre de novo.' });
  const uid = cu.user.id;
  const ob = await lerOnboarding(cu);
  if (!ob.ok || !ob.linha) return sj(res, 409, { erro: 'conta sem cadastro' }, cookies.length ? { 'set-cookie': cookies } : {});
  const dados = ob.linha.dados || {};
  const lista = Array.isArray(dados.videos) ? dados.videos : [];
  const acha = (id) => lista.find((v) => v.id === id);

  if (req.method === 'GET') {
    const q = new URL(req.url, 'http://x').searchParams, id = q.get('ver') || q.get('capa');
    if (!id) return sj(res, 200, { videos: lista }, cookies.length ? { 'set-cookie': cookies } : {});
    const v = okId(id) && acha(id), c = v && (q.has('ver') ? v.ext && caminho(uid, v) : v.capaExt && caminhoCapa(uid, v));
    const url = c && (await assina(c));
    if (!url) return sj(res, 404, { erro: 'Vídeo não encontrado.' });
    res.writeHead(302, { location: url, 'cache-control': 'private, max-age=3000', ...(cookies.length ? { 'set-cookie': cookies } : {}) });
    return res.end();
  }
  if (req.method !== 'POST') return sj(res, 405, {});
  const b = await readBody(req, 4e5);
  const grava = async (videos) => {
    const r = await salvarOnboarding(cu, { passo: ob.linha.passo, dados: { ...dados, videos } });
    if (!r.ok) console.error('[videos] não consegui gravar:', r.status, JSON.stringify(r.body).slice(0, 200));
    sj(res, r.ok ? 200 : 503, { ok: r.ok }, { 'set-cookie': [...cookies, cookieGravou(req)] });
  };

  if (b.envio) {
    const e = b.envio, ext = EXT[e.tipo], capaExt = EXT_CAPA[e.capaTipo];
    if (!okId(e.id)) return sj(res, 400, { erro: 'Vídeo inválido.' });
    if (!ext) return sj(res, 415, { erro: 'Use um vídeo MP4, MOV ou WEBM.' });
    if (!(Number(e.tamanho) > 0) || e.tamanho > MAX_VIDEO) return sj(res, 413, { erro: 'O vídeo precisa ter até 50 MB.' });
    if (!acha(e.id) && lista.length >= MAX_VIDEOS) return sj(res, 409, { erro: 'Limite de vídeos da conta.' });
    const v = { id: e.id, ext, capaExt };
    const [video, capa] = await Promise.all([linkEnvio(caminho(uid, v)), capaExt ? linkEnvio(caminhoCapa(uid, v)) : '']);
    if (!video) return sj(res, 503, { erro: 'Não deu para preparar o envio agora.' });
    return sj(res, 200, { video, capa }, cookies.length ? { 'set-cookie': cookies } : {});
  }
  if (Array.isArray(b.salva)) return grava(junta(lista, b.salva.map((v) => dentro(v, dados.permissao))));
  if (Array.isArray(b.apaga)) {
    const ids = b.apaga.filter(okId), sai = lista.filter((v) => ids.includes(v.id));
    const arquivos = sai.flatMap((v) => [v.ext && caminho(uid, v), v.capaExt && caminhoCapa(uid, v)].filter(Boolean));
    if (arquivos.length) await storage(`/object/${BUCKET}`, { method: 'DELETE', body: JSON.stringify({ prefixes: arquivos }) });
    return grava(lista.filter((v) => !ids.includes(v.id)));
  }
  sj(res, 400, { erro: 'Pedido inválido.' });
}

module.exports = { api, junta, okId, EXT, EXT_CAPA };

// Servidor local do Perseu: imita o que a Vercel faz (ver vercel.json).
//   - arquivos estáticos de ./site, com /login servindo login.html (cleanUrls)
//   - funções de ./api para o login e /painel
//   - páginas que não existem: 404.html (que leva ao /login)
// Uso: node server.js   (ou: npm run dev)
const http = require('http');
const fs = require('fs');
const path = require('path');
// Chaves em .env (fora do Git). Numa worktree (.claude/worktrees/<nome>) o .env não vem junto:
// sem um .env próprio, usa o da pasta principal do projeto.
const ENV_FILE = [
  path.join(__dirname, '.env'),
  path.join(__dirname.replace(/[\\/]\.claude[\\/]worktrees[\\/][^\\/]+$/, ''), '.env'),
].find((f) => fs.existsSync(f));
if (ENV_FILE) { try { process.loadEnvFile(ENV_FILE); } catch (e) { console.error('Não consegui ler', ENV_FILE, e.message); } }

const PORT = Number(process.env.PORT || 4321);
const ROOT = path.join(__dirname, 'site');
const auth = require('./auth');

const routes = {
  '/api/auth/google': require('./api/auth/[acao]'),
  '/api/auth/session': require('./api/auth/[acao]'),
  '/api/auth/senha': require('./api/auth/[acao]'),
  '/api/auth/sair': require('./api/auth/[acao]'),
  '/api/auth/tiktok': require('./api/auth/[acao]'),
  '/api/auth/tiktok/callback': require('./api/auth/[acao]'),
  '/api/auth/tiktok-sair': require('./api/auth/[acao]'),
  '/api/auth/tiktok-criador': require('./api/auth/[acao]'),
  '/api/auth/tiktok-envio': require('./api/auth/[acao]'),
  '/api/auth/tiktok-publicar': require('./api/auth/[acao]'),
  '/api/auth/tiktok-status': require('./api/auth/[acao]'),
  '/api/auth/tiktok-permissao': require('./api/auth/[acao]'),
  '/api/auth/tiktok-agendados': require('./api/auth/[acao]'),
  '/api/auth/metricas': require('./api/auth/[acao]'),
  '/api/videos': require('./api/auth/[acao]'),
  '/api/auth/assinatura': require('./api/auth/[acao]'),
  '/api/auth/asaas': require('./api/auth/[acao]'),
  '/api/auth/admin-usuario': require('./api/auth/[acao]'),
  '/api/auth/admin-reembolso': require('./api/auth/[acao]'),
  '/api/auth/suporte': require('./api/auth/[acao]'),
  '/api/auth/admin-suporte': require('./api/auth/[acao]'),
  '/painel': require('./api/painel'),
  '/painel/agentes': require('./api/painel'),
  '/painel/configuracoes': require('./api/painel'),
  '/painel/calendario': require('./api/painel'),
  '/painel/suporte': require('./api/painel'),
  '/painel/videos': require('./api/painel'),
  '/painel/contas': require('./api/painel'),
  '/painel/novo': require('./api/painel'),
  '/painel/metricas': require('./api/painel'),
  '/painel/conteudos': require('./api/painel'),
  '/painel/planos': require('./api/painel'),
  '/painel/chat': require('./api/painel'),
  '/api/chat': require('./api/chat'),
  '/api/tiktok': require('./api/tiktok'),
  '/comecar': require('./api/comecar'),
  '/api/onboarding': require('./api/onboarding'),
  '/api/ler-link': require('./api/ler-link'),
  '/admin': require('./api/admin'),
  '/api/track': require('./api/track'),
  '/api/eu': require('./api/eu'),
};

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.otf': 'font/otf', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml', '.mp4': 'video/mp4', '.webm': 'video/webm',
};
const SPECIAL_TYPES = { 'opengraph-image': 'image/png', 'twitter-image': 'image/png' };

function staticFile(pathname) {
  const clean = decodeURIComponent(pathname).replace(/\/+$/, '') || '/';
  const base = path.join(ROOT, clean);
  if (!base.startsWith(ROOT)) return null;
  for (const f of [base, base + '.html', path.join(base, 'index.html')]) {
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
  return null;
}

function serve(req, res, file, status = 200) {
  const type = TYPES[path.extname(file).toLowerCase()] || SPECIAL_TYPES[path.basename(file)] || 'application/octet-stream';
  // Como na Vercel: fontes e arquivos com ?pub= (arquivo.js) ficam guardados no navegador; o resto só baixa de novo se mudou
  const { mtimeMs, size } = fs.statSync(file), etag = `"${Math.round(mtimeMs)}-${size}"`;
  const headers = { 'content-type': type, etag, 'cache-control': type.startsWith('font/') ? 'public, max-age=2592000' : /[?&]pub=/.test(req.url) ? 'public, max-age=31536000, immutable' : 'no-cache' };
  if (status === 200 && req.headers['if-none-match'] === etag) { res.writeHead(304, headers); return res.end(); }
  res.writeHead(status, headers);
  fs.createReadStream(file).pipe(res);
}

// Conta de mentira das páginas /painel-previa, gravada em .previa/ (fora do git) para sobreviver a um reinício:
// sem isso a lista voltava vazia e a sincronização do navegador apagava os vídeos que ele já tinha mandado.
const PASTA_PREVIA = path.join(__dirname, '.previa');
const ARQUIVOS_PREVIA = path.join(PASTA_PREVIA, 'arquivos');
const lePrevia = (nome, padrao) => { try { return JSON.parse(fs.readFileSync(path.join(PASTA_PREVIA, nome), 'utf8')); } catch { return padrao; } };
const gravaPrevia = (nome, o) => { fs.mkdirSync(ARQUIVOS_PREVIA, { recursive: true }); fs.writeFileSync(path.join(PASTA_PREVIA, nome), JSON.stringify(o)); };
let previa = lePrevia('dados.json', {});
const tiposPrevia = lePrevia('tipos.json', {}); // vídeos e capas da prévia: id → tipo; o conteúdo fica em .previa/arquivos/<id>
const PLANO_PREVIA = { escolhido: 'pro', status: 'ativo' };
function mudaPrevia(novo) { previa = novo; gravaPrevia('dados.json', previa); }
async function videosPrevia(req, res, q) {
  const V = require('./videos'), lista = previa.videos || [];
  const sj = (st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  const id = q.get('ver') || q.get('capa') || q.get('put');
  if (req.method === 'PUT' && V.okId(id)) {
    const partes = [];
    for await (const p of req) partes.push(p);
    gravaPrevia('tipos.json', Object.assign(tiposPrevia, { [id]: req.headers['content-type'] }));
    fs.writeFileSync(path.join(ARQUIVOS_PREVIA, id), Buffer.concat(partes));
    return sj(200, {});
  }
  if (req.method === 'GET') {
    if (!id) return sj(200, { videos: lista });
    const nome = q.has('capa') ? id + '-capa' : id;
    if (!Object.hasOwn(tiposPrevia, nome)) return sj(404, {});
    let corpo;
    try { corpo = fs.readFileSync(path.join(ARQUIVOS_PREVIA, nome)); } catch { return sj(404, {}); }
    res.writeHead(200, { 'content-type': tiposPrevia[nome], 'content-length': corpo.length });
    return res.end(corpo);
  }
  const b = await auth.readBody(req, 4e5);
  if (b.envio && V.okId(b.envio.id)) return sj(200, { video: '/api/videos-previa?put=' + b.envio.id, capa: b.envio.capaTipo ? '/api/videos-previa?put=' + b.envio.id + '-capa' : '' });
  if (Array.isArray(b.salva)) { mudaPrevia({ ...previa, videos: V.junta(lista, b.salva) }); return sj(200, { ok: true }); }
  if (Array.isArray(b.apaga)) {
    b.apaga.filter(V.okId).forEach((i) => [i, i + '-capa'].forEach((n) => { delete tiposPrevia[n]; fs.rmSync(path.join(ARQUIVOS_PREVIA, n), { force: true }); }));
    gravaPrevia('tipos.json', tiposPrevia);
    mudaPrevia({ ...previa, videos: lista.filter((v) => !b.apaga.includes(v.id)) });
    return sj(200, { ok: true });
  }
  sj(400, {});
}
async function handle(req, res) {
  const { pathname } = new URL(req.url, 'http://x');
  // Mesma regra do vercel.json: quem já tem o painel não passa pela página inicial.
  if (pathname === '/' && /(?:^|; )perseu_painel=1(?:;|$)/.test(req.headers.cookie || '')) return auth.redirect(res, '/painel');
  if (routes[pathname]) return routes[pathname](req, res);
  // Só no servidor local: prévia do painel sem login, com um usuário de exemplo.
  if (pathname === '/entrando-previa') { // a volta do login do Google, com uma sessão de mentira que demora 1,8 s
    const mentira = "<script>history.replaceState(null,'','?de=/painel-previa#access_token=previa');window.fetch=()=>new Promise((r)=>setTimeout(()=>r({ok:true}),1800))</script>";
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(require('./entrando').html.replace('<script>', () => mentira + '<script>'));
  }
  if (pathname === '/comecar-previa') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(require('./onboarding').render({ nome: 'Felipe', email: 'felipe@exemplo.com', estado: null, salvaNoServidor: false }));
  }
  if (pathname === '/admin-previa') {
    // Dados de exemplo só para ver a tela no computador; não existe na Vercel.
    const agora = Date.now(), h = (x) => new Date(agora - x * 3600e3).toISOString();
    const usuarios = [
      { id: 'u1', email: 'ana@exemplo.com', nome: 'Ana Exemplo', provedor: 'google', criado: h(50), ultimo: h(2), admin: true },
      { id: 'u2', email: 'bruno@exemplo.com', nome: 'Bruno Exemplo', provedor: 'google', criado: h(5), ultimo: h(5) },
      { id: 'u3', email: 'carla@exemplo.com', nome: 'Carla Exemplo', provedor: 'email', criado: h(2200), ultimo: h(20) },
      { id: 'u4', email: 'davi@exemplo.com', nome: 'Davi Exemplo', provedor: 'email', criado: h(900), ultimo: h(800), bloqueado: true },
    ];
    const onboarding = [
      { user_id: 'u1', passo: 11, concluido_em: h(48), atualizado_em: h(48), dados: { origem: 'instagram', marca: { nome: 'Zemly', cores: ['#ff2d2d'], tom: ['próximo'] }, time: ['socio@exemplo.com'], videos: [{ id: 'v1', nome: 'Três truques do app', criado: agora - 40 * 3600e3, agendado: agora + 20 * 3600e3 }, { id: 'v2', nome: 'Bastidores', criado: agora - 30 * 3600e3, agendado: agora - 10 * 3600e3, erro: 'O TikTok recusou o envio.', erroEm: agora - 10 * 3600e3 }], plano: { escolhido: 'pro', ciclo: 'mensal', status: 'ativa' } } },
      { user_id: 'u2', passo: 4, atualizado_em: h(4), dados: { origem: 'amigo' } },
    ];
    const contas = [
      { user_id: 'u1', nome: 'Zemly', escopos: 'user.info.basic,video.publish', conectado_em: h(47), refresh_expira_em: h(-9000) },
      { user_id: 'u2', nome: 'Bruno', escopos: 'user.info.basic', conectado_em: h(4), refresh_expira_em: h(1) },
    ];
    const publicacoes = [{ user_id: 'u1', video_id: 'v2', nome: 'Zemly', usuario: 'zemly', estado: 'falhou', erro: 'O TikTok recusou o envio.', agendado: agora - 10 * 3600e3, criado_em: h(10) }];
    const dia = (x) => new Date(agora + x * 864e5).toISOString().slice(0, 10);
    const assinaturas = [
      { id: 'a1', user_id: 'u1', plano: 'pro', ciclo: 'mensal', contas: 1, valor: 249, forma: 'cartao', estado: 'ativa', pago_de: dia(-10), pago_ate: dia(20), pago_em: h(40 * 24), cobra: 249 },
      { id: 'a2', user_id: 'u3', plano: 'plus', ciclo: 'anual', contas: 1, valor: 4490, forma: 'pix', estado: 'ativa', pago_de: dia(-90), pago_ate: dia(275), pago_em: h(90 * 24), cobra: 4490 },
      { id: 'a3', user_id: 'u2', plano: 'basic', ciclo: 'mensal', contas: 1, valor: 27, forma: 'pix', estado: 'ativa', pago_de: dia(-2), pago_ate: dia(28), pago_em: h(48), cobra: 27 },
      { id: 'a4', user_id: 'u4', plano: 'pro', ciclo: 'mensal', contas: 1, valor: 249, forma: 'cartao', estado: 'cancelada', pago_de: dia(-25), pago_ate: dia(5), pago_em: h(25 * 24) },
      ...[1, 6, 26, 30, 80, 200, 330, 800, 900, 1100].map((x, i) => ({ id: 'b' + i, user_id: 'u3', plano: 'basic', ciclo: 'mensal', contas: 1, valor: 27, forma: 'pix', estado: 'substituida', pago_de: dia(-x / 24), pago_ate: dia(30 - x / 24), pago_em: h(x) })),
    ];
    const reembolsos = [
      { id: 1, user_id: 'u3', email: 'carla@exemplo.com', valor: 249, estado: 'pedido', erro: '', aprovado_por: '', pedido_em: h(3) },
      { id: 2, user_id: null, email: 'elis@exemplo.com', valor: 27, estado: 'pedido', erro: 'O Asaas não devolveu: saldo insuficiente.', aprovado_por: 'admin@exemplo.com', pedido_em: h(20) },
      { id: 3, user_id: 'u4', email: 'davi@exemplo.com', valor: 449, estado: 'andamento', erro: '', aprovado_por: 'admin@exemplo.com', pedido_em: h(40) },
      { id: 4, user_id: null, email: 'antigo@exemplo.com', valor: 27, estado: 'reembolsado', erro: '', aprovado_por: 'admin@exemplo.com', pedido_em: h(300), reembolsado_em: h(290) },
    ];
    for (const u of usuarios) u.reembolsoAte = require('./reembolso').prazo(assinaturas.filter((l) => l.user_id === u.id));
    const uso = Array.from({ length: 60 }, (_, i) => ({ user_id: ['u1', 'u1', 'u3', 'u2'][i % 4], criado_em: h(i * i / 6), entrada: 1800 + i * 10, saida: 240 + i * 3 }));
    const paginas = ['/', '/', '/login', '/ajuda', '/painel', '/comecar'];
    const visitas = Array.from({ length: 40 }, (_, i) => ({ criado_em: h(i % 5 ? i * 7 : i * 1.4), caminho: paginas[i % 6], origem: i % 3 ? 'https://www.instagram.com/' : null, visitante: 'v' + (i % 9), email: i % 5 === 0 ? 'ana@exemplo.com' : null, pais: i % 7 ? 'Brasil' : 'Outro' }));
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(require('./admin').render({ usuarios, onboarding, visitas, contas, publicacoes, agentes: [{ user_id: 'u1', nome: 'Lulu' }], assinaturas, uso, reembolsos, suporte: await require('./suporte-previa').lista(), cobranca: true, acoes: '/api/admin-previa', acoesSuporte: '/api/admin-suporte-previa', avisos: [] }, 'admin@exemplo.com'));
  }
  if (pathname === '/api/suporte-previa') return require('./suporte-previa').daPessoa(req, res, req.method === 'POST' ? await auth.readBody(req) : {});
  if (pathname === '/api/admin-suporte-previa') return require('./suporte-previa').daEquipe(res, await auth.readBody(req));
  if (pathname === '/api/admin-previa') { res.writeHead(409, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ erro: 'Na prévia nada é salvo.' })); }
  // Chat da prévia: mesma IA, sem login, com uma marca de exemplo.
  if (pathname === '/api/chat-previa') return require('./chat').api(req, res, { previa: true, videosPrevia: previa.videos || [], gravaPrevia: (videos) => mudaPrevia({ ...previa, videos }) });
  // Vídeos da prévia: a mesma API de videos.js, com os arquivos na memória do servidor.
  if (pathname === '/api/videos-previa') return videosPrevia(req, res, new URL(req.url, 'http://x').searchParams);
  // Agentes criados na prévia: ficam na memória até o servidor reiniciar.
  if (pathname === '/api/onboarding-previa' && req.method === 'POST') {
    const b = await auth.readBody(req);
    const ajustes = require('./ajustes');
    const m = ajustes.ehAjuste(b) ? ((dados) => ({ st: dados ? 200 : 400, corpo: { ok: !!dados }, dados }))(ajustes.mudaAjustes(previa, b))
      : require('./agentes').mudaAgentes(previa, b, require('./planos').limitesDe(previa.plano || PLANO_PREVIA).agentes) || { st: 400, corpo: {} };
    if (m.dados) mudaPrevia(m.dados);
    res.writeHead(m.st, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify(m.corpo));
  }
  // Leitura do perfil do TikTok na prévia (sem login)
  if (pathname === '/api/tiktok-previa') return require('./tiktok').perfil(req, res, { previa: true });
  if (pathname === '/api/metricas-previa') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end(JSON.stringify(require('./metricas-exemplo').exemplo())); }
  if (/^\/painel-previa(\/(novo|metricas|conteudos|planos|agentes|videos|contas|chat|configuracoes|calendario|suporte))?$/.test(pathname)) {
    const pagina = ({ configuracoes: 'config', conteudos: 'postados' })[pathname.split('/')[2]] || pathname.split('/')[2] || 'novo';
    if (pagina === 'agentes' && require('./agentes').vaiParaConversa(previa, new URL(req.url, 'http://x').searchParams)) return auth.redirect(res, '/painel-previa/chat?agentes=1');
    // Na prévia de Contas entra o plano Pro, para ver as 2 vagas.
    const dados = { ...previa, ...(pagina === 'calendario' && !previa.plano && { plano: PLANO_PREVIA }), ...(pagina === 'contas' && { plano: PLANO_PREVIA }) };
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(require('./painel').render({ nome: 'Felipe', email: 'felipe@exemplo.com', base: '/painel-previa', pagina, dados, criada: '2026-04-11T12:00:00Z', acesso: 'email' }));
  }
  const file = staticFile(pathname);
  if (file) return serve(req, res, file);
  console.log('404:', req.url);
  serve(req, res, path.join(ROOT, '404.html'), 404);
}

http.createServer((req, res) => {
  handle(req, res).catch((e) => { console.error(req.url, e); res.writeHead(500); res.end(); });
}).listen(PORT, () => {
  console.log(`Perseu em http://localhost:${PORT}`);
  console.log(ENV_FILE ? `Variáveis de ${ENV_FILE}` : 'Nenhum .env encontrado');
  console.log(auth.configured() ? 'Login Supabase: configurado' : 'Login Supabase: falta SUPABASE_URL e SUPABASE_ANON_KEY no .env');
  if (!(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()) console.log('Criar conta: falta SUPABASE_SERVICE_ROLE_KEY no .env');
});

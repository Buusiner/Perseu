// A regra do que deu certo. Só compara vídeos da mesma conta, para uma conta grande não apagar uma pequena:
//   - entram os vídeos dos últimos 90 dias com 3 dias ou mais no ar (antes disso o número ainda sobe muito);
//   - a conta precisa de 5 vídeos assim, senão nada é concluído sobre ela;
//   - deu certo: 50% ou mais acima da média de visualizações dos OUTROS vídeos da conta, com 100 visualizações no mínimo.
// A página Métricas mostra esta regra com os mesmos números (REGRA).
const DIA = 864e5;
const REGRA = { dias: 90, noAr: 3, minVideos: 5, acima: 50, minViews: 100 };

const soma = (l, k) => l.reduce((t, p) => t + p[k], 0);
const legendaChave = (t) => String(t || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const postDaUrl = (url) => (String(url || '').match(/\/video\/(\d+)/) || [])[1];

// Junta os posts que são o mesmo vídeo em contas diferentes: pelo envio do Perseu (envios = linhas de tiktok_publicacoes)
// ou, sem ele, pela mesma legenda com a mesma duração.
function agrupa(contas, envios) {
  const doPerseu = new Map(envios.map((e) => [`${e.open_id} ${postDaUrl(e.url)}`, e.video_id]));
  const grupos = new Map(), poe = (k, conta, p) => { if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push({ conta, p }); };
  const pai = new Map(); // legenda+duração → vídeo do Perseu, para o post feito à mão entrar no mesmo grupo
  const todos = contas.flatMap((c) => c.posts.map((p) => {
    const legenda = legendaChave(p.texto), igual = legenda.length >= 10 && p.seg ? `l:${legenda} ${Math.round(p.seg)}` : '';
    // As urls antigas da fila foram gravadas com o id arredondado pelo JavaScript
    const video = doPerseu.get(`${c.open_id} ${p.id}`) || doPerseu.get(`${c.open_id} ${Number(p.id)}`);
    if (video && igual && !pai.has(igual)) pai.set(igual, `v:${video}`);
    return { conta: c.open_id, p, k: video ? `v:${video}` : '', igual };
  }));
  for (const { conta, p, k, igual } of todos) { const chave = k || pai.get(igual) || igual; if (chave) poe(chave, conta, p); }
  for (const [k, l] of grupos) if (new Set(l.map((x) => x.conta)).size > 1) l.forEach((x) => { x.p.grupo = k; });
}

// Devolve as contas com base = { n, media } e, em cada vídeo, maduro, acima (% sobre a média dos outros), certo e grupo.
function analisa(contas, envios = [], agora = Date.now()) {
  const novas = contas.map((c) => {
    const posts = c.posts.map((p) => ({ ...p, maduro: agora - p.em >= REGRA.noAr * DIA }));
    const base = posts.filter((p) => p.maduro && agora - p.em <= REGRA.dias * DIA), n = base.length, total = soma(base, 'views');
    if (n >= REGRA.minVideos) {
      for (const p of base) {
        p.outros = Math.round((total - p.views) / (n - 1));
        if (!p.outros) continue;
        p.acima = Math.round((p.views / p.outros - 1) * 100);
        p.certo = p.acima >= REGRA.acima && p.views >= REGRA.minViews;
      }
    }
    return { ...c, posts, base: { n, media: n ? Math.round(total / n) : 0 } };
  });
  agrupa(novas, envios);
  return novas;
}

module.exports = { analisa, REGRA };

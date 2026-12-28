// Página do atendimento (/painel/suporte?p=<id>): a conversa com a equipe do Perseu. Quem responde é gente, pelo /admin; a IA não entra aqui.
const { MAX_TEXTO } = require('./suporte');
const { azulejo } = require('./painel-lateral');

const css = `
.app.suporte{height:100dvh}.app.suporte .principal{overflow:hidden}
.sp{--coluna:680px;flex:1;min-height:0;display:flex;flex-direction:column}.sp [hidden]{display:none}
.sp-cab{display:flex;align-items:center;gap:var(--s-3);flex:none;width:100%;max-width:calc(var(--coluna) + 2*var(--s-5));margin:0 auto;padding:var(--s-3) var(--s-5) var(--s-4)}
.sp-cab>div{flex:1;min-width:0}.sp-cab h1{margin:0;overflow:hidden;color:var(--text-forte);font-size:16px;font-weight:600;line-height:22px;text-overflow:ellipsis;white-space:nowrap}
.sp-cab p{margin:0;color:var(--text-3);font-size:13px;line-height:18px}
.sp-bt{display:inline-flex;align-items:center;justify-content:center;flex:none;height:34px;padding:0 var(--s-3);border:1px solid var(--line-strong);border-radius:var(--r-botao);background:var(--bg-elev);color:var(--text-forte);font-size:13px;font-weight:500}.sp-bt:hover{background:var(--bg-elev-2)}.sp-bt:disabled{opacity:.6;cursor:default}
.sp-rolo{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.sp-lista{display:flex;flex-direction:column;gap:var(--s-2);max-width:calc(var(--coluna) + 2*var(--s-5));margin:0 auto;padding:var(--s-2) var(--s-5) var(--s-5)}
.sp-dia{margin:var(--s-4) 0 var(--s-3);color:var(--fala-hora);font-size:13px;line-height:18px;text-align:center}
.sp-fala{display:grid;justify-items:start;gap:var(--s-1);max-width:80%}.sp-fala.eu{align-self:flex-end;justify-items:end}
.sp-fala p{margin:0;padding:var(--s-2) var(--s-4);border-radius:var(--r-card);background:var(--bg-elev-2);color:var(--fala-texto);font-size:15px;line-height:23px;white-space:pre-wrap;overflow-wrap:anywhere}.sp-fala.eu p{background:var(--fala-pessoa)}
.sp-fala small{color:var(--text-3);font-size:12px;line-height:16px}.sp-fala+.sp-fala:not(.segue){margin-top:var(--s-3)}
.sp-nota{margin:var(--s-4) 0 0;color:var(--text-3);font-size:13px;line-height:18px;text-align:center;text-wrap:balance}
.sp-pe{flex:none;padding:0 var(--s-5) var(--s-4)}
.sp-pe form{display:flex;align-items:flex-end;gap:var(--s-2);max-width:var(--coluna);margin:0 auto;padding:var(--s-2);border:1px solid var(--line-strong);border-radius:var(--r-moldura);background:var(--bg-elev);box-shadow:var(--sombra-neutra)}
.sp-pe form:focus-within{border-color:var(--azul)}
.sp-pe textarea{flex:1;min-width:0;height:40px;max-height:200px;padding:var(--s-2) var(--s-3);border:0;outline:0;resize:none;background:none;color:var(--text-forte);font-size:15px;line-height:24px}.sp-pe textarea::placeholder{color:var(--text-3);opacity:1}
.sp-env{display:grid;place-items:center;flex:none;width:40px;height:40px;border-radius:50%;background:var(--azul-fundo);color:var(--text-forte)}.sp-env svg{width:19px;height:19px}.sp-env:hover:not(:disabled){opacity:.88}.sp-env:disabled{background:var(--bg-elev-2);color:var(--text-3);cursor:default}
.sp-recado{max-width:var(--coluna);margin:0 auto;padding:0 var(--s-3) var(--s-2);color:var(--erro);font-size:13px;line-height:18px}.sp-recado:empty{display:none}
.sp-vazio{display:grid;place-content:center;justify-items:center;gap:var(--s-3);flex:1;padding:var(--s-5);text-align:center;color:var(--text-2)}
.sp-vazio .su-av{width:56px;height:56px}.sp-vazio h2{margin:0;color:var(--text-forte);font-size:20px;font-weight:600;line-height:26px}.sp-vazio p{max-width:340px;margin:0;line-height:21px;text-wrap:balance}
.sp :is(.sp-bt,.sp-env):focus-visible{outline:0;box-shadow:var(--anel-foco)}
@media (max-width:800px){.app.suporte .principal{height:100dvh}.sp-cab{flex-wrap:wrap;gap:var(--s-2) var(--s-3);padding:var(--s-2) var(--s-4) var(--s-3)}.sp-cab>div{flex-basis:calc(100% - 60px)}.sp-cab .sp-bt{margin-left:46px}.sp-lista{padding:var(--s-2) var(--s-4) var(--s-4)}.sp-fala{max-width:88%}.sp-pe{padding:0 10px 10px}.sp-pe textarea{font-size:16px}}`;

const html = (base) => `
    <div class="sp" id="sp">
      <div class="sp-vazio" id="sp-vazio"><span class="su-av">${azulejo('suporte', 'sp-vazio')}</span><h2 id="sp-vazio-tit" role="status">Carregando…</h2><p id="sp-vazio-txt"></p><a class="sp-bt" id="sp-novo" href="${base}/configuracoes#suporte" target="_top" hidden>Abrir um atendimento</a></div>
      <header class="sp-cab" hidden><span class="su-av">${azulejo('suporte', 'sp-cab')}</span><div><h1 id="sp-tit"></h1><p id="sp-meta"></p></div><button class="sp-bt" id="sp-resolve" type="button">Marcar como resolvido</button></header>
      <div class="sp-rolo" id="sp-rolo" tabindex="-1" hidden><div class="sp-lista" id="sp-lista" role="log" aria-label="Mensagens do atendimento"></div></div>
      <div class="sp-pe" hidden><p class="sp-recado" id="sp-recado" role="alert"></p>
        <form id="sp-forma"><textarea id="sp-texto" rows="1" maxlength="${MAX_TEXTO}" placeholder="Mensagem para a equipe" aria-label="Mensagem para a equipe"></textarea>
          <button class="sp-env" aria-label="Enviar" title="Enviar" disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></form></div>
    </div>`;

// Roda no navegador
function conversa(INTERVALO) {
  var S = window.perseuSuporte, $ = function (id) { return document.getElementById(id); }, partes = document.querySelectorAll('#sp>:not(.sp-vazio)');
  var id = new URLSearchParams(location.search).get('p'), estado, ultima = 0, antes = null, enviando = false, relogio, nota = document.createElement('p');
  nota.className = 'sp-nota';

  function vazio(tit, txt, novo) {
    partes.forEach(function (e) { e.hidden = true; }); $('sp-vazio').hidden = false;
    $('sp-vazio-tit').textContent = tit; $('sp-vazio-txt').textContent = txt; $('sp-novo').hidden = !novo;
  }
  function diaDe(s) {
    var d = new Date(s), zero = function (x) { return new Date(x).setHours(0, 0, 0, 0); }, n = Math.round((zero(Date.now()) - zero(d)) / 864e5);
    return n === 0 ? 'Hoje' : n === 1 ? 'Ontem' : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function fala(m) {
    if (m.id <= ultima) return; ultima = m.id;
    var dia = diaDe(m.criado_em), e = document.createElement('div'), p = document.createElement('p'), h = document.createElement('small'), d;
    if (!antes || diaDe(antes.criado_em) !== dia) { d = document.createElement('p'); d.className = 'sp-dia'; d.textContent = dia; $('sp-lista').append(d); antes = null; }
    e.className = 'sp-fala' + (m.de === 'pessoa' ? ' eu' : '') + (antes && antes.de === m.de ? ' segue' : '');
    p.textContent = m.texto; h.textContent = (m.de === 'pessoa' ? 'Você' : 'Equipe Perseu') + ' · ' + new Date(m.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    e.append(p, h); $('sp-lista').append(e); antes = m;
  }
  function pinta(j) {
    var p = j.pedido, rolo = $('sp-rolo'), noFim = !antes || rolo.scrollHeight - rolo.scrollTop - rolo.clientHeight < 80, chegou = j.mensagens.some(function (m) { return m.id > ultima; }), mudou = chegou || p.estado !== estado;
    estado = p.estado;
    $('sp-vazio').hidden = true; partes.forEach(function (e) { e.hidden = false; });
    $('sp-tit').textContent = p.titulo;
    $('sp-meta').textContent = [S.assunto(p), S.dia(p.criado_em), S.numero(p), p.estado === 'aberto' ? 'Aberto' : 'Resolvido'].join(' · ');
    $('sp-resolve').hidden = p.estado !== 'aberto';
    j.mensagens.forEach(fala);
    nota.textContent = p.estado === 'resolvido' ? 'Atendimento resolvido. Se você escrever de novo, ele volta a abrir.' : p.ultima_de === 'pessoa' ? 'Recebemos a sua mensagem. A resposta chega aqui, e você pode sair desta página.' : '';
    if (chegou || nota.parentNode !== $('sp-lista')) $('sp-lista').append(nota);
    if (chegou && noFim) rolo.scrollTop = rolo.scrollHeight;
    return mudou;
  }
  function busca() {
    clearTimeout(relogio);
    return S.pede('?id=' + encodeURIComponent(id) + '&desde=' + ultima).then(function (j) {
      // A lateral acompanha a última mensagem, some quando o atendimento é resolvido e deixa de marcar a resposta como nova
      if (pinta(j)) S.busca().catch(function () {});
    }, function (e) {
      if (e.st === 404) { id = null; return vazio('Não achei esse atendimento', 'Ele pode ser de outra conta. Os seus ficam em Configurações, na seção Suporte.', true); }
      if (!ultima) vazio('Não deu para abrir', e.message, false);
    }).then(function () { clearTimeout(relogio); if (id && !document.hidden) relogio = setTimeout(busca, INTERVALO); });
  }

  var texto = $('sp-texto'), env = document.querySelector('.sp-env');
  function cabe() { env.disabled = enviando || !texto.value.trim(); texto.style.height = ''; texto.style.height = Math.min(200, Math.max(40, texto.scrollHeight)) + 'px'; }
  function manda(corpo, deu) {
    enviando = true; cabe(); $('sp-recado').textContent = '';
    corpo.id = id;
    return S.pede('', corpo).then(function () { if (deu) deu(); return busca(); }).then(function () { return S.busca().catch(function () {}); }, function (e) { $('sp-recado').textContent = e.message; })
      .then(function () { enviando = false; cabe(); });
  }
  texto.oninput = cabe;
  texto.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('sp-forma').requestSubmit(); } };
  $('sp-forma').onsubmit = function (e) {
    e.preventDefault(); if (env.disabled) return;
    var t = texto.value; $('sp-rolo').scrollTop = $('sp-rolo').scrollHeight;
    // O que a pessoa escreveu enquanto enviava continua na caixa
    manda({ texto: t }, function () { if (texto.value === t) texto.value = ''; });
  };
  $('sp-resolve').onclick = function () { var b = this; b.disabled = true; manda({ resolvido: true }).then(function () { b.disabled = false; texto.focus(); }); };
  document.addEventListener('visibilitychange', function () { if (id && !document.hidden) busca(); });

  if (id) return busca();
  // Sem ?p, abre o atendimento em aberto mais recente
  S.busca().then(function (l) {
    var p = l.filter(function (x) { return x.novo || x.estado === 'aberto'; })[0];
    if (!p) return vazio('Nenhum atendimento aberto', 'Conte o que aconteceu e a equipe do Perseu responde por aqui.', true);
    id = p.id; history.replaceState(null, '', location.pathname + '?p=' + id); S.abre(id); busca();
  }, function (e) { vazio('Não deu para abrir', e.message, false); });
}

const paginaSuporte = ({ base }) => ({ css, html: html(base), js: `<script>(${conversa.toString()})(6000);</script>` });

module.exports = { paginaSuporte };

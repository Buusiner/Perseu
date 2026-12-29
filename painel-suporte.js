// Página do atendimento (/painel/suporte?id=<id>): a mesma conversa do Chat, só que com a equipe do Perseu. Quem responde é gente, pelo /admin; a IA não entra aqui.
const { MAX_TEXTO } = require('./suporte');
const { avatarSuporte } = require('./painel-mascote');
const { botaoAbrir } = require('./painel-lateral');
const { ferramentas } = require('./painel-chat-lista');
const { css: cssChat, ditado, IC } = require('./painel-chat');
const { imagens, anexos } = require('./painel-chat-imagens');

const css = `${cssChat}
.app.suporte{height:100dvh}.app.suporte .principal{overflow:hidden}.app.moldura.suporte,.app.suporte :is(.lado,.lado-topo){background:var(--bg-lista)}
.app.suporte :is(.ch,.ch-vazio){--chat-fundo:var(--bg-fundo);--fala-pessoa:var(--bg-elev);flex:1;background:var(--chat-fundo)}
.app.suporte .ch-lista{position:relative}.sp-txt{white-space:pre-wrap}
.sp-fotos{display:flex;flex-wrap:wrap;gap:var(--s-2);color:var(--text-2);font-size:13px}.sp-fotos+.sp-txt{margin-top:var(--s-3)}.sp-fotos a{display:block;border-radius:var(--r-card);overflow:hidden}.sp-fotos a:focus-visible{outline:none;box-shadow:var(--anel-foco)}.sp-fotos img{display:block;max-width:100%;max-height:320px}.ch-eu .sp-fotos{justify-content:flex-end;max-width:73%}.ch-eu .sp-fotos img{max-height:220px}.ch-eu .sp-fotos+.ch-bolha{margin-top:var(--s-2)}
.sp-nota{margin:var(--s-5) 0 0;color:var(--text-2);font-size:13px;line-height:18px;text-align:center;text-wrap:balance}
.sp-info{margin:0;padding:var(--s-2) 10px;color:var(--text-2);font-size:13px;line-height:18px;white-space:pre-line}
.sp-recado{max-width:var(--coluna);margin:0 auto var(--s-2)}.sp-recado:empty{display:none}
.ch-vazio .ag-av{width:88px;height:88px}.ch-vazio .ag-av svg{width:100%;height:100%}.ch-vazio .mascote .corpo{fill:url(#m-pele)}
.ch-vazio p{max-width:340px;line-height:22px;text-wrap:balance}.ch-vazio [hidden]{display:none}.ch-vazio a:focus-visible{outline:none;box-shadow:var(--anel-foco)}
@media (min-width:801px){.ch #sp-resolve-menu{display:none}}`;

const html = (base) => `
    <div class="ch-vazio" id="sp-vazio">${avatarSuporte()}<h1 id="sp-vazio-tit" role="status">Carregando…</h1><p id="sp-vazio-txt"></p><a id="sp-novo" href="${base}/configuracoes#suporte" target="_top" hidden>Abrir um atendimento</a></div>
    <section class="ch" id="ch" aria-label="Conversa com o suporte" hidden>
      <header class="ch-cab">
        <div class="ch-lado">${botaoAbrir}<a class="topo-bt ch-volta" href="${base}/chat" target="_top" title="Todas as conversas" aria-label="Todas as conversas">${IC.volta}</a></div>
        <div class="ch-tit-w">
          <button class="ch-tit" id="ch-tit" type="button" aria-expanded="false" aria-controls="ch-menu">${avatarSuporte()}<span id="ch-tit-txt">Suporte</span>${IC.chev}</button>
          <div class="ch-menu" id="ch-menu" hidden>
            <p class="sp-info" id="sp-info"></p>
            <button type="button" class="sp-resolve" id="sp-resolve-menu">${IC.ok}<span>Marcar como resolvido</span></button>
            <a href="${base}/configuracoes#suporte" target="_top">${IC.mais}<span>Abrir outro atendimento</span></a>
          </div>
        </div>
        <div class="ch-lado"><button type="button" class="ch-ver sp-resolve">Marcar como resolvido</button></div>
      </header>
      <div class="ch-rolo" id="ch-rolo" tabindex="-1"><div class="ch-lista" id="ch-lista" role="log" aria-label="Mensagens do atendimento"></div></div>
      <div class="ch-pe">
        <p class="ch-erro sp-recado" id="sp-recado" role="alert"></p>
        <form class="ch-caixa" id="ch-form" autocomplete="off">
          <label class="ch-sr" for="ch-txt">Mensagem para o suporte</label>
          <textarea id="ch-txt" rows="1" maxlength="${MAX_TEXTO}" placeholder="Mensagem para o suporte"></textarea>
          <div class="ch-anexos" id="ch-anexos" hidden></div>
          <button class="ch-bt ch-mais" type="button" id="ch-mais" title="Anexar imagem" aria-label="Anexar imagem">${IC.mais}</button>
          <button class="ch-bt ch-mic" type="button" id="ch-mic" title="Falar" aria-label="Falar a mensagem" aria-pressed="false" hidden>${IC.mic}</button>
          <button class="ch-env" type="submit" id="ch-env" aria-label="Enviar" title="Enviar" disabled>${IC.sobe}</button>
        </form>
      </div>
    </section>`;

// Roda no navegador
function conversa(F, DITADO, IM, ANEXOS, ic, INTERVALO) {
  var S = window.perseuSuporte, el = F.el, $ = function (id) { return document.getElementById(id); };
  var lista = $('ch-lista'), rolo = $('ch-rolo'), ta = $('ch-txt'), env = $('ch-env'), tit = $('ch-tit'), menu = $('ch-menu'), resolve = document.querySelectorAll('.sp-resolve');
  var id = new URLSearchParams(location.search).get('id'), estado, ultima = 0, ultimaHora = 0, enviando = false, perto = true, saindo = [], relogio, nota = el('p', 'sp-nota');
  var calmo = matchMedia('(prefers-reduced-motion:reduce)');

  function vazio(titulo, txt, novo) {
    $('ch').hidden = true; $('sp-vazio').hidden = false;
    $('sp-vazio-tit').textContent = titulo; $('sp-vazio-txt').textContent = txt; $('sp-novo').hidden = !novo;
  }
  function copiar(t) {
    var a = el('div', 'ch-acoes'), b = el('button'); b.type = 'button'; b.title = 'Copiar'; b.setAttribute('aria-label', 'Copiar'); b.innerHTML = ic.copiar;
    b.onclick = function () { navigator.clipboard.writeText(t).then(function () { b.innerHTML = ic.ok; setTimeout(function () { b.innerHTML = ic.copiar; }, 1500); }, function () {}); };
    a.append(b); return a;
  }
  function fotos(urls, minha) {
    var d = el('div', 'sp-fotos');
    urls.forEach(function (url) {
      var a = el(url ? 'a' : 'span'), img;
      if (url) {
        a.href = url; a.target = '_blank'; a.rel = 'noopener'; img = new Image(); img.alt = (minha ? 'Imagem que você enviou' : 'Imagem do suporte') + ', abrir em outra aba';
        img.onerror = function () { a.replaceWith('Imagem indisponível'); }; img.src = url; a.append(img);
      } else a.textContent = 'Imagem indisponível';
      d.append(a);
    });
    return d;
  }
  // Como no Chat: a sua mensagem num balão, a resposta solta, e a hora só quando passa mais de uma hora entre duas
  function fala(m) {
    var em = Date.parse(m.criado_em), minha = m.de === 'pessoa', w = el('div', 'ch-msg ' + (minha ? 'ch-eu' : 'ch-ia'));
    if (m.id) ultima = m.id;
    // A mensagem de verdade toma o lugar da que já aparecia enquanto era enviada
    if (m.id && minha && saindo.length) { w.dataset.troca = '1'; saindo.shift().remove(); }
    if (em - ultimaHora > 36e5) lista.append(el('p', 'ch-hora', F.dia(em) + ' ' + F.hora(em)));
    ultimaHora = em;
    w.append(el('span', 'ch-sr', minha ? 'Você:' : 'Suporte:'));
    if (m.imagens && m.imagens.length) w.append(fotos(m.imagens, minha));
    if (m.texto) w.append(el('div', minha ? 'ch-bolha' : 'ch-md sp-txt', m.texto));
    if (!minha && m.texto) w.append(copiar(m.texto));
    lista.append(w);
    return w;
  }
  function entra(w) { if (!calmo.matches) w.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }); }
  function pinta(j) {
    var p = j.pedido, novas = j.mensagens.filter(function (m) { return m.id > ultima; }), mudou = novas.length > 0 || p.estado !== estado, aberto = p.estado === 'aberto', historico = !ultima;
    estado = p.estado;
    $('sp-vazio').hidden = true; $('ch').hidden = false;
    $('sp-info').textContent = S.assunto(p) + '\n' + S.numero(p) + ' · ' + (aberto ? 'Aberto' : 'Resolvido');
    resolve.forEach(function (b) { b.hidden = !aberto; });
    novas = novas.map(fala); if (!historico) novas.forEach(function (w) { if (!w.dataset.troca) entra(w); });
    if (mudou) {
      nota.textContent = !aberto ? 'Atendimento resolvido. Se você escrever de novo, ele volta a abrir.' : p.ultima_de === 'pessoa' ? 'Recebemos a sua mensagem. A resposta chega aqui, e você pode sair desta página.' : '';
      if (nota.textContent) lista.append(nota); else nota.remove();
    }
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

  // Quem está no fim da conversa continua no fim quando ela cresce ou a caixa de mensagem ocupa mais espaço
  rolo.addEventListener('scroll', function () { perto = rolo.scrollHeight - rolo.scrollTop - rolo.clientHeight < 80; }, { passive: true });
  var tamanho = new ResizeObserver(function () { if (perto) rolo.scrollTop = rolo.scrollHeight; }); tamanho.observe(lista); tamanho.observe(rolo);

  var anexos = ANEXOS(IM, { form: $('ch-form'), ta: ta, area: $('ch-anexos'), botao: $('ch-mais'), fechar: ic.fechar, dica: 'Mande um print da tela.', mudou: ajusta });
  function ajusta() { env.disabled = enviando || !anexos.prontos() || !(ta.value.trim() || anexos.tem()); ta.style.height = 'auto'; ta.style.height = Math.min(200, Math.max(38, ta.scrollHeight)) + 'px'; }
  // Entrega as imagens no armazenamento e devolve os caminhos delas
  function sobe(urls) {
    return Promise.all(urls.map(function (url) {
      return fetch(url).then(function (r) { return r.blob(); }).then(function (f) {
        return S.pede('', { id: id, tipo: f.type, tamanho: f.size }).then(function (j) {
          return fetch(j.envio, { method: 'PUT', headers: { 'content-type': f.type }, body: f }).catch(function () { return {}; })
            .then(function (r) { if (!r.ok) throw new Error('A imagem não subiu. Tente de novo.'); return j.caminho; });
        });
      });
    }));
  }
  function manda(corpo, falhou, urls) {
    enviando = true; ajusta(); $('sp-recado').textContent = '';
    corpo.id = id;
    return sobe(urls || []).then(function (caminhos) { if (caminhos.length) corpo.imagens = caminhos; return S.pede('', corpo); }).then(function () { busca(); }, function (e) { if (falhou) falhou(); $('sp-recado').textContent = e.message; })
      .then(function () { enviando = false; ajusta(); });
  }
  ta.oninput = ajusta;
  ta.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('ch-form').requestSubmit(); } };
  $('ch-form').onsubmit = function (e) {
    e.preventDefault(); if (env.disabled) return;
    var t = ta.value.trim(), us = anexos.esvazia(), w; perto = true; ta.value = '';
    // Aparece na hora; se não for, volta para a caixa, antes do que foi escrito enquanto isso
    w = fala({ de: 'pessoa', texto: t, imagens: us, criado_em: new Date().toISOString() }); saindo.push(w); entra(w);
    manda({ texto: t }, function () { saindo = saindo.filter(function (x) { return x !== w; }); w.remove(); ta.value = [t, ta.value].filter(Boolean).join('\n'); anexos.devolve(us); }, us);
  };
  DITADO($('ch-mic'), ta, ajusta);

  function abreMenu(sim) { menu.hidden = !sim; tit.setAttribute('aria-expanded', String(sim)); }
  tit.onclick = function () { abreMenu(menu.hidden); };
  document.addEventListener('click', function (e) { if (!e.target.closest('.ch-tit-w')) abreMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { abreMenu(false); tit.focus(); } });
  resolve.forEach(function (b) {
    b.onclick = function () { abreMenu(false); resolve.forEach(function (x) { x.disabled = true; }); manda({ resolvido: true }).then(function () { resolve.forEach(function (x) { x.disabled = false; }); ta.focus(); }); };
  });
  document.addEventListener('visibilitychange', function () { if (id && !document.hidden) busca(); });

  if (id) return busca();
  // Sem ?id, abre o atendimento em aberto mais recente
  S.busca().then(function (l) {
    var p = l.filter(function (x) { return x.novo || x.estado === 'aberto'; })[0];
    if (!p) return vazio('Nenhum atendimento aberto', 'Conte o que aconteceu e a equipe do Perseu responde por aqui.', true);
    id = p.id; history.replaceState(null, '', location.pathname + '?id=' + id); S.abre(id); busca();
  }, function (e) { vazio('Não deu para abrir', e.message, false); });
}

const paginaSuporte = ({ base }) => ({
  css, html: html(base),
  js: `<script>(${conversa.toString()})((${ferramentas.toString()})(),${ditado.toString()},(${imagens.toString()})(),${anexos.toString()},${JSON.stringify({ copiar: IC.copiar, ok: IC.ok, fechar: IC.fechar })},2000);</script>`,
});

module.exports = { paginaSuporte };

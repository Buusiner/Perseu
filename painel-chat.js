// Chat com o Perseu (/painel/chat?c=<id>): abre quando o usuário envia algo na caixa do Início.
// As conversas ficam guardadas neste navegador (localStorage "perseu:chats:<email>"); a IA responde por /api/chat (chat.js).

const SVG = (d, extra = '') => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
const IC = {
  mais: SVG('<path d="M12 5v14M5 12h14"/>'),
  mic: SVG('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'),
  sobe: '<svg class="i-sobe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  parar: '<svg class="i-parar" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor"/></svg>',
  chev: SVG('<path d="m7 10 5 5 5-5"/>'),
  novo: SVG('<path d="M12 3.5H6.5a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3V12"/><path d="M18.3 3.2a2 2 0 0 1 2.8 2.8L13 14.1l-3.6.9.9-3.6Z"/>'),
  lixo: SVG('<path d="M4 6.5h16M9.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3v1.7M18 6.5l-.8 12.1a2 2 0 0 1-2 1.9H8.8a2 2 0 0 1-2-1.9L6 6.5"/>'),
  conversa: SVG('<path d="M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.2A8 8 0 1 1 20 11.5Z"/>'),
  copiar: SVG('<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 8.5V6.5a2.5 2.5 0 0 0-2.5-2.5H6.5A2.5 2.5 0 0 0 4 6.5V13a2.5 2.5 0 0 0 2.5 2.5h2"/>'),
  ok: SVG('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  bom: SVG('<path d="M7 10.5v10"/><path d="M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 7A2 2 0 0 1 17.5 21H4a1 1 0 0 1-1-1v-8.5a1 1 0 0 1 1-1h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9Z"/>'),
  ruim: SVG('<path d="M17 13.5v-10"/><path d="M9 18.1 10 14H4.2a2 2 0 0 1-1.9-2.6l2.3-7A2 2 0 0 1 6.5 3H20a1 1 0 0 1 1 1v8.5a1 1 0 0 1-1 1h-2.8a2 2 0 0 0-1.8 1.1L12 22a3.1 3.1 0 0 1-3-3.9Z"/>'),
  ouvir: SVG('<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A2 2 0 0 1 5 8.2H3a1 1 0 0 0-1 1v5.6a1 1 0 0 0 1 1h2a2 2 0 0 1 1.4.6l3.4 3.4a.7.7 0 0 0 1.2-.5Z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 5.6a9 9 0 0 1 0 12.8"/>'),
  refazer: SVG('<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 3.5v5h5"/>'),
};

// Markdown simples (o que o Gemini costuma mandar): títulos, listas (com um nível dentro), tabelas, código,
// citações, negrito, itálico e links http(s). Todo texto passa por esc() antes de virar HTML.
function md(src) {
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function inl(t) {
    var cs = [];
    t = esc(t).replace(/`([^`]+)`/g, function (_, c) { cs.push(c); return '\u0000' + (cs.length - 1) + '\u0000'; });
    t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/__(.+?)__/g, '<strong>$1</strong>')
      .replace(/(^|[\s(])\*(?!\s)([^*]+?)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return t.replace(/\u0000(\d+)\u0000/g, function (_, n) { return '<code>' + cs[n] + '</code>'; });
  }
  var ITEM = /^(\s*)([-*+•]|\d+[.)])\s+(.*)$/;
  function lista(its) {
    var b = its[0].ind, ord = its[0].ord, h = ord ? '<ol' + (its[0].n > 1 ? ' start="' + its[0].n + '"' : '') + '>' : '<ul>';
    for (var k = 0; k < its.length;) {
      var li = '<li>' + inl(its[k].t), sub = [];
      k++;
      while (k < its.length && its[k].ind > b + 1) sub.push(its[k++]);
      h += li + (sub.length ? lista(sub) : '') + '</li>';
    }
    return h + (ord ? '</ol>' : '</ul>');
  }
  function celulas(l) { return l.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map(function (c) { return c.trim(); }); }
  var L = String(src).replace(/\r/g, '').split('\n'), h = [], i = 0, m;
  while (i < L.length) {
    var l = L[i];
    if (/^\s*```/.test(l)) {
      var c = []; i++;
      while (i < L.length && !/^\s*```/.test(L[i])) c.push(L[i++]);
      i++; h.push('<pre><code>' + esc(c.join('\n')) + '</code></pre>'); continue;
    }
    if (!l.trim()) { i++; continue; }
    if ((m = l.match(/^\s{0,3}(#{1,6})\s+(.*)$/))) { var n = Math.min(5, m[1].length + 2); h.push('<h' + n + '>' + inl(m[2].replace(/\s#+\s*$/, '')) + '</h' + n + '>'); i++; continue; }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l)) { h.push('<hr>'); i++; continue; }
    if (/^\s*>/.test(l)) {
      var q = [];
      while (i < L.length && /^\s*>/.test(L[i])) q.push(L[i++].replace(/^\s*>\s?/, ''));
      h.push('<blockquote>' + md(q.join('\n')) + '</blockquote>'); continue;
    }
    if (/^\s*\|/.test(l) && i + 1 < L.length && /^\s*\|?\s*:?-{2,}/.test(L[i + 1])) {
      var cab = celulas(l), linhas = []; i += 2;
      while (i < L.length && /^\s*\|/.test(L[i])) linhas.push(celulas(L[i++]));
      h.push('<table><thead><tr>' + cab.map(function (x) { return '<th>' + inl(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        linhas.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + inl(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>');
      continue;
    }
    if (ITEM.test(l)) {
      var its = [];
      while (i < L.length) {
        var x = L[i], mi = x.match(ITEM);
        // Uma lista numerada logo depois de uma com marcadores (ou o contrário) começa outra lista.
        if (mi && its.length && mi[1].length <= its[0].ind + 1 && /\d/.test(mi[2]) !== its[0].ord) break;
        if (mi) { its.push({ ind: mi[1].length, ord: /\d/.test(mi[2]), n: parseInt(mi[2], 10) || 1, t: mi[3] }); i++; }
        else if (x.trim() && /^\s{2,}/.test(x) && its.length) { its[its.length - 1].t += ' ' + x.trim(); i++; }
        else if (!x.trim() && i + 1 < L.length && ITEM.test(L[i + 1])) i++;
        else break;
      }
      h.push(lista(its)); continue;
    }
    var p = [];
    while (i < L.length && L[i].trim() && !/^\s*(```|#{1,6}\s|>|\|)/.test(L[i]) && !ITEM.test(L[i])) p.push(inl(L[i++].trim()));
    if (!p.length) p.push(inl(L[i++].trim()));
    h.push('<p>' + p.join('<br>') + '</p>');
  }
  return h.join('');
}

// Roda no navegador (C = configuração vinda do servidor). ES5, como o resto do painel.
function cliente(C) {
  var raiz = document.getElementById('ch'); if (!raiz) return;
  var $ = function (s) { return raiz.querySelector(s); };
  var lista = $('#ch-lista'), rolo = $('#ch-rolo'), form = $('#ch-form'), ta = $('#ch-txt'), env = $('#ch-env');

  function todas() { try { var l = JSON.parse(localStorage.getItem(C.chave) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function grava(cv) {
    var l = todas().filter(function (x) { return x.id !== cv.id; });
    cv.em = Date.now(); l.push(cv);
    // Se o navegador ficar sem espaço, apaga as conversas mais antigas até caber.
    for (var k = 0; k < 40 && l.length; k++) { try { localStorage.setItem(C.chave, JSON.stringify(l.slice(-40))); return; } catch (e) { if (l.length < 2) return; l.shift(); } }
  }
  var id = new URLSearchParams(location.search).get('c');
  var conv = todas().filter(function (x) { return x.id === id; })[0];
  if (!conv || !conv.msgs || !conv.msgs.length) { location.replace(C.base); return; }

  // Título da conversa (o começo da primeira mensagem)
  function titulo() { $('#ch-tit-txt').textContent = conv.titulo || 'Conversa'; document.title = (conv.titulo || 'Conversa') + ' · Perseu'; }
  titulo();

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function bt(ic, rot, cls) { var b = el('button', cls || ''); b.type = 'button'; b.innerHTML = C.ic[ic]; b.title = rot; b.setAttribute('aria-label', rot); return b; }
  var perto = true;
  rolo.addEventListener('scroll', function () { perto = rolo.scrollHeight - rolo.scrollTop - rolo.clientHeight < 80; }, { passive: true });
  function desce(forca) { if (forca || perto) rolo.scrollTop = rolo.scrollHeight; }
  // Se a lista crescer depois (fontes e emojis carregando, resposta chegando), continua no fim quando já estava lá.
  if (window.ResizeObserver) new ResizeObserver(function () { desce(); }).observe(lista);

  function poeEu(m) { var w = el('div', 'ch-msg ch-eu'); w.appendChild(el('div', 'ch-bolha', m.t)); lista.appendChild(w); return w; }
  function poeIa(m) { var w = el('div', 'ch-msg ch-ia'), c = el('div', 'ch-md'); c.innerHTML = md(m.t); w.appendChild(c); w.appendChild(acoes(m)); lista.appendChild(w); return w; }

  // Ações embaixo de cada resposta: copiar, gostei, não gostei, ouvir e (na última) tentar de novo.
  var falando = null;
  function acoes(m) {
    var a = el('div', 'ch-acoes'), cp = bt('copiar', 'Copiar'), b1 = bt('bom', 'Boa resposta'), b2 = bt('ruim', 'Resposta ruim'), ou = bt('ouvir', 'Ouvir'), rf = bt('refazer', 'Tentar de novo', 'ch-refaz');
    cp.onclick = function () {
      var feito = function () { cp.innerHTML = C.ic.ok; setTimeout(function () { cp.innerHTML = C.ic.copiar; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(m.t).then(feito, function () {}); };
    function voto() { b1.setAttribute('aria-pressed', m.voto === 'bom' ? 'true' : 'false'); b2.setAttribute('aria-pressed', m.voto === 'ruim' ? 'true' : 'false'); }
    b1.onclick = function () { m.voto = m.voto === 'bom' ? undefined : 'bom'; voto(); grava(conv); };
    b2.onclick = function () { m.voto = m.voto === 'ruim' ? undefined : 'ruim'; voto(); grava(conv); };
    voto();
    if (window.speechSynthesis) {
      ou.onclick = function () {
        var s = window.speechSynthesis; s.cancel();
        if (falando === ou) { falando = null; ou.setAttribute('aria-pressed', 'false'); return; }
        if (falando) falando.setAttribute('aria-pressed', 'false');
        var u = new SpeechSynthesisUtterance(m.t.replace(/[*_#>`|]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'));
        u.lang = 'pt-BR'; falando = ou; ou.setAttribute('aria-pressed', 'true');
        u.onend = u.onerror = function () { if (falando === ou) { falando = null; ou.setAttribute('aria-pressed', 'false'); } };
        s.speak(u);
      };
    } else ou.hidden = true;
    rf.onclick = function () {
      if (ctl || conv.msgs[conv.msgs.length - 1] !== m) return;
      conv.msgs.pop(); grava(conv); a.parentNode.remove(); pede();
    };
    [cp, b1, b2, ou, rf].forEach(function (b) { a.appendChild(b); });
    return a;
  }

  var erro = null;
  function limpaErro() { if (erro) { erro.remove(); erro = null; } }
  function mostraErro(t) {
    limpaErro(); erro = el('div', 'ch-msg ch-erro'); erro.setAttribute('role', 'alert');
    erro.appendChild(el('span', '', t)); var b = el('button', '', 'Tentar de novo'); b.type = 'button';
    b.onclick = function () { limpaErro(); pede(); }; erro.appendChild(b); lista.appendChild(erro); desce(true);
  }

  // Pede a resposta: o texto chega aos pedaços e vai sendo mostrado.
  var ctl = null;
  function ocupado(v) { raiz.classList.toggle('respondendo', v); env.setAttribute('aria-label', v ? 'Parar resposta' : 'Enviar'); env.title = v ? 'Parar' : 'Enviar'; ajusta(); }
  function pede() {
    limpaErro();
    var m = { p: 'm', t: '' }, w = el('div', 'ch-msg ch-ia ch-esperando'), c = el('div', 'ch-md'), quadro = 0, parou = false;
    c.appendChild(el('span', 'ch-ponto')); w.appendChild(c); lista.appendChild(w); desce(true);
    ctl = new AbortController(); ocupado(true);
    function pinta() { quadro = 0; c.innerHTML = md(m.t); desce(); }
    function termina(msgErro) {
      cancelAnimationFrame(quadro); ctl = null; ocupado(false);
      if (m.t.trim()) {
        w.classList.remove('ch-esperando'); c.innerHTML = md(m.t); w.appendChild(acoes(m));
        conv.msgs.push(m); grava(conv);
        if (parou) { m.parou = true; grava(conv); }
      } else {
        w.remove();
        if (!parou) mostraErro(msgErro || 'Não consegui responder agora. Tente de novo.');
      }
      desce();
    }
    fetch(C.api, {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: ctl.signal,
      body: JSON.stringify({ mensagens: conv.msgs, agente: conv.ag || '', formato: conv.f || '' }),
    }).then(function (r) {
      if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { termina(j.erro); });
      var rd = r.body.getReader(), dec = new TextDecoder();
      function le() {
        return rd.read().then(function (x) {
          if (x.done) { m.t += dec.decode(); return termina(); }
          m.t += dec.decode(x.value, { stream: true });
          if (!quadro) quadro = requestAnimationFrame(pinta);
          return le();
        });
      }
      return le();
    }).catch(function (e) {
      if (e && e.name === 'AbortError') { parou = true; return termina(); }
      termina(navigator.onLine === false ? 'Você está sem internet. Confira a conexão e tente de novo.' : 'Não consegui responder agora. Tente de novo.');
    });
  }

  // Caixa de mensagem
  function ajusta() { ta.style.height = 'auto'; ta.style.height = Math.min(200, Math.max(40, ta.scrollHeight)) + 'px'; env.disabled = !ctl && !ta.value.trim(); }
  function manda() {
    var t = ta.value.trim(); if (!t || ctl) return;
    var m = { p: 'u', t: t }; conv.msgs.push(m); grava(conv); poeEu(m);
    ta.value = ''; ajusta(); pede();
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); if (ctl) { ctl.abort(); return; } manda(); });
  ta.addEventListener('input', ajusta);
  ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!ctl) manda(); } });

  // Ditado por voz, quando o navegador tem
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = $('#ch-mic');
  if (SR) {
    mic.hidden = false; var rec = null, antes = '';
    mic.onclick = function () {
      if (rec) { rec.stop(); return; }
      rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true; rec.continuous = true; antes = ta.value ? ta.value.replace(/\s*$/, ' ') : '';
      rec.onresult = function (e) { var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; ta.value = antes + t; ajusta(); };
      rec.onend = rec.onerror = function () { rec = null; mic.setAttribute('aria-pressed', 'false'); ta.focus(); };
      try { rec.start(); mic.setAttribute('aria-pressed', 'true'); } catch (e) { rec = null; }
    };
  }

  // Menu do título: conversas recentes, nova conversa e apagar
  var tit = $('#ch-tit'), menu = $('#ch-menu');
  function fechaMenu() { menu.hidden = true; tit.setAttribute('aria-expanded', 'false'); }
  tit.onclick = function (e) {
    e.stopPropagation();
    if (!menu.hidden) return fechaMenu();
    var box = $('#ch-recentes'); box.replaceChildren();
    var outras = todas().filter(function (x) { return x.id !== conv.id && x.msgs && x.msgs.length; }).reverse().slice(0, 6);
    $('#ch-rot-recentes').hidden = !outras.length;
    outras.forEach(function (x) {
      var a = el('a'); a.href = C.base + '/chat?c=' + encodeURIComponent(x.id); a.setAttribute('role', 'menuitem');
      a.innerHTML = C.ic.conversa; a.appendChild(el('span', '', x.titulo || 'Conversa')); box.appendChild(a);
    });
    menu.hidden = false; tit.setAttribute('aria-expanded', 'true');
    var f = menu.querySelector('a,button'); if (f) f.focus();
  };
  document.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target)) fechaMenu(); });
  menu.addEventListener('keydown', function (e) {
    var it = Array.prototype.slice.call(menu.querySelectorAll('a,button'));
    if (e.key === 'Escape') { fechaMenu(); tit.focus(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var i = it.indexOf(document.activeElement); it[(i + (e.key === 'ArrowDown' ? 1 : -1) + it.length) % it.length].focus(); }
  });
  $('#ch-apagar').onclick = function () {
    if (!confirm('Apagar esta conversa? Ela some deste navegador e não dá para recuperar.')) return;
    if (ctl) ctl.abort();
    try { localStorage.setItem(C.chave, JSON.stringify(todas().filter(function (x) { return x.id !== conv.id; }))); } catch (e) {}
    location.href = C.base;
  };
  addEventListener('pagehide', function () { if (window.speechSynthesis) window.speechSynthesis.cancel(); });

  // Mostra a conversa; se a última mensagem é do usuário (acabou de chegar do Início), pede a resposta.
  conv.msgs.forEach(function (m) { if (m.p === 'u') poeEu(m); else poeIa(m); });
  desce(true); ajusta();
  if (conv.msgs[conv.msgs.length - 1].p === 'u') pede();
  ta.focus({ preventScroll: true });
}

function paginaChat({ icl, email, base }) {
  const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  const cfg = {
    chave: 'perseu:chats:' + String(email || ''),
    base,
    // A prévia local não tem login: usa a rota de teste do server.js.
    api: base === '/painel' ? '/api/chat' : '/api/chat-previa',
    ic: { copiar: IC.copiar, ok: IC.ok, bom: IC.bom, ruim: IC.ruim, ouvir: IC.ouvir, refazer: IC.refazer, conversa: IC.conversa },
  };

  const html = `
    <section class="ch" id="ch" aria-label="Conversa com o Perseu">
      <header class="ch-cab">
        <button class="topo-bt" id="bt-mostrar" type="button" aria-label="Mostrar a barra lateral">${icl('lateral')}</button>
        <div class="ch-tit-w">
          <button class="ch-tit" id="ch-tit" type="button" aria-haspopup="menu" aria-expanded="false"><span id="ch-tit-txt">Conversa</span>${IC.chev}</button>
          <div class="ch-menu" id="ch-menu" role="menu" hidden>
            <a href="${base}" target="_top" role="menuitem">${IC.novo}<span>Nova conversa</span></a>
            <p id="ch-rot-recentes" hidden>Recentes</p>
            <div id="ch-recentes"></div>
            <hr>
            <button type="button" role="menuitem" class="ch-perigo" id="ch-apagar">${IC.lixo}<span>Apagar conversa</span></button>
          </div>
        </div>
        <a class="topo-bt ch-novo" href="${base}" target="_top" title="Nova conversa" aria-label="Nova conversa">${IC.novo}</a>
      </header>
      <div class="ch-rolo" id="ch-rolo">
        <div class="ch-lista" id="ch-lista" aria-live="polite"></div>
      </div>
      <div class="ch-pe">
        <p class="ch-nota">O Perseu pode cometer erros. Confira informações importantes.</p>
        <form class="ch-caixa" id="ch-form" autocomplete="off">
          <a class="ch-bt" href="${base}/videos" target="_top" title="Adicionar vídeos" aria-label="Adicionar vídeos">${IC.mais}</a>
          <label class="ch-sr" for="ch-txt">Mensagem para o Perseu</label>
          <textarea id="ch-txt" rows="1" maxlength="4000" placeholder="Pergunte ao Perseu"></textarea>
          <button class="ch-bt ch-mic" type="button" id="ch-mic" title="Falar" aria-label="Falar a mensagem" aria-pressed="false" hidden>${IC.mic}</button>
          <button class="ch-env" type="submit" id="ch-env" aria-label="Enviar" title="Enviar" disabled>${IC.sobe}${IC.parar}</button>
        </form>
      </div>
    </section>`;

  const css = `
/* Chat com o Perseu: mensagens numa coluna central, bolha azul para o usuário, resposta em texto corrido
   com ações embaixo e a caixa de mensagem presa no pé (referência: ChatGPT) */
.app.chat .principal{overflow:hidden}
.ch{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;background:#fff}
.ch-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ch-cab{flex:none;display:flex;align-items:center;gap:4px;height:56px;padding:0 12px 0 14px}
.ch-cab #bt-mostrar{margin:0 2px 0 0}
.ch-tit-w{position:relative;min-width:0}
.ch-tit{display:inline-flex;align-items:center;gap:5px;max-width:min(60vw,520px);height:36px;padding:0 8px 0 10px;border-radius:10px;font-size:15px;font-weight:500;color:#18181B;transition:background .15s}
.ch-tit span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ch-tit .ic{width:16px;height:16px;flex:none;color:#A1A1AA}
.ch-tit:hover,.ch-tit[aria-expanded=true]{background:#F4F4F5}
.ch-menu{position:absolute;top:calc(100% + 6px);left:0;z-index:40;width:280px;padding:6px;border:1px solid #E4E4E7;border-radius:14px;background:#fff;box-shadow:0 12px 32px -8px rgba(16,24,40,.18),0 2px 6px rgba(16,24,40,.06);animation:ch-abre .16s cubic-bezier(.22,1,.36,1)}
.ch-menu[hidden]{display:none}
@keyframes ch-abre{from{opacity:0;transform:translateY(-4px) scale(.98)}}
.ch-menu p{margin:0;padding:8px 10px 4px;font-size:11.5px;font-weight:500;color:#A1A1AA}.ch-menu p[hidden]{display:none}
.ch-menu hr{height:1px;margin:6px 4px;border:0;background:#F0F0F2}
.ch-menu a,.ch-menu button{display:flex;align-items:center;gap:10px;width:100%;min-height:36px;padding:0 10px;border-radius:9px;font-size:13.5px;color:#18181B;text-align:left}
.ch-menu a:hover,.ch-menu button:hover,.ch-menu a:focus-visible,.ch-menu button:focus-visible{background:#F4F4F5;outline:0}
.ch-menu .ic{width:17px;height:17px;flex:none;color:#71717A}
.ch-menu span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ch-menu .ch-perigo,.ch-menu .ch-perigo .ic{color:#DC2626}
.ch-novo{margin-left:auto}
.ch-rolo{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.ch-lista{display:flex;flex-direction:column;gap:30px;max-width:768px;margin:0 auto;padding:24px 24px 36px}
.ch-msg{animation:ch-entra .32s cubic-bezier(.22,1,.36,1)}
@keyframes ch-entra{from{opacity:0;transform:translateY(6px)}}
.ch-eu{display:flex;justify-content:flex-end}
.ch-bolha{max-width:min(78%,560px);padding:10px 17px;border-radius:22px;background:#0A84FF;color:#fff;font-size:15.5px;line-height:23px;white-space:pre-wrap;overflow-wrap:anywhere}
.ch-md{font-size:15.5px;line-height:26px;color:#1F1F23;overflow-wrap:anywhere}
.ch-md>:first-child{margin-top:0}.ch-md>:last-child{margin-bottom:0}
.ch-md p{margin:0 0 14px}
.ch-md h3,.ch-md h4,.ch-md h5{margin:24px 0 8px;font-size:17px;font-weight:600;line-height:26px;color:#0F0F12}.ch-md h4,.ch-md h5{font-size:16px}
.ch-md ul,.ch-md ol{margin:0 0 14px;padding-left:24px}.ch-md li{margin:5px 0;padding-left:2px}.ch-md li>ul,.ch-md li>ol{margin:5px 0 0}
.ch-md strong{font-weight:600;color:#0F0F12}
.ch-md code{padding:1px 5px;border-radius:5px;background:#F4F4F5;font:13.5px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}
.ch-md pre{margin:0 0 14px;padding:14px 16px;border-radius:12px;background:#F7F7F8;overflow:auto}.ch-md pre code{padding:0;background:none}
.ch-md blockquote{margin:0 0 14px;padding:2px 0 2px 14px;border-left:3px solid #E4E4E7;color:#52525B}
.ch-md hr{height:1px;margin:22px 0;border:0;background:#EDEDED}
.ch-md a{color:#0A6FE0;text-decoration:underline;text-underline-offset:3px}
.ch-md table{display:block;max-width:100%;overflow-x:auto;margin:0 0 14px;border-collapse:collapse;font-size:14.5px;line-height:22px}
.ch-md th,.ch-md td{padding:7px 11px;border:1px solid #E4E4E7;text-align:left;vertical-align:top}.ch-md th{background:#FAFAFA;font-weight:600}
.ch-acoes{display:flex;gap:2px;margin:10px 0 0 -7px}
.ch-acoes button{display:grid;place-items:center;width:32px;height:32px;border-radius:8px;color:#71717A;transition:background .15s,color .15s}
.ch-acoes button:hover{background:#F4F4F5;color:#18181B}
.ch-acoes button[hidden]{display:none}
.ch-acoes .ic{width:17px;height:17px}
.ch-acoes [aria-pressed=true]{color:#0A84FF}
.ch-ia:not(:last-child) .ch-refaz,.respondendo .ch-refaz{display:none}
.ch-ponto{display:inline-block;width:13px;height:13px;margin-top:6px;border-radius:50%;background:#18181B;animation:ch-pulsa 1.1s ease-in-out infinite}
@keyframes ch-pulsa{50%{transform:scale(.62);opacity:.55}}
.ch-erro{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;padding:11px 14px;border:1px solid #FECACA;border-radius:12px;background:#FEF2F2;color:#B91C1C;font-size:14px;line-height:20px}
.ch-erro button{font-weight:500;color:#991B1B;text-decoration:underline;text-underline-offset:3px}
.ch-pe{flex:none;padding:0 24px 18px;background:#fff}
.ch-nota{max-width:768px;margin:0 auto 10px;font-size:12px;line-height:16px;color:#A1A1AA;text-align:center}
.ch-caixa{display:flex;align-items:flex-end;gap:4px;max-width:768px;margin:0 auto;padding:8px;border:1px solid #E4E4E7;border-radius:28px;background:#fff;box-shadow:0 1px 2px rgba(16,24,40,.04),0 10px 30px -14px rgba(16,24,40,.12);transition:border-color .2s,box-shadow .2s}
.ch-caixa:focus-within{border-color:#D4D4D8;box-shadow:0 1px 2px rgba(16,24,40,.05),0 14px 36px -14px rgba(16,24,40,.16)}
.ch-caixa textarea{flex:1;min-width:0;height:40px;max-height:200px;padding:9px 6px;border:0;outline:0;resize:none;background:none;font-size:16px;line-height:22px;color:#18181B}
.ch-caixa textarea::placeholder{color:#A1A1AA}
.ch-bt{display:grid;place-items:center;flex:none;width:40px;height:40px;border-radius:50%;color:#52525B;transition:background .15s,color .15s}
.ch-bt:hover{background:#F4F4F5;color:#18181B}
.ch-bt .ic{width:21px;height:21px}
.ch-mic[hidden]{display:none}
.ch-mic[aria-pressed=true]{background:#FEE2E2;color:#DC2626}
.ch-env{display:grid;place-items:center;flex:none;width:40px;height:40px;border-radius:50%;background:#0A84FF;color:#fff;transition:background .2s,color .2s,transform .15s}
.ch-env svg{width:20px;height:20px}
.ch-env:hover:not(:disabled){background:#0070E0}
.ch-env:active:not(:disabled){transform:scale(.94)}
.ch-env:disabled{background:#F4F4F5;color:#A1A1AA;cursor:default}
.ch-env .i-parar,.respondendo .ch-env .i-sobe{display:none}.respondendo .ch-env .i-parar{display:block}
.respondendo .ch-env,.respondendo .ch-env:hover:not(:disabled){background:#18181B}
@media (max-width:800px){.app.chat,.app.chat .principal{height:100dvh}.ch-lista{padding:16px 16px 28px}.ch-pe{padding:0 10px 10px}.ch-bolha{max-width:86%}.ch-cab{padding:0 8px}}
@media (prefers-reduced-motion:reduce){.ch-msg,.ch-menu{animation:none}.ch-ponto{animation-duration:2.4s}}
`;

  const js = `
<script>
(function(){
var md=${md.toString()};
(${cliente.toString()})(${J(cfg)});
})();
</script>`;

  return { html, css, js };
}

module.exports = { paginaChat, md };

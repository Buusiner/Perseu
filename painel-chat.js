// Chat (/painel/chat): o histórico de conversas à esquerda (painel-chat-lista.js) e a conversa ?c=<id> ao lado.
// Sem ?c, abre a conversa mais recente (no celular, só a lista); com ?agentes=1, a mais recente com um agente.
// O Perseu e cada agente têm uma conversa só, para sempre (painel-conversas.js): "perseu" e "ag-<id do agente>".
// &t=<texto> já preenche a caixa. A IA responde por /api/chat (chat.js).
const L = require('./painel-chat-lista');
const IMG = require('./painel-chat-imagens');
const TOPO = require('./painel-chat-topo');
const PASSOS = require('./painel-chat-passos');
const MAIS = require('./painel-chat-mais');
const PERMISSAO = require('./painel-permissao');
const { dialogo } = require('./painel-excluir');

const SVG = (d, extra = '') => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
const IC = {
  mais: SVG('<path d="M12 5v14M5 12h14"/>'),
  mic: SVG('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'),
  sobe: '<svg class="i-sobe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  parar: '<svg class="i-parar" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor"/></svg>',
  chev: SVG('<path d="m7 10 5 5 5-5"/>'),
  lixo: SVG('<path d="M4 6.5h16M9.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3v1.7M18 6.5l-.8 12.1a2 2 0 0 1-2 1.9H8.8a2 2 0 0 1-2-1.9L6 6.5"/>'),
  copiar: SVG('<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 8.5V6.5a2.5 2.5 0 0 0-2.5-2.5H6.5A2.5 2.5 0 0 0 4 6.5V13a2.5 2.5 0 0 0 2.5 2.5h2"/>'),
  ok: SVG('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  bom: SVG('<path d="M7 10.5v10"/><path d="M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 7A2 2 0 0 1 17.5 21H4a1 1 0 0 1-1-1v-8.5a1 1 0 0 1 1-1h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9Z"/>'),
  ruim: SVG('<path d="M17 13.5v-10"/><path d="M9 18.1 10 14H4.2a2 2 0 0 1-1.9-2.6l2.3-7A2 2 0 0 1 6.5 3H20a1 1 0 0 1 1 1v8.5a1 1 0 0 1-1 1h-2.8a2 2 0 0 0-1.8 1.1L12 22a3.1 3.1 0 0 1-3-3.9Z"/>'),
  ouvir: SVG('<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A2 2 0 0 1 5 8.2H3a1 1 0 0 0-1 1v5.6a1 1 0 0 0 1 1h2a2 2 0 0 1 1.4.6l3.4 3.4a.7.7 0 0 0 1.2-.5Z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 5.6a9 9 0 0 1 0 12.8"/>'),
  volta: SVG('<path d="m14.5 6-6 6 6 6"/>'),
  pessoa: SVG('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-3.7 3.8-6 7.5-6s6.7 2.3 7.5 6"/>'),
  refazer: SVG('<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 3.5v5h5"/>'),
  escudo: SVG('<path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6Z"/><path d="m9 12 2.2 2.2L15.2 10"/>'),
  fechar: SVG('<path d="M6 6l12 12M18 6 6 18"/>'),
  ir: SVG('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  semData: SVG('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17M9.5 13.5l5 5M14.5 13.5l-5 5"/>'),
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

// Ditado por voz, quando o navegador tem. Roda no navegador; o Suporte também usa.
function ditado(mic, ta, mudou) {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, antes = '';
  if (!SR) return;
  mic.hidden = false;
  mic.onclick = function () {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true; rec.continuous = true; antes = ta.value ? ta.value.replace(/\s*$/, ' ') : '';
    rec.onresult = function (e) { var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; ta.value = antes + t; mudou(); };
    rec.onend = rec.onerror = function () { rec = null; mic.setAttribute('aria-pressed', 'false'); ta.focus(); };
    try { rec.start(); mic.setAttribute('aria-pressed', 'true'); } catch (e) { rec = null; }
  };
}

// Tudo daqui até paginaChat roda no navegador (C = configuração vinda do servidor). ES5, como o resto do painel.

// Uma conversa dentro da tela dela (raiz). Devolve null se a conversa não existe mais.
function conversa(C, F, raiz, id) {
  var $ = function (s) { return raiz.querySelector(s); }, el = F.el;
  var lista = $('#ch-lista'), rolo = $('#ch-rolo'), form = $('#ch-form'), ta = $('#ch-txt'), env = $('#ch-env');

  function guardada() { return perseuChats.le().filter(function (x) { return x.id === id; })[0]; }
  // As mensagens que esta tela já conhece. O que outra aba escreveu na mesma conversa entra na hora de gravar, em vez de sumir.
  function conhece() { conv.msgs.forEach(function (m) { sei[m.p + m.em] = 1; }); }
  function grava(cv) {
    var antes = guardada(), novas = (antes ? antes.msgs : []).filter(function (m) { return !sei[m.p + m.em]; });
    if (novas.length) cv.msgs = cv.msgs.concat(novas).sort(function (a, b) { return a.em - b.em; });
    cv.em = Date.now(); conhece();
    try { perseuChats.salva(perseuChats.le().filter(function (x) { return x.id !== id; }).concat(cv)); } catch (e) {}
  }
  var agId = F.idAgente(id), ag = C.ags.filter(function (a) { return a.id === agId; })[0];
  if (!ag && id !== perseuChats.PERSEU) return null;
  var conv = guardada() || { id: id, msgs: [] }, sei = {};
  conv.ag = ag ? ag.nome : ''; conhece();
  var quem = ag ? ag.nome : 'Perseu';
  raiz.hidden = false;

  // Topo: o desenho e o nome do agente
  var nomeTopo = quem;
  $('#ch-tit-txt').textContent = nomeTopo;
  if (ag) {
    // As suas mensagens, o botão de enviar e o ícone de carregamento usam a cor do agente
    var fig = F.figura(ag); $('#ch-tit').insertBefore(fig, $('#ch-tit').firstChild);
    raiz.style.setProperty('--fala-pessoa', ag.fala.fundo); raiz.style.setProperty('--fala-pessoa-texto', ag.fala.texto);
    raiz.style.setProperty('--cor-ag', fig.style.getPropertyValue('--cor')); raiz.style.setProperty('--sobre-ag', fig.style.getPropertyValue('--olho'));
    raiz.style.setProperty('--cor-ia', ag.icone);
  } else {
    raiz.style.setProperty('--fala-pessoa', 'var(--bg-elev)');
    var pm = el('span'); pm.innerHTML = C.mascote; $('#ch-tit').insertBefore(pm.firstChild, $('#ch-tit').firstChild);
    quem = 'o Perseu';
  }
  var topoIa = TOPO(C, $('#ch-tit')); topoIa.lembra(conv.videos);
  ta.placeholder = 'Mensagem para ' + quem; $('label[for=ch-txt]').textContent = 'Mensagem para ' + quem;
  $('#ch-inicio-tit').textContent = 'Converse com ' + quem;
  if (ag) {
    [$('#ch-ver'), $('#ch-ver-menu')].forEach(function (a) { a.hidden = false; a.href = C.base + '/agentes?a=' + encodeURIComponent(ag.id); });
  }

  function bt(ic, rot, cls) { var b = el('button', cls || ''); b.type = 'button'; b.innerHTML = C.ic[ic]; b.title = rot; b.setAttribute('aria-label', rot); return b; }
  var perto = true;
  rolo.addEventListener('scroll', function () { perto = rolo.scrollHeight - rolo.scrollTop - rolo.clientHeight < 80; }, { passive: true });
  function desce(forca) { if (forca || perto) rolo.scrollTop = rolo.scrollHeight; }
  // Se a lista crescer depois (fontes e emojis carregando, resposta chegando), continua no fim quando já estava lá.
  if (window.ResizeObserver) new ResizeObserver(function () { desce(); }).observe(lista);

  // A hora aparece no meio da conversa quando passa mais de uma hora entre uma mensagem e outra.
  var ultimaHora = 0;
  function poeHora(m) {
    if (m.em && m.em - ultimaHora > 36e5) lista.appendChild(el('p', 'ch-hora', F.dia(m.em) + ' ' + F.hora(m.em)));
    if (m.em) ultimaHora = m.em;
  }
  // Só o que chega agora entra com movimento; o histórico já aparece pronto.
  var calmo = matchMedia('(prefers-reduced-motion:reduce)');
  var ps = PASSOS(el, calmo);
  function entra(w) { if (!calmo.matches) w.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }); }
  // Imagens de cada mensagem já lidas (ou recém-anexadas), para não reler o banco a cada resposta
  var vistas = new WeakMap();
  function urlsDe(m) {
    if (vistas.has(m)) return Promise.resolve(vistas.get(m));
    return IM.le(m.imgs).then(function (u) { vistas.set(m, u); return u; });
  }
  function poeEu(m) {
    poeHora(m); var w = el('div', 'ch-msg ch-eu');
    if (m.imgs && m.imgs.length) {
      var fotos = el('div', 'ch-fotos'); w.appendChild(fotos);
      urlsDe(m).then(function (us) {
        us.forEach(function (u) {
          if (!u) { fotos.appendChild(el('span', 'sumiu', 'Imagem indisponível')); return; }
          var foto = el('div', 'ch-foto'), im = el('img'), cp = bt('copiar', 'Copiar imagem');
          im.src = u; im.alt = 'Imagem enviada'; im.onload = function () { desce(); };
          cp.onclick = function () { IM.copia(u).then(function () { copiou(cp); }, function () { cp.title = 'Não deu para copiar. Use o botão direito na imagem.'; cp.setAttribute('aria-label', cp.title); }); };
          foto.append(im, cp); fotos.appendChild(foto);
        });
      });
    }
    if (m.t) w.appendChild(el('div', 'ch-bolha', m.t));
    lista.appendChild(w); return w;
  }
  function poeIa(m) {
    poeHora(m); var w = el('div', 'ch-msg ch-ia'), c = el('div', 'ch-md'); c.innerHTML = md(m.t); c.hidden = !m.t.trim();
    if (m.levou) w.appendChild(ps.levou(m));
    if (m.plano) w.appendChild(ps.guardado(m.plano));
    w.appendChild(c); if (m.feitos) w.appendChild(feitos(m.feitos)); if (m.libera) w.appendChild(libera(m.libera)); w.appendChild(acoes(m)); lista.appendChild(w); return w; }
  // Falta a pessoa liberar a publicação: o botão abre a janela de painel-permissao.js
  function libera(contas) {
    var d = el('div', 'ch-libera'), b = el('button', '', 'Liberar publicação'); b.type = 'button';
    d.append(el('p', '', 'Para sair sozinho no TikTok, falta a sua permissão em: ' + contas.join(', ') + '.'), b);
    b.onclick = function () { PERMISSAO.abre(function () { b.disabled = true; b.textContent = 'Publicação liberada'; escreve('Liberei a publicação. Pode continuar.'); }); };
    return d;
  }
  // O que o agente fez durante a resposta: um cartão por vídeo, com a folhinha do dia, o vídeo, o horário
  // e o caminho para o calendário ou a biblioteca. O cartão inteiro é o link.
  var FEITO = { tirou: 'Saiu do calendário', moveu: 'Novo horário', agendou: 'Agendado', publicou: 'Enviado ao TikTok', editou: 'Vídeo organizado' };
  function feitos(l) {
    var d = el('div', 'ch-feitos');
    l.forEach(function (f) {
      var a = el('a', 'ch-feito'), dia = el('span', 'ch-feito-dia'), txt = el('span', 'ch-feito-txt'), ir = el('span', 'ch-feito-ir');
      var naLista = f.acao === 'editou' || f.acao === 'publicou';
      a.href = C.base + (naLista ? '/videos' : '/calendario'); a.target = '_top';
      if (f.quando) {
        var t = new Date(f.quando);
        dia.append(el('small', '', t.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')), el('b', '', String(t.getDate())));
      } else { dia.classList.add('sem-data'); dia.innerHTML = C.ic.semData; }
      dia.setAttribute('aria-hidden', 'true');
      txt.append(
        el('small', '', FEITO[f.acao] || FEITO.agendou),
        el('b', '', f.nome),
        el('span', '', f.quando ? t.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' }).replace('.', '') + ' · ' + F.hora(f.quando) : f.acao === 'editou' ? 'Atualizado na biblioteca' : 'Voltou para os vídeos sem data'));
      ir.append(el('span', '', naLista ? 'Ver nos vídeos' : 'Ver no calendário')); ir.insertAdjacentHTML('beforeend', C.ic.ir);
      a.append(dia, txt, ir);
      if (f.legenda) a.appendChild(el('span', 'ch-feito-legenda', f.legenda));
      d.appendChild(a);
    });
    return d;
  }

  function copiou(b) { b.innerHTML = C.ic.ok; setTimeout(function () { b.innerHTML = C.ic.copiar; }, 1500); }
  function escreve(t) { ta.value = t; ajusta(); ta.focus(); ta.setSelectionRange(t.length, t.length); }

  // Ações ao lado de cada resposta: copiar, gostei, não gostei, ouvir e (na última) tentar de novo.
  var falando = null;
  function acoes(m) {
    var a = el('div', 'ch-acoes'), cp = bt('copiar', 'Copiar'), b1 = bt('bom', 'Boa resposta'), b2 = bt('ruim', 'Resposta ruim'), ou = bt('ouvir', 'Ouvir'), rf = bt('refazer', 'Tentar de novo', 'ch-refaz');
    cp.onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(m.t).then(function () { copiou(cp); }, function () {}); };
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
    // Parada antes do texto, a resposta só tem o cartão dos passos: nada para copiar nem ouvir.
    if (!m.t.trim()) cp.hidden = ou.hidden = true;
    [cp, b1, b2, ou, rf].forEach(function (b) { a.appendChild(b); });
    return a;
  }

  var erro = null;
  function limpaErro() { if (erro) { erro.remove(); erro = null; } }
  function mostraErro(t) {
    limpaErro(); erro = el('div', 'ch-msg ch-erro'); erro.setAttribute('role', 'alert');
    erro.appendChild(el('span', '', t)); var b = el('button', '', 'Tentar de novo'); b.type = 'button';
    b.onclick = function () { limpaErro(); pede(); }; erro.appendChild(b); lista.appendChild(erro); entra(erro); desce(true);
  }

  // A conversa como vai para a IA: as imagens das últimas mensagens que têm imagem seguem junto,
  // das mais novas para as mais antigas, até ORCAMENTO caracteres (a Vercel recusa pedidos acima de 4,5 MB).
  // Nas que ficam de fora vai só um aviso no texto.
  var ORCAMENTO = 3e6;
  function paraEnviar() {
    var ultimas = conv.msgs.slice(-30); // o limite de chat.js
    var com = ultimas.filter(function (m) { return m.p === 'u' && m.imgs && m.imgs.length; }).slice(-3);
    return Promise.all(com.map(urlsDe)).then(function (urls) {
      var resta = ORCAMENTO, cabem = new Map();
      for (var k = com.length - 1; k >= 0; k--) {
        var us = urls[k].filter(Boolean), soma = us.reduce(function (s, u) { return s + u.length; }, 0);
        if (us.length && soma <= resta) { resta -= soma; cabem.set(com[k], us); }
      }
      return ultimas.map(function (m) {
        var o = { p: m.p, t: m.t };
        if (cabem.has(m)) o.imgs = cabem.get(m);
        else if (m.imgs && m.imgs.length) o.t = (m.t ? m.t + '\n' : '') + '[imagem enviada antes]';
        return o;
      });
    });
  }

  // Pede a resposta: o texto chega aos pedaços e vai sendo mostrado.
  var ctl = null, ESPERA_ENVIO = 9e4;
  function ocupado(v) { raiz.classList.toggle('respondendo', v); env.setAttribute('aria-label', v ? 'Parar resposta' : 'Enviar'); env.title = v ? 'Parar' : 'Enviar'; ajusta(); }
  function pede() {
    limpaErro();
    var m = { p: 'm', t: '' }, w = el('div', 'ch-msg ch-ia ch-esperando'), c = el('div', 'ch-md'), quadro = 0, parou = false, inicio = Date.now(), levou = null, comPlano = false, vivo = ps.aoVivo(w, inicio), pensa = ps.pensando(quem);
    c.hidden = true; w.append(pensa, c); lista.appendChild(w); entra(w); desce(true);
    ctl = new AbortController(); ocupado(true);
    function pinta() { quadro = 0; if (!m.t) return; pensa.remove(); c.hidden = false; c.innerHTML = md(m.t); desce(); }
    // O texto chega com os avisos do Perseu no meio, entre dois \u001e (chat.js): o plano e cada passo vão para o
    // cartão (painel-chat-passos.js); o que mudou na agenda, para o topo e os cartões do calendário.
    // Até chegar o texto ou o cartão, a logo do Perseu gira no lugar da resposta.
    var bruto = '';
    function separa(fim) {
      for (;;) {
        var i = bruto.indexOf('\u001e');
        if (i < 0) { m.t += bruto; bruto = ''; return; }
        m.t += bruto.slice(0, i);
        var j = bruto.indexOf('\u001e', i + 1);
        if (j < 0) { bruto = fim ? '' : bruto.slice(i); return; }
        var ev = null; try { ev = JSON.parse(bruto.slice(i + 1, j)); } catch (e) {}
        bruto = bruto.slice(j + 1);
        if (!ev) continue;
        if (ev.tipo === 'plano') { pensa.remove(); comPlano = true; vivo.plano(ev); desce(); }
        else if (ev.tipo === 'passo') vivo.passo(ev);
        else if (ev.tipo === 'permissao') m.libera = (m.libera || []).concat(ev.contas).filter(function (n, i, l) { return l.indexOf(n) === i; });
        else if (ev.nome) { (m.feitos = m.feitos || []).push(ev); topoIa.agenda(ev); }
      }
    }
    // Quanto a resposta levou, acima dela: sem passos, aparece com a primeira palavra; com passos, no fim (conta tudo).
    function marcaTempo(fim) {
      if (levou) levou.remove();
      m.levou = fim - inicio; levou = ps.levou(m); w.insertBefore(levou, w.firstChild);
    }
    function pensou() { if (!levou && !comPlano) marcaTempo(Date.now()); }
    function termina(msgErro) {
      cancelAnimationFrame(quadro); ctl = null; ocupado(false); topoIa.termina(); pensa.remove();
      separa(true);
      var plano = vivo.fim(); if (plano) m.plano = plano;
      if (m.feitos && window.perseuNuvem && perseuNuvem.sincroniza) perseuNuvem.sincroniza();
      // Com o cartão, a resposta fica mesmo sem texto: ele mostra o que já foi feito na agenda.
      if (m.t.trim() || m.plano) {
        w.classList.remove('ch-esperando'); m.em = ultimaHora = Date.now(); c.innerHTML = md(m.t); c.hidden = !m.t.trim();
        if (m.t.trim() && comPlano) marcaTempo(m.em);
        if (m.feitos) w.appendChild(feitos(m.feitos));
        if (m.libera) w.appendChild(libera(m.libera));
        w.appendChild(acoes(m));
        conv.msgs.push(m); grava(conv);
        if (parou) { m.parou = true; grava(conv); }
      } else w.remove();
      if (!m.t.trim() && !parou) mostraErro(msgErro || 'Não consegui responder agora. Tente de novo.');
      desce();
    }
    var sinal = ctl.signal;
    function nContas() { var l = []; try { l = JSON.parse(localStorage.getItem(C.contasK) || '[]') || []; } catch (e) {} return l.filter(function (c) { return c && c.user && c.rede === 'tiktok'; }).length; }
    // O topo mostra o que a IA faz e acha o vídeo citado; os ids vão junto para a IA saber de qual vídeo se fala.
    var eu = conv.msgs.filter(function (x) { return x.p === 'u'; }).pop() || {};
    // Um vídeo recém-enviado pode ainda estar subindo: espera chegar à conta, senão o agente não o encontra.
    var locais = [];
    var parada = new Promise(function (ok, falha) { sinal.addEventListener('abort', function () { falha(new DOMException('parou', 'AbortError')); }); });
    function mostraEnvio() { var e = perseuNuvem.andamento(); pensa.querySelector('.ch-pensa-tx').textContent = e ? e.longo : ''; }
    addEventListener('perseu:envio', mostraEnvio); mostraEnvio();
    Promise.race([perseuNuvem.pendentes(ESPERA_ENVIO), parada]).finally(function () {
      removeEventListener('perseu:envio', mostraEnvio); pensa.querySelector('.ch-pensa-tx').textContent = '';
    }).then(function (l) {
      locais = l;
      return Promise.all([paraEnviar(), topoIa.comeca(eu.t || '', !!(eu.imgs && eu.imgs.length), conv.videos)]);
    }).then(function (r) {
      if (r[1].length) { conv.videos = r[1]; grava(conv); }
      return fetch(C.api, {
        method: 'POST', headers: { 'content-type': 'application/json' }, signal: sinal,
        body: JSON.stringify({ mensagens: r[0], agente: conv.ag || '', formato: conv.f || '', videos: r[1], contas: nContas(), locais: locais }),
      });
    }).then(function (r) {
      if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { termina(j.erro); });
      var rd = r.body.getReader(), dec = new TextDecoder();
      function le() {
        return rd.read().then(function (x) {
          if (x.done) { bruto += dec.decode(); return termina(); }
          bruto += dec.decode(x.value, { stream: true }); separa(false); if (m.t) { topoIa.escreve(); pensou(); }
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

  // Imagens anexadas que ainda não foram enviadas (painel-chat-imagens.js)
  var anexos = ANEXOS(IM, { form: form, ta: ta, area: $('.ch-anexos'), fechar: C.ic.fechar, mudou: function () { ajusta(); } });

  // O + da caixa (painel-chat-mais.js). O que ele escreve entra depois do que a pessoa já tinha escrito.
  function acrescenta(t) { escreve(ta.value.trim() ? ta.value.replace(/\s*$/, ' ') + t : t); }
  var mais = MAIS({
    menu: $('.ch-mais-menu'), botao: $('.ch-mais'), el: el, api: C.videos, videos: topoIa.videos,
    imagens: anexos.abre, permissao: function () { PERMISSAO.abre(); }, liberada: PERMISSAO.liberada, escreve: acrescenta,
    usaVideo: function (v) {
      conv.videos = [v.id].concat((conv.videos || []).filter(function (i) { return i !== v.id; })).slice(0, 3);
      topoIa.lembra(conv.videos); acrescenta('Sobre o vídeo “' + String(v.titulo || v.nome || 'sem nome').replace(/\.(mp4|mov|webm)$/i, '') + '”: ');
    },
  });

  // Caixa de mensagem
  function podeMandar() { return anexos.tem() ? anexos.prontos() : !!ta.value.trim(); }
  function ajusta() { ta.style.height = 'auto'; ta.style.height = Math.min(200, Math.max(38, ta.scrollHeight)) + 'px'; env.disabled = !ctl && !podeMandar(); }
  function manda() {
    var t = ta.value.trim(); if (ctl || !podeMandar()) return;
    var m = { p: 'u', t: t, em: Date.now() };
    ta.value = ''; var urls = anexos.esvazia();
    function segue() { conv.msgs.push(m); grava(conv); entra(poeEu(m)); pede(); }
    if (!urls.length) return segue();
    vistas.set(m, urls);
    // Se o navegador não conseguir guardar, a imagem vai agora mesmo assim; só não fica no histórico
    IM.guarda(urls).then(function (ids) { m.imgs = ids; segue(); }, function () { m.imgs = urls.map(function () { return ''; }); segue(); });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); if (ctl) { ctl.abort(); return; } manda(); });
  ta.addEventListener('input', function () { if (ta.value === '/') { ta.value = ''; mais.abre('comandos'); } ajusta(); });
  ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!ctl) manda(); } });

  DITADO($('#ch-mic'), ta, ajusta);

  // Menu do título: ver o agente, publicação pelos agentes e limpar
  var tit = $('#ch-tit'), menu = $('#ch-menu');
  function fechaMenu() { menu.hidden = true; tit.setAttribute('aria-expanded', 'false'); }
  tit.onclick = function (e) {
    e.stopPropagation();
    if (!menu.hidden) return fechaMenu();
    menu.hidden = false; tit.setAttribute('aria-expanded', 'true');
    var f = menu.querySelector('a,button'); if (f) f.focus();
  };
  document.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target)) fechaMenu(); });
  menu.addEventListener('keydown', function (e) {
    var it = Array.prototype.slice.call(menu.querySelectorAll('a,button'));
    if (e.key === 'Escape') { fechaMenu(); tit.focus(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var i = it.indexOf(document.activeElement); it[(i + (e.key === 'ArrowDown' ? 1 : -1) + it.length) % it.length].focus(); }
  });
  $('#ch-permissao').onclick = function () { fechaMenu(); PERMISSAO.abre(); };
  $('#ch-apagar').onclick = function () {
    if (!confirm('Limpar a conversa com ' + quem + '? As mensagens somem deste navegador e não dá para recuperar.')) return;
    if (ctl) ctl.abort();
    try { perseuChats.salva(perseuChats.le().filter(function (x) { return x.id !== conv.id; })); } catch (e) {}
    IM.apaga(conv.msgs.reduce(function (l, m) { return l.concat(m.imgs || []); }, []));
    location.href = C.base + '/chat?c=' + encodeURIComponent(id);
  };

  // Mostra a conversa; se a última mensagem é do usuário (acabou de chegar do Novo chat), pede a resposta.
  conv.msgs.forEach(function (m) { if (m.p === 'u') poeEu(m); else poeIa(m); });
  desce(true); ajusta();
  if (conv.msgs.length && conv.msgs[conv.msgs.length - 1].p === 'u') pede();

  var rolagem = 0;
  return {
    raiz: raiz, titulo: nomeTopo, doAgente: !!agId, escreve: escreve,
    ocupada: function () { return !!ctl; }, comAnexo: anexos.tem,
    rascunho: function () { return ta.value; },
    // Hora da última gravação: muda se a conversa andou em outra aba
    gravada: function () { return conv.em; },
    entra: function () {
      ajusta(); rolo.scrollTop = perto ? rolo.scrollHeight : rolagem;
      if (matchMedia('(hover:hover)').matches) ta.focus({ preventScroll: true });
    },
    sai: function () {
      rolagem = rolo.scrollTop; fechaMenu(); mais.fecha();
      if (falando) falando.onclick();
      if (mic.getAttribute('aria-pressed') === 'true') mic.onclick();
    },
  };
}

// Troca de conversa sem recarregar a página: cada uma fica guardada com a sua tela, o rascunho e a resposta que estiver chegando.
function trocaConversas(C, F, conversa) {
  var molde = document.getElementById('ch'), duo = molde.parentNode, CHAT = C.base + '/chat', telas = {}, atual = null;
  molde.remove();

  // Sem conversa escolhida: a mais recente ou, sem nenhuma, a do Perseu (ou a do agente mais novo)
  function padrao(soAgentes) {
    var ultima = perseuChats.lista().filter(function (c) { return !soAgentes || F.idAgente(c.id); })[0], novo = C.ags[C.ags.length - 1];
    return ultima ? ultima.id : !soAgentes ? perseuChats.PERSEU : novo ? 'ag-' + novo.id : '';
  }
  function daConversa(id) { return perseuChats.le().filter(function (c) { return c.id === id; })[0]; }
  function tela(id) {
    var salva = daConversa(id), t = telas[id];
    if (t && (t.ocupada() || t.gravada() === (salva && salva.em))) { duo.appendChild(t.raiz); return t; }
    var raiz = molde.cloneNode(true);
    duo.appendChild(raiz);
    t = telas[id] = conversa(C, F, raiz, id);
    if (!t) { raiz.remove(); delete telas[id]; }
    return t;
  }
  function fecha() { if (atual) { atual.sai(); atual.raiz.remove(); atual = null; } }
  function abre(id) {
    fecha();
    atual = tela(id);
    if (!atual) { location.replace(CHAT); return; }
    duo.classList.add('aberta'); atual.entra();
    document.title = (atual.doAgente ? atual.titulo : 'Chat') + ' · Perseu';
    var item = document.querySelector('.lado [data-item=agente]');
    item.classList.toggle('ativo', atual.doAgente);
    if (atual.doAgente) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
    dispatchEvent(new Event('perseu:chats'));
  }
  function endereco(id) { return CHAT + (id ? '?c=' + encodeURIComponent(id) : ''); }
  function vai(id) {
    if (id === new URLSearchParams(location.search).get('c')) return;
    history.pushState(null, '', endereco(id)); abre(id);
  }
  // A conversa andou em outra aba, ou esta página voltou da memória do navegador. Se a última mensagem é da pessoa,
  // a outra aba ainda está respondendo: abrir de novo aqui pediria a mesma resposta duas vezes.
  function atualiza() {
    if (!atual || atual.ocupada() || atual.comAnexo()) return;
    var id = new URLSearchParams(location.search).get('c'), c = daConversa(id), texto = atual.rascunho();
    if ((c && c.em) === atual.gravada() || (c && c.msgs.length && c.msgs[c.msgs.length - 1].p === 'u')) return;
    abre(id); if (atual && texto) atual.escreve(texto);
  }
  addEventListener('storage', function (e) { if (e.key === C.chave) atualiza(); });
  addEventListener('pageshow', function (e) { if (e.persisted) atualiza(); });
  function lista() { fecha(); duo.classList.remove('aberta'); dispatchEvent(new Event('perseu:chats')); }

  function simples(e) { return !e.defaultPrevented && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey; }
  duo.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]'); if (!a || !simples(e) || a.pathname !== CHAT) return;
    var id = new URLSearchParams(a.search).get('c');
    if (id) { e.preventDefault(); vai(id); }
    else if (a.classList.contains('ch-volta')) { e.preventDefault(); history.pushState(null, '', CHAT); lista(); }
  });
  // Já dentro do chat, "Agentes" só volta para a conversa de um agente
  document.querySelector('.lado [data-item=agente]').addEventListener('click', function (e) {
    var id = padrao(true); if (!simples(e) || !id) return;
    e.preventDefault();
    if (!(atual && atual.doAgente)) vai(id);
  });
  addEventListener('popstate', function () { var id = new URLSearchParams(location.search).get('c'); if (id) abre(id); else lista(); });
  addEventListener('pagehide', function () { if (window.speechSynthesis) window.speechSynthesis.cancel(); });

  var busca = new URLSearchParams(location.search), inicial = busca.get('c');
  if (!inicial) {
    inicial = padrao(busca.has('agentes'));
    if (!inicial) { document.getElementById('cl-vazio').hidden = false; return; }
    if (matchMedia('(max-width:800px)').matches) return;
    history.replaceState(null, '', endereco(inicial));
  }
  abre(inicial);
  if (atual && busca.get('t')) { atual.escreve(busca.get('t')); history.replaceState(null, '', endereco(inicial)); }
}

// A página do Suporte (painel-suporte.js) usa este mesmo estilo
const css = `${L.css}${IMG.css}
/* Conversa com o agente: coluna central, o nome flutuando no topo (as falas somem por trás dele) e a caixa presa no pé */
.app.chat .principal{overflow:hidden}.app.moldura.chat,.app.chat :is(.lado,.lado-topo){background:var(--bg-lista)}
.ch{--coluna:680px;position:relative;min-width:0;min-height:0;display:flex;flex-direction:column}
.ch[hidden],.ch [hidden]{display:none}
.ch-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ch-cab{position:absolute;inset:0 0 auto;z-index:20;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:var(--s-2);height:60px;padding:0 var(--s-4);pointer-events:none}
.ch-cab::before{content:"";position:absolute;inset:0 0 -28px;z-index:-1;background:linear-gradient(var(--chat-fundo) 30%,transparent)}
.ch-cab :is(a,button,.ch-menu){pointer-events:auto}
.ch-lado{display:flex;align-items:center;gap:4px}.ch-lado:last-child{justify-content:flex-end}
.ch-volta{display:none}
.ch-ver{display:inline-flex;align-items:center;height:34px;padding:0 15px;border:1px solid var(--line-strong);border-radius:var(--r-chip);background:var(--bg-elev);color:var(--text);font-size:var(--t-apoio);font-weight:500;white-space:nowrap;transition:background var(--dur-botao) var(--ease-botao)}
.ch-ver:hover{background:var(--bg-elev-2)}
.ch-tit-w{position:relative;min-width:0}
.ch-tit{display:flex;align-items:center;gap:var(--s-2);max-width:min(46vw,420px);height:38px;padding:0 13px 0 8px;border:1px solid var(--line-strong);border-radius:var(--r-chip);background:var(--bg-elev);box-shadow:0 8px 24px -10px rgba(0,0,0,.6);color:var(--text-forte);font-size:var(--t-corpo);font-weight:500;transition:background var(--dur-botao) var(--ease-botao)}
.ch-tit .ag-av{width:24px;height:24px}.ch-tit>span:first-child:not(.ag-av){padding-left:6px}
.ch-tit #ch-tit-txt{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ch-tit .ic{width:14px;height:14px;flex:none;color:var(--text-3)}
.ch-tit:hover,.ch-tit[aria-expanded=true]{background:var(--bg-elev-2)}
.ch-menu{position:absolute;top:calc(100% + 6px);left:50%;z-index:40;width:260px;margin-left:-130px;padding:6px;border-radius:var(--r-card);background:var(--bg-modal);box-shadow:0 14px 34px -12px rgba(0,0,0,.6);animation:ch-abre .16s var(--ease-entrada)}
@keyframes ch-abre{from{opacity:0;transform:translateY(-4px) scale(.98)}}
.ch-menu a,.ch-menu button{display:flex;align-items:center;gap:10px;width:100%;min-height:36px;padding:0 10px;border-radius:var(--r-botao);font-size:var(--t-apoio);color:var(--text);text-align:left}
.ch-menu a:hover,.ch-menu button:hover,.ch-menu a:focus-visible,.ch-menu button:focus-visible{background:var(--bg-elev-2);outline:0}
.ch-menu .ic{width:17px;height:17px;flex:none;color:var(--text-3)}
.ch-menu span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ch-menu .ch-perigo,.ch-menu .ch-perigo .ic{color:#DC2626}
.ch-rolo{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.ch-lista{display:flex;flex-direction:column;justify-content:flex-start;gap:var(--s-2);max-width:calc(var(--coluna) + 2*var(--s-5));min-height:100%;margin:0 auto;padding:92px var(--s-5) var(--s-5)}
/* Descrição no fundo: só enquanto a conversa está vazia */
.ch-inicio{display:none;position:absolute;inset:60px 0 88px;place-content:center;justify-items:center;gap:var(--s-2);padding:0 var(--s-5);text-align:center;pointer-events:none}
.ch-lista:empty+.ch-inicio{display:grid}
.ch-inicio h2{max-width:100%;margin:0;color:var(--text-forte);font-size:22px;font-weight:600;line-height:28px;letter-spacing:-.01em;overflow-wrap:anywhere}
.ch-inicio p{max-width:340px;margin:0;color:var(--text-2);font-size:var(--t-corpo);line-height:22px;text-wrap:balance}
.ch-hora{margin:0;color:var(--fala-hora);font-size:13px;line-height:18px;text-align:center;padding:var(--s-5) 0 var(--s-4)}.ch-hora:first-child{padding-top:0}
.ch-eu{display:flex;justify-content:flex-end}.ch-eu:not(:first-child){margin-top:var(--s-6)}.ch-eu+.ch-ia{margin-top:var(--s-4)}
/* Sua mensagem num balão discreto à direita; a resposta solta, sem moldura, na largura da coluna */
.ch-bolha,.ch-md{color:var(--fala-texto);font-size:var(--t-corpo);line-height:24px;overflow-wrap:anywhere}
.ch-bolha{max-width:80%;padding:var(--s-2) var(--s-4);border-radius:var(--r-card);background:var(--fala-pessoa);color:var(--fala-pessoa-texto,var(--fala-texto));white-space:pre-wrap}
.ch-ia{display:flex;flex-direction:column;align-items:flex-start;gap:var(--s-2)}
.ch-md{min-width:0;max-width:100%}
.ch-md>:first-child{margin-top:0}.ch-md>:last-child{margin-bottom:0}
.ch-md p{margin:0 0 8px}
.ch-md h3,.ch-md h4,.ch-md h5{margin:20px 0 6px;font-size:16px;font-weight:600;line-height:24px;color:var(--text-forte)}
.ch-md ul,.ch-md ol{margin:0 0 12px;padding-left:22px}.ch-md li{margin:4px 0;padding-left:2px}.ch-md li>ul,.ch-md li>ol{margin:4px 0 0}
.ch-md strong{font-weight:600;color:var(--text-forte)}
.ch-md code{padding:1px 6px;border-radius:5px;background:var(--bg-elev-2);color:var(--text-2);font:13.5px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}
.ch-md pre{margin:0 0 12px;padding:12px 14px;border-radius:12px;background:var(--bg-fundo);overflow:auto}.ch-md pre code{padding:0;background:none}
.ch-md blockquote{margin:0 0 12px;padding:8px 14px;border-radius:10px;background:var(--bg-elev-2);color:var(--text-2)}
.ch-md hr{height:0;margin:10px 0;border:0}
.ch-md a{color:var(--azul-ceu);text-decoration:underline;text-underline-offset:3px}
.ch-md table{display:block;max-width:100%;overflow-x:auto;margin:0 0 12px;border-spacing:0;font-size:14.5px;line-height:22px}
.ch-md th,.ch-md td{padding:7px 11px;text-align:left;vertical-align:top}.ch-md th{font-weight:600}.ch-md tbody tr:nth-child(odd) td{background:var(--bg-elev-2)}
.ch-acoes{display:flex;flex:none;margin-left:calc(-1 * var(--s-2));opacity:0;transition:opacity var(--dur-botao) var(--ease-botao)}
.ch-ia:is(:hover,:focus-within,:last-child) .ch-acoes{opacity:1}
.ch-acoes button{display:grid;place-items:center;width:30px;height:30px;border-radius:var(--r-botao);color:var(--text-3);transition:background var(--dur-botao),color var(--dur-botao)}
.ch-acoes button:hover{background:var(--bg-elev-2);color:var(--text-forte)}
.ch-acoes .ic{width:16px;height:16px}.ch-acoes [hidden]{display:none}
.ch-acoes [aria-pressed=true]{color:var(--azul)}
.ch-ia:not(:last-child) .ch-refaz,.respondendo .ch-refaz{display:none}
.ch-vazio{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--s-2);padding:var(--s-5);text-align:center;color:var(--text-2)}.ch-vazio[hidden]{display:none}
.ch-vazio svg{width:110px;height:110px}.ch-vazio .corpo{fill:var(--bg-elev-2)}
.ch-vazio h1{margin:var(--s-3) 0 0;color:var(--text-forte);font-size:20px;font-weight:500;letter-spacing:-.015em}.ch-vazio p{margin:0;font-size:var(--t-corpo)}
.ch-vazio a{display:inline-flex;align-items:center;height:40px;margin-top:var(--s-3);padding:0 20px;border-radius:var(--r-chip);background:var(--grad-acento);color:#fff;font-size:var(--t-apoio);font-weight:600}
.ch-erro{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;margin-top:var(--s-3);padding:11px 16px;border-radius:var(--r-card);background:#FEF2F2;color:#B91C1C;font-size:14px;line-height:20px}
.ch-erro button{font-weight:500;color:inherit;text-decoration:underline;text-underline-offset:3px}
.ch-pe{flex:none;padding:0 var(--s-5) var(--s-4)}
/* A caixa em duas linhas: o texto em cima; embaixo, anexar à esquerda e falar e enviar à direita */
.ch-caixa{display:grid;grid-template-columns:auto 1fr auto auto;grid-template-areas:"anexos anexos anexos anexos" "txt txt txt txt" "mais . mic env";align-items:center;column-gap:var(--s-1);max-width:var(--coluna);margin:0 auto;padding:var(--s-3) var(--s-2) var(--s-2);border:1px solid var(--line-strong);border-radius:var(--r-moldura);background:var(--bg-elev);box-shadow:var(--sombra-neutra)}
.ch-caixa [hidden]{display:none}.ch-anexos{grid-area:anexos}.ch-mais{grid-area:mais}.ch-mic{grid-area:mic}.ch-env{grid-area:env}
.ch-caixa textarea{grid-area:txt;min-width:0;height:38px;max-height:200px;margin-bottom:var(--s-2);padding:var(--s-1) var(--s-2);border:0;outline:0;resize:none;background:none;font-size:var(--t-corpo);line-height:24px;color:var(--text-forte)}
.ch-caixa textarea::placeholder{color:var(--text-3);opacity:1}
.ch-bt,.ch-env{display:grid;place-items:center;flex:none;width:40px;height:40px;border-radius:50%;transition:background var(--dur-botao),color var(--dur-botao),opacity var(--dur-botao)}
.ch-bt{color:var(--text-forte)}.ch-bt:hover{background:var(--bg-elev-2)}
.ch-bt .ic{width:21px;height:21px}
.ch-mic[aria-pressed=true]{background:#FEE2E2;color:#DC2626}
.ch-env{background:var(--cor-ag,var(--azul-fundo));color:var(--sobre-ag,var(--text-forte))}.ch-env svg{width:19px;height:19px}
.ch-env:hover:not(:disabled){opacity:.88}
.ch-env:disabled{cursor:default}.ch-env:disabled svg{opacity:.6}
.ch-env .i-parar,.respondendo .ch-env .i-sobe{display:none}.respondendo .ch-env .i-parar{display:block}
.ch :is(.ch-ver,.ch-tit,.ch-bt,.ch-env,.ch-acoes button):focus-visible{outline:none;box-shadow:var(--anel-foco)}
@media (min-width:801px){.ch #ch-ver-menu{display:none}}
@media (max-width:800px){.app.chat,.app.chat .principal{height:100dvh}.ch-lista{padding:84px var(--s-4) var(--s-4)}.ch-pe{padding:0 10px 10px}.ch-caixa textarea{font-size:16px}.ch-bolha{max-width:88%}.ch-cab{padding:0 var(--s-2)}
  .ch-volta{display:grid}.ch-ver{display:none}.ch-ia:not(:last-child) .ch-acoes{display:none}}
@media (prefers-reduced-motion:reduce){.ch-menu{animation:none}.ch-ver,.ch-tit,.ch-acoes,.ch-bt,.ch-env{transition:none}}
.ch-feitos{display:flex;flex-direction:column;gap:var(--s-2);align-self:stretch;max-width:min(100%,480px)}
/* Cartão do que mudou na agenda: azul claro sobre o preto, a folhinha do dia, o vídeo e o horário, e o caminho ao calendário */
.ch-feito{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;column-gap:var(--s-3);padding:var(--s-3);border:1px solid var(--acento-borda);border-radius:var(--r-card);background:var(--grad-acento-soft);color:var(--text);text-decoration:none;transition:border-color var(--dur-botao) var(--ease-botao)}
.ch-feito-dia{display:grid;place-items:center;align-content:center;width:48px;height:52px;border-radius:var(--r-selo);background:var(--acento-bg);box-shadow:inset 0 0 0 1px var(--acento-borda);line-height:1}
.ch-feito-dia small{color:var(--azul-ceu);font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}
.ch-feito-dia b{margin-top:var(--s-1);color:var(--text-forte);font-size:20px;font-weight:600;letter-spacing:-.02em}
.ch-feito-dia.sem-data{color:var(--azul-ceu)}.ch-feito-dia.sem-data .ic{width:22px;height:22px}
.ch-feito-txt{display:flex;flex-direction:column;min-width:0;gap:2px}
.ch-feito-txt small{color:var(--azul-ceu);font-size:12px;font-weight:600;line-height:16px;letter-spacing:.04em;text-transform:uppercase}
.ch-feito-txt b{overflow:hidden;color:var(--text-forte);font-size:15px;font-weight:600;line-height:20px;text-overflow:ellipsis;white-space:nowrap}
.ch-feito-txt span{overflow:hidden;color:var(--text-2);font-size:13px;line-height:18px;text-overflow:ellipsis;white-space:nowrap}
.ch-feito-ir{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 var(--s-3);border-radius:var(--r-chip);background:var(--acento-bg);color:var(--azul-ceu);font-size:13px;font-weight:600;white-space:nowrap;transition:background var(--dur-botao) var(--ease-botao)}
.ch-feito-ir .ic{width:15px;height:15px;transition:transform var(--dur-botao) var(--ease-botao)}
.ch-feito:hover{border-color:var(--azul)}.ch-feito:hover .ch-feito-ir{background:var(--acento-borda)}.ch-feito:hover .ch-feito-ir .ic{transform:translateX(3px)}
.ch-feito:focus-visible{outline:none;box-shadow:var(--anel-foco)}
@media (max-width:520px){.ch-feito{grid-template-columns:auto minmax(0,1fr)}.ch-feito-ir{grid-column:2;justify-self:start;margin-top:var(--s-2)}}
@media (prefers-reduced-motion:reduce){.ch-feito,.ch-feito-ir,.ch-feito-ir .ic{transition:none}}
.ch-feito-legenda{grid-column:1/-1;margin-top:var(--s-3);color:var(--text);font-size:var(--t-apoio);line-height:var(--t-apoio-lh);white-space:pre-wrap;overflow-wrap:anywhere}
.ch-libera{display:flex;align-items:center;flex-wrap:wrap;gap:var(--s-3);max-width:480px;padding:var(--s-3) var(--s-4);border-radius:var(--r-card);background:var(--bg-elev);color:var(--text)}
.ch-libera p{flex:1 1 220px;margin:0;font-size:var(--t-apoio);line-height:var(--t-apoio-lh)}
.ch-libera button{height:36px;padding:0 var(--s-4);border-radius:var(--r-botao);background:var(--grad-acento);color:var(--text-forte);font-size:var(--t-apoio);font-weight:600}
.ch-libera button:disabled{background:var(--bg-elev-2);color:var(--text-2)}
.ch-libera button:focus-visible{outline:none;box-shadow:var(--anel-foco)}
${TOPO.css}${PASSOS.css}${PERMISSAO.css}${MAIS.css}`;

function paginaChat({ email, base, ags, chats, corpo, liberada = false }) {
  const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  const cfg = {
    mascote: require('./painel-mascote').avatar(),
    chave: 'perseu:chats:' + String(email || ''),
    // Contas para onde publicar (aba Contas): sem nenhuma, o Perseu não agenda pelo chat
    contasK: 'perseu:contas-destino:' + String(email || ''),
    base, ags,
    // A prévia local não tem login: usa a rota de teste do server.js.
    api: base === '/painel' ? '/api/chat' : '/api/chat-previa',
    videos: base === '/painel' ? '/api/videos' : '/api/videos-previa',
    ic: { ir: IC.ir, semData: IC.semData, copiar: IC.copiar, ok: IC.ok, bom: IC.bom, ruim: IC.ruim, ouvir: IC.ouvir, refazer: IC.refazer, fechar: IC.fechar },
  };

  const silhueta = `<svg viewBox="14 12 72 72" aria-hidden="true">${corpo}</svg>`;
  const html = `
    <div class="duo">${L.html({ chats, lixo: IC.lixo })}
    <div class="ch-vazio" id="cl-vazio" hidden>${silhueta}<h1>Crie um agente para conversar</h1><p>Ele aparece aqui à esquerda assim que estiver pronto.</p><a href="${base}/agentes">Criar agente</a></div>
    <section class="ch" id="ch" aria-label="Conversa" hidden>
      <header class="ch-cab">
        <div class="ch-lado">
          <a class="topo-bt ch-volta" href="${base}/chat" target="_top" title="Todas as conversas" aria-label="Todas as conversas">${IC.volta}</a>
        </div>
        <div class="ch-tit-w">
          <button class="ch-tit" id="ch-tit" type="button" aria-haspopup="menu" aria-expanded="false"><span id="ch-tit-txt">Conversa</span>${IC.chev}</button>
          <div class="ch-menu" id="ch-menu" role="menu" hidden>
            <a id="ch-ver-menu" target="_top" role="menuitem" hidden>${IC.pessoa}<span>Ver agente</span></a>
            <button type="button" role="menuitem" id="ch-permissao">${IC.escudo}<span>Publicação pelos agentes</span></button>
            <button type="button" role="menuitem" class="ch-perigo" id="ch-apagar">${IC.lixo}<span>Limpar conversa</span></button>
          </div>
        </div>
        <div class="ch-lado"><a class="ch-ver" id="ch-ver" target="_top" hidden>Ver agente</a></div>
      </header>
      <div class="ch-rolo" id="ch-rolo">
        <div class="ch-lista" id="ch-lista" aria-live="polite"></div>
        <div class="ch-inicio"><h2 id="ch-inicio-tit">Comece a conversa</h2><p>Peça para agendar, publicar ou escrever a legenda dos seus vídeos.</p></div>
      </div>
      <div class="ch-pe">
        <form class="ch-caixa" id="ch-form" autocomplete="off">
          <div class="ch-anexos" hidden></div>
          <button class="ch-bt ch-mais" type="button" title="Adicionar" aria-label="Adicionar à conversa" aria-haspopup="menu" aria-expanded="false">${IC.mais}</button>${MAIS.html({ base })}
          <label class="ch-sr" for="ch-txt">Mensagem para o Perseu</label>
          <textarea id="ch-txt" rows="1" maxlength="4000" placeholder="Mensagem"></textarea>
          <button class="ch-bt ch-mic" type="button" id="ch-mic" title="Falar" aria-label="Falar a mensagem" aria-pressed="false" hidden>${IC.mic}</button>
          <button class="ch-env" type="submit" id="ch-env" aria-label="Enviar" title="Enviar" disabled>${IC.sobe}${IC.parar}</button>
        </form>
      </div>
    </section>
    </div>${dialogo({ lixo: IC.lixo, email, base })}${PERMISSAO.html({ fechar: IC.fechar })}`;

  const js = `
<script>
(function(){
var md=${md.toString()};
var DITADO=${ditado.toString()};
var IM=(${IMG.imagens.toString()})(),ANEXOS=${IMG.anexos.toString()};
var TOPO=${TOPO.topo.toString()};
var PASSOS=${PASSOS.passos.toString()};
var PERMISSAO=(${PERMISSAO.janela.toString()})(${J(base !== '/painel')},${J(!!liberada)});
var MAIS=${MAIS.mais.toString()};
var C=${J(cfg)},F=(${L.ferramentas.toString()})();
// Imagens que nenhuma conversa guardada usa mais saem do navegador
IM.limpa(perseuChats.le().reduce(function(l,c){(c.msgs||[]).forEach(function(m){l=l.concat(m.imgs||[])});return l},[]));
(${L.menuAgente.toString()})(C);
(${trocaConversas.toString()})(C,F,${conversa.toString()});
})();
</script>`;

  return { html, css, js };
}

module.exports = { paginaChat, md, css, ditado, IC };

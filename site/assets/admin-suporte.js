/* Perseu admin — a caixa de entrada do suporte: a lista de atendimentos à esquerda e a conversa ao lado, onde a equipe responde. */
// A: { D, eu, ic, esc, data, pessoa(id), pedidos(), mudou(pedidos) }
window.AdminSuporte = function (A) {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, URL_API = A.D.acoesSuporte || '/api/auth/admin-suporte', LISTA = 10000, CONVERSA = 2000, MAX_IMAGENS = 4;
  var ASSUNTOS = A.D.assuntos || {}, caixa = $('#caixa'), lado = matchMedia('(min-width:801px)');
  var naTela = false, id = '', ultima = 0, anterior = null, enviando = false, relogio, relogioLista, rascunhos = {}, anexos = {}, saindo = [], busca = '', filtro = 'todas', fica = '', semRede = false, noFim = true;
  var EMOJIS = ['😀', '😊', '😉', '😅', '🥳', '😍', '🤔', '😕', '👋', '👍', '👌', '🙏', '👏', '💪', '❤️', '💙', '✅', '⚠️', '🎉', '🚀', '⏳', '🔧', '📎', '📹'];
  var ESTADOS = { esperando: 'Esperando resposta', respondido: 'Respondido', resolvido: 'Resolvido' };
  var GRUPOS = [['esperando', 'Esperando resposta'], ['respondido', 'Respondidos'], ['resolvido', 'Resolvidos']];
  var FILTROS = [['todas', 'Todas', 'Ninguém pediu ajuda ainda.'], ['novas', 'Novas', 'Nenhuma mensagem nova.', 'A equipe ainda não respondeu'], ['naoLidas', 'Não lidas', 'Nenhuma mensagem não lida.', 'Você ainda não abriu neste navegador'], ['naoResolvidas', 'Não resolvidas', 'Nenhum atendimento em aberto.', 'Atendimentos em aberto']];
  // shortcut: o que já foi lido fica neste navegador; se a equipe precisar da mesma marca em todo lugar, criar visto_equipe_em em suporte_pedidos
  var GUARDA = 'perseu-suporte-lidas', lidas = {};
  try { lidas = JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch (e) { /* começa sem nada lido */ }
  var SILHUETA = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="15" r="7"/><ellipse cx="20" cy="32" rx="12" ry="8"/></svg>';

  function pede(corpo) {
    return fetch(URL_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
      .catch(function () { throw new Error('Sem internet. Tente de novo.'); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.erro || 'Não deu certo agora. Tente de novo.'); return j; }); });
  }
  function atualiza() {
    clearTimeout(relogioLista);
    return pede({ acao: 'lista' }).then(function (j) { A.mudou(j.pedidos); }, function () { /* tenta de novo na próxima volta */ })
      .then(function () { clearTimeout(relogioLista); if (!document.hidden) relogioLista = setTimeout(atualiza, LISTA); });
  }

  function situacao(p) { return p.estado === 'resolvido' ? 'resolvido' : p.ultima_de === 'pessoa' ? 'esperando' : 'respondido'; }
  function naoLida(p) { return p.ultima_de === 'pessoa' && !(new Date(lidas[p.id]) >= new Date(p.ultima_em)); }
  function passa(f, p) { return f === 'novas' ? situacao(p) === 'esperando' : f === 'naoLidas' ? naoLida(p) : f !== 'naoResolvidas' || p.estado === 'aberto'; }
  function leu(p) {
    if (!naoLida(p)) return;
    lidas[p.id] = p.ultima_em;
    Object.keys(lidas).forEach(function (x) { if (!pedido(x)) delete lidas[x]; });
    try { localStorage.setItem(GUARDA, JSON.stringify(lidas)); } catch (e) { /* vale só nesta visita */ }
    pintaLista();
  }
  function assunto(p) { return ASSUNTOS[p.assunto] || p.assunto; }
  function numero(p) { return 'Nº ' + p.id.slice(0, 8).toUpperCase(); }
  function nome(p) { return (A.pessoa(p.user_id) || {}).nome || p.email.split('@')[0]; }
  function foto(p) { var f = (A.pessoa(p.user_id) || {}).foto; return '<span class="cx-foto" aria-hidden="true">' + SILHUETA + (f ? '<img src="' + A.esc(f) + '" alt="" referrerpolicy="no-referrer">' : '') + '</span>'; }
  function diasAtras(s) { var zero = function (x) { return new Date(x).setHours(0, 0, 0, 0); }; return Math.round((zero(Date.now()) - zero(s)) / 864e5); }
  function hora(s) { return new Date(s).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function quando(s) { var n = diasAtras(s); return n === 0 ? hora(s) : n === 1 ? 'Ontem' : new Date(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); }
  function dia(s) { var n = diasAtras(s); return n === 0 ? 'Hoje' : n === 1 ? 'Ontem' : new Date(s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function pedido(x) { return A.pedidos().filter(function (p) { return p.id === x; })[0]; }

  // Um risco: enviada. Dois riscos azuis: a pessoa abriu a conversa depois dela. Só a equipe vê.
  function viu(p, em) { return new Date(em) <= new Date(p.visto_pessoa_em); }
  function visto(sim) { var t = sim ? 'Vista' : 'Enviada'; return '<span class="visto' + (sim ? ' sim' : '') + '" role="img" aria-label="' + t + '" title="' + t + '">' + A.ic(sim ? 'visto' : 'enviada') + '</span>'; }

  /* ---------- Lista ---------- */
  function linha(p) {
    var s = situacao(p), nova = naoLida(p);
    return '<li><button type="button" class="cx-item' + (nova ? ' nova' : '') + '" data-pedido="' + A.esc(p.id) + '"' + (p.id === id ? ' aria-current="true"' : '') + '>' + '<span class="cx-quem">' + foto(p) + '<i class="cx-luz ' + s + '"></i></span>' +
      '<span class="cx-txt"><b>' + A.esc(nome(p)) + '</b><time>' + quando(p.ultima_em) + '</time><small>' + (p.ultima_de === 'equipe' ? visto(viu(p, p.ultima_em)) : '') + A.esc(p.ultima) + '</small>' + (nova ? '<i class="cx-novo" role="img" aria-label="Não lida"></i>' : '') + '</span></button></li>';
  }
  function pintaLista() {
    var q = busca.toLowerCase(), todos = A.pedidos();
    var vis = todos.filter(function (p) { return (passa(filtro, p) || (filtro === 'naoLidas' && p.id === fica)) && (!q || [nome(p), p.email, p.titulo, p.ultima, assunto(p), numero(p)].join(' ').toLowerCase().indexOf(q) >= 0); });
    var foco = document.activeElement && document.activeElement.dataset.pedido;
    $('#cx-lista').innerHTML = GRUPOS.map(function (g) {
      var l = vis.filter(function (p) { return situacao(p) === g[0]; });
      // Quem espera há mais tempo aparece primeiro
      if (g[0] === 'esperando') l.reverse();
      return l.length ? '<h3>' + g[1] + '</h3><ul>' + l.map(linha).join('') + '</ul>' : '';
    }).join('') || '<p class="nada">' + (!A.D.suporte ? 'O suporte ainda não foi ligado.' : !todos.length ? FILTROS[0][2] : q ? 'Nada encontrado.' : FILTROS.filter(function (f) { return f[0] === filtro; })[0][2]) + '</p>';
    $('#cx-vazio').textContent = todos.length ? 'Escolha um atendimento para ler e responder.' : 'As conversas aparecem aqui.';
    if (foco) { var b = $('#cx-lista [data-pedido="' + foco + '"]'); if (b) b.focus(); }
    caixa.querySelectorAll('[data-filtro]').forEach(function (b) {
      var f = b.dataset.filtro, n = f === 'todas' ? 0 : todos.filter(function (p) { return passa(f, p); }).length;
      b.setAttribute('aria-pressed', String(f === filtro)); b.lastChild.textContent = n > 99 ? '99+' : n || '';
    });
  }

  /* ---------- Conversa ---------- */
  function balao(m, seguida) {
    var nossa = m.de === 'equipe', e = document.createElement('div'), p;
    e.className = 'fala ' + (nossa ? 'nossa' : 'dela') + (seguida ? ' seguida' : '');
    e.innerHTML = (nossa ? '' : foto(pedido(id) || { user_id: '', email: '' })) + '<div class="balao"></div>';
    var b = e.lastChild;
    if (nossa && m.autor !== A.eu && !seguida) { p = document.createElement('small'); p.textContent = m.autor || 'Equipe'; b.append(p); }
    if (m.imagens && m.imagens.length) {
      p = document.createElement('div'); p.className = 'fotos'; b.append(p);
      m.imagens.forEach(function (url) {
        var a = document.createElement(url ? 'a' : 'span'), img;
        if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; img = new Image(); img.src = url; img.alt = 'Imagem enviada, abrir em outra aba'; a.append(img); } else a.textContent = 'Imagem indisponível';
        p.append(a);
      });
    }
    if (m.texto) { p = document.createElement('p'); p.textContent = m.texto; b.append(p); }
    p = document.createElement('span'); p.className = 'cx-hora'; p.title = A.data(m.criado_em); p.textContent = hora(m.criado_em); b.append(p);
    return e;
  }
  function fala(m) {
    if (m.id <= ultima) return; ultima = m.id;
    var novoDia = !anterior || dia(anterior.criado_em) !== dia(m.criado_em), d, e;
    // A mensagem de verdade toma o lugar da que já aparecia como "enviando"
    if (m.de === 'equipe' && m.autor === A.eu && saindo.length) tira(saindo[0]);
    if (novoDia) { d = document.createElement('p'); d.className = 'cx-dia'; d.textContent = dia(m.criado_em); $('#cx-falas').append(d); }
    e = balao(m, !novoDia && anterior.de === m.de && anterior.autor === m.autor);
    if (m.de === 'equipe') { e.dataset.em = m.criado_em; e.querySelector('.cx-hora').insertAdjacentHTML('beforeend', visto(false)); }
    $('#cx-falas').append(e); saindo.forEach(function (x) { $('#cx-falas').append(x); }); anterior = m;
  }
  function mostraSaindo(texto, fotos) {
    var e = balao({ de: 'equipe', autor: A.eu, texto: texto, imagens: fotos.map(function (f) { return URL.createObjectURL(f); }), criado_em: Date.now() }, !!anterior && anterior.de === 'equipe');
    e.classList.add('saindo'); e.querySelector('.cx-hora').textContent = 'Enviando…';
    $('#cx-falas').append(e); noFim = true; $('#cx-falas').scrollTop = $('#cx-falas').scrollHeight; saindo.push(e);
    return e;
  }
  function tira(e) { saindo = saindo.filter(function (x) { return x !== e; }); e.querySelectorAll('img').forEach(function (i) { URL.revokeObjectURL(i.src); }); e.remove(); }
  function pinta(j) {
    var p = j.pedido, s = situacao(p), falas = $('#cx-falas'), tinha = ultima;
    $('#cx-estado').className = 'cx-estado ' + s; $('#cx-estado').textContent = ESTADOS[s];
    $('#cx-nome').textContent = nome(p);
    $('#cx-meta').textContent = [assunto(p), p.email, numero(p)].join(' · ');
    $('#cx-texto').placeholder = 'Responder para ' + nome(p) + '…';
    $('#cx-resolve').hidden = s === 'resolvido';
    $('#cx-pessoa').hidden = !A.pessoa(p.user_id); $('#cx-pessoa').dataset.ficha = p.user_id;
    j.mensagens.forEach(fala);
    falas.querySelectorAll('.nossa[data-em]').forEach(function (e) { if (viu(p, e.dataset.em)) { delete e.dataset.em; e.querySelector('.visto').outerHTML = visto(true); } });
    if (ultima > tinha && noFim) falas.scrollTop = falas.scrollHeight;
  }
  function confere() {
    clearTimeout(relogio);
    var de = id;
    return pede({ acao: 'ver', id: id, desde: ultima }).then(function (j) { if (de !== id) return; pinta(j); if (naTela && !document.hidden) leu(j.pedido); if (semRede) { semRede = false; $('#cx-erro').textContent = ''; } A.mudou(A.pedidos().map(function (p) { return p.id === de ? j.pedido : p; })); }, function (e) { if (de === id) { semRede = true; $('#cx-erro').textContent = e.message; } })
      .then(function () { clearTimeout(relogio); if (naTela && id && de === id && !document.hidden) relogio = setTimeout(confere, CONVERSA); });
  }
  function cabe() { var t = $('#cx-texto'); $('#cx-manda').disabled = enviando || !(t.value.trim() || (anexos[id] || []).length); t.style.height = ''; t.style.height = Math.min(200, Math.max(44, t.scrollHeight)) + 'px'; }
  function faz(corpo, falhou) {
    var de = id;
    enviando = true; cabe(); $('#cx-resolve').disabled = true; $('#cx-erro').textContent = '';
    return corpo.then(function (c) { c.id = de; return pede(c); }).then(function () { atualiza(); if (de === id) confere(); }, function (e) { if (falhou) falhou(de); if (de === id) $('#cx-erro').textContent = e.message; })
      .then(function () { enviando = false; cabe(); $('#cx-resolve').disabled = false; });
  }

  /* ---------- Imagens ---------- */
  function pintaAnexos() {
    $('#cx-anexos').replaceChildren.apply($('#cx-anexos'), (anexos[id] || []).map(function (f, i) {
      var s = document.createElement('span'), img = new Image();
      img.src = URL.createObjectURL(f); img.alt = ''; img.onload = function () { URL.revokeObjectURL(img.src); };
      s.innerHTML = '<button type="button" data-tira="' + i + '" aria-label="Tirar a imagem ' + (i + 1) + '" title="Tirar">' + A.ic('fechar') + '</button>'; s.prepend(img);
      return s;
    }));
    cabe();
  }
  function anexa(arquivos) {
    var l = anexos[id] || [], erro = '';
    arquivos.forEach(function (f) {
      if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) erro = 'Use uma imagem PNG, JPG, WEBP ou GIF.';
      else if (f.size > 10 * 1048576) erro = 'A imagem precisa ter até 10 MB.';
      else if (l.length >= MAX_IMAGENS) erro = 'Até ' + MAX_IMAGENS + ' imagens por mensagem.';
      else l = l.concat(f);
    });
    anexos[id] = l; $('#cx-erro').textContent = erro; pintaAnexos(); $('#cx-texto').focus();
  }
  // O arquivo vai direto para o armazenamento; o servidor só recebe o caminho dele
  function sobe(de, f) {
    return pede({ acao: 'imagem', id: de, tipo: f.type, tamanho: f.size }).then(function (j) {
      return fetch(j.envio, { method: 'PUT', headers: { 'content-type': f.type }, body: f }).catch(function () { return {}; })
        .then(function (r) { if (!r.ok) throw new Error('A imagem não subiu. Tente de novo.'); return j.caminho; });
    });
  }
  function manda() {
    var de = id, t = $('#cx-texto').value.trim(), fotos = anexos[de] || [], e = mostraSaindo(t, fotos);
    $('#cx-texto').value = rascunhos[de] = ''; anexos[de] = []; pintaAnexos();
    faz(Promise.all(fotos.map(function (f) { return sobe(de, f); })).then(function (caminhos) { return { acao: 'responder', texto: t, imagens: caminhos }; }), function () {
      // Não foi: a mensagem volta para a caixa, antes do que foi escrito enquanto isso
      tira(e); rascunhos[de] = [t, rascunhos[de]].filter(Boolean).join('\n'); anexos[de] = fotos.concat(anexos[de] || []).slice(0, MAX_IMAGENS);
      if (de === id) { $('#cx-texto').value = rascunhos[de]; pintaAnexos(); }
    });
  }
  function abre(novo, foca) {
    var p = pedido(novo); if (!p) return;
    if (id !== novo) {
      id = novo; ultima = 0; anterior = null; saindo = []; noFim = true;
      $('#cx-falas').replaceChildren(); $('#cx-erro').textContent = ''; $('#cx-texto').value = rascunhos[id] || '';
      $('#cx-foto').innerHTML = foto(p);
    }
    caixa.classList.add('aberta'); $('#cx-vazio').hidden = true; $('#cx-aberta').hidden = false;
    pinta({ pedido: p, mensagens: [] }); pintaAnexos(); pintaLista();
    history.replaceState(null, '', '#suporte/' + id);
    if (foca) $('#cx-texto').focus();
    confere();
  }
  function fecha() {
    var de = id; id = ''; clearTimeout(relogio); caixa.classList.remove('aberta'); $('#cx-vazio').hidden = false; $('#cx-aberta').hidden = true;
    history.replaceState(null, '', '#suporte'); pintaLista();
    var b = de && $('#cx-lista [data-pedido="' + de + '"]'); if (b) b.focus();
  }

  caixa.innerHTML = '<section class="cx-lado" aria-label="Atendimentos"><header><h2>Mensagens</h2><button type="button" class="cx-bt" id="cx-abre-busca" aria-label="Buscar nos atendimentos" title="Buscar" aria-expanded="false" aria-controls="cx-busca">' + A.ic('lupa') + '</button></header>' +
    '<input type="search" id="cx-busca" placeholder="Buscar por nome, e-mail ou mensagem" aria-label="Buscar nos atendimentos" hidden><div class="cx-filtros" role="group" aria-label="Filtrar as mensagens">' + FILTROS.map(function (f) { return '<button type="button" data-filtro="' + f[0] + '"' + (f[3] ? ' title="' + f[3] + '"' : '') + '>' + f[1] + ' <span></span></button>'; }).join('') + '</div><div class="cx-lista" id="cx-lista"></div></section>' +
    '<section class="cx-conversa" aria-label="Conversa"><p class="cx-vazio" id="cx-vazio"></p><div class="cx-aberta" id="cx-aberta" hidden>' +
    '<header><button type="button" class="cx-bt cx-volta" aria-label="Voltar para a lista">' + A.ic('volta') + '</button><span id="cx-foto"></span><div class="cx-cab"><div><h2 id="cx-nome"></h2><span class="cx-estado" id="cx-estado"></span></div><p id="cx-meta"></p></div><div class="cx-acoes"><button type="button" class="bt" id="cx-resolve">Marcar como resolvido</button><button type="button" class="bt" id="cx-pessoa" aria-haspopup="dialog">' + A.ic('pessoa') + 'Dados do usuário</button></div></header>' +
    '<div class="cx-falas" id="cx-falas" role="log" aria-label="Mensagens" tabindex="0"></div>' +
    '<form class="cx-pe"><p class="erro" id="cx-erro" role="alert"></p><div><div class="cx-anexos" id="cx-anexos"></div><textarea id="cx-texto" rows="1" maxlength="2000" aria-label="Sua resposta"></textarea><button type="button" class="cx-bt" id="cx-clipe" aria-label="Enviar imagens" title="Enviar imagens (ou cole aqui)">' + A.ic('clipe') + '</button><input type="file" id="cx-arquivo" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden><button type="button" class="cx-bt" id="cx-emoji" popovertarget="cx-emojis" aria-label="Colocar um emoji" title="Emoji">' + A.ic('rosto') + '</button><button class="cx-manda" id="cx-manda">Enviar' + A.ic('sobe') + '</button></div></form>' +
    '<div class="cx-emojis" id="cx-emojis" popover>' + EMOJIS.map(function (e) { return '<button type="button" data-emoji="' + e + '">' + e + '</button>'; }).join('') + '</div></div></section>';

  caixa.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pedido) { fica = b.dataset.pedido; abre(fica, lado.matches); }
    else if (b.dataset.filtro) { filtro = b.dataset.filtro; fica = ''; pintaLista(); }
    else if (b.dataset.emoji) { $('#cx-emojis').hidePopover(); var t = $('#cx-texto'); t.focus(); t.setRangeText(b.dataset.emoji, t.selectionStart, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input')); }
    else if (b.classList.contains('cx-volta')) fecha();
    else if (b.id === 'cx-resolve') faz(Promise.resolve({ acao: 'resolver' }));
    else if (b.id === 'cx-clipe') $('#cx-arquivo').click();
    else if (b.dataset.tira) { anexos[id].splice(+b.dataset.tira, 1); pintaAnexos(); $('#cx-texto').focus(); }
    else if (b.id === 'cx-abre-busca') {
      var c = $('#cx-busca'); c.hidden = !c.hidden; b.setAttribute('aria-expanded', String(!c.hidden));
      if (c.hidden) { c.value = busca = ''; pintaLista(); } else c.focus();
    }
  });
  // Foto que não carrega sai, e fica a silhueta
  caixa.addEventListener('error', function (e) { if (e.target.tagName !== 'IMG') return; if (e.target.closest('.fotos')) e.target.replaceWith('Imagem indisponível'); else e.target.remove(); }, true);
  // Quem está no fim da conversa continua no fim quando chega mensagem ou uma imagem termina de carregar
  $('#cx-falas').addEventListener('scroll', function () { noFim = this.scrollHeight - this.scrollTop - this.clientHeight < 80; }, { passive: true });
  $('#cx-falas').addEventListener('load', function () { if (noFim) this.scrollTop = this.scrollHeight; }, true);
  $('#cx-emojis').addEventListener('beforetoggle', function (e) { if (e.newState !== 'open') return; var r = $('#cx-emoji').getBoundingClientRect(); this.style.left = r.left + 'px'; this.style.bottom = innerHeight - r.top + 8 + 'px'; });
  $('#cx-busca').addEventListener('input', function () { busca = this.value.trim(); pintaLista(); });
  $('#cx-texto').addEventListener('input', function () { rascunhos[id] = this.value; cabe(); });
  $('#cx-texto').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); caixa.querySelector('form').requestSubmit(); } });
  caixa.querySelector('form').addEventListener('submit', function (e) {
    e.preventDefault(); if ($('#cx-manda').disabled) return;
    manda();
  });
  $('#cx-arquivo').addEventListener('change', function () { anexa(Array.from(this.files)); this.value = ''; });
  // Colar em qualquer lugar da conversa. Texto copiado do Word ou do Excel também traz uma imagem dele: aí vale o texto
  document.addEventListener('paste', function (e) {
    var d = e.clipboardData, l = Array.from(d ? d.files : []);
    if (!naTela || !id || !l.length || e.target.id === 'cx-busca' || document.querySelector('dialog[open]') || (d.getData('text/html') && d.getData('text/plain'))) return;
    e.preventDefault(); anexa(l);
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) return; if (A.D.suporte) atualiza(); if (naTela && id) confere(); });
  if (A.D.suporte) relogioLista = setTimeout(atualiza, LISTA);

  return {
    assunto: assunto, situacao: function (p) { return ESTADOS[situacao(p)]; }, pinta: pintaLista,
    // Ao entrar, abre o atendimento do endereço; no computador, sem um, abre o primeiro da lista
    mostra: function (sim, qual) {
      naTela = sim; caixa.hidden = !sim; document.documentElement.classList.toggle('com-caixa', sim); clearTimeout(relogio);
      if (!sim) return;
      pintaLista();
      var b = $('#cx-lista [data-pedido]'), alvo = pedido(qual) ? qual : id || (lado.matches && b ? b.dataset.pedido : '');
      if (alvo) abre(alvo);
    },
  };
};

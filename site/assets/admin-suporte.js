/* Perseu admin — a caixa de entrada do suporte: a lista de atendimentos à esquerda e a conversa ao lado, onde a equipe responde. */
// A: { D, eu, ic, esc, data, pessoa(id), pedidos(), mudou(pedidos) }
window.AdminSuporte = function (A) {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, URL_API = A.D.acoesSuporte || '/api/auth/admin-suporte', LISTA = 30000, CONVERSA = 6000;
  var ASSUNTOS = A.D.assuntos || {}, caixa = $('#caixa'), lado = matchMedia('(min-width:801px)');
  var naTela = false, id = '', ultima = 0, anterior = null, enviando = false, relogio, relogioLista, rascunhos = {}, busca = '', soFila = false;
  var EMOJIS = ['😀', '😊', '😉', '😅', '🥳', '😍', '🤔', '😕', '👋', '👍', '👌', '🙏', '👏', '💪', '❤️', '💙', '✅', '⚠️', '🎉', '🚀', '⏳', '🔧', '📎', '📹'];
  var ESTADOS = { esperando: 'Esperando resposta', respondido: 'Respondido', resolvido: 'Resolvido' };
  var GRUPOS = [['esperando', 'Esperando resposta'], ['respondido', 'Respondidos'], ['resolvido', 'Resolvidos']];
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
  function assunto(p) { return ASSUNTOS[p.assunto] || p.assunto; }
  function numero(p) { return 'Nº ' + p.id.slice(0, 8).toUpperCase(); }
  function nome(p) { return (A.pessoa(p.user_id) || {}).nome || p.email.split('@')[0]; }
  function foto(p) { var f = (A.pessoa(p.user_id) || {}).foto; return '<span class="cx-foto" aria-hidden="true">' + SILHUETA + (f ? '<img src="' + A.esc(f) + '" alt="" referrerpolicy="no-referrer">' : '') + '</span>'; }
  function diasAtras(s) { var zero = function (x) { return new Date(x).setHours(0, 0, 0, 0); }; return Math.round((zero(Date.now()) - zero(s)) / 864e5); }
  function hora(s) { return new Date(s).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function quando(s) { var n = diasAtras(s); return n === 0 ? hora(s) : n === 1 ? 'Ontem' : new Date(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); }
  function dia(s) { var n = diasAtras(s); return n === 0 ? 'Hoje' : n === 1 ? 'Ontem' : new Date(s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function pedido(x) { return A.pedidos().filter(function (p) { return p.id === x; })[0]; }

  /* ---------- Lista ---------- */
  function linha(p) {
    var s = situacao(p);
    return '<li><button type="button" class="cx-item" data-pedido="' + A.esc(p.id) + '"' + (p.id === id ? ' aria-current="true"' : '') + '>' + '<span class="cx-quem">' + foto(p) + '<i class="cx-luz ' + s + '"></i></span>' +
      '<span class="cx-txt"><b>' + A.esc(nome(p)) + '</b><time>' + quando(p.ultima_em) + '</time><small>' + (p.ultima_de === 'equipe' ? 'Equipe: ' : '') + A.esc(p.ultima) + '</small>' + (s === 'esperando' ? '<i class="cx-novo" role="img" aria-label="Esperando resposta"></i>' : '') + '</span></button></li>';
  }
  function pintaLista() {
    var q = busca.toLowerCase(), todos = A.pedidos(), fila = todos.filter(function (p) { return situacao(p) === 'esperando'; }).length;
    var vis = todos.filter(function (p) { return (!soFila || situacao(p) === 'esperando') && (!q || [nome(p), p.email, p.titulo, p.ultima, assunto(p), numero(p)].join(' ').toLowerCase().indexOf(q) >= 0); });
    var foco = document.activeElement && document.activeElement.dataset.pedido;
    $('#cx-lista').innerHTML = GRUPOS.map(function (g) {
      var l = vis.filter(function (p) { return situacao(p) === g[0]; });
      // Quem espera há mais tempo aparece primeiro
      if (g[0] === 'esperando') l.reverse();
      return l.length ? '<h3>' + g[1] + '</h3><ul>' + l.map(linha).join('') + '</ul>' : '';
    }).join('') || '<p class="nada">' + (!A.D.suporte ? 'O suporte ainda não foi ligado.' : !todos.length ? 'Ninguém pediu ajuda ainda.' : q ? 'Nada encontrado.' : 'Ninguém esperando resposta.') + '</p>';
    $('#cx-vazio').textContent = todos.length ? 'Escolha um atendimento para ler e responder.' : 'As conversas aparecem aqui.';
    if (foco) { var b = $('#cx-lista [data-pedido="' + foco + '"]'); if (b) b.focus(); }
    $('#cx-fila').innerHTML = A.ic('carta') + (fila ? '<span class="conta" aria-hidden="true">' + (fila > 99 ? '99+' : fila) + '</span>' : '');
    $('#cx-fila').setAttribute('aria-label', 'Só quem espera resposta (' + fila + ')');
  }

  /* ---------- Conversa ---------- */
  function fala(m) {
    if (m.id <= ultima) return; ultima = m.id;
    var nossa = m.de === 'equipe', e = document.createElement('div'), d;
    if (!anterior || dia(anterior.criado_em) !== dia(m.criado_em)) { d = document.createElement('p'); d.className = 'cx-dia'; d.textContent = dia(m.criado_em); $('#cx-falas').append(d); }
    e.className = 'fala ' + (nossa ? 'nossa' : 'dela'); e.title = A.data(m.criado_em);
    e.innerHTML = (nossa ? '' : foto(pedido(id) || { user_id: '', email: '' })) + '<div><p></p><small></small></div>';
    e.querySelector('p').textContent = m.texto;
    e.querySelector('small').textContent = (nossa ? (m.autor === A.eu ? 'Você' : m.autor || 'Equipe') + ' · ' : '') + hora(m.criado_em);
    $('#cx-falas').append(e); anterior = m;
  }
  function pinta(j) {
    var p = j.pedido, s = situacao(p), falas = $('#cx-falas'), noFim = !anterior || falas.scrollHeight - falas.scrollTop - falas.clientHeight < 80, tinha = ultima;
    $('#cx-estado').className = 'cx-estado ' + s; $('#cx-estado').textContent = ESTADOS[s];
    $('#cx-nome').textContent = nome(p);
    $('#cx-meta').textContent = [p.email, assunto(p), numero(p)].join(' · ');
    $('#cx-resolve').hidden = s === 'resolvido';
    $('#cx-pessoa').hidden = !A.pessoa(p.user_id); $('#cx-pessoa').dataset.ficha = p.user_id;
    j.mensagens.forEach(fala);
    if (ultima > tinha && noFim) falas.scrollTop = falas.scrollHeight;
  }
  function confere() {
    clearTimeout(relogio);
    var de = id;
    return pede({ acao: 'ver', id: id, desde: ultima }).then(function (j) { if (de === id) { pinta(j); if (!enviando) $('#cx-erro').textContent = ''; } }, function (e) { if (de === id) $('#cx-erro').textContent = e.message; })
      .then(function () { clearTimeout(relogio); if (naTela && id && de === id && !document.hidden) relogio = setTimeout(confere, CONVERSA); });
  }
  function cabe() { var t = $('#cx-texto'); $('#cx-manda').disabled = enviando || !t.value.trim(); t.style.height = ''; t.style.height = Math.min(200, Math.max(48, t.scrollHeight)) + 'px'; }
  function faz(corpo, deu) {
    var de = id;
    enviando = true; cabe(); $('#cx-resolve').disabled = true; $('#cx-erro').textContent = '';
    corpo.id = id;
    return pede(corpo).then(function () { if (deu) deu(de); atualiza(); return de === id && confere(); }, function (e) { if (de === id) $('#cx-erro').textContent = e.message; })
      .then(function () { enviando = false; cabe(); $('#cx-resolve').disabled = false; });
  }
  function abre(novo, foca) {
    var p = pedido(novo); if (!p) return;
    if (id !== novo) {
      id = novo; ultima = 0; anterior = null;
      $('#cx-falas').replaceChildren(); $('#cx-erro').textContent = ''; $('#cx-texto').value = rascunhos[id] || '';
      $('#cx-foto').innerHTML = foto(p);
    }
    caixa.classList.add('aberta'); $('#cx-vazio').hidden = true; $('#cx-aberta').hidden = false;
    pinta({ pedido: p, mensagens: [] }); cabe(); pintaLista();
    history.replaceState(null, '', '#suporte/' + id);
    if (foca) $('#cx-texto').focus();
    confere();
  }
  function fecha() {
    var de = id; id = ''; clearTimeout(relogio); caixa.classList.remove('aberta'); $('#cx-vazio').hidden = false; $('#cx-aberta').hidden = true;
    history.replaceState(null, '', '#suporte'); pintaLista();
    var b = de && $('#cx-lista [data-pedido="' + de + '"]'); if (b) b.focus();
  }

  caixa.innerHTML = '<section class="cx-lado" aria-label="Atendimentos"><header><h2>Mensagens</h2><button type="button" class="cx-bt" id="cx-fila" aria-pressed="false" title="Só quem espera resposta"></button><button type="button" class="cx-bt" id="cx-abre-busca" aria-label="Buscar nos atendimentos" title="Buscar" aria-expanded="false" aria-controls="cx-busca">' + A.ic('lupa') + '</button></header>' +
    '<input type="search" id="cx-busca" placeholder="Buscar por nome, e-mail ou mensagem" aria-label="Buscar nos atendimentos" hidden><div class="cx-lista" id="cx-lista"></div></section>' +
    '<section class="cx-conversa" aria-label="Conversa"><p class="cx-vazio" id="cx-vazio"></p><div class="cx-aberta" id="cx-aberta" hidden>' +
    '<header><button type="button" class="cx-bt cx-volta" aria-label="Voltar para a lista">' + A.ic('volta') + '</button><span id="cx-foto"></span><div class="cx-cab"><span class="cx-estado" id="cx-estado"></span><h2 id="cx-nome"></h2><p id="cx-meta"></p></div><div class="cx-acoes"><button type="button" class="bt" id="cx-pessoa">Ver usuário</button><button type="button" class="bt" id="cx-resolve">Marcar como resolvido</button></div></header>' +
    '<div class="cx-falas" id="cx-falas" role="log" aria-label="Mensagens" tabindex="0"></div>' +
    '<form class="cx-pe"><p class="erro" id="cx-erro" role="alert"></p><div><textarea id="cx-texto" rows="2" maxlength="2000" placeholder="Escreva a sua resposta…" aria-label="Sua resposta"></textarea><button type="button" class="cx-bt" id="cx-emoji" popovertarget="cx-emojis" aria-label="Colocar um emoji" title="Emoji">' + A.ic('rosto') + '</button><button class="cx-manda" id="cx-manda" aria-label="Enviar a resposta" title="Enviar">' + A.ic('sobe') + '</button></div></form>' +
    '<div class="cx-emojis" id="cx-emojis" popover>' + EMOJIS.map(function (e) { return '<button type="button" data-emoji="' + e + '">' + e + '</button>'; }).join('') + '</div></div></section>';

  caixa.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pedido) abre(b.dataset.pedido, lado.matches);
    else if (b.dataset.emoji) { $('#cx-emojis').hidePopover(); var t = $('#cx-texto'); t.focus(); t.setRangeText(b.dataset.emoji, t.selectionStart, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input')); }
    else if (b.classList.contains('cx-volta')) fecha();
    else if (b.id === 'cx-resolve') faz({ acao: 'resolver' });
    else if (b.id === 'cx-fila') { soFila = !soFila; b.setAttribute('aria-pressed', String(soFila)); pintaLista(); }
    else if (b.id === 'cx-abre-busca') {
      var c = $('#cx-busca'); c.hidden = !c.hidden; b.setAttribute('aria-expanded', String(!c.hidden));
      if (c.hidden) { c.value = busca = ''; pintaLista(); } else c.focus();
    }
  });
  // Foto que não carrega sai, e fica a silhueta
  caixa.addEventListener('error', function (e) { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
  $('#cx-emojis').addEventListener('beforetoggle', function (e) { if (e.newState !== 'open') return; var r = $('#cx-emoji').getBoundingClientRect(); this.style.left = r.left + 'px'; this.style.bottom = innerHeight - r.top + 8 + 'px'; });
  $('#cx-busca').addEventListener('input', function () { busca = this.value.trim(); pintaLista(); });
  $('#cx-texto').addEventListener('input', function () { rascunhos[id] = this.value; cabe(); });
  $('#cx-texto').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); caixa.querySelector('form').requestSubmit(); } });
  caixa.querySelector('form').addEventListener('submit', function (e) {
    e.preventDefault(); if ($('#cx-manda').disabled) return;
    var t = $('#cx-texto').value; $('#cx-falas').scrollTop = $('#cx-falas').scrollHeight;
    faz({ acao: 'responder', texto: t }, function (de) { if (rascunhos[de] === t) rascunhos[de] = ''; if (de === id && $('#cx-texto').value === t) $('#cx-texto').value = ''; });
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

/* Perseu admin — o suporte: confere os atendimentos de tempos em tempos e abre a conversa, onde a equipe responde. */
// A: { D, pedidos(), mudou(pedidos), ic, avatar, data, dia }
window.AdminSuporte = function (A) {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, URL_API = A.D.acoesSuporte || '/api/auth/admin-suporte', LISTA = 30000, CONVERSA = 6000;
  var ASSUNTOS = A.D.assuntos || {}, d = $('#conversa'), id = '', ultima = 0, antes = null, enviando = false, relogio, relogioLista, rascunhos = {};

  function pede(corpo) {
    return fetch(URL_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
      .catch(function () { throw new Error('Sem internet. Tente de novo.'); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.erro || 'Não deu certo agora. Tente de novo.'); return j; }); });
  }
  function lista() {
    clearTimeout(relogioLista);
    return pede({ acao: 'lista' }).then(function (j) { A.mudou(j.pedidos); }, function () { /* tenta de novo na próxima volta */ })
      .then(function () { clearTimeout(relogioLista); if (!document.hidden) relogioLista = setTimeout(lista, LISTA); });
  }

  function assunto(p) { return ASSUNTOS[p.assunto] || p.assunto; }
  function numero(p) { return 'Nº ' + p.id.slice(0, 8).toUpperCase(); }
  function fala(m) {
    if (m.id <= ultima) return; ultima = m.id;
    var e = document.createElement('div'), p = document.createElement('p'), s = document.createElement('small');
    e.className = 'fala' + (m.de === 'equipe' ? ' nossa' : '');
    p.textContent = m.texto; s.textContent = (m.de === 'equipe' ? m.autor || 'Equipe' : 'Pessoa') + ' · ' + A.data(m.criado_em);
    e.append(p, s); $('#cv-falas').append(e); antes = m;
  }
  function pinta(j) {
    var p = j.pedido, falas = $('#cv-falas'), noFim = !antes || falas.scrollHeight - falas.scrollTop - falas.clientHeight < 80, tinha = ultima;
    $('#cv-tit').textContent = p.titulo;
    $('#cv-meta').textContent = [p.email, assunto(p), numero(p), 'aberto em ' + A.dia(p.criado_em)].join(' · ');
    $('#cv-estado').className = 'tag ' + (p.estado === 'resolvido' ? 'cinza' : p.ultima_de === 'pessoa' ? 'amarela' : 'azul');
    $('#cv-estado').textContent = p.estado === 'resolvido' ? 'Resolvido' : p.ultima_de === 'pessoa' ? 'Esperando resposta' : 'Respondido';
    $('#cv-resolve').hidden = p.estado === 'resolvido';
    $('#cv-pessoa').dataset.ficha = p.user_id;
    j.mensagens.forEach(fala);
    if (ultima > tinha && noFim) falas.scrollTop = falas.scrollHeight;
  }
  function busca() {
    clearTimeout(relogio);
    var de = id;
    return pede({ acao: 'ver', id: id, desde: ultima }).then(function (j) { if (de === id) { pinta(j); if (!enviando) $('#cv-erro').textContent = ''; } }, function (e) { if (de === id) $('#cv-erro').textContent = e.message; })
      .then(function () { clearTimeout(relogio); if (d.open && de === id && !document.hidden) relogio = setTimeout(busca, CONVERSA); });
  }
  function cabe() { $('#cv-manda').disabled = enviando || !$('#cv-texto').value.trim(); }
  function faz(corpo, deu) {
    var de = id;
    enviando = true; cabe(); $('#cv-resolve').disabled = true; $('#cv-erro').textContent = '';
    corpo.id = id;
    return pede(corpo).then(function () { if (deu) deu(de); lista(); return de === id && busca(); }, function (e) { if (de === id) $('#cv-erro').textContent = e.message; })
      .then(function () { enviando = false; cabe(); $('#cv-resolve').disabled = false; });
  }

  function abre(novo) {
    id = novo; ultima = 0; antes = null;
    var p = A.pedidos().filter(function (x) { return x.id === id; })[0];
    $('#cv-falas').replaceChildren(); $('#cv-erro').textContent = ''; $('#cv-texto').value = rascunhos[id] || ''; cabe();
    $('#cv-av').innerHTML = A.avatar(p.email);
    pinta({ pedido: p, mensagens: [] });
    if (!d.open) d.showModal();
    $('#cv-texto').focus();
    busca();
  }

  d.innerHTML = '<header class="ficha-barra"><span>Atendimento</span><button type="button" class="fecha" aria-label="Fechar">' + A.ic('fechar') + '</button></header>' +
    '<div class="cv-topo"><span id="cv-av"></span><div><h2 id="cv-tit"></h2><p id="cv-meta"></p><p class="cv-acoes"><span id="cv-estado"></span><button type="button" class="bt" id="cv-pessoa">Ver usuário</button><button type="button" class="bt" id="cv-resolve">Marcar como resolvido</button></p></div></div>' +
    '<div class="cv-falas" id="cv-falas" role="log" aria-label="Mensagens" tabindex="0"></div>' +
    '<form class="cv-pe"><label class="so-leitor" for="cv-texto">Sua resposta</label><textarea id="cv-texto" rows="3" maxlength="2000" placeholder="Escreva a resposta. A pessoa recebe no painel dela."></textarea><div><p class="erro" id="cv-erro" role="alert"></p><button class="bt cheio" id="cv-manda">Responder</button></div></form>';
  d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('.fecha,#cv-pessoa')) d.close(); });
  d.addEventListener('close', function () { clearTimeout(relogio); id = ''; });
  $('#cv-texto').addEventListener('input', function () { rascunhos[id] = this.value; cabe(); });
  $('#cv-texto').addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); d.querySelector('form').requestSubmit(); } });
  d.querySelector('form').addEventListener('submit', function (e) {
    e.preventDefault(); if ($('#cv-manda').disabled) return;
    var t = $('#cv-texto').value;
    faz({ acao: 'responder', texto: t }, function (de) { if (rascunhos[de] === t) rascunhos[de] = ''; if (de === id && $('#cv-texto').value === t) $('#cv-texto').value = ''; });
  });
  $('#cv-resolve').addEventListener('click', function () { faz({ acao: 'resolver' }); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) return; if (A.D.suporte) lista(); if (id) busca(); });
  if (A.D.suporte) relogioLista = setTimeout(lista, LISTA);

  return { abre: abre, assunto: assunto };
};

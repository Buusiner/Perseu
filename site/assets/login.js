// Login com e-mail e senha (fase de testes). Página estática: site/login.html.
(function () {
  var f = document.getElementById('form');
  if (!f) return;
  var email = document.getElementById('email'), senha = document.getElementById('senha');
  var erro = document.getElementById('erro'), botao = document.getElementById('botao'), troca = document.getElementById('troca');
  var titulo = document.getElementById('titulo').children, sub = document.getElementById('sub'), ver = f.querySelector('.ver');
  var abre = document.getElementById('abre'), google = document.getElementById('google');
  var q = new URLSearchParams(location.search);
  var criar = /criar|cadastro/.test(location.search);
  var AVISOS = { google: 'Não deu para entrar com o Google. Tente de novo.', sessao: 'A sessão expirou. Entre de novo.' };

  // Para onde ir depois de entrar: só endereços do próprio site.
  function destino() {
    var de = q.get('de') || '';
    try { var u = new URL(de, location.origin); if (de.charAt(0) === '/' && u.origin === location.origin) return u.href; } catch (e) {}
    return '/painel';
  }

  function mostrarErro(msg, campo) {
    erro.textContent = msg || '';
    [email, senha].forEach(function (c) { c.removeAttribute('aria-invalid'); });
    if (campo) campo.setAttribute('aria-invalid', 'true');
  }
  function modo() {
    senha.autocomplete = criar ? 'new-password' : 'current-password';
    botao.textContent = criar ? 'Criar conta' : 'Entrar';
    troca.textContent = criar ? 'Já tenho conta: entrar' : 'Não tenho conta: criar agora';
    titulo[0].textContent = criar ? 'Comece agora.' : 'Que bom te ver.';
    titulo[1].textContent = criar ? 'Crie sua conta no Perseu.' : 'Entre no Perseu.';
    sub.textContent = criar ? 'Use o Google ou escolha um e-mail e uma senha de pelo menos 6 caracteres.' : 'Entre com o Google ou com o seu e-mail e a sua senha.';
    document.title = (criar ? 'Criar conta' : 'Entrar') + ' — Perseu';
    mostrarErro('');
  }
  // O formulário de e-mail fica fechado atrás do botão secundário; o Google passa a secundário quando ele abre.
  function abrirEmail(foco) {
    f.hidden = false;
    abre.hidden = true;
    google.classList.replace('ps-btn--primario', 'ps-btn--secundario');
    if (foco) email.focus();
  }
  abre.addEventListener('click', function () {
    try { localStorage.setItem('perseu-login', 'email'); } catch (e) {}
    abrirEmail(true);
  });
  troca.addEventListener('click', function () { criar = !criar; modo(); email.focus(); });
  ver.addEventListener('click', function () {
    var mostra = senha.type === 'password';
    senha.type = mostra ? 'text' : 'password';
    ver.textContent = mostra ? 'Esconder' : 'Mostrar';
    ver.setAttribute('aria-pressed', String(mostra));
  });
  // Leva o destino (?de=) também para o login do Google.
  if (q.get('de')) google.href = '/api/auth/google?de=' + encodeURIComponent(q.get('de'));
  modo();
  var lembra = false;
  try { lembra = localStorage.getItem('perseu-login') === 'email'; } catch (e) {}
  if (criar || lembra) abrirEmail(false);
  if (AVISOS[q.get('erro')]) mostrarErro(AVISOS[q.get('erro')]);

  // Quem já está logado não precisa entrar de novo.
  if (!q.get('erro')) fetch('/api/eu').then(function (r) { return r.json(); }).then(function (j) { if (j.logado) location.replace(destino()); }).catch(function () {});

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (botao.disabled) return;
    var em = email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { mostrarErro('Confira o e-mail.', email); email.focus(); return; }
    if (senha.value.length < 6) { mostrarErro('A senha precisa ter pelo menos 6 caracteres.', senha); senha.focus(); return; }
    mostrarErro('');
    botao.disabled = true;
    fetch('/api/auth/senha', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: em, senha: senha.value, criar: criar }),
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (r) {
        if (!r.ok) throw new Error(r.j.erro || 'Não deu certo. Tente de novo.');
        location.replace(destino());
      })
      .catch(function (err) {
        mostrarErro(err.message && !/fetch|json/i.test(err.message) ? err.message : 'Sem conexão. Tente de novo.');
        botao.disabled = false;
      });
  });
})();

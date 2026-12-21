// Login com e-mail e senha (fase de testes). Página estática: site/login.html.
// O cartão tem duas etapas: as opções (Google ou e-mail) e o formulário de e-mail.
(function () {
  var f = document.getElementById('form');
  if (!f) return;
  var email = document.getElementById('email'), senha = document.getElementById('senha');
  var erro = document.getElementById('erro'), botao = document.getElementById('botao'), troca = document.getElementById('troca');
  var titulo = document.getElementById('titulo').children, sub = document.getElementById('sub'), ver = f.querySelector('.ver');
  var acoes = document.getElementById('acoes'), abre = document.getElementById('abre'), google = document.getElementById('google');
  var inicio = document.getElementById('inicio'), volta = document.getElementById('volta');
  var q = new URLSearchParams(location.search);
  var criar = /criar|cadastro/.test(location.search);
  var noForm = false;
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

  function subtitulo() {
    if (noForm) return criar ? 'Escolha um e-mail e uma senha de pelo menos 6 caracteres.' : 'Use o seu e-mail e a sua senha.';
    return criar ? 'Crie sua conta e conheça a Lia e o Téo.' : 'Entre para continuar com a Lia e o Téo.';
  }

  function modo() {
    var verbo = criar ? 'Criar conta' : 'Entrar';
    senha.autocomplete = criar ? 'new-password' : 'current-password';
    botao.textContent = verbo;
    troca.textContent = criar ? 'Já tenho conta: entrar' : 'Não tenho conta: criar agora';
    titulo[0].textContent = criar ? 'Comece agora.' : 'Que bom te ver.';
    titulo[1].textContent = criar ? 'Crie sua conta.' : 'Entre no Perseu.';
    sub.textContent = subtitulo();
    document.getElementById('google-texto').textContent = verbo + ' com o Google';
    abre.textContent = verbo + ' com e-mail';
    document.title = verbo + ' — Perseu';
    mostrarErro('');
  }

  function etapa(form) {
    noForm = form;
    f.hidden = !form;
    volta.hidden = !form;
    acoes.hidden = form;
    inicio.hidden = form;
    sub.textContent = subtitulo();
    mostrarErro('');
    (form ? email : abre).focus();
  }

  abre.addEventListener('click', function () { etapa(true); });
  volta.addEventListener('click', function () { etapa(false); });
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

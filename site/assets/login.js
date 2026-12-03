// Login com e-mail e senha (fase de testes): troca o formulário do código e o botão do Google.
(function () {
  function montar() {
    var velho = document.querySelector('main form');
    if (!velho) return;
    var criar = /criar|cadastro/.test(location.search);
    var sub = Array.prototype.find.call(document.querySelectorAll('main p'), function (p) { return /código|codigo/i.test(p.textContent); });
    var titulo = document.querySelector('main h1');

    var f = document.createElement('form');
    f.className = 'flex flex-col gap-4';
    f.noValidate = true;
    f.innerHTML =
      '<div class="field-shell"><label for="lg-email">Seu e-mail</label><div class="field-control">' +
      '<input id="lg-email" class="field-input" type="email" autocomplete="email" inputmode="email" placeholder="voce@empresa.com" required></div></div>' +
      '<div class="field-shell"><label for="lg-senha">Senha</label><div class="field-control">' +
      '<input id="lg-senha" class="field-input" type="password" minlength="6" maxlength="72" required></div></div>' +
      '<p class="lg-erro" role="alert" hidden></p>' +
      '<button type="submit" class="rare-button rare-button--primary w-full"><span class="rare-button__label"></span></button>' +
      '<button type="button" class="lg-troca"></button>';
    velho.replaceWith(f);

    var email = f.querySelector('#lg-email'), senha = f.querySelector('#lg-senha');
    var erro = f.querySelector('.lg-erro'), botao = f.querySelector('[type=submit]'), troca = f.querySelector('.lg-troca');
    function modo() {
      senha.autocomplete = criar ? 'new-password' : 'current-password';
      botao.firstChild.textContent = criar ? 'Criar conta' : 'Entrar';
      troca.textContent = criar ? 'Já tenho conta: entrar' : 'Não tenho conta: criar agora';
      if (titulo) titulo.textContent = criar ? 'Criar conta no Perseu' : 'Entrar no Perseu';
      if (sub) sub.textContent = criar ? 'Escolha um e-mail e uma senha de pelo menos 6 caracteres.' : 'Entre com o seu e-mail e a sua senha.';
      erro.hidden = true;
    }
    troca.addEventListener('click', function () { criar = !criar; modo(); email.focus(); });
    modo();
    email.focus();

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (botao.disabled) return;
      erro.hidden = true;
      botao.disabled = true;
      fetch('/api/auth/senha', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.value, senha: senha.value, criar: criar }),
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (r) {
          if (!r.ok) throw new Error(r.j.erro || 'Não deu certo. Tente de novo.');
          var de = new URLSearchParams(location.search).get('de');
          location.replace(de && de.charAt(0) === '/' && de.charAt(1) !== '/' ? de : '/painel');
        })
        .catch(function (err) {
          erro.textContent = err.message && !/fetch|json/i.test(err.message) ? err.message : 'Sem conexão. Tente de novo.';
          erro.hidden = false;
          botao.disabled = false;
        });
    });

    var css = document.createElement('style');
    css.textContent = '.lg-erro{margin:0;color:#ff8a8a;font-size:13px}' +
      '.lg-troca{background:none;border:0;color:#a3a3a3;font:inherit;font-size:13px;cursor:pointer;padding:4px;text-decoration:underline;text-underline-offset:3px}' +
      '.lg-troca:hover{color:#f2f2f2}';
    document.head.appendChild(css);
  }
  // Espera o React terminar de montar a página antes de trocar o formulário.
  if (document.readyState === 'complete') setTimeout(montar, 0);
  else addEventListener('load', function () { setTimeout(montar, 0); });
})();

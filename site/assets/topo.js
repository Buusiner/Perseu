/* Perseu — topo da página: título com nome rotativo, dois botões e janela que sobe e fixa ao rolar.
   Roda só depois que o React hidrata o topo, para não causar divergência de hidratação. */
(function () {
  // Plataformas que giram no título, na ordem em que aparecem. Para tirar ou pôr uma, edite esta lista.
  // 'pagina' = usa o logo que já existe na página (fichas de integração); senão usa o SVG daqui.
  var PLATAFORMAS = [
    { nome: 'TikTok', pagina: 'TikTok' },
    { nome: 'Instagram', pagina: 'Instagram' },
    { nome: 'YouTube', svg: '<svg viewBox="0 0 24 24"><rect x="1" y="4.5" width="22" height="15" rx="4.5" fill="#FF0033"/><path d="M9.75 8.6v6.8L15.6 12z" fill="#fff"/></svg>' },
    { nome: 'LinkedIn', svg: '<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="4" fill="#0A66C2"/><circle cx="7.1" cy="7.1" r="1.75" fill="#fff"/><path d="M5.6 9.8h3v8.9h-3zM10.6 9.8h2.9v1.25c.45-.8 1.5-1.5 3-1.5 2.6 0 3.3 1.7 3.3 4v5.15h-3v-4.6c0-1.2-.25-2.1-1.45-2.1-1.3 0-1.75.95-1.75 2.15v4.55h-3z" fill="#fff"/></svg>' },
    { nome: 'Facebook', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#0866FF"/><path d="M13.4 23v-8.1h2.75l.45-3.3h-3.2V9.6c0-.95.3-1.6 1.65-1.6h1.7V5.05c-.3-.05-1.3-.13-2.45-.13-2.45 0-4.1 1.5-4.1 4.2v2.48H7.45v3.3h2.75V23z" fill="#fff"/></svg>' }
  ];
  var reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function hidratado(el) {
    return el && Object.keys(el).some(function (k) { return k.indexOf('__reactFiber') === 0; });
  }

  function montar() {
    var hero = document.querySelector('.lp-hero');
    var conteudo = document.querySelector('.lp-hero__conteudo');
    var sub = document.querySelector('.lp-hero__sub');
    var acoes = document.querySelector('.lp-hero__acoes');
    if (!hero || !conteudo || !sub || !acoes || hero.classList.contains('pf-pronto')) return;

    // Logos: o da página quando existe (versão para fundo escuro, já que o título é claro), senão o SVG da lista.
    function logoDaPagina(rotulo) {
      var wrap = document.querySelector('.hg-brand-wrap[aria-label="' + rotulo + '"]');
      if (!wrap) return null;
      var svgs = Array.prototype.slice.call(wrap.parentElement.querySelectorAll('.hg-brand-wrap[aria-label="' + rotulo + '"] svg'));
      return svgs.filter(function (s) { return !/dark:hidden/.test(s.getAttribute('class') || ''); })[0] || svgs[0] || null;
    }
    var itens = [];
    PLATAFORMAS.forEach(function (p) {
      var svg = p.pagina ? logoDaPagina(p.pagina) : null;
      if (svg) svg = svg.cloneNode(true);
      else if (p.svg) {
        var tmp = document.createElement('span');
        tmp.innerHTML = p.svg;
        svg = tmp.firstChild;
      }
      if (svg) itens.push({ nome: p.nome, svg: svg });
    });
    if (!itens.length) return;

    // Título
    var titulo = document.createElement('div');
    titulo.className = 'pf-titulo';
    titulo.setAttribute('aria-hidden', 'true');
    titulo.innerHTML = '<span class="pf-titulo__linha">Publique 1 vídeo em 30 contas do</span>';
    var linha2 = document.createElement('span');
    linha2.className = 'pf-titulo__linha pf-titulo__linha--rotor';
    var rotor = document.createElement('span');
    rotor.className = 'pf-rotor';
    itens.forEach(function (it, i) {
      var item = document.createElement('span');
      item.className = 'pf-rotor__item' + (i === 0 ? ' is-ativo' : '');
      var logo = document.createElement('span');
      logo.className = 'pf-rotor__logo';
      var copia = it.svg;
      copia.removeAttribute('width');
      copia.removeAttribute('height');
      copia.setAttribute('class', 'hg-brand');
      logo.appendChild(copia);
      item.appendChild(logo);
      item.appendChild(document.createTextNode(it.nome));
      rotor.appendChild(item);
    });
    linha2.appendChild(rotor);
    titulo.appendChild(linha2);
    conteudo.insertBefore(titulo, sub);

    // Subtítulo direto, sobre o que o app faz
    var subNovo = document.createElement('p');
    subNovo.className = 'pf-sub';
    subNovo.textContent = 'Suba o vídeo uma vez. O Perseu agenda e publica em todas as suas contas, cada uma no melhor horário, sem você abrir nenhum app.';
    conteudo.insertBefore(subNovo, sub);

    // Botões
    var botoes = document.createElement('div');
    botoes.className = 'pf-botoes';
    botoes.innerHTML =
      '<a class="pf-botao pf-botao--claro" href="/comecar">Começar grátis</a>' +
      '<a class="pf-botao pf-botao--escuro" href="#como-funciona">Ver como funciona</a>';
    acoes.appendChild(botoes);

    hero.classList.add('pf-pronto');

    // Rotação do nome
    var filhos = rotor.children;
    var atual = 0;
    function medir() { rotor.style.width = filhos[atual].offsetWidth + 'px'; }
    medir();
    window.addEventListener('resize', medir);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    if (!reduzir && filhos.length > 1) {
      setInterval(function () {
        if (document.hidden) return;
        var anterior = filhos[atual];
        atual = (atual + 1) % filhos.length;
        anterior.classList.remove('is-ativo');
        anterior.classList.add('is-saindo');
        setTimeout(function () { anterior.classList.remove('is-saindo'); }, 700);
        filhos[atual].classList.add('is-ativo');
        medir();
      }, 2600);
    }

    // Janela: cresce de leve enquanto sobe e fixa um pouco abaixo do menu,
    // deixando espaço para o mascote, que sai de trás dela pela borda de cima.
    var janela = document.querySelector('.lp-hero__janela');
    if (janela) {
      var mascote = document.createElement('img');
      mascote.className = 'pf-mascote';
      mascote.src = '/assets/mascote/espiando.webp';
      mascote.alt = '';
      mascote.setAttribute('aria-hidden', 'true');
      mascote.decoding = 'async';
      janela.appendChild(mascote);

      var menu = document.querySelector('.lp-topo');
      // Quanto do mascote fica acima da borda (a imagem é quadrada: altura = largura).
      function espiada() { return mascote.offsetWidth * 0.56; }
      function limiteMascote() {
        var baseMenu = menu ? menu.getBoundingClientRect().bottom : 56;
        return baseMenu + espiada() + 10;
      }

      var alvo = 72;
      function medirTopo() {
        // A janela fixa sempre abaixo do mascote, mesmo em telas baixas: assim ele
        // continua visível enquanto a janela está presa. Em telas altas, desce até 200 px.
        var minimo = Math.round(limiteMascote() + 8);
        alvo = Math.max(minimo, Math.round(Math.min(200, window.innerHeight - janela.offsetHeight - 16)));
        janela.style.setProperty('--pf-topo', alvo + 'px');
      }

      // O mascote só aparece depois que a pessoa rola (roda, toque, teclado ou barra de rolagem).
      // A rolagem que o navegador restaura ao atualizar a página acontece antes disto e não conta,
      // então ele nunca aparece parado atrás da janela ao abrir a página.
      var rolou = false;
      var montadoEm = performance.now();
      function marcarRolagem() { rolou = true; agendar(); }
      ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(function (ev) {
        window.addEventListener(ev, marcarRolagem, { passive: true });
      });
      window.addEventListener('scroll', function () {
        if (performance.now() - montadoEm > 400) rolou = true;
      }, { passive: true });

      var pedido = false;
      function aoRolar() {
        pedido = false;
        var topo = janela.getBoundingClientRect().top;
        var inicio = window.innerHeight * 0.85;
        var p = Math.min(1, Math.max(0, (inicio - topo) / (inicio - alvo)));
        janela.style.setProperty('--pf-p', reduzir ? '1' : p.toFixed(3));

        // Sobe quando a borda da janela entra na parte de baixo da tela e desce de volta
        // antes de chegar perto do menu, para nunca ficar escondido atrás dele.
        var visivel = rolou && window.scrollY > 24 &&
          topo < window.innerHeight * 0.82 &&
          topo >= limiteMascote();
        mascote.classList.toggle('is-espiando', visivel);
      }
      function agendar() {
        if (!pedido) { pedido = true; requestAnimationFrame(aoRolar); }
      }
      medirTopo();
      window.addEventListener('resize', function () { medirTopo(); agendar(); });
      window.addEventListener('scroll', agendar, { passive: true });
      aoRolar();
    }
  }

  function esperar(tentativas) {
    var lead = document.querySelector('.lp-hero__lead');
    if (hidratado(lead)) {
      // Um quadro a mais para o React terminar o commit.
      requestAnimationFrame(function () { setTimeout(montar, 0); });
    } else if (tentativas > 0) {
      setTimeout(function () { esperar(tentativas - 1); }, 50);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { esperar(200); });
  } else {
    esperar(200);
  }
})();

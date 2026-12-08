/* Perseu — metade de baixo da landing, feita do zero.
   Esconde tudo que vem depois do bento "O que é conteúdo UGC" (as seções antigas continuam
   no HTML, só escondidas) e monta as seções novas depois que o React hidrata. */
(function () {
  var reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IMG = '/landing/zemly/';

  function hidratado(e) {
    return e && Object.keys(e).some(function (k) { return k.indexOf('__reactFiber') === 0; });
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // Logos de marca já desenhados na página (versão clara, não a do tema escuro).
  function marca(raiz, nome) {
    var svgs = Array.prototype.slice.call(raiz.querySelectorAll('.hg-brand-wrap[aria-label="' + nome + '"] svg'));
    var s = svgs.filter(function (x) { return !/dark:hidden/.test(x.getAttribute('class') || ''); })[0] || svgs[0];
    if (!s) return '';
    s = s.cloneNode(true);
    s.removeAttribute('width');
    s.removeAttribute('height');
    s.setAttribute('class', 'pn-svg');
    s.setAttribute('aria-hidden', 'true');
    return s.outerHTML;
  }
  function logoFerramenta(nome) {
    var li = Array.prototype.slice.call(document.querySelectorAll('.lp-grade-integracoes > li')).filter(function (l) {
      return l.textContent.indexOf(nome) === 0;
    })[0];
    if (!li) return '';
    var svgs = Array.prototype.slice.call(li.querySelectorAll('.lp-integracao__logo svg, svg'));
    var s = svgs.filter(function (x) { return !/dark:hidden/.test(x.getAttribute('class') || ''); })[0] || svgs[0];
    if (!s) return '';
    s = s.cloneNode(true);
    s.removeAttribute('width');
    s.removeAttribute('height');
    s.setAttribute('class', 'pn-svg');
    s.setAttribute('aria-hidden', 'true');
    return s.outerHTML;
  }

  var GLIFO = {
    youtube: '<svg class="pn-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.75 8.6v6.8L15.6 12z" fill="#fff"/></svg>',
    linkedin: '<svg class="pn-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.6" cy="6.4" r="1.9" fill="#fff"/><path d="M4.9 9.4h3.3V19H4.9zM10.3 9.4h3.1v1.35c.5-.85 1.6-1.6 3.25-1.6 2.8 0 3.55 1.85 3.55 4.3V19h-3.25v-4.95c0-1.3-.3-2.25-1.55-2.25-1.4 0-1.9 1-1.9 2.3V19h-3.2z" fill="#fff"/></svg>',
    facebook: '<svg class="pn-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 21v-7.3h2.45l.4-2.95H13.6V8.9c0-.85.25-1.45 1.5-1.45h1.5V4.85c-.27-.04-1.17-.12-2.2-.12-2.2 0-3.7 1.35-3.7 3.8v2.2H8.2v2.95h2.5V21z" fill="#fff"/></svg>',
    instagram: '<svg class="pn-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="4.2" fill="none" stroke="#fff" stroke-width="1.9"/><circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" stroke-width="1.9"/><circle cx="16.4" cy="7.6" r="1.1" fill="#fff"/></svg>',
    todas: '<svg class="pn-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="6.5" width="11" height="13" rx="2.6" fill="none" stroke="#fff" stroke-width="1.6" opacity=".55"/><rect x="8.5" y="4.5" width="11" height="13" rx="2.6" fill="rgba(255,255,255,.18)" stroke="#fff" stroke-width="1.6"/><path d="M12.4 9.2v4.6l3.6-2.3z" fill="#fff"/></svg>'
  };

  var ICONE = {
    rotina: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    dicas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7h11M9 12h11M9 17h11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="4.6" cy="7" r="1.3" fill="currentColor"/><circle cx="4.6" cy="12" r="1.3" fill="currentColor"/><circle cx="4.6" cy="17" r="1.3" fill="currentColor"/></svg>',
    opiniao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.5 3.5v-3.5h0a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 9.5h7M8.5 12.5h4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    demo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2.8" width="11" height="18.4" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.6 17.6h2.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M10.4 8.6v4.4l3.6-2.2z" fill="currentColor"/></svg>',
    conecta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    le: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15 15 5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    angulos: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".9"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
    publica: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 20 4l-4.5 16-4-6.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M11.5 13.5 20 4" stroke="currentColor" stroke-width="1.8"/></svg>',
    seta: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8h8M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mais: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.4 2.9 2.9 6.1-6.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function pilula(tipo, texto, destaque) {
    return '<span class="pn-pilula pn-pilula--' + tipo + (destaque ? ' is-destaque' : '') + '">' +
      '<span class="pn-pilula__ic">' + ICONE[tipo] + '</span>' + texto + '</span>';
  }

  // Fundo de blocos em degradê, com um círculo grande atravessando.
  function blocos(variante) {
    var b = el('div', 'pn-blocos pn-blocos--' + variante);
    b.setAttribute('aria-hidden', 'true');
    for (var i = 1; i <= 8; i++) b.appendChild(el('span', 'pn-bloco pn-bloco--' + i));
    b.appendChild(el('span', 'pn-arco'));
    return b;
  }

  function secao(id, cls) {
    var s = el('section', 'pn-secao ' + (cls || ''));
    if (id) s.id = id;
    return s;
  }

  /* ---------- 1. Faixa de abertura ---------- */
  function faixa() {
    var s = secao(null, 'pn-faixa');
    s.setAttribute('aria-label', 'O que os agentes postam');
    s.appendChild(blocos('abre'));
    s.appendChild(el('h2', 'pn-faixa__titulo',
      '<span class="pn-linha">Coloque agentes de ' + pilula('rotina', 'Rotina', true) + ' ' + pilula('dicas', 'Dicas') + '</span>' +
      '<span class="pn-linha">' + pilula('opiniao', 'Opinião sincera') + ' e ' + pilula('demo', 'Demonstração') + ' para postar</span>' +
      '<span class="pn-linha">onde o seu público passa o dia.</span>'));
    return s;
  }

  /* ---------- 2. Plataformas ---------- */
  function plataformas() {
    var s = secao('integracoes', 'pn-plataformas');
    var hero = document.querySelector('.lp-hero') || document;
    var redes = [
      { nome: 'Todas de uma vez', cls: 'todas', glifo: GLIFO.todas, nota: '1 vídeo, 30 contas' },
      { nome: 'TikTok', cls: 'tiktok', glifo: marca(hero, 'TikTok') },
      { nome: 'Instagram', cls: 'instagram', glifo: GLIFO.instagram },
      { nome: 'YouTube', cls: 'youtube', glifo: GLIFO.youtube },
      { nome: 'LinkedIn', cls: 'linkedin', glifo: GLIFO.linkedin },
      { nome: 'Facebook', cls: 'facebook', glifo: GLIFO.facebook }
    ];
    var ferramentas = ['Claude', 'ChatGPT e Codex', 'Perplexity', 'Windsurf', 'Grok', 'DeepSeek', 'OpenClaw'];

    var html =
      '<div class="pn-wrap pn-centro">' +
      '<h2 class="pn-h2">Plataformas</h2>' +
      '<p class="pn-lead">O Perseu é a equipe por trás das contas do seu app: escreve os posts, monta os slides e o vídeo e publica em cada rede, no melhor horário de cada conta. Você sobe uma vez e ele cuida do resto.</p>' +
      '<ul class="pn-apps">' +
      redes.map(function (r, i) {
        return '<li class="pn-app" style="--i:' + i + '"><span class="pn-app__ic pn-app__ic--' + r.cls + '">' + r.glifo + '</span>' +
          '<span class="pn-app__nome">' + r.nome + '</span>' +
          (r.nota ? '<span class="pn-app__nota">' + r.nota + '</span>' : '') + '</li>';
      }).join('') +
      '</ul>' +
      '<p class="pn-sub">E pede pelos agentes de IA que você já usa, por MCP e CLI</p>' +
      '<ul class="pn-ferr">' +
      ferramentas.map(function (f) {
        return '<li class="pn-ferr__item"><span class="pn-ferr__ic">' + logoFerramenta(f) + '</span>' + esc(f) + '</li>';
      }).join('') +
      '</ul></div>';
    s.innerHTML = html;
    return s;
  }

  /* ---------- 3. Cartões com legenda ---------- */
  function capaPost() {
    var alvo = document.querySelector('.lp-anatomia [style*="background-image"]');
    var m = alvo && /url\(["']?([^"')]+)/.exec(alvo.style.backgroundImage);
    return m ? m[1] : IMG + 'tres-meses.webp';
  }

  function agentesDaPagina() {
    return Array.prototype.slice.call(document.querySelectorAll('.lp-agente')).map(function (a) {
      var img = a.querySelector('.lp-agente__foto');
      return {
        nome: (a.querySelector('.lp-agente__nome') || {}).textContent || '',
        conta: (a.querySelector('.lp-agente__conta') || {}).textContent || '',
        foto: img ? (img.currentSrc || img.getAttribute('src')) : ''
      };
    }).filter(function (a) { return a.foto; });
  }

  function cartao(tom, visual, titulo, texto) {
    return '<article class="pn-cartao">' +
      '<div class="pn-cartao__visual pn-tom--' + tom + '" aria-hidden="true"><span class="pn-cartao__faixas"></span>' + visual + '</div>' +
      '<p class="pn-cartao__legenda"><strong>' + titulo + '</strong> ' + texto + '</p></article>';
  }

  function recursos() {
    var s = secao('agentes', 'pn-recursos');
    var ag = agentesDaPagina();

    // a) o post que não parece anúncio
    var v1 = '<div class="pn-post">' +
      '<div class="pn-post__capa" style="background-image:url(\'' + capaPost().replace(/'/g, '%27') + '\')">' +
      '<span class="pn-post__pg">1/7</span>' +
      '<p class="pn-post__gancho">3 apps que me fizeram parar de pular o treino</p>' +
      '<span class="pn-post__conta">@rafa.treina</span></div>' +
      '<ul class="pn-post__notas"><li>Gancho em primeira pessoa</li><li>Cena da rotina, sem logo</li><li>O app no meio da lista</li></ul></div>';

    // b) os ângulos de um mesmo app
    var angulos = ['O que ninguém conta', 'A balança que não desce', 'Comer com pouca fome', 'Água sem vontade', 'Treino no tratamento'];
    var v2 = '<ul class="pn-angulos">' + angulos.map(function (a, i) {
      return '<li class="pn-angulos__item' + (i === 2 ? ' is-ativo' : '') + '">' + a + '</li>';
    }).join('') + '</ul>';

    // c) rostos dos agentes em faixas
    var rostos = '';
    if (ag.length) {
      for (var f = 0; f < 3; f++) {
        var linha = '';
        for (var r = 0; r < 3; r++) {
          for (var k = 0; k < ag.length; k++) {
            var a = ag[(k + f * 3) % ag.length];
            linha += '<span class="pn-rosto"><img src="' + esc(a.foto) + '" alt="" loading="lazy" decoding="async"></span>';
          }
        }
        rostos += '<div class="pn-rostos__linha' + (f % 2 ? ' pn-rostos__linha--volta' : '') + '" style="--pn-vel:' + (46 + f * 8) + 's">' + linha + '</div>';
      }
    }
    var v3 = '<div class="pn-rostos">' + rostos + '</div>';

    // d) painel da conta no ar
    var quadros = '';
    var altura = [3, 5, 2, 6, 4, 7, 5, 3, 6, 4, 2, 5, 7, 6, 3, 4, 6, 5, 2, 4, 7, 5, 6, 3, 5, 4, 6, 7, 5, 6];
    altura.forEach(function (h) {
      var col = '';
      for (var j = 7; j >= 1; j--) col += '<i class="' + (j <= h ? 'is-on' : '') + '"></i>';
      quadros += '<span class="pn-painel__col">' + col + '</span>';
    });
    var v4 = '<div class="pn-painel">' +
      '<div class="pn-painel__topo"><span class="pn-painel__av">' + (ag[5] ? '<img src="' + esc(ag[5].foto) + '" alt="">' : '') + '</span>' +
      '<span><b>@rafa.treina</b><small>TikTok · Treino sem academia</small></span><span class="pn-painel__mais">···</span></div>' +
      '<div class="pn-painel__tags"><span>Lista de dicas</span><span>Rotina</span><span>Opinião</span><span>19h</span></div>' +
      '<div class="pn-painel__grade">' + quadros + '</div>' +
      '<div class="pn-painel__eixo"><span>30 dias</span><span>15</span><span>hoje</span></div>' +
      '<div class="pn-painel__base"><span>post às 19h</span><span class="pn-painel__status"><i></i>no automático</span></div></div>';

    // e) método: barras de confiança
    var v5 = '<div class="pn-barras">' +
      '<div class="pn-barra"><span class="pn-barra__rot">Indicação de quem você conhece</span><span class="pn-barra__trilho"><i style="--v:83%"></i></span><b>83%</b></div>' +
      '<div class="pn-barra"><span class="pn-barra__rot">Opinião postada por outro usuário</span><span class="pn-barra__trilho"><i style="--v:66%"></i></span><b>66%</b></div>' +
      '<p class="pn-barras__fonte">Confiança por formato · Nielsen, 2015</p></div>';

    // f) conversa com um agente de IA
    var v6 = '<div class="pn-chat">' +
      '<div class="pn-chat__topo">' + '<span class="pn-chat__marca">' + logoFerramenta('Claude') + '</span>Claude<span class="pn-chat__via">MCP</span></div>' +
      '<p class="pn-chat__eu">Troca o post de quinta da @ana.descobre por uma lista de dicas.</p>' +
      '<p class="pn-chat__ele"><span class="pn-chat__ok">' + ICONE.check + '</span>Feito. Quinta, 19h: “4 coisas que eu queria saber antes de começar”. Está esperando o seu ok no calendário.</p></div>';

    s.innerHTML =
      '<div class="pn-wrap">' +
      '<header class="pn-cab pn-centro"><h2 class="pn-h2">Feito para não parecer anúncio</h2>' +
      '<p class="pn-lead">Cada agente tem rosto, voz e conta própria. O seu app entra na história como algo que a pessoa usa, e é por isso que o feed não pula.</p></header>' +
      '<div class="pn-cartoes">' +
      cartao('celeste', v1, 'Não parece anúncio.', 'Gancho em primeira pessoa, uma cena comum da rotina e o app no meio da lista, como algo que a pessoa usa. Nada no post diz que é propaganda.') +
      cartao('gelo', v2, 'Um app, dezenas de conversas.', 'Antes de escrever, o agente lê a loja, o site e os concorrentes e encontra os ângulos em que um usuário real falaria do seu app: cada dor, cada dúvida, cada rotina.') +
      cartao('azul', v3, 'Agentes com rosto e voz.', 'A Sofia fala de marmita, o Rafael de treino sem academia. Você cria quantos agentes quiser e escolhe em quais contas cada um publica.') +
      cartao('noite', v4, 'A semana no ar sem você abrir app.', 'Os posts chegam no calendário, no melhor horário de cada conta. Você aprova um por um ou deixa a conta no automático.') +
      cartao('marinho', v5, 'Método, não palpite.', 'Cada post segue um método construído com pesquisas de marketing e de psicologia do consumidor. Gente confia em gente, não em marca.') +
      cartao('ardosia', v6, 'Peça pelo agente de IA que você já usa.', 'Claude, ChatGPT, Codex, Windsurf e outros pedem posts, trocam o tema do dia e acompanham os resultados por MCP e CLI.') +
      '</div></div>';

    // O ângulo em destaque troca sozinho, como quem percorre a lista.
    if (!reduzir) {
      var its = s.querySelectorAll('.pn-angulos__item'), at = 2;
      setInterval(function () {
        if (document.hidden) return;
        its[at].classList.remove('is-ativo');
        at = (at + 1) % its.length;
        its[at].classList.add('is-ativo');
      }, 2800);
    }
    return s;
  }

  /* ---------- 4. Manifesto ---------- */
  function manifesto() {
    var s = secao('manifesto', 'pn-manifesto');
    var frases = [
      'Ninguém para de rolar o feed por um anúncio.',
      'As pessoas param por outras pessoas: alguém contando a rotina, dando uma dica, dizendo o que achou de verdade.',
      'Quando percebem que estão tentando vender, ligam a defesa.¹ Quando entram numa história, discutem menos com ela.²',
      'Por isso o Perseu não faz anúncio. Ele conta um pedaço da vida de alguém, todo dia, com o seu app no meio.³'
    ];
    var palavras = frases.map(function (f) {
      return '<span class="pn-manifesto__frase">' + f.split(' ').map(function (w) {
        return '<span class="pn-p">' + w.replace(/([¹²³])/g, '<sup>$1</sup>') + '</span>';
      }).join(' ') + '</span>';
    }).join(' ');
    s.innerHTML =
      '<div class="pn-wrap pn-centro">' +
      '<h2 class="pn-h2">Manifesto</h2>' +
      '<p class="pn-manifesto__texto">' + palavras + '</p>' +
      '<ol class="pn-fontes">' +
      '<li>Friestad e Wright, The Persuasion Knowledge Model. Journal of Consumer Research, 1994.</li>' +
      '<li>Green e Brock, The Role of Transportation in the Persuasiveness of Public Narratives. JPSP, 2000.</li>' +
      '<li>Schivinski e Dąbrowski, The effect of social media communication on consumer perceptions of brands. JMC, 2016.</li>' +
      '</ol></div>';
    return s;
  }

  function animarManifesto(s) {
    var ps = s.querySelectorAll('.pn-p');
    if (reduzir) { Array.prototype.forEach.call(ps, function (p) { p.classList.add('is-lida'); }); return; }
    var texto = s.querySelector('.pn-manifesto__texto');
    var pedido = false;
    function atualizar() {
      pedido = false;
      var r = texto.getBoundingClientRect();
      var ini = innerHeight * 0.85, fim = innerHeight * 0.35;
      var prog = (ini - r.top) / (r.height + ini - fim);
      prog = Math.max(0, Math.min(1, prog));
      var n = Math.round(prog * ps.length);
      for (var i = 0; i < ps.length; i++) ps[i].classList.toggle('is-lida', i < n);
    }
    addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(atualizar); } }, { passive: true });
    addEventListener('resize', atualizar);
    atualizar();
  }

  /* ---------- 7. Perguntas ---------- */
  var PERGUNTAS = [
    ['Vai parecer IA?', 'Os posts seguem formatos que já funcionam no seu nicho, como rotina, listas e demonstração, com fotos e vídeos do nosso acervo e o seu app dentro da história. Você vê cada post antes e pode pedir outra versão.'],
    ['Preciso ter conta no TikTok ou no Instagram?', 'Para ver a sua semana, não. Para publicar, sim: você conecta as contas do app e o agente posta nelas, com a sua aprovação ou no automático.'],
    ['Preciso aprovar cada post?', 'Só se quiser. Em cada conta você escolhe: revisar, e o post espera o seu ok no calendário, onde dá para ajustar, pedir outra versão ou descartar; ou automático, e ele sai no horário.'],
    ['Minhas contas continuam minhas?', 'Sim. Você conecta e desconecta quando quiser, e o acesso é só para publicar o que você aprovou. Briefing, telas e posts ficam no projeto do app, visíveis para o seu time.'],
    ['Funciona para o meu tipo de app?', 'Cole o link e veja. O agente lê a loja e o site do app antes de escrever, e a semana de exemplo mostra na hora se o tom combina.'],
    ['Preciso aparecer nos vídeos?', 'Não. Os posts são feitos para as contas do app, com cenas do dia a dia e o app em uso. Ninguém precisa gravar nada.'],
    ['Posso cancelar?', 'Quando quiser, sem fidelidade. Parou, os agentes param de publicar.']
  ];
  function perguntas() {
    var s = secao('perguntas', 'pn-perguntas');
    s.innerHTML =
      '<div class="pn-wrap pn-perguntas__grade">' +
      '<header class="pn-perguntas__cab"><h2 class="pn-h2">Perguntas</h2>' +
      '<p class="pn-lead">Como os agentes criam, quem aprova, onde publica e quanto custa.</p>' +
      '<p class="pn-perguntas__links"><a href="/privacidade">Como tratamos seus dados</a><a href="/termos">Termos de uso</a></p></header>' +
      '<div class="pn-faq">' + PERGUNTAS.map(function (q, i) {
        return '<details class="pn-faq__item"' + (i === 0 ? ' open' : '') + '><summary>' + q[0] + '<span class="pn-faq__ic">' + ICONE.mais + '</span></summary><p>' + q[1] + '</p></details>';
      }).join('') + '</div></div>';
    return s;
  }

  /* ---------- 8. Chamada final ---------- */
  function chamada() {
    var s = secao('comecar', 'pn-final');
    var listras = '';
    for (var i = 0; i < 14; i++) listras += '<span style="--i:' + i + '"></span>';
    s.innerHTML =
      '<div class="pn-final__caixa">' +
      '<div class="pn-listras" aria-hidden="true">' + listras + '</div>' +
      '<img class="pn-final__mascote" src="/assets/mascote/espiando.webp" alt="" width="140" height="140" loading="lazy">' +
      '<div class="pn-final__conteudo">' +
      '<h2 class="pn-final__titulo">Seu app no feed todo dia, a partir desta semana.</h2>' +
      '<form class="pn-campo" action="/comecar" novalidate>' +
      '<label class="sr-only" for="pn-link">Link do seu app</label>' +
      '<input id="pn-link" name="link" type="url" inputmode="url" autocomplete="url" placeholder="Cole o link do app na loja ou do site">' +
      '<button type="submit" class="pn-botao pn-botao--escuro">Ver minha semana' + ICONE.seta + '</button></form>' +
      '<p class="pn-final__nota">Grátis, sem cadastro e sem cartão. Ninguém precisa gravar nada.</p>' +
      '</div></div>';
    // O clique no botão é levado para /comecar pelo script global do index.html, então o link
    // é guardado enquanto a pessoa digita, e o onboarding já abre com ele preenchido.
    var campo = s.querySelector('input');
    function guardar() {
      var v = (campo.value || '').trim();
      if (!v) return;
      if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
      try {
        var d = JSON.parse(localStorage.getItem('perseu:onboarding') || 'null') || {};
        d.marca = Object.assign({}, d.marca || {}, { link: v });
        localStorage.setItem('perseu:onboarding', JSON.stringify(d));
      } catch (err) {}
    }
    campo.addEventListener('input', guardar);
    s.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      guardar();
      location.href = '/comecar';
    });
    return s;
  }

  /* ---------- 9. Rodapé ---------- */
  function rodape() {
    var f = el('footer', 'pn-rodape');
    var x = document.querySelector('.lp-rodape__x');
    f.innerHTML =
      '<div class="pn-wrap pn-rodape__grade">' +
      '<div class="pn-rodape__marca"><a href="#visao-geral" class="pn-rodape__logo"><img src="/assets/perseu-simbolo-azul.png" alt="" width="36" height="36">Perseu</a>' +
      '<p>Conteúdo UGC para o seu app, escrito e publicado todo dia.</p></div>' +
      '<nav class="pn-rodape__cols" aria-label="Rodapé">' +
      '<div><h3>Perseu</h3><a href="#visao-geral">Visão geral</a><a href="#como-funciona">Conteúdo UGC</a><a href="#agentes">Agentes</a><a href="#manifesto">Manifesto</a></div>' +
      '<div><h3>Produto</h3><a href="#integracoes">Plataformas</a><a href="#perguntas">Perguntas</a></div>' +
      '<div><h3>Conta</h3><a href="/comecar">Começar grátis</a><a href="/login">Entrar</a><a href="/ajuda.html">Ajuda</a></div>' +
      '<div><h3>Legal</h3><a href="/privacidade">Privacidade</a><a href="/termos">Termos de uso</a></div>' +
      '</nav></div>' +
      '<div class="pn-wrap pn-rodape__base"><span>© ' + new Date().getFullYear() + ' Perseu</span>' +
      (x && x.getAttribute('href') && x.getAttribute('href') !== '#' ? '<a href="' + esc(x.getAttribute('href')) + '" target="_blank" rel="noopener">Feito por nós no X</a>' : '') +
      '</div>';
    return f;
  }

  /* ---------- Montagem ---------- */
  function revelar(raiz) {
    var alvos = raiz.querySelectorAll('.pn-cab, .pn-centro > .pn-h2, .pn-lead, .pn-app, .pn-cartao, .pn-faq__item, .pn-final__conteudo, .pn-faixa__titulo');
    if (reduzir || !('IntersectionObserver' in window)) return;
    Array.prototype.forEach.call(alvos, function (a) { a.classList.add('pn-entra'); });
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-dentro'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    Array.prototype.forEach.call(alvos, function (a) { io.observe(a); });
  }

  function guias(lp, primeira) {
    var pedido = false;
    function ver() {
      pedido = false;
      lp.classList.toggle('pn-baixo', primeira.getBoundingClientRect().top < innerHeight * 0.6);
    }
    addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(ver); } }, { passive: true });
    ver();
  }

  function montar() {
    var lp = document.querySelector('.lp');
    var como = document.getElementById('como-funciona');
    var main = como && como.parentElement;
    if (!lp || !como || !main || lp.classList.contains('pn-pronto')) return;

    // Tudo que era da metade de baixo some (continua no HTML, escondido).
    var coluna = como.querySelector('.lp-coluna');
    if (coluna) Array.prototype.forEach.call(coluna.children, function (c) {
      if (!c.classList.contains('lp-cabecalho') && !c.classList.contains('lp-ugc')) c.classList.add('pn-velho');
    });
    var n = como.nextElementSibling;
    while (n) {
      if (n.tagName === 'SECTION') {
        n.classList.add('pn-velho');
        if (n.id) { n.setAttribute('data-id-antigo', n.id); n.removeAttribute('id'); }
      }
      n = n.nextElementSibling;
    }
    var velhoRodape = lp.querySelector('.lp-rodape');
    if (velhoRodape) velhoRodape.classList.add('pn-velho');

    var nova = el('div', 'pn');
    var man = manifesto();
    [faixa(), plataformas(), recursos(), man, perguntas(), chamada()].forEach(function (s) { nova.appendChild(s); });
    main.insertBefore(nova, como.nextSibling);
    var rod = rodape();
    if (velhoRodape && velhoRodape.parentElement) velhoRodape.parentElement.insertBefore(rod, velhoRodape.nextSibling);
    else lp.appendChild(rod);

    lp.classList.add('pn-pronto');
    animarManifesto(man);
    revelar(nova);
    guias(lp, nova);

    // Se a página abriu com âncora para uma seção nova, rola até ela agora que existe.
    if (location.hash && nova.querySelector(location.hash.replace(/[^#\w-]/g, ''))) {
      var alvo = document.querySelector(location.hash.replace(/[^#\w-]/g, ''));
      if (alvo) alvo.scrollIntoView();
    }
  }

  function esperar(t) {
    var a = document.querySelector('.lp-ugc') || document.querySelector('.lp-hero__lead');
    if (hidratado(a)) requestAnimationFrame(function () { setTimeout(montar, 0); });
    else if (t > 0) setTimeout(function () { esperar(t - 1); }, 50);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { esperar(200); });
  else esperar(200);
})();

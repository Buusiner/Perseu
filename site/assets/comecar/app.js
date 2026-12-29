/* Perseu — criação de conta (passo a passo). Estado salvo no Supabase via /api/onboarding. */
(function () {
  'use strict';
  var INI = window.__PERSEU__ || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- Ícones ---------- */
  var SIMB = '<img class="pm" src="/landing/perseu-marca.png" alt="">';
  var SIMB_COR = SIMB;
  var I = {
    sinal: '<svg viewBox="0 0 46 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.5" y="5.5" width="3" height="6.5" rx="1"/><rect x="9" y="3" width="3" height="9" rx="1"/><rect x="13.5" y="0" width="3" height="12" rx="1"/><rect x="22.5" y=".5" width="20" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".45"/><rect x="24.5" y="2.5" width="16" height="7" rx="2"/><rect x="44" y="4" width="1.5" height="4" rx=".75" opacity=".45"/></svg>',
    apple: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8-.7 0-1.9-.8-3-.8-1.6 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.6zM14.1 5.6c.6-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.8-1.3z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.5 3.3c-.3.3-.5.7-.5 1.3v14.8c0 .6.2 1 .5 1.3l8.3-8.7zM14.1 13.4l2.6 2.7-10.3 5.9c-.5.3-1 .3-1.3.1zM14.1 10.6 5.1 1.9c.3-.2.8-.2 1.3.1l10.3 5.9zM17.9 8.6l3 1.7c.9.5.9 1.3 0 1.8l-3 1.7-2.8-2.9z"/></svg>',
    globo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
    seta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    voltar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
    mais: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    amigos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3.2 3.2 0 0 1 0 6.4M21 20c0-2.6-1.6-4.8-4-5.6"/></svg>',
    pontos: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
    metricas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></svg>',
    planos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/></svg>',
    postados: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9 17 20 6"/></svg>',
    calendario: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    agente: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 3v4M9 13v1M15 13v1"/></svg>',
    tarefas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h11M10 12h11M10 18h11M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/></svg>',
    subir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  };
  var REDE = {
    instagram: '<svg viewBox="0 0 24 24"><defs><linearGradient id="gi" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fdc468"/><stop offset=".45" stop-color="#df4996"/><stop offset="1" stop-color="#6c48d8"/></linearGradient></defs><rect x="3" y="3" width="18" height="18" rx="5.5" fill="url(#gi)"/><rect x="6.5" y="6.5" width="11" height="11" rx="3.5" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="16.3" cy="7.7" r="1" fill="#fff"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.7V9a7.3 7.3 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zM16.7 19.2h1.7L7.4 4.7H5.6z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24"><path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5z" fill="#25d366"/><path d="M9 7.5c.3 0 .5 0 .7.5l.8 1.9c.1.3 0 .5-.1.7l-.6.7c.6 1.2 1.7 2.3 2.9 2.9l.7-.6c.2-.2.5-.2.7-.1l1.9.8c.4.2.5.4.5.7 0 .9-.9 2-2 2-3.3 0-7-3.7-7-7 0-1.1 1.1-2 2-2z" fill="#fff"/></svg>',
  };

  /* ---------- Estado ---------- */
  var salvo = (INI.estado && INI.estado.dados) || null;
  try { if (!salvo && !INI.salvaNoServidor) salvo = JSON.parse(localStorage.getItem('perseu:onboarding') || 'null'); } catch (e) {}
  var D = Object.assign({
    origem: '', origemOutro: '',
    marca: { link: '', nome: '', logo: '', cores: [], tom: [], frase: '' },
    time: [],
    plano: {},
  }, salvo || {});
  D.marca = Object.assign({ link: '', nome: '', logo: '', cores: [], tom: [], frase: '' }, D.marca || {});
  // Nenhum plano vem marcado: o id guardado pode ser o 'pro' que antes já vinha escolhido sozinho
  D.plano = Object.assign({ ciclo: 'mensal', basicContas: 1 }, D.plano, { id: INI.planoAtivo ? INI.planoAtivo.id : '' });
  var passo = Math.max(1, Math.min(11, (INI.estado && INI.estado.passo) || (salvo && salvo._passo) || 1));
  // Passos que saíram do quiz: 1, 6, 7 e 10.
  // A numeração interna fica, porque o estado salvo usa esses números; a navegação anda por VISIVEIS.
  var VISIVEIS = [2, 3, 4, 5, 8, 9];
  var ESTRELAS = ['Origem', 'Ideia', 'Marca', 'Chat', 'Time', 'TikTok'];
  passo = { 1: 2, 6: 8, 7: 8, 10: 11 }[passo] || passo;
  var direcao = 'entra';
  // Termos de uso: 1ª tela, antes das perguntas. Sem o aceite desta versão, nenhum passo abre (o servidor também confere).
  var aceitou = function () { return !!(D.aceite && D.aceite.versao === INI.termosVersao); };

  var nomeMarca = function () { return (D.marca.nome || '').trim(); };
  var corMarca = function () { return D.marca.cores[0] || '#2f5bd3'; };
  var tomTxt = function () { return D.marca.tom.length ? D.marca.tom.join(', ') : 'próximo'; };
  var brl = function (n) { return 'R$ ' + n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }); };

  /* ---------- Salvar ---------- */
  var tSalvar;
  // saindo=true só no pagehide: aí o pedido precisa de keepalive para sobreviver à troca de página.
  // Fora disso, sem keepalive: o navegador limita a 64 KB a soma dos pedidos keepalive em andamento,
  // e uma marca com logo (≈30 KB) fazia o segundo salvamento falhar em silêncio.
  function salvar(concluir, saindo) {
    clearTimeout(tSalvar);
    var corpo = JSON.stringify({ passo: passo, dados: D, concluir: !!concluir });
    try { localStorage.setItem('perseu:onboarding', JSON.stringify(Object.assign({}, D, { _passo: passo }))); } catch (e) {}
    // Sem servidor (prévia local ou tabela ausente): nunca grava, nem ao concluir. A prévia não pode mexer na conta logada.
    if (!INI.salvaNoServidor) return Promise.resolve(true);
    return fetch('/api/onboarding', { method: 'POST', headers: { 'content-type': 'application/json' }, body: corpo, keepalive: !!saindo && corpo.length < 60000 })
      .then(function (r) { return r.ok; }, function () { return false; });
  }
  function salvarDepois() { clearTimeout(tSalvar); tSalvar = setTimeout(salvar, 600); }
  function aviso(txt) {
    var a = document.createElement('div'); a.className = 'aviso'; a.textContent = txt; document.body.appendChild(a);
    setTimeout(function () { a.style.transition = 'opacity .4s'; a.style.opacity = 0; setTimeout(function () { a.remove(); }, 400); }, 3600);
  }

  /* ---------- Navegação ---------- */
  function ir(n) {
    direcao = n > passo ? 'entra' : 'volta';
    passo = n;
    desenhar();
    salvar();
  }
  function proximo() { ir(VISIVEIS[VISIVEIS.indexOf(passo) + 1] || 11); }
  function anterior() { ir(passo === 11 ? 9 : VISIVEIS[Math.max(0, VISIVEIS.indexOf(passo) - 1)]); }
  function concluir(destino) {
    destino = destino || '/painel';
    salvar(true).then(function (ok) {
      if (ok || !INI.salvaNoServidor) { location.href = destino; return; }
      // Tenta de novo uma vez antes de avisar; sem isso, o painel mandaria a pessoa de volta para cá.
      setTimeout(function () {
        salvar(true).then(function (ok2) {
          if (ok2) location.href = destino;
          else aviso('Não consegui salvar agora. Confira a internet e tente de novo.');
        });
      }, 800);
    });
  }

  /* ---------- Componentes ---------- */
  function acoes(o) {
    o = o || {};
    return '<div class="acoes">' + (o.semVoltar ? '' : '<button class="voltar" data-a="voltar">Voltar</button>') + (o.extra || '') +
      '<button class="bt" id="bt-prox" data-a="' + (o.acao || 'prox') + '"' + (o.desabilitado ? ' disabled' : '') + '>' + esc(o.rotulo || 'Continuar') + I.seta + '</button></div>';
  }
  function titulo(forte, fraco) { return '<h1>' + forte + '</h1>' + (fraco ? '<p class="subtitulo">' + fraco + '</p>' : ''); }

  /* ---------- Passos ---------- */
  var P = {};

  P.termos = function () {
    var m = function (id, txt) { return '<label class="termo"><input type="checkbox" data-termo="' + id + '"><span class="caixa">' + I.check + '</span><span>' + txt + '</span></label>'; };
    return titulo('Antes de começar', 'Leia e aceite os termos para criar a sua conta no Perseu.') +
      '<p class="termos-resumo">Você envia um vídeo seu e o Perseu publica esse mesmo vídeo em todas as contas do TikTok que você conectar. Você continua dono do que é seu, escolhe o que vai ao ar e pode apagar a conta quando quiser. Seus dados seguem a LGPD.</p>' +
      '<div class="termos-lista">' +
      m('termos', 'Li e aceito os <a href="/termos" target="_blank" rel="noopener">Termos de uso</a>.') +
      m('privacidade', 'Li a <a href="/privacidade" target="_blank" rel="noopener">Política de Privacidade</a> e concordo com o tratamento dos meus dados como ela descreve.') +
      m('maior18', 'Tenho 18 anos ou mais.') +
      '</div>' + acoes({ semVoltar: true, acao: 'aceitar', desabilitado: true });
  };

  P[2] = function () {
    var o = function (id, ic, t) { return '<button class="opcao' + (D.origem === id ? ' sel' : '') + '" data-a="origem" data-v="' + id + '">' + ic + '<span>' + t + '</span></button>'; };
    return titulo('Como você conheceu o Perseu?', 'Uma pergunta rápida, para sabermos onde contar dele.') +
      '<div class="opcoes">' + o('instagram', REDE.instagram, 'Instagram') + o('x', REDE.x, 'X (Twitter)') + o('whatsapp', REDE.whatsapp, 'Grupo de WhatsApp') +
      o('amigo', I.amigos, 'Um amigo indicou') + o('outro', '<span style="width:20px;display:grid;place-items:center;color:var(--text-3)">' + I.pontos + '</span>', 'Outro') + '</div>' +
      (D.origem === 'outro' ? '<div class="campo-extra surge"><input class="input" data-campo="origemOutro" placeholder="Onde foi?" value="' + esc(D.origemOutro) + '"></div>' : '') +
      acoes({ semVoltar: true, rotulo: D.origem ? 'Continuar' : 'Pular por agora' });
  };

  var ICONES = {"Locket Widget":"locket","Yuka":"yuka","Finch":"finch","Partiful":"partiful","Lensa":"lensa","Fitted":"fitted","Opal":"opal","Ladder":"ladder","Flamingo":"flamingo","Humans Anonymous":"humans","Stronger":"stronger","Pray Screen":"prayscreen","Glorify":"glorify","Upward":"upward","Bible Chat":"biblechat","Duolingo":"duolingo","Cal AI":"calai","Wispr Flow":"wispr","Umax":"umax","Swipewipe":"swipewipe","Hallow":"hallow"};
  var APPS = [['Locket Widget', '#f5b301', '♥'], ['Yuka', '#f97316', 'Y'], ['Finch', '#94a3b8', 'F'], ['Partiful', '#111', 'P'], ['Lensa', '#111', 'O'], ['Fitted', '#fff', 'f'], ['Opal', '#111', '◯'], ['Ladder', '#d9f99d', 'H'], ['Flamingo', '#1e1b4b', 'fl'], ['Humans Anonymous', '#14532d', 'ha'], ['Stronger', '#111', 'I'], ['Rayz AI', '#fb923c', 'R'], ['Pray Screen', '#111', '✝'], ['Glorify', '#fde7d6', 'G'], ['Upward', '#1c1917', 'U'], ['Bible Chat', '#5eead4', '✚'], ['Duolingo', '#58cc02', 'D'], ['Cal AI', '#18181b', ''], ['Wispr Flow', '#18181b', '|||'], ['Umax', '#18181b', 'U'], ['Swipewipe', '#fcd5b5', '≋'], ['Hallow', '#6d28d9', 'h']];
  P[3] = function () {
    var apps = APPS.map(function (a) {
      var claro = /^#(fff|fde7d6|fcd5b5|d9f99d|5eead4)$/.test(a[1]);
      if (ICONES[a[0]]) return '<div class="app"><i style="background:#fff url(/assets/apps/' + ICONES[a[0]] + '.png) center/cover"></i><span>' + esc(a[0]) + '</span></div>';
      return '<div class="app"><i style="background:' + a[1] + ';color:' + (claro ? '#18181b' : '#fff') + (a[1] === '#fff' ? ';box-shadow:0 0 0 1px #ececf0' : '') + '">' + esc(a[2]) + '</i><span>' + esc(a[0]) + '</span></div>';
    }).join('');
    return titulo('Quem rola o feed pula anúncio, mas ouve recomendação.', 'Por isso vale publicar vídeos que soam como uma dica, não como propaganda.') +
      '<div class="estudos"><div class="estudo"><b>Recomendação convence mais.</b><p><span class="num">83%</span> confiam no que amigos e conhecidos recomendam, mais do que em qualquer anúncio.</p><small>Pesquisa Nielsen com 30 mil pessoas em 60 países, 2015.</small></div>' +
      '<div class="estudo"><b>Anúncio gera desconfiança.</b><p>Quando percebe que alguém está tentando vender, ela desconfia e presta menos atenção.</p><small>Friestad e Wright, Journal of Consumer Research, 1994.</small></div></div>' +
      '<div class="apps-tit">Apps que cresceram com posts assim</div><div class="apps"><div class="apps-trilho"><div class="apps-grupo">' + apps + '</div><div class="apps-grupo" aria-hidden="true">' + apps + '</div></div></div>' + acoes();
  };

  // Passo 4: por padrão só o link (o Perseu lê a marca sozinho); "Preencher à mão" abre o formulário
  P[4] = function () {
    var m = D.marca, manual = !!D._manual;
    var ini = m.nome ? esc(m.nome.charAt(0).toUpperCase()) : '';
    // Se a imagem não carregar, fica a inicial do nome
    var q = function () { return m.logo ? '<img src="' + esc(m.logo) + '" alt="" data-i="' + ini + '" onerror="this.parentNode.textContent=this.dataset.i">' : (ini || I.mais); };
    var opcao = function (rot) { return '<button class="bt-sec" data-a="modo4" data-v="' + (manual ? 'link' : 'manual') + '">' + rot + '</button>'; };
    if (!manual) {
      var caixa = D._linkOk && m.nome
        ? '<div class="m-link m-pronto"><span class="q">' + q() + '</span>' +
            '<div><b>' + esc(m.nome) + '</b>' + (m.frase ? '<p>' + esc(m.frase) + '</p>' : '') +
            '<small>' + I.check + 'Lido do link' + (m.cores.length ? '<span class="pontos">' + m.cores.slice(0, 5).map(function (c) { return '<i style="background:' + esc(c) + '"></i>'; }).join('') + '</span>' : '') + '</small></div>' +
            '<button class="chip-bt" data-a="trocar-link">Trocar link</button></div>'
        : '<div class="m-link"><div class="m-link-campo"><span class="ic">' + I.globo + '</span><input class="input" id="m-link" data-campo="marca.link" placeholder="Link do site" aria-label="Link do site" value="' + esc(m.link) + '" autocomplete="off" spellcheck="false">' +
            '<button data-a="ler-link" id="bt-ler"' + (m.link.trim() ? '' : ' disabled') + '>Preencher</button></div>' +
            '<div class="m-fontes" id="dica-link"><span>Funciona com</span><i>' + I.apple + 'App Store</i><i>' + I.play + 'Google Play</i><i>' + I.globo + 'Site</i></div></div>';
      return titulo('Cole o link do seu site.', 'O Perseu pega o nome, a logo e as cores da sua marca.') + caixa +
        acoes({ desabilitado: !nomeMarca(), extra: opcao(D._linkOk && m.nome ? 'Ajustar à mão' : 'Preencher à mão') });
    }
    var cores = m.cores.map(function (c, i) { return '<label class="cor" style="background:' + esc(c) + '" title="Trocar a cor"><input type="color" data-cor="' + i + '" value="' + esc(c) + '"><span class="x" data-a="tira-cor" data-v="' + i + '">×</span></label>'; }).join('');
    var tom = [['próximo', 'Próximo'], ['direto', 'Direto'], ['leve', 'Leve']].map(function (t) { var on = m.tom.indexOf(t[0]) >= 0; return '<button class="tom' + (on ? ' sel' : '') + '" data-a="tom" data-v="' + t[0] + '" aria-pressed="' + on + '">' + (on ? I.check : '') + t[1] + '</button>'; }).join('');
    return titulo('Conte da sua marca.', 'Preencha do seu jeito. Dá para mudar depois.') +
      '<label class="rotulo" for="m-nome">Nome do app</label>' +
      '<div class="m-nome"><label class="logo-up" title="Subir a logo"><span class="q" id="logo-q">' + q() + '</span><input type="file" accept="image/*" id="logo-arq" hidden></label>' +
        '<input class="input" id="m-nome" data-campo="marca.nome" placeholder="Ex.: Zemly" value="' + esc(m.nome) + '" maxlength="40"></div>' +
      '<p class="dica">Clique no quadrado para subir a logo.</p>' +
      '<label class="rotulo m-esp" for="m-frase">O que o app faz</label>' +
      '<input class="input" id="m-frase" data-campo="marca.frase" placeholder="Ex.: Organiza seu dinheiro em 2 minutos por dia." value="' + esc(m.frase) + '" maxlength="160">' +
      '<div class="m-duas"><div><span class="rotulo">Cores</span><div class="cores">' + cores + (m.cores.length < 5 ? '<button class="cor-mais" data-a="mais-cor" title="Adicionar cor" aria-label="Adicionar cor">' + I.mais + '</button>' : '') + '</div></div>' +
        '<div><span class="rotulo">Tom de voz</span><div class="tons">' + tom + '</div></div></div>' +
      acoes({ desabilitado: !nomeMarca(), extra: opcao('Usar o link') });
  };

  // Passo 5: um celular com uma conversa que acontece na hora (animarConversa). O Continuar abre quando ela termina.
  // O celular ocupa o quadro da direita; quando o quadro some (telas estreitas), fica no próprio passo (poeCelular).
  // Segue o chat de verdade: os vídeos já estão na conta, e o Perseu mostra as legendas antes de agendar (chat-instrucoes.js).
  var PEDIDO = 'Publica meus 3 vídeos amanhã: um às 9h, um às 13h e um às 19h.', RESPOSTA = 'Pode agendar!';
  var AGENDA = [['9h', 'Antes e depois em 15 segundos'], ['13h', '3 dicas que eu queria saber antes'], ['19h', 'Respondendo à pergunta de vocês']];
  var viuConversa = false; // quem já viu e voltou não espera de novo
  P[5] = function () {
    var icone = $('#mascote').innerHTML;
    var msg = function (quem, corpo, visivel) { return '<div class="fone-msg ' + quem + '"' + (visivel ? '' : ' hidden') + '>' + (quem === 'perseu' ? icone + '<div>' + corpo + '</div>' : corpo) + '</div>'; };
    var videos = AGENDA.map(function (v) {
      return '<li><i style="--cor:' + esc(corMarca()) + '"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></i><span><b>' + v[1] + '</b><small>Amanhã, ' + v[0] + '</small></span>' + I.check + '</li>';
    }).join('');
    return titulo('Peça, e o Perseu publica.', 'Você envia os vídeos prontos e diz os horários no chat. Ele agenda no seu TikTok.') +
      '<div id="lugar-fone" role="img" aria-label="Exemplo de conversa. A pessoa pede para publicar 3 vídeos amanhã, às 9h, às 13h e às 19h. O Perseu mostra as legendas, a pessoa aprova e os 3 vídeos ficam agendados.">' +
      '<div class="fone" id="fone"><div class="fone-tela">' +
        '<div class="fone-barra"><span>9:41</span>' + I.sinal + '</div>' +
        '<header>' + icone + '<b>Perseu</b></header>' +
        '<div class="fone-msgs"><div class="fone-lista">' +
          msg('perseu', 'Oi! O que vamos publicar?', true) +
          msg('pessoa', PEDIDO) +
          msg('perseu', 'Combinado. Posso usar estas legendas?<ul>' + videos + '</ul>') +
          msg('pessoa', RESPOSTA) +
          msg('perseu', 'Pronto! Os 3 vídeos saem amanhã, cada um no seu horário.') +
          msg('fone-pontos', SIMB + '<i></i><i></i><i></i>') +
        '</div></div>' +
        '<div class="fone-campo"><span></span><i>' + I.seta + '</i></div>' +
      '</div><img class="fone-moldura" src="/assets/comecar/celular.webp" width="632" height="1280" alt=""></div></div>' +
      '<p class="dica centrado">Exemplo de conversa. Quantos vídeos saem por dia depende do plano.</p>' +
      acoes({ desabilitado: !viuConversa });
  };
  var comQuadro = matchMedia('(min-width:1101px)'); // o mesmo corte em que o app.css esconde o .dir
  function poeCelular() { var f = $('#fone'); if (f) (comQuadro.matches ? $('#dir') : $('#lugar-fone')).appendChild(f); }
  comQuadro.addEventListener('change', poeCelular);
  async function animarConversa() {
    var fone = $('#fone'), lista = $('.fone-lista', fone), campo = $('.fone-campo', fone), texto = $('span', campo);
    var msgs = $$('.fone-msg', lista), pontos = msgs.pop(), parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var espera = function (ms) { return parado ? null : new Promise(function (ok) { setTimeout(ok, ms); }); };
    // A conversa sobe para dar lugar ao que chega
    var mostra = function (el) {
      var topo = lista.getBoundingClientRect().top;
      pontos.hidden = el !== pontos; el.hidden = false;
      if (parado) return;
      var jeito = { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' };
      lista.animate({ transform: ['translateY(' + (topo - lista.getBoundingClientRect().top) + 'px)', 'none'] }, jeito);
      el.animate({ opacity: [0, 1], transform: ['translateY(10px)', 'none'] }, jeito);
    };
    var pessoa = async function (el, fala) {
      campo.classList.add('escreve');
      for (var i = 1; i <= fala.length && !parado; i++) { texto.textContent = fala.slice(0, i); await espera(32); }
      await espera(350);
      texto.textContent = ''; campo.classList.remove('escreve'); mostra(el);
    };
    var perseu = async function (el, ms) { await espera(450); mostra(pontos); await espera(ms); mostra(el); };

    await espera(700);
    await pessoa(msgs[1], PEDIDO);
    await perseu(msgs[2], 1300);
    await espera(2000);
    await pessoa(msgs[3], RESPOSTA);
    await espera(350);
    for (var li of $$('li', fone)) { li.classList.add('ok'); var quando = $('small', li); quando.textContent = 'Agendado: ' + quando.textContent.toLowerCase(); await espera(280); }
    await perseu(msgs[4], 700);
    await espera(500);
    if (document.body.contains(fone)) { viuConversa = true; $('#bt-prox').disabled = false; }
  }

  P[8] = function () {
    var em = D.time.map(function (e, i) { return '<span class="email">' + esc(e) + '<button data-a="tira-email" data-v="' + i + '" aria-label="Remover">×</button></span>'; }).join('');
    return titulo('Chame o seu time.', 'Quem aprova ou edita com você. Escolha quem entra agora.') +
      '<div class="convite"><input class="input" id="email8" type="email" placeholder="Ou convide por e-mail: nome@empresa.com"><button class="chip-bt" data-a="add-email">' + I.mais + 'Adicionar</button></div>' +
      '<div class="emails">' + em + '</div><p class="dica" id="erro8">Entram só para ver o projeto. Para criar e aprovar, mude o papel depois, em Equipe.</p>' +
      acoes({ rotulo: D.time.length ? 'Continuar' : 'Pular por agora' });
  };

  P[9] = function () {
    var contas = 6, html = '';
    for (var i = 0; i < contas; i++) {
      var ang = -Math.PI / 2 + i * (2 * Math.PI / contas), R = 124;
      html += '<span class="rede" style="left:' + (155 + R * Math.cos(ang)).toFixed(1) + 'px;top:' + (155 + R * Math.sin(ang)).toFixed(1) + 'px;animation-delay:' + (i * -0.45) + 's">' + REDE.tiktok + '</span>';
    }
    return titulo('Conecte as suas contas do TikTok.', 'O Perseu publica o mesmo vídeo em todas elas.') +
      '<div class="orbita" aria-hidden="true"><div class="halo"></div><div class="anel"></div><div class="centro">' + SIMB_COR + '</div>' + html + '</div>' +
      '<p class="centrado">Você conecta as contas depois de criar a sua conta no Perseu, no guia do Início.</p>' + acoes();
  };

  /* ----- Passo 11: planos ----- */
  // Ícones dos planos: a logo do Perseu com 3, 6 e 9 ramos acesos; o Business tem a caneta-tinteiro
  function logoPerseu(acesos) {
    var ramos = ['', ''];
    for (var i = 0; i < 9; i++) ramos[i < acesos ? 1 : 0] += '<path d="M9.07 11.38C8.95 11.01 8.33 10.05 8.38 9.17C8.42 8.28 8.75 7.04 9.36 6.06C9.96 5.08 10.9 3.95 12 3.3C13.1 2.65 15.31 2.36 15.97 2.17" transform="rotate(' + i * 40 + ' 12 12)"/>';
    return '<g fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><g opacity=".32">' + ramos[0] + '</g>' + ramos[1] + '</g><circle cx="12" cy="12" r="3.9"/>';
  }
  var ICONE_PLANO = {
    basic: logoPerseu(3),
    pro: logoPerseu(6),
    plus: logoPerseu(9),
    ultra: '<g transform="rotate(45 12 12)"><path d="M12-3.2h-.8A2.7 2.7 0 0 0 8.5-.5v12.3H12z"/><path d="M12-3.2h.8A2.7 2.7 0 0 1 15.5-.5v12.3H12z" opacity=".6"/><rect x="8.5" y="12.7" width="7" height="1.8" rx=".5"/><path fill-rule="evenodd" d="M9.3 15.4h5.4l1.5 3.5c-.6 3.2-2.1 5.9-4.2 8.3-2.1-2.4-3.6-5.1-4.2-8.3zM12 18.1a1.25 1.25 0 0 0-.4 2.43V25.5h.8v-4.97A1.25 1.25 0 0 0 12 18.1z"/></g>',
  };
  var PLANOS = [
    { id: 'basic', nome: 'Basic', preco: 27, por: 'por conta, por mês', contas: 'você escolhe' },
    { id: 'pro', nome: 'Pro', preco: 249, por: 'por mês', contas: '2', reco: true },
    { id: 'plus', nome: 'Plus', preco: 449, por: 'por mês', contas: '4' },
    { id: 'ultra', nome: 'Business', preco: 899, por: 'por mês', contas: '8' },
  ];
  // Os mesmos limites aparecem nos cartões de painel-planos.js: mudou aqui, muda lá
  var LIN = [
    ['PUBLICAÇÃO DE POSTS'],
    ['Contas incluídas', ['você escolhe', '2', '4', '8']],
    ['Vídeos por dia', ['1', 'até 5', 'até 10', 'até 15']],
    ['O mesmo vídeo em várias contas', [1, 1, 1, 1]],
    ['Agendamento no calendário', [1, 1, 1, 1]],
    ['AGENTES E AUTOMAÇÕES'],
    ['Agentes', ['1', '3', '6', 'sem limite']],
    ['Chat com os agentes', [1, 1, 1, 1]],
    ['Postagem automática', [0, 1, 1, 1]],
    ['ACOMPANHAMENTO'],
    ['Métricas dos vídeos do TikTok', [1, 1, 1, 1]],
  ];
  function precoPlano(p) { var v = p.preco * (p.id === 'basic' ? D.plano.basicContas : 1); return D.plano.ciclo === 'anual' ? v * 10 : v; }
  P[11] = function () {
    var sel = D.plano.id;
    var cab = '<tr><th></th>' + PLANOS.map(function (p) {
      var s = p.id === sel;
      var v = D.plano.ciclo === 'anual' ? Math.round(p.preco * 10 / 12) : p.preco;
      return '<th class="' + (s ? 'sel' : '') + '">' + (p.reco ? '<span class="reco">Recomendado</span>' : '<span class="reco" style="visibility:hidden">.</span>') + '<span class="pl-ic pl-' + p.id + '"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + ICONE_PLANO[p.id] + '</svg></span><div class="pl-nome">' + p.nome + '</div><div class="pl-preco">' + brl(v) + '</div><div class="pl-por">' + p.por + '</div><button class="escolher' + (s ? ' on' : '') + '" data-a="plano" data-v="' + p.id + '">' + (s ? 'Escolhido' : 'Escolher') + '</button></th>';
    }).join('') + '</tr>';
    var corpo = LIN.map(function (l) {
      if (!l[1]) return '<tr class="secao"><td colspan="5">' + l[0] + '</td></tr>';
      return '<tr><td>' + l[0] + '</td>' + l[1].map(function (v, i) {
        var cel = v === 1 ? '<span class="sim">' + I.check + '</span>' : v === 0 ? '<span class="nao">' + I.x + '</span>' : esc(v);
        return '<td class="' + (PLANOS[i].id === sel ? 'sel' : '') + '">' + cel + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div class="planos-pg"><button class="voltar-topo" data-a="voltar">' + I.voltar.replace('<svg', '<svg width="14" height="14"') + 'Voltar</button>' +
      '<h1>Escolha como o Perseu continua</h1><p class="subtitulo">Ele agenda e publica por você.</p>' +
      '<div class="tab-planos"><div class="intro"><h2>Escolha o seu plano</h2><p>Preço por mês; no anual, você paga 10 meses e usa 12. O Basic é por conta.<br>A publicação começa quando a conexão da sua conta for liberada.</p></div>' +
      '<table class="tp"><colgroup><col class="c0"><col><col><col><col></colgroup><thead>' + cab + '</thead><tbody>' + corpo + '</tbody></table></div></div>';
  };

  /* ---------- Prévia da direita ---------- */
  function previa() {
    var dir = $('#dir'); if (!dir) return;
    var nome = nomeMarca();
    var j = $('#janela'), ped = $('#pedido');
    if (passo === 11 && aceitou()) { j.style.display = 'none'; pedido(); return; }
    j.style.display = ''; if (ped) ped.remove();

    var logo = D.marca.logo ? '<img src="' + esc(D.marca.logo) + '" alt="" onerror="this.remove()">' : (nome ? '<span style="font-size:7px;font-weight:700">' + esc(nome.charAt(0).toUpperCase()) + '</span>' : '');
    var paginas = [['chat', 'Novo chat'], ['metricas', 'Métricas'], ['video', 'Vídeos'], ['planos', 'Planos'], ['postados', 'Conteúdos postados']];
    var ferramentas = [['calendario', 'Calendário e publicação'], ['agente', 'Agentes'], ['amigos', 'Contas'], ['tarefas', 'Tarefas']];
    var item = function (m) { return '<div class="j-item">' + I[m[0]] + m[1] + '</div>'; };
    var contas = '<div class="j-item vazio"><span class="q"></span>Uma conta</div>';
    var agentes = passo >= 5 ? '<div class="j-item"><span class="m" style="background:#a3c25a"></span>Lia' + (passo >= 6 ? '<span class="dot"></span>' : '') + '</div>' : '<div class="j-item vazio"><span class="q"></span>Seu primeiro agente</div>';
    var pe = D.time.length ? 'Você + ' + D.time.length : 'Só você';

    var lado = '<div class="j-item proj' + (nome ? '' : ' vazio') + '"><span class="q"' + (D.marca.logo ? '' : ' style="background:' + (nome ? corMarca() + ';color:#fff;border:0' : '') + '"') + '>' + logo + '</span>' + esc(nome || 'Seu projeto') + '</div>' +
      paginas.map(item).join('') + '<div class="j-sec">Ferramentas</div>' + ferramentas.map(item).join('') +
      '<div class="j-sec">Suas contas</div>' + contas + '<div class="j-sec">Seus agentes</div>' + agentes +
      '<div class="j-pe"><span class="av">' + esc((INI.nome || INI.email || 'V').charAt(0).toUpperCase()) + '</span>' + pe + '</div>';

    var at = '';
    if (nome && passo >= 4) at += '<div class="ativ"><span class="q">' + (D.marca.logo ? '<img src="' + esc(D.marca.logo) + '" alt="" onerror="this.remove()">' : '') + '</span>Você criou <b>' + esc(nome) + '</b></div>';
    if (nome && passo >= 5) at += '<div class="ativ"><span class="bola" style="background:' + corMarca() + '"></span><b>Brand Kit pronto</b>· ' + Math.max(1, D.marca.cores.length) + ' cor' + (D.marca.cores.length > 1 ? 'es' : '') + ', tom ' + esc(tomTxt()) + '</div>';
    // O Início do painel, montado com as respostas: os mesmos "Primeiros passos" que a conta vai ter
    var primeiro = (INI.nome || '').trim().split(/\s+/)[0];
    var hora = new Date().getHours(), oi = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
    var pps = [
      ['Criar a marca', passo > 4 && !!nome, nome ? esc(nome) + (D.marca.cores.length ? ' · ' + D.marca.cores.length + ' cor' + (D.marca.cores.length > 1 ? 'es' : '') : '') : 'Nome, cores e tom de voz', 4],
      ['Escolher os agentes', passo > 5, passo > 5 ? 'A Lia agenda e publica' : 'Quem publica os seus vídeos', 5],
      ['Chamar o time', D.time.length > 0, D.time.length ? D.time.length + ' convite' + (D.time.length > 1 ? 's' : '') : 'Quem aprova ou edita', 8],
      ['Conectar uma rede', false, passo >= 9 ? 'Logo depois de criar a conta' : 'As suas contas do TikTok', 9],
      ['Publicar o primeiro vídeo', false, passo >= 7 ? '<span id="pp-lia"></span>' : 'Envie o vídeo e escolha o horário', 7],
    ];
    var feitos = pps.filter(function (x) { return x[1]; }).length;
    var lista = pps.map(function (x) {
      return '<div class="pp' + (x[1] ? ' ok' : x[3] === passo ? ' agora' : '') + '"><i>' + I.check + '</i><b>' + x[0] + '</b><small>' + x[2] + '</small></div>';
    }).join('');
    var main = '<div class="ini-cab"><small>' + oi + (primeiro ? ', ' + esc(primeiro) : '') + '.</small><b>Vamos agendar o seu primeiro vídeo</b>' +
      '</div>' +
      '<div class="j-pedir">Peça qualquer coisa ao Perseu<i>' + I.subir + '</i></div>' +
      '<div class="passos-c"><header>Primeiros passos<span>' + feitos + ' de ' + pps.length + '</span></header>' + lista + '</div>' +
      '<h4>Atividade</h4>' + (at || '<p>O que você responder ao lado aparece aqui, na hora.</p>');

    // Só o que é novo entra animado; o que já estava na janela fica parado
    var SEL = '.j-item,.ativ', ja = {}, tinhaProj = !!$('.proj', j);
    $$(SEL, j).forEach(function (e) { ja[e.outerHTML.replace(/ style="animation: none;"/, '')] = 1; });
    $('.j-lado', j).innerHTML = lado;
    $('.j-main', j).innerHTML = main;
    $$(SEL, j).forEach(function (e) { if (ja[e.outerHTML] || (tinhaProj && e.classList.contains('proj'))) e.style.animation = 'none'; });
    trabalho();
  }
  var trabPasso = 0, tTrab;
  // A Lia organizando a semana, dentro do item "Publicar o primeiro vídeo"
  function trabalho() {
    var el = $('#pp-lia'); if (!el) return;
    var itens = ['Organizando os vídeos', 'Escrevendo as legendas', 'Marcando os horários'];
    el.innerHTML = trabPasso < itens.length ? '<i class="giro-lia"></i>Lia · ' + itens[trabPasso] : 'Falta enviar o vídeo e conectar uma rede';
    clearTimeout(tTrab);
    if (trabPasso < itens.length) tTrab = setTimeout(function () { trabPasso++; trabalho(); }, 2600);
  }
  // O quadro dos planos: o convite para o Instagram sobre o banner da Grécia e, embaixo, o plano escolhido
  function mostraResumo(corpo) {
    var velho = $('#pedido');
    var seguir = INI.instagram
      ? '<a class="seguir" href="' + esc(INI.instagram) + '" target="_blank" rel="noopener">' + REDE.instagram + 'Seguir no Instagram</a>'
      : '<span class="seguir em-breve">' + REDE.instagram + 'Em breve</span>';
    var html = '<section class="resumo" id="pedido"' + (velho ? ' style="animation:none"' : '') + '><div class="convite-insta"><h2>Acompanhe o Perseu no Instagram</h2><p>' + (INI.instagram ? 'Siga para ver as novidades do Perseu.' : 'O nosso perfil está chegando.') + '</p>' + seguir + '</div><div class="pedido">' + corpo + '</div></section>';
    if (velho) velho.outerHTML = html; else $('#dir').insertAdjacentHTML('beforeend', html);
  }
  function pedido() {
    var p = PLANOS.filter(function (x) { return x.id === D.plano.id; })[0];
    // Plano já pago ou dado pelo time: nada a pagar, só seguir para o painel.
    var ativo = INI.planoAtivo && PLANOS.filter(function (x) { return x.id === INI.planoAtivo.id; })[0];
    var linha = function (pl, direita) {
      var n = pl.id === 'basic' ? D.plano.basicContas : +pl.contas;
      return '<div class="linha-ped"><span>Plano ' + pl.nome + '<small>' + n + (n > 1 ? ' contas incluídas' : ' conta incluída') + '</small></span><b>' + direita + '</b></div>';
    };
    var anual = D.plano.ciclo === 'anual', ciclo = '<header><div class="ciclo"><button class="' + (anual ? '' : 'on') + '" data-a="ciclo" data-v="mensal">Mensal</button><button class="' + (anual ? 'on' : '') + '" data-a="ciclo" data-v="anual">Anual</button></div><span class="gratis">Pague 10, use 12</span></header>';
    if (!p) {
      mostraResumo(ciclo + '<div class="linha-ped"><span>Nenhum plano escolhido<small>Escolha um plano na tabela para ver o total.</small></span></div>' + (INI.acessoLivre ? '' : '<button class="nao" data-a="agora-nao-plano">Agora não</button>'));
      return;
    }
    var contador = p.id === 'basic' ? '<div class="mini-cont"><span>Contas</span><button data-a="basic" data-v="-1" aria-label="Tirar uma conta">–</button><span>' + D.plano.basicContas + '</span><button data-a="basic" data-v="1" aria-label="Somar uma conta">+</button></div>' : '';
    // Acesso livre (antes de começar a cobrar) ou administrador: o plano escolhido na tabela é liberado sem pagamento.
    if (INI.acessoLivre || INI.admin) {
      mostraResumo(linha(p, brl(precoPlano(p)) + (D.plano.ciclo === 'anual' ? ' por ano' : ' por mês')) + contador +
        '<button class="bt largo" data-a="liberar">Continuar com o ' + p.nome + '</button><p class="letras">' + (INI.acessoLivre ? 'O pagamento online ainda não está no ar. Nada é cobrado agora.' : 'Conta de administrador: o plano é liberado sem pagamento.') + '</p>');
      return;
    }
    if (ativo) {
      mostraResumo(linha(ativo, INI.planoAtivo.cortesia ? 'Cortesia' : 'Ativo') + '<button class="bt largo" data-a="ir-painel">Ir para o painel</button><p class="letras">Este plano já está liberado na sua conta.</p>');
      return;
    }
    var total = precoPlano(p);
    var html = ciclo +
      linha(p, brl(total) + (anual ? ' por ano' : ' por mês')) + contador +
      '<div class="total"><span>Total ' + (anual ? 'por ano' : 'por mês') + '</span><b>' + brl(total) + '</b></div>' +
      '<button class="bt largo" data-a="assinar">Assinar o ' + p.nome + '</button><button class="pix" data-a="pix"><svg width="18" height="18" viewBox="50 50 1100 1100" fill="#4db6ac" aria-hidden="true"><path d="M281 300h18c40 0 78 16 106 44l168 168a38 38 0 0 0 54 0l168-168c28-28 66-44 106-44h18L719 100a168 168 0 0 0-238 0z"/><path d="M230 350h68c27 0 53 11 72 30l168 168a88 88 0 0 0 124 0l168-168c19-19 45-30 72-30h68l131 131a168 168 0 0 1 0 238L970 850h-68c-27 0-53-11-72-30L662 652a88 88 0 0 0-124 0L370 820c-19 19-45 30-72 30h-68L99 719a168 168 0 0 1 0-238z"/><path d="M281 900h18c40 0 78-16 106-44l168-169a38 38 0 0 1 54 0l168 169c28 28 66 44 106 44h18L719 1100a168 168 0 0 1-238 0z"/></svg>Pagar com Pix</button>' +
      '<p class="letras">Você paga aqui mesmo, no Perseu. O cartão renova sozinho; no Pix, uma cobrança nova a cada vencimento. Cancele quando quiser.</p><button class="nao" data-a="agora-nao-plano">Agora não</button>';
    mostraResumo(html);
  }

  /* ---------- Desenho da página ---------- */
  function progresso(atual) {
    var total = VISIVEIS.length;
    $('#prog').innerHTML = '<span>' + (atual < 0 ? 'Antes de começar' : 'Passo ' + Math.min(atual + 1, total) + ' de ' + total) + '</span><i style="--feito:' + Math.max(0, atual) / total + '"></i>';
    $('#dir').setAttribute('aria-hidden', atual < total); // nos planos, o quadro tem o botão de concluir
    window.desenhaConstelacao($('#constelacao'), atual, ESTRELAS);
  }
  function desenhar() {
    var ob = $('#ob');
    var topo = $('#topo'), palco = $('#palco');
    if (!aceitou()) {
      ob.classList.remove('planos'); topo.style.display = '';
      progresso(-1);
      palco.className = 'palco'; palco.innerHTML = '<div class="passo ' + direcao + '">' + P.termos() + '</div>';
      $('.esq').scrollTop = 0; previa(); return;
    }
    ob.classList.toggle('planos', passo === 11);
    if (passo === 11) {
      topo.style.display = 'none';
      progresso(VISIVEIS.length); palco.className = ''; palco.innerHTML = '<div class="passo ' + direcao + '" style="max-width:none">' + P[11]() + '</div>';
    } else {
      topo.style.display = '';
      progresso(VISIVEIS.indexOf(passo));
      palco.className = 'palco';
      palco.innerHTML = '<div class="passo ' + direcao + '">' + P[passo]() + '</div>';
    }
    $('.esq').scrollTop = 0;
    depois();
    previa();
  }

  // Comportamentos que dependem do DOM do passo
  function depois() {
    var velho = $('#dir .fone'); if (velho) velho.remove();
    $('#dir').classList.toggle('com-fone', passo === 5);
    if (passo === 5) { poeCelular(); animarConversa(); }
    if (passo === 8) { var e = $('#email8'); e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addEmail(); } }); }
  }
  function redesenharPasso() {
    var p = $('.passo'); if (!p) return;
    var foco = document.activeElement && document.activeElement.id;
    p.innerHTML = P[passo](); p.classList.remove('entra', 'volta');
    depois(); previa();
    if (foco && $('#' + foco)) $('#' + foco).focus();
  }
  function addEmail() {
    var i = $('#email8'), v = i.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { $('#erro8').textContent = 'Esse e-mail não parece certo.'; $('#erro8').style.color = 'var(--erro)'; return; }
    if (D.time.indexOf(v) < 0 && D.time.length < 20) D.time.push(v);
    redesenharPasso(); $('#email8').focus(); salvarDepois();
  }

  /* ---------- Eventos ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a'), v = b.getAttribute('data-v');
    if (b.disabled) return;
    switch (a) {
      case 'prox': proximo(); break;
      case 'aceitar':
        if ($$('[data-termo]').some(function (c) { return !c.checked; })) break;
        D.aceite = { versao: INI.termosVersao, em: new Date().toISOString(), termos: true, privacidade: true, maior18: true };
        direcao = 'entra'; desenhar(); salvar(); break;
      case 'voltar': anterior(); break;
      case 'origem': D.origem = v; redesenharPasso(); salvarDepois(); if (v === 'outro') { var oi = $('[data-campo="origemOutro"]'); oi && oi.focus(); } break;
      case 'tom': var t = D.marca.tom, k = t.indexOf(v); if (k >= 0) t.splice(k, 1); else t.push(v); redesenharPasso(); salvarDepois(); break;
      case 'mais-cor': D.marca.cores.push(['#ff2d2d', '#111111', '#2f5bd3', '#16a34a', '#f59e0b'][D.marca.cores.length % 5]); redesenharPasso(); salvarDepois(); setTimeout(function () { var c = $$('.cor input'); c.length && c[c.length - 1].click(); }, 50); break;
      case 'tira-cor': e.preventDefault(); D.marca.cores.splice(+v, 1); redesenharPasso(); salvarDepois(); break;
      case 'ler-link': lerLink(b); break;
      case 'modo4': D._manual = v === 'manual'; redesenharPasso(); salvarDepois(); setTimeout(function () { var f = $(D._manual ? '#m-nome' : '#m-link'); f && f.focus(); }, 50); break;
      case 'trocar-link': D._linkOk = false; D.marca.link = ''; redesenharPasso(); salvarDepois(); setTimeout(function () { var l = $('#m-link'); l && l.focus(); }, 50); break;
      case 'add-email': addEmail(); break;
      case 'tira-email': D.time.splice(+v, 1); redesenharPasso(); salvarDepois(); break;
      case 'plano': D.plano.id = v; redesenharPlanos(); salvarDepois(); $('.escolher.on').focus(); if (window.abrePagamento) pagar(); break;
      case 'ciclo': D.plano.ciclo = v; redesenharPlanos(); salvarDepois(); break;
      case 'basic': D.plano.basicContas = Math.max(1, Math.min(50, D.plano.basicContas + (+v))); pedido(); salvarDepois(); break;
      case 'assinar': case 'pix':
        pagar(a === 'pix' ? 'pix' : 'cartao'); break;
      case 'agora-nao-plano': D.plano.status = 'depois'; concluir(); break;
      case 'ir-painel': concluir(); break;
      case 'liberar':
        b.disabled = true;
        (INI.acessoLivre ? Promise.resolve() : trocaPlano()).then(function () {
          D.plano.escolhido = D.plano.id; D.plano.status = 'ativo'; D.plano.gratis = true; D.plano.liberado_em = new Date().toISOString();
          concluir();
        }).catch(function (e) { b.disabled = false; aviso(e.message); });
        break;
    }
  });
  // A janela de pagamento (painel-pagamento.js) abre por cima dos planos; fechar volta para cá
  function pagar(forma) { window.abrePagamento(D.plano.id, D.plano.ciclo, D.plano.basicContas, forma); }
  // Administrador: o servidor confere quem é e grava o plano sem pagamento (assinatura.js)
  function trocaPlano() {
    return fetch('/api/auth/assinatura', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ acao: 'trocar', plano: D.plano.id, ciclo: D.plano.ciclo, contas: D.plano.basicContas }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.erro || 'Não consegui trocar de plano agora. Tente de novo.'); }); });
  }
  function redesenharPlanos() { var pg = $('.planos-pg'); pg.outerHTML = P[11](); pedido(); }

  document.addEventListener('input', function (e) {
    var el = e.target, campo = el.getAttribute('data-campo');
    if (campo) {
      var parts = campo.split('.'), obj = D;
      for (var i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
      obj[parts[parts.length - 1]] = el.value;
      if (campo === 'marca.link') { var bl = $('#bt-ler'); if (bl) bl.disabled = !el.value.trim(); }
      if (campo === 'marca.nome') {
        var bt = $('#bt-prox'); if (bt) bt.disabled = !el.value.trim();
        var q = $('#logo-q'); if (q && !D.marca.logo) q.innerHTML = el.value.trim() ? esc(el.value.trim().charAt(0).toUpperCase()) : I.mais;
        previa();
      }
      salvarDepois();
    }
    if (el.hasAttribute('data-cor')) { D.marca.cores[+el.getAttribute('data-cor')] = el.value; el.parentNode.style.background = el.value; previa(); salvarDepois(); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.hasAttribute('data-termo')) { var bt = $('#bt-prox'); if (bt) bt.disabled = $$('[data-termo]').some(function (c) { return !c.checked; }); return; }
    if (e.target.id !== 'logo-arq' || !e.target.files[0]) return;
    var arq = e.target.files[0], r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'), s = 160; c.width = c.height = s;
        var k = Math.max(s / im.width, s / im.height), w = im.width * k, h = im.height * k;
        c.getContext('2d').drawImage(im, (s - w) / 2, (s - h) / 2, w, h);
        var png = c.toDataURL('image/png'); if (png.indexOf('data:image/png;base64,iVBOR') !== 0) return; // só guarda PNG de verdade (já foi salvo logo só com zeros, que aparecia quebrado)
        D.marca.logo = png; redesenharPasso(); salvarDepois();
      };
      im.src = r.result;
    };
    r.readAsDataURL(arq);
  });

  document.addEventListener('paste', function (e) {
    if (e.target.id !== 'm-link') return;
    setTimeout(function () { D.marca.link = e.target.value; var b = $('#bt-ler'); if (b && e.target.value.trim()) { b.disabled = false; lerLink(b); } }, 0);
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.id === 'm-link' && e.key === 'Enter') { e.preventDefault(); var b = $('#bt-ler'); if (b && !b.disabled) lerLink(b); }
  });
  function lerLink(b) {
    if (b.classList.contains('carregando')) return;
    var link = (D.marca.link || '').trim(), dica = $('#dica-link');
    if (!/^https?:\/\//i.test(link)) { if (link) { link = 'https://' + link; D.marca.link = link; $('[data-campo="marca.link"]').value = link; } else { dica.innerHTML = '<span class="erro">Cole o link do site primeiro.</span>'; return; } }
    dica.innerHTML = '<span class="lendo">Lendo o link, leva alguns segundos…</span>';
    b.classList.add('carregando');
    fetch('/api/ler-link?url=' + encodeURIComponent(link)).then(function (r) { return r.json(); }).then(function (j) {
      b.classList.remove('carregando');
      if (j.erro) { dica.innerHTML = '<span class="erro">' + esc(j.erro) + '. Confira o link ou preencha à mão.</span>'; return; }
      if (!j.nome) { dica.innerHTML = '<span class="erro">Não consegui achar o app nesse link. Confira o link ou preencha à mão.</span>'; return; }
      // As lojas mandam "App Nome – Subtítulo – App Store"; fica só o nome. A descrição padrão da loja não serve.
      D.marca.nome = j.nome.replace(/^App\s+/, '').split(/\s[–—-]\s/)[0].trim().slice(0, 40) || j.nome.slice(0, 40);
      if (j.descricao && !/^Baixe o app|^Download /i.test(j.descricao)) D.marca.frase = j.descricao.slice(0, 160);
      if (j.cor && D.marca.cores.indexOf(j.cor) < 0) D.marca.cores.unshift(j.cor);
      D.marca.logo = j.icone || '';
      D._linkOk = true;
      redesenharPasso(); salvarDepois();
    }).catch(function () { b.classList.remove('carregando'); dica.innerHTML = '<span class="erro">Não consegui ler esse link. Confira o link ou preencha à mão.</span>'; });
  }

  /* ---------- Início ---------- */
  window.__perseuIr = ir; // atalho para testes
  desenhar();
  window.addEventListener('pagehide', function () { salvar(false, true); });
  // O pagamento caiu e a página recarregou com o plano valendo: segue para o painel
  if (INI.planoAtivo && sessionStorage.getItem('pg-volta')) { sessionStorage.removeItem('pg-volta'); concluir(); }
})();

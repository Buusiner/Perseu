/* Perseu — criação de conta (passo a passo). Estado salvo no Supabase via /api/onboarding. */
(function () {
  'use strict';
  var INI = window.__PERSEU__ || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- Ícones ---------- */
  var SIMB = '<svg viewBox="12 6 176 176" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="22"><path d="M142.9,49.2 L108.1,23.9 Q100.0,18.0 95.9,27.1 L71.8,81.4"/><path d="M161.6,125.1 L174.9,84.2 Q178.0,74.7 168.0,73.6 L109.0,67.4"/><path d="M95.2,166.3 L138.2,166.3 Q148.2,166.3 146.1,156.6 L133.8,98.5"/><path d="M35.4,115.9 L48.7,156.8 Q51.8,166.3 60.5,161.3 L111.9,131.6"/><path d="M64.9,43.5 L30.1,68.8 Q22.0,74.7 29.4,81.4 L73.6,121.1"/></svg>';
  var SIMB_COR = SIMB.replace('stroke="currentColor"', 'stroke="url(#gsimb)"').replace('<svg ', '<svg ').replace('>', '><defs><linearGradient id="gsimb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset=".5" stop-color="#6366f1"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs>');
  var I = {
    seta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    voltar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
    mais: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
    cadeado: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/></svg>',
    cadeadoF: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    pessoa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="4.5" r="2"/><path d="M5 9h14M12 9v6M12 15l-4 6M12 15l4 6"/></svg>',
    amigos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3.2 3.2 0 0 1 0 6.4M21 20c0-2.6-1.6-4.8-4-5.6"/></svg>',
    pontos: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/></svg>',
    casa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg>',
    enviar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>',
    escudo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    estudio: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7.5"/><path d="M12 4.5 15 11M19.3 10.2 13 14.5M16 18.5l-5-4M5.5 15l5.5-3M7.5 6.3 11 12.5"/></svg>',
    conversa: '<svg viewBox="0 0 24 24"><path d="M5 5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4 3v-3H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="#2f6bff"/><path d="M12 8v6M9 11h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
  };
  var REDE = {
    instagram: '<svg viewBox="0 0 24 24"><defs><linearGradient id="gi" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fdc468"/><stop offset=".45" stop-color="#df4996"/><stop offset="1" stop-color="#6c48d8"/></linearGradient></defs><rect x="3" y="3" width="18" height="18" rx="5.5" fill="url(#gi)"/><rect x="6.5" y="6.5" width="11" height="11" rx="3.5" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="16.3" cy="7.7" r="1" fill="#fff"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="#111"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.7V9a7.3 7.3 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="#111"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zM16.7 19.2h1.7L7.4 4.7H5.6z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24"><path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5z" fill="#25d366"/><path d="M9 7.5c.3 0 .5 0 .7.5l.8 1.9c.1.3 0 .5-.1.7l-.6.7c.6 1.2 1.7 2.3 2.9 2.9l.7-.6c.2-.2.5-.2.7-.1l1.9.8c.4.2.5.4.5.7 0 .9-.9 2-2 2-3.3 0-7-3.7-7-7 0-1.1 1.1-2 2-2z" fill="#fff"/></svg>',
    facebook: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#1877f2"/><path d="M13.3 21.9V14.4h2.5l.4-2.9h-2.9V9.6c0-.8.3-1.4 1.4-1.4h1.6V5.6a20 20 0 0 0-2.3-.1c-2.3 0-3.8 1.4-3.8 3.9v2.1H7.7v2.9h2.5v7.5z" fill="#fff"/></svg>',
    threads: '<svg viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="1.9" stroke-linecap="round"><path d="M16.5 11.2C16 8.6 14.3 7.4 12 7.4c-2.6 0-4.2 1.8-4.2 4.6 0 3 1.8 4.7 4.5 4.7 2.2 0 3.8-1.3 3.8-3.3 0-2.4-2.6-3-5-2.6-1.7.3-2.6 1.2-2.4 2.3.2 1.1 1.3 1.6 2.6 1.5 2.4-.2 3.3-2 3.3-4.6"/><path d="M19 7.5C17.6 4.6 15.2 3 12 3 6.9 3 4 6.6 4 12s2.9 9 8 9c3.8 0 6.4-1.9 7.4-4.8"/></svg>',
    youtube: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="4.5" fill="#ff0033"/><path d="M10 9v6l5.2-3z" fill="#fff"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3" fill="#0a66c2"/><path d="M7.5 10v7M7.5 7v.1M11 17v-4.2c0-1.6 1-2.8 2.5-2.8S16 11 16 12.6V17M11 10v7" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    pinterest: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#e60023"/><path d="M12.4 6.3c-3.4 0-5.2 2.3-5.2 4.3 0 1.2.4 2.2 1.4 2.6.2.1.3 0 .4-.2l.2-.6c0-.2 0-.3-.1-.4-.3-.4-.5-.9-.5-1.5 0-1.9 1.4-3.6 3.7-3.6 2 0 3.1 1.2 3.1 2.9 0 2.2-1 4-2.4 4-.8 0-1.4-.7-1.2-1.5.2-1 .7-2 .7-2.7 0-.6-.3-1.1-1-1.1-.8 0-1.5.9-1.5 2 0 .7.3 1.2.3 1.2l-1 4.2c-.3 1.3 0 2.8 0 3 0 .1.1.1.2 0 .1-.1 1.2-1.5 1.5-2.7l.6-2.2c.3.6 1.1 1.1 2 1.1 2.7 0 4.5-2.4 4.5-5.7 0-2.5-2.1-4.8-5.3-4.8z" fill="#fff"/></svg>',
    bluesky: '<svg viewBox="0 0 24 24" fill="#1185fe"><path d="M6.3 4.4C8.6 6.1 11 9.6 12 11.6c1-2 3.4-5.5 5.7-7.2 1.7-1.2 4.3-2.2 4.3.8 0 .6-.3 5-.5 5.7-.7 2.5-3.3 3.1-5.6 2.7 4 .7 5 2.9 2.8 5.2-4.2 4.3-6-1.1-6.5-2.5L12 15.6l-.2.7c-.5 1.4-2.3 6.8-6.5 2.5-2.2-2.3-1.2-4.5 2.8-5.2-2.3.4-4.9-.2-5.6-2.7C2.3 10.2 2 5.8 2 5.2c0-3 2.6-2 4.3-.8z"/></svg>',
  };

  /* ---------- Estado ---------- */
  var salvo = (INI.estado && INI.estado.dados) || null;
  try { if (!salvo && !INI.salvaNoServidor) salvo = JSON.parse(localStorage.getItem('perseu:onboarding') || 'null'); } catch (e) {}
  var D = Object.assign({
    objetivo: '', origem: '', origemOutro: '',
    marca: { link: '', nome: '', logo: '', cores: [], tom: [], frase: '' },
    automacao: { comentarios: false, dms: false },
    time: [],
    hosted: { qtd: 5, generos: ['mulher', 'homem'], idades: ['18-28'], redes: ['tiktok', 'instagram'], linhas: {}, travas: {}, frases: [], contas: [], pulou: false },
    plano: { id: 'pro', ciclo: 'mensal', basicContas: 1 },
    sub: 1,
  }, salvo || {});
  D.marca = Object.assign({ link: '', nome: '', logo: '', cores: [], tom: [], frase: '' }, D.marca || {});
  D.hosted = Object.assign({ qtd: 5, generos: ['mulher', 'homem'], idades: ['18-28'], redes: ['tiktok', 'instagram'], linhas: {}, travas: {}, frases: [], contas: [], pulou: false }, D.hosted || {});
  D.plano = Object.assign({ id: 'pro', ciclo: 'mensal', basicContas: 1 }, D.plano || {});
  var passo = Math.max(1, Math.min(11, (INI.estado && INI.estado.passo) || (salvo && salvo._passo) || 1));
  var direcao = 'entra';

  var nomeMarca = function () { return (D.marca.nome || '').trim(); };
  var slug = function (s) { return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'app'; };
  var corMarca = function () { return D.marca.cores[0] || '#2f5bd3'; };
  var tomTxt = function () { return D.marca.tom.length ? D.marca.tom.join(', ') : 'próximo'; };
  var brl = function (n) { return 'R$ ' + n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }); };

  /* ---------- Salvar ---------- */
  var tSalvar;
  function salvar(concluir) {
    clearTimeout(tSalvar);
    var corpo = { passo: passo, dados: D, concluir: !!concluir };
    try { localStorage.setItem('perseu:onboarding', JSON.stringify(Object.assign({}, D, { _passo: passo }))); } catch (e) {}
    if (!INI.salvaNoServidor && !concluir) return Promise.resolve();
    return fetch('/api/onboarding', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo), keepalive: true })
      .catch(function () {});
  }
  function salvarDepois() { clearTimeout(tSalvar); tSalvar = setTimeout(salvar, 600); }
  function aviso(txt) {
    var a = document.createElement('div'); a.className = 'aviso'; a.textContent = txt; document.body.appendChild(a);
    setTimeout(function () { a.style.transition = 'opacity .4s'; a.style.opacity = 0; setTimeout(function () { a.remove(); }, 400); }, 3600);
  }

  /* ---------- Navegação ---------- */
  function ir(n, sub) {
    direcao = (n > passo || (n === passo && (sub || 1) >= D.sub)) ? 'entra' : 'volta';
    passo = n;
    if (sub) D.sub = sub;
    desenhar();
    salvar();
  }
  function proximo() {
    if (passo === 10 && D.sub < 5) return ir(10, D.sub + 1);
    if (passo === 9 && false) return;
    ir(Math.min(11, passo + 1), passo + 1 === 10 ? 1 : undefined);
  }
  function anterior() {
    if (passo === 10 && D.sub > 1) return ir(10, D.sub - 1);
    if (passo === 11 && D.hosted.pulou) return ir(10, 1);
    if (passo === 11) return ir(10, 5);
    ir(Math.max(1, passo - 1));
  }
  function concluir() {
    salvar(true).then(function () { location.href = '/painel'; });
  }

  /* ---------- Componentes ---------- */
  function acoes(o) {
    o = o || {};
    return '<div class="acoes">' + (o.semVoltar ? '' : '<button class="voltar" data-a="voltar">Voltar</button>') +
      '<button class="bt" id="bt-prox" data-a="' + (o.acao || 'prox') + '"' + (o.desabilitado ? ' disabled' : '') + '>' + esc(o.rotulo || 'Continuar') + I.seta + '</button></div>';
  }
  function titulo(forte, fraco) { return '<h1>' + forte + (fraco ? ' <em>' + fraco + '</em>' : '') + '</h1>'; }

  /* ---------- Passos ---------- */
  var P = {};

  P[1] = function () {
    var c = function (id, arte, t, p, ex) {
      return '<button class="escolha' + (D.objetivo === id ? ' sel' : '') + '" data-a="objetivo" data-v="' + id + '"><span class="check">' + I.check + '</span><div class="arte"><div>' + arte + '</div></div><b>' + t + '</b><p>' + p + '</p><small>' + ex + '</small></button>';
    };
    return titulo('O que você quer fazer primeiro?', 'Isso organiza a sua barra e os primeiros passos. Dá para mudar depois.') +
      '<div class="grade-escolha">' +
      c('criar', '<span class="app-ic roxo">' + I.estudio + '</span>', 'Criar e postar conteúdo', 'Carrossel, vídeo e UGC no TikTok e no Instagram, com o agente.', 'Ex.: 5 carrosséis por semana mostrando o seu produto.') +
      c('dms', '<span class="app-ic branco">' + I.conversa + '</span>', 'Responder DMs e comentários', 'Fluxos e um agente que responde e qualifica quem chama.', 'Ex.: quem comenta "quero" recebe o link na DM.') +
      c('ambos', '<span class="dupla"><span class="app-ic roxo">' + I.estudio + '</span><span class="app-ic branco">' + I.conversa + '</span></span>', 'Os dois', 'Postar o conteúdo e cuidar das conversas que ele traz.', 'Ex.: o post sai e o agente atende quem comentou.') +
      '</div>' + acoes({ semVoltar: true, desabilitado: !D.objetivo });
  };

  P[2] = function () {
    var o = function (id, ic, t) { return '<button class="opcao' + (D.origem === id ? ' sel' : '') + '" data-a="origem" data-v="' + id + '">' + ic + '<span>' + t + '</span></button>'; };
    return titulo('Como você conheceu o Perseu?', 'Uma pergunta rápida, para sabermos onde contar dele.') +
      '<div class="opcoes">' + o('instagram', REDE.instagram, 'Instagram') + o('x', REDE.x, 'X (Twitter)') + o('whatsapp', REDE.whatsapp, 'Grupo de WhatsApp') +
      o('amigo', I.amigos, 'Um amigo indicou') + o('outro', '<span style="width:20px;display:grid;place-items:center;color:#52525b">' + I.pontos + '</span>', 'Outro') + '</div>' +
      (D.origem === 'outro' ? '<div class="campo-extra surge"><input class="input" data-campo="origemOutro" placeholder="Onde foi?" value="' + esc(D.origemOutro) + '"></div>' : '') +
      acoes({ rotulo: D.origem ? 'Continuar' : 'Pular por agora' });
  };

  var ICONES = {"Locket Widget":"locket","Yuka":"yuka","Finch":"finch","Partiful":"partiful","Lensa":"lensa","Fitted":"fitted","Opal":"opal","Ladder":"ladder","Flamingo":"flamingo","Humans Anonymous":"humans","Stronger":"stronger","Pray Screen":"prayscreen","Glorify":"glorify","Upward":"upward","Bible Chat":"biblechat","Duolingo":"duolingo","Cal AI":"calai","Wispr Flow":"wispr","Umax":"umax","Swipewipe":"swipewipe","Hallow":"hallow"};
  var APPS = [['Locket Widget', '#f5b301', '♥'], ['Yuka', '#f97316', 'Y'], ['Finch', '#94a3b8', 'F'], ['Partiful', '#111', 'P'], ['Lensa', '#111', 'O'], ['Fitted', '#fff', 'f'], ['Opal', '#111', '◯'], ['Ladder', '#d9f99d', 'H'], ['Flamingo', '#1e1b4b', 'fl'], ['Humans Anonymous', '#14532d', 'ha'], ['Stronger', '#111', 'I'], ['Rayz AI', '#fb923c', 'R'], ['Pray Screen', '#111', '✝'], ['Glorify', '#fde7d6', 'G'], ['Upward', '#1c1917', 'U'], ['Bible Chat', '#5eead4', '✚'], ['Duolingo', '#58cc02', 'D'], ['Cal AI', '#18181b', ''], ['Wispr Flow', '#18181b', '|||'], ['Umax', '#18181b', 'U'], ['Swipewipe', '#fcd5b5', '≋'], ['Hallow', '#6d28d9', 'h']];
  P[3] = function () {
    var apps = APPS.map(function (a) {
      var claro = /^#(fff|fde7d6|fcd5b5|d9f99d|5eead4)$/.test(a[1]);
      if (ICONES[a[0]]) return '<div class="app"><i style="background:#fff url(/assets/apps/' + ICONES[a[0]] + '.png) center/cover"></i><span>' + esc(a[0]) + '</span></div>';
      return '<div class="app"><i style="background:' + a[1] + ';color:' + (claro ? '#18181b' : '#fff') + (a[1] === '#fff' ? ';box-shadow:0 0 0 1px #ececf0' : '') + '">' + esc(a[2]) + '</i><span>' + esc(a[0]) + '</span></div>';
    }).join('');
    return titulo('As pessoas pulam o que parece anúncio.', 'Por isso os apps que mais crescem aparecem em conteúdo que parece de gente.') +
      '<div class="estudos"><div class="estudo"><b>Gente convence mais que marca.</b><p><span class="num">83%</span> confiam em recomendações de pessoas, à frente de todo tipo de anúncio.</p><small>Nielsen, Global Trust in Advertising, 2015. 30 mil pessoas em 60 países.</small></div>' +
      '<div class="estudo"><b>Anúncio liga a defesa.</b><p>Quando percebe que estão tentando vender, a pessoa desconfia e a mensagem perde força.</p><small>Friestad e Wright, The Persuasion Knowledge Model. Journal of Consumer Research, 1994.</small></div></div>' +
      '<div class="apps-tit">Apps que cresceram com conteúdo e criadores</div><div class="apps" id="apps">' + apps + '</div>' + acoes();
  };

  P[4] = function () {
    var m = D.marca;
    var cores = m.cores.map(function (c, i) { return '<label class="cor" style="background:' + esc(c) + '"><input type="color" data-cor="' + i + '" value="' + esc(c) + '"><span class="x" data-a="tira-cor" data-v="' + i + '">×</span></label>'; }).join('');
    var tom = ['próximo', 'direto', 'leve'].map(function (t) { return '<button class="tom' + (m.tom.indexOf(t) >= 0 ? ' sel' : '') + '" data-a="tom" data-v="' + t + '">' + t + '</button>'; }).join('');
    return titulo('Conte da sua marca.', 'Cole o link do app e o Perseu preenche o resto. Ou só o nome, e o resto você ajusta depois.') +
      '<label class="rotulo">Link do app (App Store, Play ou site)</label><div class="campo-bt"><input class="input" data-campo="marca.link" placeholder="https://play.google.com/store/apps/details?id=…" value="' + esc(m.link) + '"><button data-a="ler-link" id="bt-ler">Ler o link</button></div>' +
      '<p class="dica" id="dica-link">O Perseu lê o nome, a logo, as cores e o tom de voz dele.</p>' +
      '<div class="linha-nome"><label class="logo-up"><span class="q" id="logo-q">' + (m.logo ? '<img src="' + esc(m.logo) + '" alt="">' : esc((m.nome || 'P').charAt(0).toUpperCase())) + '</span>Subir logo<input type="file" accept="image/*" id="logo-arq" hidden></label>' +
      '<div class="col"><label class="rotulo">Nome</label><input class="input" data-campo="marca.nome" placeholder="Ex.: Zemly" value="' + esc(m.nome) + '" maxlength="40"><p class="dica">É assim que o Perseu chama a sua marca nos posts.</p></div></div>' +
      '<div class="bloco"><label class="rotulo">Cores</label><div class="cores">' + cores + (m.cores.length < 5 ? '<button class="chip-bt" data-a="mais-cor">' + I.mais + 'Adicionar cor</button>' : '') + '</div></div>' +
      '<div class="bloco"><label class="rotulo">Tom de voz</label><div class="tons">' + tom + '</div></div>' +
      '<div class="bloco"><label class="rotulo">O app em uma frase</label><textarea class="area" data-campo="marca.frase" placeholder="Ex.: Organiza seu dinheiro em 2 minutos por dia." maxlength="160">' + esc(m.frase) + '</textarea></div>' +
      acoes({ desabilitado: !nomeMarca() });
  };

  P[5] = function () {
    var n = esc(nomeMarca() || 'sua marca'), c = corMarca(), f = esc(D.marca.frase || ('O principal de ' + (nomeMarca() || 'sua marca')));
    var s = '<div class="carrossel">' +
      '<div class="slide cheio" style="background:' + c + '"><span class="nome">' + n + '</span><div class="grande">3 motivos para conhecer ' + n + '</div><span class="pg">1/5</span></div>' +
      '<div class="slide"><span class="n" style="color:' + c + '">1</span><b>Feito para resolver</b><p>Sem complicação, do começo ao fim.</p><span class="pg">2/5</span></div>' +
      '<div class="slide"><span class="n" style="color:' + c + '">2</span><b>Para quem é</b><p>Para quem já procura o que você oferece.</p><span class="pg">3/5</span></div>' +
      '<div class="slide"><span class="n" style="color:' + c + '">3</span><b>A oferta</b><p>' + f + '</p><span class="pg">4/5</span></div>' +
      '<div class="slide cheio" style="background:' + c + '"><div class="grande" style="bottom:28px">Saiba mais no link da bio<br><span style="font-weight:600;font-size:10px">' + n + '</span></div><span class="pg">5/5</span></div></div>';
    return titulo('Lia já começou.', 'Este é o rascunho do primeiro carrossel, com a sua marca. A versão final termina sozinha; os próximos você pede no Início.') + s +
      '<div class="lista-check"><div><span class="circ" id="ck-lia"></span>Agente Lia escolhido</div><div><span class="circ" id="ck-teo"></span>Atendente Téo escolhido</div><div>Conectar contas depois, no Início</div></div>' + acoes();
  };

  P[6] = function () {
    var aba = D._aba6 || 'comentarios', n = esc(nomeMarca() || 'Perseu'), ini = esc((nomeMarca() || 'P').charAt(0).toUpperCase()), c = corMarca();
    var tela = aba === 'comentarios'
      ? '<div class="cel-cab"><span>‹</span><span class="t">Comentários</span>' + I.enviar + '</div><div class="cel-corpo"><div class="coment"><span class="av">A</span><div><b>ana.lima</b><small>2 min</small><p>quero o link!</p><span class="resp">Responder</span></div></div>' +
        '<div class="resposta" id="resp6"><span class="digitando"><i></i><i></i><i></i></span></div></div>'
      : '<div class="cel-cab"><span>‹</span><span class="av" style="width:24px;height:24px">C</span><div style="flex:1;line-height:1.2"><b style="font-weight:500;font-size:13px">caio.m</b><br><small style="color:#a1a1aa;font-size:10.5px">Ativo agora</small></div></div><div class="cel-corpo" id="dm6"><div class="balao dele">quanto custa?</div></div>';
    D._resp6 = '<div class="coment surge"><span class="av" style="background:' + c + ';color:#fff">' + ini + '</span><div><b>' + n + '</b><small>agora</small><p>Te mandei no direct, Ana!</p><span class="tag-dm">Link enviado na DM</span></div></div>';
    D._dm6 = '<div class="balao meu">Não tenho o valor do ' + n + ' aqui, vou chamar alguém do time pra te responder certinho, tá?</div>';
    return titulo('E o Perseu responde seus comentários e DMs.', 'Com a sua marca, na hora, inclusive de madrugada.') +
      '<div class="celular"><div class="cel-top"><span>9:41</span><span class="ilha"></span><span class="st">▂▄▆ ▭</span></div>' + tela + '</div>' +
      '<div class="abas-cel"><button class="' + (aba === 'comentarios' ? 'on' : '') + '" data-a="aba6" data-v="comentarios">Comentários</button><button class="' + (aba === 'dms' ? 'on' : '') + '" data-a="aba6" data-v="dms">DMs</button></div>' +
      acoes({ acao: 'ativar6', rotulo: aba === 'comentarios' ? (D.automacao.comentarios ? 'Continuar' : 'Ativar automação de comentários') : (D.automacao.dms ? 'Continuar' : 'Ativar DM') });
  };

  P[7] = function () {
    return titulo('Isso foi o primeiro dia.', 'Com os agentes, o mês inteiro sai nesse ritmo.') +
      '<div class="grafico-box"><p class="g-tit">Um mês de posts · posts no mês</p><div class="g-nums"><div><b>450</b><span>Com os agentes</span></div><div><b class="verde">+420</b><span>A mais que à mão</span></div></div>' +
      '<div class="g-svg" id="g7"></div>' +
      '<div class="g-legenda"><span style="--c:#2563eb">Com os agentes: 5 contas · 3 posts por dia</span><span style="--c:#a1a1aa">Você, à mão: 1 conta · 1 post por dia</span></div>' +
      '<p class="g-nota">E nas DMs: 720 horas respondendo no mês com o agente, contra 176 à mão.</p></div>' + acoes();
  };

  P[8] = function () {
    var em = D.time.map(function (e, i) { return '<span class="email">' + esc(e) + '<button data-a="tira-email" data-v="' + i + '" aria-label="Remover">×</button></span>'; }).join('');
    return titulo('Chame o seu time.', 'Quem cria, aprova ou atende com você. Escolha quem entra agora.') +
      '<div class="convite"><input class="input" id="email8" type="email" placeholder="Ou convide por e-mail: nome@empresa.com"><button class="chip-bt" data-a="add-email">' + I.mais + 'Adicionar</button></div>' +
      '<div class="emails">' + em + '</div><p class="dica" id="erro8">Entram só para ver o projeto. Para criar e aprovar, mude o papel depois, em Equipe.</p>' +
      acoes({ rotulo: D.time.length ? 'Continuar' : 'Pular por agora' });
  };

  P[9] = function () {
    var redes = ['instagram', 'tiktok', 'x', 'linkedin', 'facebook', 'threads', 'youtube', 'bluesky', 'pinterest'];
    var html = redes.map(function (r, i) {
      var ang = -Math.PI / 2 + i * (2 * Math.PI / redes.length), R = 124;
      return '<span class="rede" title="' + r + '" style="left:' + (155 + R * Math.cos(ang)).toFixed(1) + 'px;top:' + (155 + R * Math.sin(ang)).toFixed(1) + 'px;animation-delay:' + (i * -0.45) + 's">' + REDE[r] + '</span>';
    }).join('');
    return titulo('Conecte nas principais redes.', 'O Perseu publica e responde onde você já está.') +
      '<div class="orbita"><div class="halo"></div><div class="anel"></div><div class="centro">' + SIMB_COR + '</div>' + html + '</div>' +
      '<p class="centrado">Você conecta as suas redes depois de criar a conta, no guia do Início.</p>' + acoes();
  };

  /* ----- Passo 10: Perseu Hosted ----- */
  function subProg() {
    var s = '';
    for (var i = 1; i <= 5; i++) s += '<span class="' + (i < D.sub ? 'feito' : i === D.sub ? 'agora' : '') + '"></span>';
    return '<div class="sub-prog">' + s + '<small>Perseu Hosted · ' + D.sub + ' de 5</small></div>';
  }
  function perfisAtivos() {
    var g = D.hosted.generos.length ? D.hosted.generos : ['mulher'];
    var id = D.hosted.idades.length ? D.hosted.idades : ['18-28'];
    var out = [];
    g.forEach(function (a) { id.forEach(function (b) { out.push(a + '|' + b); }); });
    return out;
  }
  function distribuir() {
    var H = D.hosted, ps = perfisAtivos(), tot = H.qtd, linhas = {}, fixo = 0, livres = [];
    ps.forEach(function (p) { if (H.travas[p] && H.linhas[p] != null) { linhas[p] = H.linhas[p]; fixo += H.linhas[p]; } else livres.push(p); });
    var resto = Math.max(0, tot - fixo);
    livres.forEach(function (p, i) { linhas[p] = Math.floor(resto / livres.length) + (i < resto % livres.length ? 1 : 0); });
    H.linhas = linhas;
    // Linhas travadas podem somar mais que a quantidade escolhida: a quantidade passa a ser a soma.
    var soma = Object.keys(linhas).reduce(function (a, k) { return a + linhas[k]; }, 0);
    if (!soma && ps.length) { linhas[ps[0]] = 1; soma = 1; }
    if (soma !== H.qtd) { H.qtd = Math.max(1, soma); H.contas = []; }
  }
  var GEN = { mulher: 'Mulher', homem: 'Homem', semrosto: 'Sem rosto' };
  function porRede() {
    var H = D.hosted, r = H.redes.length ? H.redes : ['tiktok'];
    var t = Math.ceil(H.qtd / r.length), out = {};
    if (r.length === 1) out[r[0]] = H.qtd; else { out.tiktok = t; out.instagram = H.qtd - t; }
    return out;
  }
  function resumoRedes() {
    var pr = porRede(), p = [];
    if (pr.tiktok) p.push(pr.tiktok + ' no TikTok');
    if (pr.instagram) p.push(pr.instagram + ' no Instagram');
    return p.join(' e ');
  }
  var NOMES = { mulher: ['Manu', 'Bia', 'Helena', 'Lara', 'Duda', 'Carol', 'Nina', 'Júlia', 'Lívia', 'Sofia'], homem: ['Heitor', 'Bento', 'Caio', 'Rafa', 'Davi', 'Theo', 'Gabriel', 'Léo', 'Enzo', 'Lucas'], semrosto: ['Diário', 'Notas', 'Rotina', 'Dicas', 'Lista', 'Ideias', 'Achados', 'Guia', 'Mapa', 'Clube'] };
  var BIOS = ['Testando o {m} pra você não precisar', 'Minhas notas sinceras sobre o {m}', '30 dias com o {m}, sem filtro', 'Minha rotina real com o {m}', 'Contando o que mudou depois do {m}', 'Tudo que eu queria saber antes do {m}', 'Um pouco de {m} todo dia'];
  function gerarContas() {
    var H = D.hosted, m = slug(nomeMarca()), contas = [], usados = {}, iN = { mulher: 0, homem: 0, semrosto: 0 };
    var redes = []; var pr = porRede();
    for (var a = 0; a < (pr.tiktok || 0); a++) redes.push('tiktok');
    for (var b = 0; b < (pr.instagram || 0); b++) redes.push('instagram');
    redes = redes.sort(function (x, y) { return 0; });
    // intercala TikTok/Instagram
    var tk = redes.filter(function (r) { return r === 'tiktok'; }), ig = redes.filter(function (r) { return r === 'instagram'; }), mix = [];
    while (tk.length || ig.length) { if (tk.length) mix.push(tk.shift()); if (ig.length) mix.push(ig.shift()); }
    var k = 0;
    Object.keys(H.linhas).forEach(function (p) {
      var g = p.split('|')[0], id = p.split('|')[1];
      for (var i = 0; i < H.linhas[p]; i++) {
        var nome = NOMES[g][iN[g]++ % NOMES[g].length], base = slug(nome), sep = ['.', '_', ''][k % 3];
        var h = (k % 2 ? base : base + base.slice(-1)) + sep + m;
        while (usados[h]) h = h + '_';
        usados[h] = 1;
        var rede = mix[k] || 'tiktok';
        contas.push({ rede: rede, handle: h.slice(0, 28), nome: nome + (k % 2 ? ' | ' + nomeMarca() : ''), perfil: GEN[g] + ' · ' + id, bio: BIOS[k % BIOS.length].replace('{m}', nomeMarca() || 'app'), estado: k === 0 ? 'uso' : k === 2 ? 'livre' : 'conferir' });
        k++;
      }
    });
    H.contas = contas;
  }

  P[10] = function () {
    var H = D.hosted, s = D.sub;
    if (s === 1) {
      var n = H.qtd, figuras = '';
      var tons = ['#3f3f46', '#a16207', '#57534e', '#78716c', '#1e3a8a', '#6b7280', '#713f12'];
      for (var i = 0; i < Math.min(n, 9); i++) {
        var alto = i % 2 === 0, cor = tons[i % tons.length], h = alto ? 110 : 82;
        figuras += '<svg class="pessoa" width="' + (alto ? 34 : 26) + '" height="' + h + '" viewBox="0 0 34 110" preserveAspectRatio="xMidYMax meet" style="animation-delay:' + (i * 0.05) + 's"><circle cx="17" cy="11" r="8" fill="#8d6e63"/><rect x="5" y="22" width="24" height="40" rx="9" fill="' + cor + '"/><rect x="8" y="58" width="8" height="46" rx="4" fill="#57534e"/><rect x="18" y="58" width="8" height="46" rx="4" fill="#57534e"/><rect x="6" y="104" width="10" height="5" rx="2" fill="#18181b"/><rect x="18" y="104" width="10" height="5" rx="2" fill="#18181b"/></svg>';
      }
      if (n > 9) figuras += '<span style="align-self:center;margin-left:8px;color:#71717a;font-size:13px">+' + (n - 9) + '</span>';
      var marcas = '';
      for (var j = 1; j <= 26; j++) marcas += '<i class="' + (j <= Math.round(n / 50 * 26) ? 'on' : '') + '"></i>';
      var pct = (n - 1) / 49 * 100;
      return titulo('Quantas contas novas?', 'O Perseu cria e opera.') + subProg() +
        '<p class="texto-sub">Cada conta é um perfil novo que a nossa equipe cria e opera para você: nome, rosto e jeito de postar próprios, num celular de verdade no Brasil.</p>' +
        '<p class="preco"><b>' + brl(59 * n) + ' por mês</b> <s>' + brl(79 * n) + '</s><span>· até 50 posts por dia</span></p>' +
        '<div class="pessoas">' + figuras + '</div>' +
        '<div class="regua"><span class="bolha" style="left:' + pct + '%">' + n + '</span><div class="marcas">' + marcas + '</div><input type="range" min="1" max="50" value="' + n + '" id="qtd" aria-label="Quantidade de contas"></div>' +
        '<div class="atalhos-qtd">' + [3, 5, 10, 20, 50].map(function (v) { return '<button class="' + (v === n ? 'on' : '') + '" data-a="qtd" data-v="' + v + '">' + v + '</button>'; }).join('') + '</div>' +
        '<div class="vantagens"><div><span>📱</span>Celular e chip no Brasil</div><div><span>🖐️</span>Uso humano, nada de robô</div><div><span>✨</span>Posts saem do seu Perseu</div><div><span>🔥</span>Esquentamento no seu nicho</div></div>' +
        '<button class="como" data-a="como">Como as contas funcionam</button>' + (D._como ? '<p class="explica">Criamos cada perfil num aparelho próprio, com chip brasileiro. Nos primeiros dias a conta só consome conteúdo do seu nicho (o esquentamento). Depois começa a postar o que os seus agentes criam, num ritmo que cresce aos poucos até 50 posts por dia.</p>' : '') +
        acoes();
    }
    if (s === 2) {
      distribuir();
      var seg = function (campo, op) { return '<div class="seg">' + op.map(function (o) { return '<button class="' + (H[campo].indexOf(o[0]) >= 0 ? 'on' : '') + '" data-a="filtro" data-c="' + campo + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
      var linhas = Object.keys(H.linhas).map(function (p) {
        var g = p.split('|')[0], id = p.split('|')[1], q = H.linhas[p], bon = '';
        for (var i = 0; i < Math.min(q, 12); i++) bon += I.pessoa;
        return '<div class="perfil"><span class="nome">' + GEN[g] + ' ' + id.replace('-', '–') + '</span><span class="bonecos">' + bon + '</span><div class="contador"><button data-a="linha" data-p="' + p + '" data-v="-1" aria-label="Menos">' + I.menos.replace('<svg', '<svg width="12" height="12"') + '</button><span>' + q + '</span><button data-a="linha" data-p="' + p + '" data-v="1" aria-label="Mais">' + I.mais.replace('<svg', '<svg width="12" height="12"') + '</button></div><button class="cadeado' + (H.travas[p] ? ' on' : '') + '" data-a="trava" data-p="' + p + '" title="Travar quantidade">' + (H.travas[p] ? I.cadeadoF : I.cadeado) + '</button></div>';
      }).join('');
      return titulo('Quem são as contas?') + subProg() + '<p class="texto-sub">Escolha os perfis. A quantidade se divide entre eles.</p>' +
        '<div class="filtros"><div><label>Gênero</label>' + seg('generos', [['mulher', 'Mulher'], ['homem', 'Homem'], ['semrosto', 'Sem rosto']]) + '</div><div><label>Idade</label>' + seg('idades', [['18-28', '18–28'], ['28-44', '28–44'], ['45+', '45+']]) + '</div><div><label>Rede</label>' + seg('redes', [['tiktok', 'TikTok'], ['instagram', 'Instagram']]) + '</div></div>' +
        '<p class="resumo-contas"><b>' + H.qtd + ' contas</b> · ' + resumoRedes() + '</p><div class="perfis">' + linhas + '</div>' + acoes();
    }
    if (s === 3) {
      var fr = H.frases.map(function (f, i) { return '<span class="email">' + esc(f) + '<button data-a="tira-frase" data-v="' + i + '">×</button></span>'; }).join('');
      var m = nomeMarca() || 'o app';
      var sug = ['como usar ' + m, m + ' vale a pena', 'rotina com ' + m, 'alternativa ao ' + m].filter(function (x) { return H.frases.indexOf(x) < 0; });
      return titulo('O que elas vão buscar?') + subProg() + '<p class="texto-sub">Antes de postar, cada conta busca estas frases, para o feed aprender o seu nicho. Frases específicas treinam melhor que palavras soltas.</p>' +
        '<div class="frases"><header><b style="font-weight:500">Frases</b><span>' + H.frases.length + ' de 8</span></header><div class="lista-frases">' + fr + '</div>' +
        (H.frases.length < 8 ? '<div class="sugestoes">' + sug.map(function (x) { return '<button data-a="sug-frase" data-v="' + esc(x) + '">+ ' + esc(x) + '</button>'; }).join('') + '</div>' : '') +
        '<label class="rotulo" style="margin-top:6px">Adicionar frase</label><div class="convite"><input class="input" id="frase10" placeholder="ex.: treino de 10 minutos em casa" maxlength="60"' + (H.frases.length >= 8 ? ' disabled' : '') + '><button class="chip-bt" data-a="add-frase">Adicionar</button></div></div>' + acoes();
    }
    if (s === 4) {
      if (!H.contas.length || H.contas.length !== H.qtd) { distribuir(); gerarContas(); }
      var ROT = { uso: 'em uso', conferir: 'a conferir', livre: 'livre' };
      var tb = H.contas.map(function (c, i) {
        return '<tr><td class="rede-ic">' + REDE[c.rede] + '</td><td><span class="handle" contenteditable="true" spellcheck="false" data-conta="' + i + '" data-f="handle">@' + esc(c.handle) + '</span><span class="nm" contenteditable="true" data-conta="' + i + '" data-f="nome">' + esc(c.nome) + '</span></td><td style="color:#52525b;white-space:nowrap">' + esc(c.perfil) + '</td><td><span class="bio" contenteditable="true" data-conta="' + i + '" data-f="bio" title="' + esc(c.bio) + '">' + esc(c.bio) + '</span></td><td><span class="estado ' + c.estado + '">' + ROT[c.estado] + '</span></td></tr>';
      }).join('');
      return titulo('Revise as suas contas.') + subProg() + '<p class="texto-sub">Clique no @, no nome ou na bio para mudar. Ou peça à IA embaixo.</p>' +
        '<div class="tabela"><table><thead><tr><th></th><th>CONTA</th><th>PERFIL</th><th>BIO</th><th>ESTADO DO @</th></tr></thead><tbody>' + tb + '</tbody></table></div>' +
        '<div class="pedidos"><button data-a="ped" data-v="desc">bios mais descontraídas</button><button data-a="ped" data-v="idades">variar mais as idades</button><button data-a="ped" data-v="curto">@ mais curtos</button></div>' +
        '<div class="ia"><input id="ia10" placeholder="Peça à IA para mudar as contas, ou use @linha3 para mirar uma"><footer>' + I.mais.replace('<svg', '<svg width="16" height="16"') + '<span style="display:flex;align-items:center;gap:6px">' + I.amigos.replace('<svg', '<svg width="14" height="14"') + 'Perseu</span><span class="env" id="env10" style="margin-left:auto" data-a="ia">' + I.seta.replace('<svg', '<svg width="14" height="14" style="transform:rotate(-90deg)"') + '</span></footer></div><div class="ia-msg" id="ia-msg"></div>' +
        '<div class="linha-tempo"><div><i style="background:#f43f5e">✚</i><span>Criação<small>Dia 1</small></span></div><hr><div><i style="background:#f97316">🔥</i><span>Esquentamento<small>5 dias</small></span></div><hr><div><i style="background:#3b82f6">↗</i><span>Primeiros posts<small>+7 dias</small></span></div><hr><div><i style="background:#22c55e">✓</i><span>Ritmo cheio<small>Depois</small></span></div></div>' +
        '<p class="garantia">' + I.escudo.replace('<svg', '<svg width="14" height="14"') + 'Se uma conta cair ou tomar shadowban, o Perseu repõe.</p>' + acoes();
    }
    // s === 5
    var bon = ''; for (var b = 0; b < Math.min(H.qtd, 12); b++) bon += I.pessoa;
    var lin = H.contas.map(function (c) { return '<tr><td class="rede-ic">' + REDE[c.rede] + '</td><td style="font-weight:500">@' + esc(c.handle) + '</td><td style="color:#71717a">' + esc(c.nome) + '</td></tr>'; }).join('');
    var redesTxt = Object.keys(porRede()).map(function (r) { return r === 'tiktok' ? 'TikTok' : 'Instagram'; }).join(' e ');
    return titulo('Confira o pedido.', H.qtd + ' contas, ' + redesTxt + '.') + subProg() + '<p class="texto-sub">A equipe cria as contas desta lista.</p>' +
      '<div class="pedido-card"><h3>' + H.qtd + ' contas Perseu Hosted</h3><p class="sub">' + resumoRedes().replace(' e ', ' · ').replace(/ no /g, ' no ') + '</p><div class="bonecos">' + bon + '</div>' +
      '<div class="tabela"><table><thead><tr><th></th><th>CONTA</th><th>NOME</th></tr></thead><tbody>' + lin + '</tbody></table></div>' +
      '<p class="nota">Até 50 posts por dia depois do esquentamento.' + (H.contas.some(function (c) { return c.estado === 'uso'; }) ? ' Um @ já está em uso: na criação, escolhemos outro parecido.' : '') + '</p></div>' +
      '<p class="rodape-nota">Se você sair, passamos o acesso das contas para você.</p>' + acoes({ rotulo: 'Confirmar as contas' });
  };

  /* ----- Passo 11: planos ----- */
  var PLANOS = [
    { id: 'basic', nome: 'Basic', preco: 27, por: 'por conta, por mês', cor: '#ef4470', ic: '◎', contas: 'você escolhe' },
    { id: 'pro', nome: 'Pro', preco: 249, por: 'por mês', cor: '#f59e0b', ic: '↻', contas: '2', reco: true },
    { id: 'plus', nome: 'Plus', preco: 449, por: 'por mês', cor: '#f97316', ic: '↻', contas: '4' },
    { id: 'ultra', nome: 'Ultra', preco: 899, por: 'por mês', cor: '#475569', ic: '◆', contas: '8' },
    { id: 'agency', nome: 'Agency', preco: 1799, por: 'por mês', cor: '#14b8a6', ic: 'Y', contas: '20' },
  ];
  var LIN = [
    ['CONTAS'],
    ['Contas incluídas', ['você escolhe', '2', '4', '8', '20']],
    ['O QUE O AGENTE FAZ POR VOCÊ'],
    ['Modo automático: planeja a semana e publica sozinho', [0, 1, 1, 1, 1]],
    ['Agentes e automações', [0, 'sem limite', 'sem limite', 'sem limite', 'sem limite']],
    ['Créditos por mês incluídos (o que limita o uso)', ['só avulso', '600', '950', '1.950', '2.700']],
    ['Imagens geradas por mês', [0, '75', '150', '300', '750']],
    ['Análise do app', [0, 'toda semana', 'toda semana', 'toda semana', 'toda semana']],
    ['Pesquisas de tendência por mês', [0, '2', '4', '8', '20']],
    ['Conversas: resposta automática 24 h e fluxos de DM', [0, 1, 1, 1, 1]],
    ['Conversas: sugestões de resposta da IA', ['1 crédito por pedido', '500 pedidos por mês', '500 pedidos por mês', '500 pedidos por mês', '500 pedidos por mês']],
    ['CRIAÇÃO'],
    ['Carrosséis por mês (estimativa)', ['—', 'cerca de 130', 'cerca de 200', 'cerca de 420', 'cerca de 600']],
    ['Custo por carrossel (preço do mês ÷ carrosséis)', ['—', 'cerca de R$ 1,92', 'cerca de R$ 2,25', 'cerca de R$ 2,14', 'cerca de R$ 3']],
    ['EM TODOS'],
    ['Todas as redes, calendário, métricas, MCP e acervo', [1, 1, 1, 1, 1]],
    ['Perseu Hosted, à parte (R$ 59 por conta)', ['à parte', 'à parte', 'à parte', 'à parte', 'à parte']],
  ];
  function precoPlano(p) { var v = p.preco * (p.id === 'basic' ? D.plano.basicContas : 1); return D.plano.ciclo === 'anual' ? v * 10 : v; }
  P[11] = function () {
    var sel = D.plano.id;
    var cab = '<tr><th></th>' + PLANOS.map(function (p) {
      var s = p.id === sel;
      var v = D.plano.ciclo === 'anual' ? Math.round(p.preco * 10 / 12) : p.preco;
      return '<th class="' + (s ? 'sel' : '') + '">' + (p.reco ? '<span class="reco">Recomendado</span>' : '<span class="reco" style="visibility:hidden">.</span>') + '<span class="pl-ic" style="background:' + p.cor + '">' + p.ic + '</span><div class="pl-nome">' + p.nome + '</div><div class="pl-preco">' + brl(v) + '</div><div class="pl-por">' + p.por + '</div><button class="escolher' + (s ? ' on' : '') + '" data-a="plano" data-v="' + p.id + '">' + (s ? 'Escolhido' : 'Escolher') + '</button></th>';
    }).join('') + '</tr>';
    var corpo = LIN.map(function (l) {
      if (!l[1]) return '<tr class="secao"><td colspan="6">' + l[0] + '</td></tr>';
      return '<tr><td>' + l[0] + '</td>' + l[1].map(function (v, i) {
        var cel = v === 1 ? '<span class="sim">' + I.check + '</span>' : v === 0 ? '<span class="nao">' + I.x + '</span>' : esc(v);
        return '<td class="' + (PLANOS[i].id === sel ? 'sel' : '') + '">' + cel + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div class="planos-pg"><button class="voltar-topo" data-a="voltar">' + I.voltar.replace('<svg', '<svg width="14" height="14"') + 'Voltar</button>' +
      '<h1><em>Escolha como o Perseu continua.</em> Ele cria, agenda e publica por você.</h1>' +
      '<div class="tab-planos"><div class="intro"><h2>Escolha o seu plano</h2><p>Preço por mês; no anual, 2 meses grátis. O Basic é por conta.<br>Carrosséis e custo por carrossel: estimativa.</p></div>' +
      '<table class="tp"><colgroup><col class="c0"><col><col><col><col><col></colgroup><thead>' + cab + '</thead><tbody>' + corpo + '</tbody></table></div></div>';
  };

  /* ---------- Prévia da direita ---------- */
  function previa() {
    var dir = $('#dir'); if (!dir) return;
    dir.classList.toggle('rosado', passo >= 5);
    var nome = nomeMarca(), H = D.hosted;
    $('#dir-tit').textContent = passo === 11 ? '' : 'Seu Perseu até agora';
    var j = $('#janela'), ped = $('#pedido');
    if (passo === 11) { j.style.display = 'none'; pedido(); return; }
    j.style.display = ''; if (ped) ped.remove();

    var logo = D.marca.logo ? '<img src="' + esc(D.marca.logo) + '" alt="">' : (nome ? '<span style="font-size:7px;font-weight:700">' + esc(nome.charAt(0).toUpperCase()) + '</span>' : '');
    var mods = [['Estúdio', '#7c5cff'], ['Conversas', '#3b82f6'], ['Calendário e publicação', '#f0524f'], ['Quadro', '#ff5a36'], ['Contas', '#ef4470']];
    if (D.objetivo === 'dms') mods = [mods[1], mods[0]].concat(mods.slice(2));
    var contas = '';
    if (H.contas.length && passo === 10 && D.sub >= 4 || (passo > 10 && H.contas.length && !H.pulou)) {
      contas = H.contas.slice(0, 4).map(function (c) { return '<div class="j-item">' + REDE[c.rede].replace('<svg', '<svg width="11" height="11"') + '@' + esc(c.handle) + '</div>'; }).join('') + (H.contas.length > 4 ? '<div class="j-mais">› Mais ' + (H.contas.length - 4) + ' contas novas</div>' : '');
    } else if (passo === 10 || (passo > 10 && !H.pulou)) {
      contas = '<div class="j-item"><span class="m" style="background:linear-gradient(135deg,#f472b6,#ef4470)"></span>' + H.qtd + ' contas novas</div>';
    } else contas = '<div class="j-item vazio"><span class="q"></span>Uma conta</div>';
    var agentes = passo >= 5 ? '<div class="j-item"><span class="m" style="background:#a3c25a"></span>Lia' + (passo >= 6 ? '<span class="dot"></span>' : '') + '</div><div class="j-item"><span class="m" style="background:#8b9cf7"></span>Téo' + (D.automacao.dms ? '<span class="dot"></span>' : '') + '</div>' : '<div class="j-item vazio"><span class="q"></span>Seu primeiro agente</div>';
    var pe = D.time.length ? 'Você + ' + D.time.length : 'Só você';

    var lado = '<div class="j-item' + (nome ? '' : ' vazio') + '"><span class="q"' + (D.marca.logo ? '' : ' style="background:' + (nome ? corMarca() + ';color:#fff;border:0' : '') + '"') + '>' + logo + '</span>' + esc(nome || 'Seu projeto') + '</div>' +
      '<div class="j-item">' + I.casa + 'Início</div><div class="j-sec">MÓDULOS</div>' +
      mods.map(function (m) { return '<div class="j-item"><span class="m" style="background:' + m[1] + '"></span>' + m[0] + '</div>'; }).join('') +
      '<div class="j-mais">› Mais módulos · 4</div><div class="j-sec">CONTAS</div>' + contas + '<div class="j-sec">AGENTES</div>' + agentes +
      '<div class="j-pe"><span class="av">' + esc((INI.nome || INI.email || 'V').charAt(0).toUpperCase()) + '</span>' + pe + '</div>';

    var at = '';
    if (nome && passo >= 4) at += '<div class="ativ"><span class="q">' + (D.marca.logo ? '<img src="' + esc(D.marca.logo) + '">' : '') + '</span>Você criou <b>' + esc(nome) + '</b></div>';
    if (nome && passo >= 5) at += '<div class="ativ"><span class="bola" style="background:' + corMarca() + '"></span><b>Brand Kit pronto</b>· ' + Math.max(1, D.marca.cores.length) + ' cor' + (D.marca.cores.length > 1 ? 'es' : '') + ', tom ' + esc(tomTxt()) + '</div>';
    if ((passo === 10 || (passo > 10 && !H.pulou))) at += '<div class="ativ"><span class="bola" style="background:linear-gradient(135deg,#f472b6,#ef4470)"></span>O Perseu vai criar <b>' + H.qtd + ' contas</b>· TikTok e Instagram</div>';
    if (H.contas.length && ((passo === 10 && D.sub >= 4) || (passo > 10 && !H.pulou))) {
      var hs = H.contas.slice(0, 3).map(function (c) { return '@' + esc(c.handle); });
      at += '<div class="ativ"><span class="bola" style="background:linear-gradient(135deg,#f472b6,#ef4470)"></span>Contas novas <b>' + hs.slice(0, -1).join(', ') + (hs.length > 1 ? ' e ' : '') + hs[hs.length - 1] + '</b>' + (H.contas.length > 3 ? '· +' + (H.contas.length - 3) : '') + '</div>';
    }
    if (passo >= 7) at += '<div class="trab" id="trab"><div class="cab"><span class="m"></span><b>Lia</b> Fazendo o primeiro carrossel</div><ul style="margin:0;padding:0" id="trab-l"></ul></div>';
    var main = '<h4>Atividade</h4>' + (at || '<p>O que você fizer aqui aparece nesta linha do tempo, na hora.</p>');

    var antigoLado = $('.j-lado', j).innerHTML;
    $('.j-lado', j).innerHTML = lado;
    $('.j-main', j).innerHTML = main;
    if (antigoLado === lado) $$('.j-item', j).forEach(function (e) { e.style.animation = 'none'; });
    trabalho();
  }
  var trabPasso = 0, tTrab;
  function trabalho() {
    var ul = $('#trab-l'); if (!ul) return;
    var itens = ['Começando', 'Escolhendo o tema', 'Montando 5 slides', 'Aplicando as suas cores', 'Revisando o texto'];
    var desenha = function () {
      ul.innerHTML = itens.map(function (t, i) { return '<li class="' + (i < trabPasso ? 'ok' : i === trabPasso ? 'ag' : '') + '"><i></i>' + t + '</li>'; }).join('');
      if (trabPasso >= itens.length) $('.cab', $('#trab')).innerHTML = '<span class="m"></span><b>Lia</b> Primeiro carrossel pronto';
    };
    desenha();
    clearTimeout(tTrab);
    if (trabPasso < itens.length) tTrab = setTimeout(function () { trabPasso++; trabalho(); }, 2600);
  }
  function pedido() {
    var dir = $('#dir'), p = PLANOS.filter(function (x) { return x.id === D.plano.id; })[0], H = D.hosted;
    var anual = D.plano.ciclo === 'anual', hosted = H.pulou ? 0 : H.qtd;
    var vPlano = precoPlano(p), vHosted = 59 * hosted * (anual ? 12 : 1), total = vPlano + vHosted;
    var html = '<div class="pedido" id="pedido"><header><small>RESUMO DO PEDIDO</small><div class="ciclo"><button class="' + (anual ? '' : 'on') + '" data-a="ciclo" data-v="mensal">Mensal</button><button class="' + (anual ? 'on' : '') + '" data-a="ciclo" data-v="anual">Anual</button></div><span class="gratis">2 meses grátis</span></header>' +
      '<div class="linha-ped"><span>Plano ' + p.nome + '<small>' + (p.id === 'basic' ? D.plano.basicContas + ' conta' + (D.plano.basicContas > 1 ? 's' : '') : p.contas + ' contas incluídas') + '</small>' + (p.id === 'basic' ? '<div class="mini-cont" style="justify-content:flex-start"><button data-a="basic" data-v="-1">–</button><span>' + D.plano.basicContas + '</span><button data-a="basic" data-v="1">+</button></div>' : '') + '</span><b>' + brl(vPlano) + (anual ? ' por ano' : ' por mês') + '</b></div>' +
      (hosted ? '<div class="linha-ped"><span>Perseu Hosted<small>' + hosted + ' contas · R$ 59 cada</small></span><span style="text-align:right"><b>' + brl(59 * hosted) + ' por mês</b><div class="mini-cont"><button data-a="hosted" data-v="-1">–</button><span>' + hosted + '</span><button data-a="hosted" data-v="1">+</button></div></span></div>' : '') +
      '<div class="total"><span>Total ' + (anual ? 'no primeiro ano' : 'por mês') + '</span><b>' + brl(total) + '</b></div>' +
      '<button class="bt largo" data-a="assinar">Assinar o ' + p.nome + '</button><button class="pix" data-a="pix"><svg width="16" height="16" viewBox="0 0 24 24"><path d="M12 2.5 21.5 12 12 21.5 2.5 12z" fill="#32bcad"/><path d="M8 12h8M12 8v8" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>Pagar com Pix</button>' +
      '<p class="letras">Cartão pela Stripe, cancele quando quiser. Pagamento no Pix, todo mês. O mensal renova sozinho.</p><button class="nao" data-a="agora-nao-plano">Agora não</button></div>';
    var velho = $('#pedido');
    if (velho) velho.outerHTML = html.replace('class="pedido"', 'class="pedido" style="animation:none"'); else dir.insertAdjacentHTML('beforeend', html);
  }

  /* ---------- Pixel art (estátua pontilhada) ---------- */
  function pixelArt() {
    var cv = $('#arte'); if (!cv) return;
    var img = new Image(); img.src = '/landing/hero-perseu.jpg';
    img.onload = function () {
      var desenhar = function () {
        var W = cv.clientWidth, Hh = cv.clientHeight; if (!W) return;
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = W * dpr; cv.height = Hh * dpr;
        var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, Hh);
        var cel = 5;
        // recorte: a estátua da direita da foto do topo (mármore claro sobre céu azul)
        var sx = 1100, sy = 340, sw = 150, sh = 290;
        var rows = Math.floor(Hh * 0.8 / cel), cols = Math.floor(rows * (sw / sh));
        var off = document.createElement("canvas"); off.width = cols; off.height = rows;
        var o = off.getContext("2d"); o.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
        var px = o.getImageData(0, 0, cols, rows).data;
        var bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
        var x0 = passo === 11 ? (W - cols * cel) / 2 : W * 0.24, y0 = Hh * 0.13;
        ctx.fillStyle = "#2f6fd1";
        for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
          var i = (y * cols + x) * 4, r = px[i], g = px[i + 1], bb = px[i + 2];
          var l = (r * 0.3 + g * 0.59 + bb * 0.11) / 255;
          var azul = bb - (r + g) / 2;                 // céu: muito azul
          var v = Math.max(0, Math.min(1, (l - 0.5) / 0.32)) * (azul > 35 ? 0.15 : 1);
          var t = (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
          var borda = Math.min(1, y / 3, (rows - y) / 14);
          if (v > t && Math.random() < 0.45 + 0.55 * borda) ctx.fillRect(x0 + x * cel, y0 + y * cel, cel - 0.7, cel - 0.7);
        }
        // chão pontilhado, mais denso à esquerda e embaixo
        for (var k = 0; k < 520; k++) {
          var gx = Math.pow(Math.random(), 1.4) * W, gy = Hh * 0.82 + Math.pow(Math.random(), 1.3) * Hh * 0.18;
          if (Math.random() < 0.8 - gx / W * 0.5) ctx.fillRect(Math.round(gx / cel) * cel, Math.round(gy / cel) * cel, cel - 0.7, cel - 0.7);
        }
      };
      desenhar();
      var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(desenhar, 150); });
      pixelArt.redesenhar = desenhar;
    };
  }

  /* ---------- Desenho da página ---------- */
  function desenhar() {
    var ob = $('#ob');
    ob.classList.toggle('largo', passo === 5);
    ob.classList.toggle('planos', passo === 11);
    var topo = $('#topo'), palco = $('#palco');
    if (passo === 11) {
      topo.style.display = 'none'; $('#agora-nao').style.display = 'none';
      palco.className = ''; palco.innerHTML = '<div class="passo ' + direcao + '" style="max-width:none">' + P[11]() + '</div>';
    } else {
      topo.style.display = '';
      var seg = ''; for (var i = 1; i <= 10; i++) seg += '<span class="' + (i < passo ? 'feito' : i === passo ? 'agora' : '') + '"></span>';
      $('#prog').innerHTML = seg + '<small>Passo ' + passo + ' de 10</small>';
      $('#agora-nao').style.display = passo === 10 ? '' : 'none';
      palco.className = 'palco';
      palco.innerHTML = '<div class="passo ' + direcao + '">' + P[passo]() + '</div>';
    }
    $('.esq').scrollTop = 0;
    depois();
    previa();
    if (pixelArt.redesenhar) setTimeout(pixelArt.redesenhar, 620);
  }

  // Comportamentos que dependem do DOM do passo
  function depois() {
    if (passo === 3) arrastar($('#apps'));
    if (passo === 5) {
      setTimeout(function () { var a = $('#ck-lia'); if (a) { a.classList.add('ok'); a.innerHTML = I.check; } }, 700);
      setTimeout(function () { var b = $('#ck-teo'); if (b) { b.classList.add('ok'); b.innerHTML = I.check; } }, 1400);
    }
    if (passo === 6) {
      if ((D._aba6 || 'comentarios') === 'comentarios') setTimeout(function () { var r = $('#resp6'); if (r) r.innerHTML = D._resp6; }, 1300);
      else setTimeout(function () { var d = $('#dm6'); if (d) d.insertAdjacentHTML('beforeend', D._dm6); }, 900);
    }
    if (passo === 7) grafico();
    if (passo === 8) { var e = $('#email8'); e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addEmail(); } }); }
    if (passo === 10 && D.sub === 1) {
      $('#qtd').addEventListener('input', function () { D.hosted.qtd = +this.value; D.hosted.contas = []; redesenharPasso(); });
    }
    if (passo === 10 && D.sub === 3) { var f = $('#frase10'); f && f.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addFrase(); } }); }
    if (passo === 10 && D.sub === 4) {
      var ia = $('#ia10');
      ia.addEventListener('input', function () { $('#env10').classList.toggle('on', !!ia.value.trim()); });
      ia.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') pedirIA(); });
    }
  }
  function redesenharPasso() {
    var p = $('.passo'); if (!p) return;
    var foco = document.activeElement && document.activeElement.id;
    p.innerHTML = P[passo](); p.classList.remove('entra', 'volta');
    depois(); previa();
    if (foco && $('#' + foco)) $('#' + foco).focus();
  }
  function arrastar(el) {
    if (!el) return;
    var ini = null, sl = 0, auto = true;
    el.addEventListener('pointerdown', function (e) { ini = e.clientX; sl = el.scrollLeft; auto = false; el.setPointerCapture(e.pointerId); el.style.scrollBehavior = 'auto'; });
    el.addEventListener('pointermove', function (e) { if (ini != null) el.scrollLeft = sl - (e.clientX - ini); });
    el.addEventListener('pointerup', function () { ini = null; el.style.scrollBehavior = ''; });
    el.addEventListener('mouseenter', function () { auto = false; });
    el.addEventListener('mouseleave', function () { auto = true; });
    (function rola() {
      if (!document.body.contains(el)) return;
      if (auto) { el.scrollLeft += 0.4; if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 1) el.scrollLeft = 0; }
      requestAnimationFrame(rola);
    })();
  }
  function grafico() {
    var box = $('#g7'); if (!box) return;
    var W = 520, Hh = 250, x0 = 10, x1 = 450, y0 = 10, y1 = 220;
    var X = function (d) { return x0 + (d - 1) / 29 * (x1 - x0); }, Y = function (v) { return y1 - v / 450 * (y1 - y0); };
    var grade = '';
    for (var d = 1; d <= 30; d += 2) grade += '<line x1="' + X(d) + '" x2="' + X(d) + '" y1="' + y0 + '" y2="' + y1 + '" stroke="#f1f1f3"/>';
    [0, 150, 300, 450].forEach(function (v) { grade += '<text x="' + (x1 + 24) + '" y="' + (Y(v) + 4) + '" font-size="13" fill="#71717a" font-family="Manrope">' + v + '</text>'; });
    box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + (Hh + 26) + '"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b82f6" stop-opacity=".35"/><stop offset="1" stop-color="#3b82f6" stop-opacity="0"/></linearGradient></defs>' + grade +
      '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + y1 + '" y2="' + y1 + '" stroke="#e4e4e7"/>' +
      '<path d="M' + X(1) + ' ' + Y(15) + ' L' + X(30) + ' ' + Y(450) + ' L' + X(30) + ' ' + y1 + ' L' + X(1) + ' ' + y1 + 'Z" fill="url(#ga)"/>' +
      '<path d="M' + X(1) + ' ' + Y(1) + ' L' + X(30) + ' ' + Y(30) + '" stroke="#d4d4d8" stroke-width="2" fill="none"/>' +
      '<path d="M' + X(1) + ' ' + Y(15) + ' L' + X(30) + ' ' + Y(450) + '" stroke="#2563eb" stroke-width="2" fill="none"/>' +
      '<line id="g-linha" y1="' + y0 + '" y2="' + y1 + '" stroke="#2563eb" stroke-dasharray="3 3"/><circle id="g-p1" r="5" fill="#2563eb" stroke="#fff" stroke-width="2"/><circle id="g-p2" r="4.5" fill="#d4d4d8" stroke="#fff" stroke-width="2"/>' +
      '<text x="' + x0 + '" y="' + (Hh + 18) + '" font-size="13" fill="#71717a" font-family="Manrope">Dia 1</text><text id="g-dia" y="' + (Hh + 18) + '" font-size="13" fill="#2563eb" font-family="Manrope" text-anchor="middle"></text><text x="' + x1 + '" y="' + (Hh + 18) + '" font-size="13" fill="#71717a" font-family="Manrope" text-anchor="end">Dia 30</text>' +
      '<rect id="g-area" x="' + x0 + '" y="0" width="' + (x1 - x0) + '" height="' + Hh + '" fill="transparent" style="cursor:crosshair"/></svg><div class="g-dica" id="g-dica"></div>';
    var svg = $('svg', box), dica = $('#g-dica');
    var mostra = function (d) {
      if (!document.body.contains(svg)) return;
      d = Math.max(1, Math.min(30, Math.round(d)));
      var a = d * 15, m = d;
      $('#g-linha').setAttribute('x1', X(d)); $('#g-linha').setAttribute('x2', X(d));
      $('#g-p1').setAttribute('cx', X(d)); $('#g-p1').setAttribute('cy', Y(a));
      $('#g-p2').setAttribute('cx', X(d)); $('#g-p2').setAttribute('cy', Y(m));
      var dt = $('#g-dia'); dt.setAttribute('x', X(d)); dt.textContent = (d > 3 && d < 27) ? 'Dia ' + d : '';
      dica.innerHTML = '<div><span class="barra" style="background:#2563eb"></span><b>' + a + '</b> Dia ' + d + '</div><div><span class="barra" style="background:#d4d4d8"></span><b>' + m + '</b> Você, à mão</div><div class="dif">● ' + (a - m) + '</div>';
      var r = svg.getBoundingClientRect(), esc2 = r.width / W;
      var left = X(d) * esc2 + 14, top = Y(a) * esc2 - 20;
      if (left + 150 > r.width) left = X(d) * esc2 - 164;
      dica.style.left = left + 'px'; dica.style.top = Math.max(0, Math.min(top, r.height - 110)) + 'px';
    };
    $('#g-area').addEventListener('mousemove', function (e) { var r = svg.getBoundingClientRect(); mostra(1 + ((e.clientX - r.left) / r.width * W - x0) / (x1 - x0) * 29); });
    $('#g-area').addEventListener('touchmove', function (e) { var r = svg.getBoundingClientRect(); mostra(1 + ((e.touches[0].clientX - r.left) / r.width * W - x0) / (x1 - x0) * 29); }, { passive: true });
    mostra(5);
    // animação inicial: o marcador anda de 1 a 5
    var d0 = 1; (function anda() { if (d0 < 5 && document.body.contains(svg)) { mostra(d0 += 0.25); requestAnimationFrame(anda); } })();
  }

  function addEmail() {
    var i = $('#email8'), v = i.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { $('#erro8').textContent = 'Esse e-mail não parece certo.'; $('#erro8').style.color = '#dc2626'; return; }
    if (D.time.indexOf(v) < 0 && D.time.length < 20) D.time.push(v);
    redesenharPasso(); $('#email8').focus(); salvarDepois();
  }
  function addFrase(v) {
    var i = $('#frase10'); v = (v || (i && i.value) || '').trim();
    if (!v || D.hosted.frases.length >= 8 || D.hosted.frases.indexOf(v) >= 0) return;
    D.hosted.frases.push(v); redesenharPasso(); var f = $('#frase10'); f && f.focus(); salvarDepois();
  }
  function pedirIA() {
    var i = $('#ia10'), v = (i.value || '').trim(); if (!v) return;
    var alvo = (v.match(/@linha(\d+)/i) || [])[1];
    var txt = v.replace(/@linha\d+/i, '').trim();
    var lista = alvo ? [D.hosted.contas[+alvo - 1]].filter(Boolean) : D.hosted.contas;
    if (/curt/i.test(txt)) lista.forEach(function (c) { c.handle = c.handle.replace(/[._]/g, '').slice(0, 12); });
    else if (/descontra|divertid|leve/i.test(txt)) lista.forEach(function (c, k) { c.bio = ['✨ ', '🫶 ', '😅 ', '📌 '][k % 4] + c.bio.toLowerCase(); });
    else if (/bio/i.test(txt) && alvo && lista[0]) lista[0].bio = txt.replace(/^.*bio\s*(:|para|pra)?\s*/i, '') || lista[0].bio;
    else if (/nome/i.test(txt) && alvo && lista[0]) lista[0].nome = txt.replace(/^.*nome\s*(:|para|pra)?\s*/i, '') || lista[0].nome;
    else lista.forEach(function (c) { c.bio = c.bio + ' · ' + txt.slice(0, 30); });
    redesenharPasso(); $('#ia-msg').textContent = 'Pronto: ' + (alvo ? 'linha ' + alvo + ' atualizada.' : 'contas atualizadas.'); salvarDepois();
  }

  /* ---------- Eventos ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a'), v = b.getAttribute('data-v');
    if (b.disabled) return;
    switch (a) {
      case 'prox': proximo(); break;
      case 'voltar': anterior(); break;
      case 'objetivo': D.objetivo = v; redesenharPasso(); salvarDepois(); break;
      case 'origem': D.origem = v; redesenharPasso(); salvarDepois(); if (v === 'outro') { var oi = $('[data-campo="origemOutro"]'); oi && oi.focus(); } break;
      case 'tom': var t = D.marca.tom, k = t.indexOf(v); if (k >= 0) t.splice(k, 1); else t.push(v); redesenharPasso(); salvarDepois(); break;
      case 'mais-cor': D.marca.cores.push(['#ff2d2d', '#111111', '#2f5bd3', '#16a34a', '#f59e0b'][D.marca.cores.length % 5]); redesenharPasso(); salvarDepois(); setTimeout(function () { var c = $$('.cor input'); c.length && c[c.length - 1].click(); }, 50); break;
      case 'tira-cor': e.preventDefault(); D.marca.cores.splice(+v, 1); redesenharPasso(); salvarDepois(); break;
      case 'ler-link': lerLink(b); break;
      case 'aba6': D._aba6 = v; redesenharPasso(); break;
      case 'ativar6':
        var ab = D._aba6 || 'comentarios';
        if (ab === 'comentarios' && !D.automacao.comentarios) { D.automacao.comentarios = true; D._aba6 = 'dms'; redesenharPasso(); salvarDepois(); }
        else if (ab === 'dms' && !D.automacao.dms) { D.automacao.dms = true; proximo(); }
        else proximo();
        break;
      case 'add-email': addEmail(); break;
      case 'tira-email': D.time.splice(+v, 1); redesenharPasso(); salvarDepois(); break;
      case 'qtd': D.hosted.qtd = +v; D.hosted.contas = []; redesenharPasso(); salvarDepois(); break;
      case 'como': D._como = !D._como; redesenharPasso(); break;
      case 'filtro':
        var c2 = b.getAttribute('data-c'), arr = D.hosted[c2], i2 = arr.indexOf(v);
        if (i2 >= 0 && arr.length > 1) arr.splice(i2, 1); else if (i2 < 0) arr.push(v);
        D.hosted.contas = []; redesenharPasso(); salvarDepois(); break;
      case 'linha':
        var p = b.getAttribute('data-p'), H = D.hosted, nv = Math.max(0, (H.linhas[p] || 0) + (+v));
        H.qtd = Math.max(1, Math.min(50, H.qtd + (nv - H.linhas[p]))); H.linhas[p] = nv; H.travas[p] = true; H.contas = [];
        redesenharPasso(); salvarDepois(); break;
      case 'trava': var tp = b.getAttribute('data-p'); D.hosted.travas[tp] = !D.hosted.travas[tp]; redesenharPasso(); salvarDepois(); break;
      case 'add-frase': addFrase(); break;
      case 'sug-frase': addFrase(v); break;
      case 'tira-frase': D.hosted.frases.splice(+v, 1); redesenharPasso(); salvarDepois(); break;
      case 'ped':
        var cs = D.hosted.contas;
        if (v === 'desc') cs.forEach(function (c, k) { c.bio = ['✨ ', '🫶 ', '😅 ', '📌 ', '🌀 '][k % 5] + c.bio.charAt(0).toLowerCase() + c.bio.slice(1); });
        if (v === 'idades') { var ids = ['18–28', '28–44', '45+']; cs.forEach(function (c, k) { c.perfil = c.perfil.split(' · ')[0] + ' · ' + ids[k % 3]; }); }
        if (v === 'curto') cs.forEach(function (c) { c.handle = c.handle.replace(/[._]/g, '').slice(0, 12); });
        redesenharPasso(); $('#ia-msg').textContent = 'Pronto: ' + b.textContent + '.'; salvarDepois(); break;
      case 'ia': pedirIA(); break;
      case 'agora-nao': D.hosted.pulou = true; ir(11); break;
      case 'plano': D.plano.id = v; redesenharPlanos(); salvarDepois(); break;
      case 'ciclo': D.plano.ciclo = v; redesenharPlanos(); salvarDepois(); break;
      case 'hosted': D.hosted.qtd = Math.max(1, Math.min(50, D.hosted.qtd + (+v))); D.hosted.contas = []; pedido(); salvarDepois(); break;
      case 'basic': D.plano.basicContas = Math.max(1, Math.min(50, D.plano.basicContas + (+v))); pedido(); salvarDepois(); break;
      case 'assinar': case 'pix':
        D.plano.escolhido = D.plano.id; D.plano.pagamento = a === 'pix' ? 'pix' : 'cartao'; D.plano.status = 'aguardando_pagamento';
        aviso('Plano ' + PLANOS.filter(function (x) { return x.id === D.plano.id; })[0].nome + ' reservado. O pagamento online entra em breve; vamos te avisar por e-mail.');
        setTimeout(concluir, 1600); break;
      case 'agora-nao-plano': D.plano.status = 'depois'; concluir(); break;
    }
  });
  function redesenharPlanos() { var pg = $('.planos-pg'); pg.outerHTML = P[11](); pedido(); }

  document.addEventListener('input', function (e) {
    var el = e.target, campo = el.getAttribute('data-campo');
    if (campo) {
      var parts = campo.split('.'), obj = D;
      for (var i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
      obj[parts[parts.length - 1]] = el.value;
      if (campo === 'marca.nome') {
        var bt = $('#bt-prox'); if (bt) bt.disabled = !el.value.trim();
        var q = $('#logo-q'); if (q && !D.marca.logo) q.textContent = (el.value.trim() || 'P').charAt(0).toUpperCase();
        D.hosted.contas = [];
        previa();
      }
      salvarDepois();
    }
    if (el.hasAttribute('data-cor')) { D.marca.cores[+el.getAttribute('data-cor')] = el.value; el.parentNode.style.background = el.value; previa(); salvarDepois(); }
  });
  document.addEventListener('focusout', function (e) {
    var el = e.target; if (!el.hasAttribute || !el.hasAttribute('data-conta')) return;
    var c = D.hosted.contas[+el.getAttribute('data-conta')], f = el.getAttribute('data-f'), v = el.textContent.trim();
    if (f === 'handle') v = v.replace(/^@/, '').toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 30) || c.handle;
    if (!v) v = c[f];
    c[f] = v; el.textContent = f === 'handle' ? '@' + v : v; previa(); salvarDepois();
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.hasAttribute && e.target.hasAttribute('data-conta') && e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'logo-arq' || !e.target.files[0]) return;
    var arq = e.target.files[0], r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'), s = 160; c.width = c.height = s;
        var k = Math.max(s / im.width, s / im.height), w = im.width * k, h = im.height * k;
        c.getContext('2d').drawImage(im, (s - w) / 2, (s - h) / 2, w, h);
        D.marca.logo = c.toDataURL('image/png'); redesenharPasso(); salvarDepois();
      };
      im.src = r.result;
    };
    r.readAsDataURL(arq);
  });

  function lerLink(b) {
    var link = (D.marca.link || '').trim(), dica = $('#dica-link');
    if (!/^https?:\/\//i.test(link)) { if (link) { link = 'https://' + link; D.marca.link = link; $('[data-campo="marca.link"]').value = link; } else { dica.innerHTML = '<span class="erro">Cole o link do app primeiro.</span>'; return; } }
    b.classList.add('carregando');
    fetch('/api/ler-link?url=' + encodeURIComponent(link)).then(function (r) { return r.json(); }).then(function (j) {
      b.classList.remove('carregando');
      if (j.erro) { dica.innerHTML = '<span class="erro">' + esc(j.erro) + '. Preencha o nome abaixo.</span>'; return; }
      if (j.nome) D.marca.nome = j.nome;
      if (j.descricao && !D.marca.frase) D.marca.frase = j.descricao;
      if (j.cor && D.marca.cores.indexOf(j.cor) < 0) D.marca.cores.unshift(j.cor);
      if (j.icone) D.marca.logo = j.icone;
      redesenharPasso(); salvarDepois();
      $('#dica-link').innerHTML = '<span class="lido">' + I.check.replace('<svg', '<svg width="12" height="12"') + 'Lido! Confira e ajuste o que precisar.</span>';
    }).catch(function () { b.classList.remove('carregando'); dica.innerHTML = '<span class="erro">Não consegui ler esse link. Preencha o nome abaixo.</span>'; });
  }

  /* ---------- Início ---------- */
  document.getElementById('agora-nao').innerHTML = I.x + 'Agora não';
  document.getElementById('agora-nao').setAttribute('data-a', 'agora-nao');
  window.__perseuIr = ir; // atalho para testes
  desenhar();
  pixelArt();
  window.addEventListener('pagehide', function () { salvar(); });
})();

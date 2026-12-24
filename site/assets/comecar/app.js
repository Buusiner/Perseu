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
    apple: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8-.7 0-1.9-.8-3-.8-1.6 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.6zM14.1 5.6c.6-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.8-1.3z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.5 3.3c-.3.3-.5.7-.5 1.3v14.8c0 .6.2 1 .5 1.3l8.3-8.7zM14.1 13.4l2.6 2.7-10.3 5.9c-.5.3-1 .3-1.3.1zM14.1 10.6 5.1 1.9c.3-.2.8-.2 1.3.1l10.3 5.9zM17.9 8.6l3 1.7c.9.5.9 1.3 0 1.8l-3 1.7-2.8-2.9z"/></svg>',
    globo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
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
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
    metricas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></svg>',
    planos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/></svg>',
    postados: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9 17 20 6"/></svg>',
    calendario: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    agente: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 3v4M9 13v1M15 13v1"/></svg>',
    tarefas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h11M10 12h11M10 18h11M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/></svg>',
    subir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg>',
    divide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20v-6L5 7M12 14l7-7M5 12V7h5M19 12V7h-5"/></svg>',
    enviar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>',
    escudo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    estudio: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7.5"/><path d="M12 4.5 15 11M19.3 10.2 13 14.5M16 18.5l-5-4M5.5 15l5.5-3M7.5 6.3 11 12.5"/></svg>',
    conversa: '<svg viewBox="0 0 24 24"><path d="M5 5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4 3v-3H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="#2f6bff"/><path d="M12 8v6M9 11h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
  };
  var REDE = {
    instagram: '<svg viewBox="0 0 24 24"><defs><linearGradient id="gi" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fdc468"/><stop offset=".45" stop-color="#df4996"/><stop offset="1" stop-color="#6c48d8"/></linearGradient></defs><rect x="3" y="3" width="18" height="18" rx="5.5" fill="url(#gi)"/><rect x="6.5" y="6.5" width="11" height="11" rx="3.5" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="16.3" cy="7.7" r="1" fill="#fff"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.7V9a7.3 7.3 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zM16.7 19.2h1.7L7.4 4.7H5.6z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24"><path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5z" fill="#25d366"/><path d="M9 7.5c.3 0 .5 0 .7.5l.8 1.9c.1.3 0 .5-.1.7l-.6.7c.6 1.2 1.7 2.3 2.9 2.9l.7-.6c.2-.2.5-.2.7-.1l1.9.8c.4.2.5.4.5.7 0 .9-.9 2-2 2-3.3 0-7-3.7-7-7 0-1.1 1.1-2 2-2z" fill="#fff"/></svg>',
    facebook: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#1877f2"/><path d="M13.3 21.9V14.4h2.5l.4-2.9h-2.9V9.6c0-.8.3-1.4 1.4-1.4h1.6V5.6a20 20 0 0 0-2.3-.1c-2.3 0-3.8 1.4-3.8 3.9v2.1H7.7v2.9h2.5v7.5z" fill="#fff"/></svg>',
    threads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M16.5 11.2C16 8.6 14.3 7.4 12 7.4c-2.6 0-4.2 1.8-4.2 4.6 0 3 1.8 4.7 4.5 4.7 2.2 0 3.8-1.3 3.8-3.3 0-2.4-2.6-3-5-2.6-1.7.3-2.6 1.2-2.4 2.3.2 1.1 1.3 1.6 2.6 1.5 2.4-.2 3.3-2 3.3-4.6"/><path d="M19 7.5C17.6 4.6 15.2 3 12 3 6.9 3 4 6.6 4 12s2.9 9 8 9c3.8 0 6.4-1.9 7.4-4.8"/></svg>',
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
  if (D.plano.id === 'agency') D.plano.id = 'ultra'; // o Agency saiu dos planos
  var passo = Math.max(1, Math.min(11, (INI.estado && INI.estado.passo) || (salvo && salvo._passo) || 1));
  // Passos que saíram do quiz: 7 (gráfico do mês) e 10 (contas novas do Perseu Hosted).
  // A numeração interna fica, porque o estado salvo usa esses números; a navegação pula os dois.
  var VISIVEIS = [1, 2, 3, 4, 5, 6, 8, 9];
  var ESTRELAS = ['Objetivo', 'Origem', 'Ideia', 'Marca', 'Lia', 'Téo', 'Time', 'Redes'];
  if (passo === 7) passo = 8;
  if (passo === 10) passo = 11;
  D.hosted.pulou = true; // sem o passo 10, ninguém pede contas Hosted na criação da conta
  var direcao = 'entra';
  // Termos de uso: 1ª tela, antes das perguntas. Sem o aceite desta versão, nenhum passo abre (o servidor também confere).
  var aceitou = function () { return !!(D.aceite && D.aceite.versao === INI.termosVersao); };

  var nomeMarca = function () { return (D.marca.nome || '').trim(); };
  var slug = function (s) { return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'app'; };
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
    var prox = passo + 1;
    if (prox === 7) prox = 8;
    if (prox === 10) prox = 11;
    ir(Math.min(11, prox));
  }
  function anterior() {
    if (passo === 10 && D.sub > 1) return ir(10, D.sub - 1);
    if (passo === 11) return ir(9);
    ir(Math.max(1, passo - 1 === 7 ? 6 : passo - 1));
  }
  function concluir() {
    salvar(true).then(function (ok) {
      if (ok || !INI.salvaNoServidor) { location.href = '/painel'; return; }
      // Tenta de novo uma vez antes de avisar; sem isso, o painel mandaria a pessoa de volta para cá.
      setTimeout(function () {
        salvar(true).then(function (ok2) {
          if (ok2) location.href = '/painel';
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
      '<p class="termos-resumo">Você envia um vídeo seu e o Perseu publica esse mesmo vídeo em todas as contas de TikTok e Instagram que você conectar. Você continua dono do que é seu, escolhe o que vai ao ar e pode apagar a conta quando quiser. Seus dados seguem a LGPD.</p>' +
      '<div class="termos-lista">' +
      m('termos', 'Li e aceito os <a href="/termos" target="_blank" rel="noopener">Termos de uso</a>.') +
      m('privacidade', 'Li a <a href="/privacidade" target="_blank" rel="noopener">Política de Privacidade</a> e concordo com o tratamento dos meus dados como ela descreve.') +
      m('maior18', 'Tenho 18 anos ou mais.') +
      '</div>' + acoes({ semVoltar: true, acao: 'aceitar', desabilitado: true });
  };

  P[1] = function () {
    var c = function (id, arte, t, p, ex) {
      return '<button class="escolha' + (D.objetivo === id ? ' sel' : '') + '" data-a="objetivo" data-v="' + id + '"><span class="check">' + I.check + '</span><span class="arte">' + arte + '</span><span class="txt"><b>' + t + '</b><span>' + p + '</span><small>' + ex + '</small></span></button>';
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
      o('amigo', I.amigos, 'Um amigo indicou') + o('outro', '<span style="width:20px;display:grid;place-items:center;color:var(--text-3)">' + I.pontos + '</span>', 'Outro') + '</div>' +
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
    return titulo('Quem rola o feed pula anúncio, mas ouve recomendação.', 'Por isso o Perseu cria posts que soam como uma dica, não como propaganda.') +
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
      return titulo('Cole o link do seu site.', 'O Perseu pega o nome, a logo e as cores para a Lia usar nos posts.') + caixa +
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

  // Passo 5: a Lia divide a semana em tarefas, e a árvore se completa ao vivo (animarSemana)
  var POSTS = [
    ['Seg', 'Vídeo UGC', 'tiktok', function (n) { return 'Eu não sabia que dava para fazer isso com ' + n; }],
    ['Ter', 'Reels', 'instagram', function (n) { return 'Testei ' + n + ' por uma semana'; }],
    ['Qua', 'Vídeo UGC', 'tiktok', function (n) { return n + ' em 15 segundos'; }],
    ['Qui', 'Story', 'instagram', function (n) { return 'Respondendo: ' + n + ' vale a pena?'; }],
    ['Sex', 'Vídeo UGC', 'tiktok', function (n) { return 'O que mudou na minha rotina com ' + n; }],
  ];
  function tarefasDaSemana() {
    var m = D.marca, nCores = m.cores.length;
    var itens = ['nome'].concat(m.logo ? ['logo'] : [], nCores ? [nCores + (nCores > 1 ? ' cores' : ' cor')] : []);
    var marca = itens.length > 1 ? itens.slice(0, -1).join(', ') + ' e ' + itens[itens.length - 1] : itens[0];
    return [
      ['Planejar a semana', '3 posts no TikTok e 2 no Instagram', 'TikTok: seg, qua e sex. Instagram: ter e qui.'],
      ['Escrever os roteiros', '5 roteiros em tom ' + esc((m.tom.length ? m.tom : ['próximo']).join(' e ')), '3 vídeos UGC, 1 Reels e 1 Story.'],
      ['Aplicar a sua marca', 'Com ' + marca + ' do seu app', m.frase ? 'O que os posts explicam: ' + esc(m.frase) : 'Você pode mudar a marca depois, no painel.'],
    ];
  }
  P[5] = function () {
    var nome = nomeMarca() || 'seu app', n = esc(nome), ini = esc(nome.charAt(0).toUpperCase());
    // O logo lido do site; sem ele (ou se não carregar), a inicial na cor da marca
    var inicial = '<span class="lia-logo" style="background:' + esc(corMarca()) + '">' + ini + '</span>';
    var logo = D.marca.logo ? '<img class="lia-logo" src="' + esc(D.marca.logo) + '" alt="" onerror="this.nextElementSibling.hidden=false;this.remove()">' + inicial.replace('<span', '<span hidden') : inicial;
    var sinal = '<span class="lia-sinal">' + SIMB + I.check + '</span>';
    var tarefas = tarefasDaSemana().map(function (t, i) {
      return '<li class="lia-tarefa"><button class="lia-linha" data-a="abre-tarefa" aria-expanded="false" aria-controls="lia-det' + i + '">' + sinal + '<b>' + t[0] + '</b><span class="lia-conta">0 de 5</span>' + I.chev + '</button>' +
        '<p class="lia-detalhe" id="lia-det' + i + '" hidden>' + t[2] + '</p>' +
        '<p class="lia-linha lia-resultado">' + sinal + '<span>' + t[1] + '</span></p></li>';
    }).join('');
    var posts = POSTS.map(function (p) {
      return '<li class="lia-post"><small>' + p[0] + '</small><span>' + p[3](n) + '</span><i title="' + p[1] + '">' + REDE[p[2]] + '</i></li>';
    }).join('');
    return titulo('A Lia já está criando os posts de ' + n + '.', 'Ela planeja e faz os posts da semana. Você só aprova.') +
      '<div class="lia" id="lia"><header>' + logo + '<div><b>Semana 1 · ' + n + '</b><small>Lia · 3 tarefas em paralelo</small></div></header>' +
        '<div class="lia-ramo"><p class="lia-linha"><i class="lia-ponto"></i>5 posts para divulgar ' + n + '</p>' +
        '<p class="lia-linha lia-divide">' + I.divide + 'Dividido em 3 tarefas</p><ul>' + tarefas + '</ul></div>' +
        '<div class="lia-final"><p class="lia-linha">' + sinal + '<b>Semana pronta para você aprovar</b></p><ol>' + posts + '</ol></div>' +
        '<p class="lia-linha lia-agora" role="status">' + SIMB + '<span id="lia-agora">Planejando a semana…</span></p></div>' +
      acoes();
  };
  function animarSemana() {
    var lia = $('#lia'), final = $('.lia-final', lia), fim = 0;
    var parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var em = function (ms, fn) { if (parado) fn(); else setTimeout(function () { if (document.body.contains(lia)) fn(); }, ms); };
    $$('.lia-tarefa', lia).forEach(function (li, i) {
      var inicio = 500 + i * 250, porPost = 300 + i * 110;
      em(inicio, function () { li.classList.add('agora'); });
      POSTS.forEach(function (_, k) { em(inicio + (k + 1) * porPost, function () { $('.lia-conta', li).textContent = (k + 1) + ' de 5'; }); });
      fim = inicio + 5 * porPost + 150;
      em(fim, function () { li.classList.add('ok'); });
    });
    var diz = function (txt) { return function () { $('#lia-agora', lia).textContent = txt; }; };
    em(1500, diz('Escrevendo os roteiros…'));
    em(2500, diz('Aplicando a sua marca…'));
    em(fim + 250, diz('Montando a semana…'));
    em(fim + 250, function () { final.classList.add('agora'); });
    $$('.lia-post', lia).forEach(function (li, i) { em(fim + 450 + i * 160, function () { li.classList.add('ok'); }); });
    em(fim + 1350, function () { lia.classList.add('pronta'); final.classList.add('ok'); diz('Pronto. Você aprova antes de publicar.')(); });
  }

  P[6] = function () {
    var aba = D._aba6 || 'comentarios', n = esc(nomeMarca() || 'Perseu'), ini = esc((nomeMarca() || 'P').charAt(0).toUpperCase()), c = corMarca();
    var tela = aba === 'comentarios'
      ? '<div class="cel-cab"><span>‹</span><span class="t">Comentários</span>' + I.enviar + '</div><div class="cel-corpo"><div class="coment"><span class="av">A</span><div><b>ana.lima</b><small>2 min</small><p>quero o link!</p><span class="resp">Responder</span></div></div>' +
        '<div class="resposta" id="resp6"><span class="digitando"><i></i><i></i><i></i></span></div></div>'
      : '<div class="cel-cab"><span>‹</span><span class="av" style="width:24px;height:24px">C</span><div style="flex:1;line-height:1.2"><b style="font-weight:500;font-size:13px">caio.m</b><br><small style="color:var(--text-3);font-size:10.5px">Ativo agora</small></div></div><div class="cel-corpo" id="dm6"><div class="balao dele">quanto custa?</div></div>';
    D._resp6 = '<div class="coment surge"><span class="av" style="background:' + c + ';color:#fff">' + ini + '</span><div><b>' + n + '</b><small>agora</small><p>Te mandei no direct, Ana!</p><span class="tag-dm">Link enviado na DM</span></div></div>';
    D._dm6 = '<div class="balao meu">Não tenho o valor do ' + n + ' aqui, vou chamar alguém do time pra te responder certinho, tá?</div>';
    return titulo('E o Perseu responde seus comentários e DMs.', 'Com a sua marca, na hora, inclusive de madrugada.') +
      '<div class="celular"><div class="cel-top"><span>9:41</span><span class="ilha"></span><span class="st">▂▄▆ ▭</span></div>' + tela + '</div>' +
      '<div class="abas-cel"><button class="' + (aba === 'comentarios' ? 'on' : '') + '" data-a="aba6" data-v="comentarios">Comentários</button><button class="' + (aba === 'dms' ? 'on' : '') + '" data-a="aba6" data-v="dms">DMs</button></div>' +
      acoes({ acao: 'ativar6', rotulo: aba === 'comentarios' ? (D.automacao.comentarios ? 'Continuar' : 'Ativar automação de comentários') : (D.automacao.dms ? 'Continuar' : 'Ativar DM') });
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
      var tons = ['#8f8f98', '#c99a4b', '#a8a29e', '#8d8580', '#5f83d6', '#9ca3af', '#b98a5e'];
      for (var i = 0; i < Math.min(n, 9); i++) {
        var alto = i % 2 === 0, cor = tons[i % tons.length], h = alto ? 110 : 82;
        figuras += '<svg class="pessoa" width="' + (alto ? 34 : 26) + '" height="' + h + '" viewBox="0 0 34 110" preserveAspectRatio="xMidYMax meet" style="animation-delay:' + (i * 0.05) + 's"><circle cx="17" cy="11" r="8" fill="#8d6e63"/><rect x="5" y="22" width="24" height="40" rx="9" fill="' + cor + '"/><rect x="8" y="58" width="8" height="46" rx="4" fill="#57534e"/><rect x="18" y="58" width="8" height="46" rx="4" fill="#57534e"/><rect x="6" y="104" width="10" height="5" rx="2" fill="#18181b"/><rect x="18" y="104" width="10" height="5" rx="2" fill="#18181b"/></svg>';
      }
      if (n > 9) figuras += '<span style="align-self:center;margin-left:8px;color:var(--text-3);font-size:13px">+' + (n - 9) + '</span>';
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
        return '<tr><td class="rede-ic">' + REDE[c.rede] + '</td><td><span class="handle" contenteditable="true" spellcheck="false" data-conta="' + i + '" data-f="handle">@' + esc(c.handle) + '</span><span class="nm" contenteditable="true" data-conta="' + i + '" data-f="nome">' + esc(c.nome) + '</span></td><td style="color:var(--text-3);white-space:nowrap">' + esc(c.perfil) + '</td><td><span class="bio" contenteditable="true" data-conta="' + i + '" data-f="bio" title="' + esc(c.bio) + '">' + esc(c.bio) + '</span></td><td><span class="estado ' + c.estado + '">' + ROT[c.estado] + '</span></td></tr>';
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
    var lin = H.contas.map(function (c) { return '<tr><td class="rede-ic">' + REDE[c.rede] + '</td><td style="font-weight:500">@' + esc(c.handle) + '</td><td style="color:var(--text-3)">' + esc(c.nome) + '</td></tr>'; }).join('');
    var redesTxt = Object.keys(porRede()).map(function (r) { return r === 'tiktok' ? 'TikTok' : 'Instagram'; }).join(' e ');
    return titulo('Confira o pedido.', H.qtd + ' contas, ' + redesTxt + '.') + subProg() + '<p class="texto-sub">A equipe cria as contas desta lista.</p>' +
      '<div class="pedido-card"><h3>' + H.qtd + ' contas Perseu Hosted</h3><p class="sub">' + resumoRedes().replace(' e ', ' · ').replace(/ no /g, ' no ') + '</p><div class="bonecos">' + bon + '</div>' +
      '<div class="tabela"><table><thead><tr><th></th><th>CONTA</th><th>NOME</th></tr></thead><tbody>' + lin + '</tbody></table></div>' +
      '<p class="nota">Até 50 posts por dia depois do esquentamento.' + (H.contas.some(function (c) { return c.estado === 'uso'; }) ? ' Um @ já está em uso: na criação, escolhemos outro parecido.' : '') + '</p></div>' +
      '<p class="rodape-nota">Se você sair, passamos o acesso das contas para você.</p>' + acoes({ rotulo: 'Confirmar as contas' });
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
    ['RESPOSTAS AUTOMÁTICAS'],
    ['Responder comentários', [0, 1, 1, 1]],
    ['Responder DMs', [0, 1, 1, 1]],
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
      '<h1>Escolha como o Perseu continua</h1><p class="subtitulo">Ele agenda, publica e responde por você.</p>' +
      '<div class="tab-planos"><div class="intro"><h2>Escolha o seu plano</h2><p>Preço por mês; no anual, 2 meses grátis. O Basic é por conta.<br>A publicação e as respostas começam quando a conexão da sua conta for liberada.</p></div>' +
      '<table class="tp"><colgroup><col class="c0"><col><col><col><col></colgroup><thead>' + cab + '</thead><tbody>' + corpo + '</tbody></table></div></div>';
  };

  /* ---------- Prévia da direita ---------- */
  function previa() {
    var dir = $('#dir'); if (!dir) return;
    var nome = nomeMarca(), H = D.hosted;
    var j = $('#janela'), ped = $('#pedido');
    if (passo === 11 && aceitou()) { j.style.display = 'none'; pedido(); return; }
    j.style.display = ''; if (ped) ped.remove();

    var logo = D.marca.logo ? '<img src="' + esc(D.marca.logo) + '" alt="" onerror="this.remove()">' : (nome ? '<span style="font-size:7px;font-weight:700">' + esc(nome.charAt(0).toUpperCase()) + '</span>' : '');
    var paginas = [['chat', 'Novo chat'], ['metricas', 'Métricas'], ['video', 'Vídeos'], ['planos', 'Planos'], ['postados', 'Conteúdos postados']];
    var ferramentas = [['calendario', 'Calendário e publicação'], ['agente', 'Agentes'], ['amigos', 'Contas'], ['tarefas', 'Tarefas']];
    var foco = { criar: ['Calendário e publicação'], dms: ['Agentes'], ambos: ['Calendário e publicação', 'Agentes'] }[D.objetivo] || [];
    var item = function (m) { return '<div class="j-item' + (foco.indexOf(m[1]) >= 0 ? ' on' : '') + '">' + I[m[0]] + m[1] + '</div>'; };
    var contas = '';
    if (H.contas.length && passo === 10 && D.sub >= 4 || (passo > 10 && H.contas.length && !H.pulou)) {
      contas = H.contas.slice(0, 4).map(function (c) { return '<div class="j-item">' + REDE[c.rede].replace('<svg', '<svg width="11" height="11"') + '@' + esc(c.handle) + '</div>'; }).join('') + (H.contas.length > 4 ? '<div class="j-mais">› Mais ' + (H.contas.length - 4) + ' contas novas</div>' : '');
    } else if (passo === 10 || (passo > 10 && !H.pulou)) {
      contas = '<div class="j-item"><span class="m" style="background:linear-gradient(135deg,#f472b6,#ef4470)"></span>' + H.qtd + ' contas novas</div>';
    } else contas = '<div class="j-item vazio"><span class="q"></span>Uma conta</div>';
    var agentes = passo >= 5 ? '<div class="j-item"><span class="m" style="background:#a3c25a"></span>Lia' + (passo >= 6 ? '<span class="dot"></span>' : '') + '</div><div class="j-item"><span class="m" style="background:#8b9cf7"></span>Téo' + (D.automacao.dms ? '<span class="dot"></span>' : '') + '</div>' : '<div class="j-item vazio"><span class="q"></span>Seu primeiro agente</div>';
    var pe = D.time.length ? 'Você + ' + D.time.length : 'Só você';

    var lado = '<div class="j-item proj' + (nome ? '' : ' vazio') + '"><span class="q"' + (D.marca.logo ? '' : ' style="background:' + (nome ? corMarca() + ';color:#fff;border:0' : '') + '"') + '>' + logo + '</span>' + esc(nome || 'Seu projeto') + '</div>' +
      paginas.map(item).join('') + '<div class="j-sec">Ferramentas</div>' + ferramentas.map(item).join('') +
      '<div class="j-sec">Suas contas</div>' + contas + '<div class="j-sec">Seus agentes</div>' + agentes +
      '<div class="j-pe"><span class="av">' + esc((INI.nome || INI.email || 'V').charAt(0).toUpperCase()) + '</span>' + pe + '</div>';

    var at = '';
    if (nome && passo >= 4) at += '<div class="ativ"><span class="q">' + (D.marca.logo ? '<img src="' + esc(D.marca.logo) + '" alt="" onerror="this.remove()">' : '') + '</span>Você criou <b>' + esc(nome) + '</b></div>';
    if (nome && passo >= 5) at += '<div class="ativ"><span class="bola" style="background:' + corMarca() + '"></span><b>Brand Kit pronto</b>· ' + Math.max(1, D.marca.cores.length) + ' cor' + (D.marca.cores.length > 1 ? 'es' : '') + ', tom ' + esc(tomTxt()) + '</div>';
    if ((passo === 10 || (passo > 10 && !H.pulou))) at += '<div class="ativ"><span class="bola" style="background:linear-gradient(135deg,#f472b6,#ef4470)"></span>O Perseu vai criar <b>' + H.qtd + ' contas</b>· TikTok e Instagram</div>';
    if (H.contas.length && ((passo === 10 && D.sub >= 4) || (passo > 10 && !H.pulou))) {
      var hs = H.contas.slice(0, 3).map(function (c) { return '@' + esc(c.handle); });
      at += '<div class="ativ"><span class="bola" style="background:linear-gradient(135deg,#f472b6,#ef4470)"></span>Contas novas <b>' + hs.slice(0, -1).join(', ') + (hs.length > 1 ? ' e ' : '') + hs[hs.length - 1] + '</b>' + (H.contas.length > 3 ? '· +' + (H.contas.length - 3) : '') + '</div>';
    }
    // O Início do painel, montado com as respostas: os mesmos "Primeiros passos" que a conta vai ter
    var focoTxt = { criar: 'Criar e postar conteúdo', dms: 'Responder DMs e comentários', ambos: 'Conteúdo e conversas' }[D.objetivo];
    var focoCor = { criar: 'var(--azul)', dms: 'var(--azul-gelo)', ambos: 'linear-gradient(135deg,var(--azul) 50%,var(--azul-gelo) 50%)' }[D.objetivo];
    var primeiro = (INI.nome || '').trim().split(/\s+/)[0];
    var hora = new Date().getHours(), oi = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
    var auto = D.automacao.comentarios || D.automacao.dms;
    var pps = [
      ['Criar a marca', passo > 4 && !!nome, nome ? esc(nome) + (D.marca.cores.length ? ' · ' + D.marca.cores.length + ' cor' + (D.marca.cores.length > 1 ? 'es' : '') : '') : 'Nome, cores e tom de voz', 4],
      ['Escolher os agentes', passo > 5, passo > 5 ? 'Lia cria, Téo atende' : 'A Lia cria os posts e o Téo atende', 5],
      ['Ligar respostas automáticas', !!auto, auto ? [D.automacao.comentarios ? 'Comentários' : '', D.automacao.dms ? 'DMs' : ''].filter(Boolean).join(' e ') + ' ligados' : 'O Téo responde por você', 6],
      ['Chamar o time', D.time.length > 0, D.time.length ? D.time.length + ' convite' + (D.time.length > 1 ? 's' : '') : 'Quem aprova, edita ou atende', 8],
      ['Conectar uma rede', false, passo >= 9 ? 'Logo depois de criar a conta' : 'TikTok ou Instagram', 9],
      ['Publicar o primeiro post', false, passo >= 7 ? '<span id="pp-lia"></span>' : 'Peça o primeiro post à Lia', 7],
    ];
    var feitos = pps.filter(function (x) { return x[1]; }).length;
    var lista = pps.map(function (x) {
      return '<div class="pp' + (x[1] ? ' ok' : x[3] === passo ? ' agora' : '') + '"><i>' + I.check + '</i><b>' + x[0] + '</b><small>' + x[2] + '</small></div>';
    }).join('');
    var main = '<div class="ini-cab"><small>' + oi + (primeiro ? ', ' + esc(primeiro) : '') + '.</small><b>Vamos preparar o seu primeiro post</b>' +
      (focoTxt ? '<span class="foco"><i style="background:' + focoCor + '"></i>' + focoTxt + '</span>' : '') + '</div>' +
      '<div class="j-pedir">Peça qualquer coisa ao Perseu<i>' + I.subir + '</i></div>' +
      '<div class="passos-c"><header>Primeiros passos<span>' + feitos + ' de ' + pps.length + '</span></header>' + lista + '</div>' +
      '<h4>Atividade</h4>' + (at || '<p>O que você responder ao lado aparece aqui, na hora.</p>');

    // Só o que é novo entra animado; o que já estava na janela fica parado
    var SEL = '.j-item,.ativ,.foco', ja = {}, tinhaProj = !!$('.proj', j);
    $$(SEL, j).forEach(function (e) { ja[e.outerHTML.replace(/ style="animation: none;"/, '')] = 1; });
    $('.j-lado', j).innerHTML = lado;
    $('.j-main', j).innerHTML = main;
    $$(SEL, j).forEach(function (e) { if (ja[e.outerHTML] || (tinhaProj && e.classList.contains('proj'))) e.style.animation = 'none'; });
    trabalho();
  }
  var trabPasso = 0, tTrab;
  // A Lia fazendo o primeiro carrossel, dentro do item "Publicar o primeiro post"
  function trabalho() {
    var el = $('#pp-lia'); if (!el) return;
    var itens = ['Planejando a semana', 'Escrevendo os roteiros', 'Montando os vídeos', 'Aplicando a sua marca', 'Revisando tudo'];
    el.innerHTML = trabPasso < itens.length ? '<i class="giro-lia"></i>Lia · ' + itens[trabPasso] : 'Semana pronta · sai quando você conectar uma rede';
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
    var p = PLANOS.filter(function (x) { return x.id === D.plano.id; })[0], H = D.hosted;
    // Plano já liberado para a conta (ex.: cortesia dada pelo time): nada a pagar, só seguir para o painel.
    var ativo = D.plano.status === 'ativo' && PLANOS.filter(function (x) { return x.id === D.plano.escolhido; })[0];
    var linha = function (pl, direita) {
      var n = pl.id === 'basic' ? D.plano.basicContas : +pl.contas;
      return '<div class="linha-ped"><span>Plano ' + pl.nome + '<small>' + n + (n > 1 ? ' contas incluídas' : ' conta incluída') + '</small></span><b>' + direita + '</b></div>';
    };
    var contador = p.id === 'basic' ? '<div class="mini-cont"><span>Contas</span><button data-a="basic" data-v="-1" aria-label="Tirar uma conta">–</button><span>' + D.plano.basicContas + '</span><button data-a="basic" data-v="1" aria-label="Somar uma conta">+</button></div>' : '';
    // Acesso livre (antes de começar a cobrar): o plano escolhido na tabela é liberado sem pagamento.
    if (INI.acessoLivre) {
      mostraResumo(linha(p, brl(precoPlano(p)) + (D.plano.ciclo === 'anual' ? ' por ano' : ' por mês')) + contador +
        '<button class="bt largo" data-a="liberar">Continuar com o ' + p.nome + '</button><p class="letras">O pagamento online ainda não está no ar. Nada é cobrado agora.</p>');
      return;
    }
    if (ativo) {
      mostraResumo(linha(ativo, D.plano.cortesia ? 'Cortesia' : 'Ativo') + '<button class="bt largo" data-a="ir-painel">Ir para o painel</button><p class="letras">Este plano já está liberado na sua conta.</p>');
      return;
    }
    var anual = D.plano.ciclo === 'anual', hosted = H.pulou ? 0 : H.qtd;
    var vPlano = precoPlano(p), vHosted = 59 * hosted * (anual ? 12 : 1), total = vPlano + vHosted;
    var html = '<header><div class="ciclo"><button class="' + (anual ? '' : 'on') + '" data-a="ciclo" data-v="mensal">Mensal</button><button class="' + (anual ? 'on' : '') + '" data-a="ciclo" data-v="anual">Anual</button></div><span class="gratis">2 meses grátis</span></header>' +
      linha(p, brl(vPlano) + (anual ? ' por ano' : ' por mês')) + contador +
      (hosted ? '<div class="linha-ped"><span>Perseu Hosted<small>' + hosted + ' contas · R$ 59 cada</small></span><span style="text-align:right"><b>' + brl(59 * hosted) + ' por mês</b><div class="mini-cont"><button data-a="hosted" data-v="-1">–</button><span>' + hosted + '</span><button data-a="hosted" data-v="1">+</button></div></span></div>' : '') +
      '<div class="total"><span>Total ' + (anual ? 'no primeiro ano' : 'por mês') + '</span><b>' + brl(total) + '</b></div>' +
      '<button class="bt largo" data-a="assinar">Assinar o ' + p.nome + '</button><button class="pix" data-a="pix"><svg width="16" height="16" viewBox="0 0 24 24"><path d="M12 2.5 21.5 12 12 21.5 2.5 12z" fill="#32bcad"/><path d="M8 12h8M12 8v8" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>Pagar com Pix</button>' +
      '<p class="letras">Cartão pela Stripe, cancele quando quiser. Pagamento no Pix, todo mês. O mensal renova sozinho.</p><button class="nao" data-a="agora-nao-plano">Agora não</button>';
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
      ob.classList.remove('planos'); topo.style.display = ''; $('#agora-nao').style.display = 'none';
      progresso(-1);
      palco.className = 'palco'; palco.innerHTML = '<div class="passo ' + direcao + '">' + P.termos() + '</div>';
      $('.esq').scrollTop = 0; previa(); return;
    }
    ob.classList.toggle('planos', passo === 11);
    if (passo === 11) {
      topo.style.display = 'none'; $('#agora-nao').style.display = 'none';
      progresso(VISIVEIS.length); palco.className = ''; palco.innerHTML = '<div class="passo ' + direcao + '" style="max-width:none">' + P[11]() + '</div>';
    } else {
      topo.style.display = '';
      progresso(VISIVEIS.indexOf(passo));
      $('#agora-nao').style.display = passo === 10 ? '' : 'none';
      palco.className = 'palco';
      palco.innerHTML = '<div class="passo ' + direcao + '">' + P[passo]() + '</div>';
    }
    $('.esq').scrollTop = 0;
    depois();
    previa();
  }

  // Comportamentos que dependem do DOM do passo
  function depois() {
    if (passo === 5) animarSemana();
    if (passo === 6) {
      if ((D._aba6 || 'comentarios') === 'comentarios') setTimeout(function () { var r = $('#resp6'); if (r) r.innerHTML = D._resp6; }, 1300);
      else setTimeout(function () { var d = $('#dm6'); if (d) d.insertAdjacentHTML('beforeend', D._dm6); }, 900);
    }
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
  function addEmail() {
    var i = $('#email8'), v = i.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { $('#erro8').textContent = 'Esse e-mail não parece certo.'; $('#erro8').style.color = 'var(--erro)'; return; }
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
      case 'aceitar':
        if ($$('[data-termo]').some(function (c) { return !c.checked; })) break;
        D.aceite = { versao: INI.termosVersao, em: new Date().toISOString(), termos: true, privacidade: true, maior18: true };
        direcao = 'entra'; desenhar(); salvar(); break;
      case 'voltar': anterior(); break;
      case 'objetivo': D.objetivo = v; redesenharPasso(); salvarDepois(); break;
      case 'origem': D.origem = v; redesenharPasso(); salvarDepois(); if (v === 'outro') { var oi = $('[data-campo="origemOutro"]'); oi && oi.focus(); } break;
      case 'tom': var t = D.marca.tom, k = t.indexOf(v); if (k >= 0) t.splice(k, 1); else t.push(v); redesenharPasso(); salvarDepois(); break;
      case 'mais-cor': D.marca.cores.push(['#ff2d2d', '#111111', '#2f5bd3', '#16a34a', '#f59e0b'][D.marca.cores.length % 5]); redesenharPasso(); salvarDepois(); setTimeout(function () { var c = $$('.cor input'); c.length && c[c.length - 1].click(); }, 50); break;
      case 'tira-cor': e.preventDefault(); D.marca.cores.splice(+v, 1); redesenharPasso(); salvarDepois(); break;
      case 'ler-link': lerLink(b); break;
      case 'modo4': D._manual = v === 'manual'; redesenharPasso(); salvarDepois(); setTimeout(function () { var f = $(D._manual ? '#m-nome' : '#m-link'); f && f.focus(); }, 50); break;
      case 'trocar-link': D._linkOk = false; D.marca.link = ''; redesenharPasso(); salvarDepois(); setTimeout(function () { var l = $('#m-link'); l && l.focus(); }, 50); break;
      case 'abre-tarefa': var det = b.nextElementSibling; det.hidden = !det.hidden; b.setAttribute('aria-expanded', String(!det.hidden)); break;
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
      case 'ir-painel': concluir(); break;
      case 'liberar':
        D.plano.escolhido = D.plano.id; D.plano.status = 'ativo'; D.plano.gratis = true; D.plano.liberado_em = new Date().toISOString();
        concluir(); break;
    }
  });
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
  document.getElementById('agora-nao').innerHTML = I.x + 'Agora não';
  document.getElementById('agora-nao').setAttribute('data-a', 'agora-nao');
  window.__perseuIr = ir; // atalho para testes
  desenhar();
  window.addEventListener('pagehide', function () { salvar(false, true); });
})();

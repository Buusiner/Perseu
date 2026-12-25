/* Perseu — área de admin. Os dados chegam em window.__ADMIN__ (gerado no servidor, só para admins). */
(function () {
  'use strict';
  var D = Object.assign({ usuarios: [], onboarding: [], visitas: [], contas: [], publicacoes: [], agentes: [], assinaturas: null, uso: null, reembolsos: null, avisos: [] }, window.__ADMIN__);
  var ASSINATURAS = D.assinaturas || [], USO = D.uso || [], REEMBOLSOS = D.reembolsos || [];
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var data = function (s) { return s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''; };
  var dia = function (s) { return s ? new Date(s).toLocaleDateString('pt-BR') : ''; };
  var host = function (u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u || ''; } };
  var PLANOS = { basic: 'Basic', pro: 'Pro', plus: 'Plus', ultra: 'Business', agency: 'Agency' };
  var ORIGENS = { instagram: 'Instagram', x: 'X (Twitter)', whatsapp: 'WhatsApp', amigo: 'Amigo indicou', outro: 'Outro' };
  var OBJ = { criar: 'Criar e postar', dms: 'DMs e comentários', ambos: 'Os dois' };

  var ob = {}; D.onboarding.forEach(function (o) { ob[o.user_id] = o; });
  var porId = {}; D.usuarios.forEach(function (u) { porId[u.id] = u; });
  var email = function (id) { return (porId[id] || {}).email || id; };
  var de = function (lista, id) { return lista.filter(function (x) { return x.user_id === id; }); };
  var iso = function (t) { var d = new Date(t || NaN); return isNaN(d) ? '' : d.toISOString(); };
  var comId = function (id, l) { l.id = id; return l; };

  var periodo = 30, busca = '', vista = '', aba = '', ordem = null, pagina = 1, filtros = {}, marcados = {};
  var POR_PAGINA = 10, ATIVO_DIAS = 30, PARADO_DIAS = 2, ATRASO_MIN = 30;
  var ESTADOS = { ativo: 'Ativo', ativa: 'Ativo', cortesia: 'Grátis', cancelada: 'Cancelado', vencida: 'Vencido', estornada: 'Estornado', aguardando: 'Aguardando pagamento', aguardando_pagamento: 'Aguardando pagamento', depois: '' };
  function noPeriodo(s) { if (!periodo) return true; var lim = new Date(); lim.setHours(0, 0, 0, 0); lim.setDate(lim.getDate() - periodo + 1); return new Date(s) >= lim; }

  // Agrupa visitas por uma chave: [chave, visitas, visitantes únicos]
  function agrupa(lista, f) {
    var m = {};
    lista.forEach(function (v) { var k = f(v) || '(direto)'; if (!m[k]) m[k] = { v: 0, u: {} }; m[k].v++; if (v.visitante) m[k].u[v.visitante] = 1; });
    return Object.keys(m).map(function (k) { return [k, m[k].v, Object.keys(m[k].u).length]; }).sort(function (a, b) { return b[1] - a[1]; });
  }

  // As páginas, na ordem do menu. abas: uma tabela para cada, no lugar da tabela única.
  var VISTAS = {
    geral: { tit: 'Visão geral', sub: 'O resumo do Perseu no período.', ic: 'grade', periodo: true },
    atencao: { tit: 'Atenção', sub: 'O que travou ou deu errado e pode precisar de você.', ic: 'alerta' },
    usuarios: { tit: 'Usuários', sub: 'Quem tem conta no Perseu. Clique em alguém para ver tudo, dar um plano ou bloquear.', ic: 'pessoas' },
    receita: { tit: 'Planos e receita', sub: 'Quem assina, quanto entra por mês e o que as pessoas pediram.', ic: 'cartao', abas: { assinaturas: 'Assinaturas', pedidos: 'Pedidos' } },
    reembolsos: { tit: 'Reembolsos', sub: 'Quem pediu o dinheiro de volta. Ao reembolsar, o plano termina. Ao negar, ele vale até o fim do período pago.', ic: 'devolver', abas: { pedidos_reembolso: 'Pedidos', andamento: 'Em andamento', reembolsados: 'Reembolsados', negados: 'Negados' } },
    videos: { tit: 'Vídeos', sub: 'Os vídeos enviados, se saíram no TikTok e o motivo quando não saíram.', ic: 'video' },
    uso: { tit: 'Uso da IA', sub: 'Quantas mensagens cada pessoa manda no chat.', ic: 'chat', periodo: true },
    visitas: { tit: 'Visitas', sub: 'Quem entra no site, por onde chega e o que vê.', ic: 'olho', periodo: true, abas: { pessoas: 'Pessoas', paginas: 'Páginas', origens: 'Origens', locais: 'País' } },
  };
  var IC = {
    alerta: '<path d="M12 4 3 19.5h18z"/><path d="M12 10v4M12 17h.01"/>',
    grafico: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    conexao: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>',
    video: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="m10.5 9 4.5 3-4.5 3z"/>',
    enviar: '<path d="M20.5 3.5 10 14M20.5 3.5 14 20.5l-4-6.5-6.5-4z"/>',
    chat: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
    grade: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    pessoas: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 6M18 19a5.5 5.5 0 0 0-2.5-4.6"/>',
    cartao: '<rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="M3.5 10h17"/>',
    olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    escudo: '<path d="M12 3.5 19 6v5.5c0 4.2-2.8 7.3-7 9-4.2-1.7-7-4.8-7-9V6z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
    pessoa: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/>',
    baixar: '<path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19h14"/>',
    voltar: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l-4 4 4 4M6 12h9"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    devolver: '<path d="M4 9h10.5a5 5 0 0 1 0 10H8M4 9l4-4M4 9l4 4"/>',
    carta: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 7.5 7.5 6 7.5-6"/>',
    fechar: '<path d="m6 6 12 12M18 6 6 18"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  };
  var ic = function (n) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; };

  // Uma linha por pessoa: e-mail (ou visitante anônimo), quantas visitas, última e primeira entrada.
  function pessoas(lista) {
    var g = {};
    lista.forEach(function (v) {
      var k = v.email ? v.email.toLowerCase() : 'Anônimo · ' + (v.visitante || '?').slice(0, 8);
      var p = g[k] || (g[k] = [k, 0, v.criado_em, v.criado_em]);
      p[1]++;
      if (v.criado_em > p[2]) p[2] = v.criado_em;
      if (v.criado_em < p[3]) p[3] = v.criado_em;
    });
    return Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return a[2] < b[2] ? 1 : -1; });
  }

  function porPagina(lista) { return agrupa(lista, function (v) { return v.caminho; }); }
  function videoSituacao(v) {
    if (v.publicado) return 'Publicado';
    if (v.erro) return 'Com erro';
    if (v.publicando != null) return 'Publicando';
    if (!v.agendado) return 'Rascunho';
    return Date.now() - v.agendado > ATRASO_MIN * 6e4 ? 'Atrasado' : 'Agendado';
  }
  var VIDEOS = [];
  D.onboarding.forEach(function (o) { ((o.dados || {}).videos || []).forEach(function (v) { VIDEOS.push({ user_id: o.user_id, v: v, sit: videoSituacao(v) }); }); });
  function vencida(c) { return !!c.refresh_expira_em && new Date(c.refresh_expira_em).getTime() < Date.now(); }
  var ENVIO = { enviando: 'Enviando', processando: 'Processando', publicado: 'Publicado', falhou: 'Falhou' };

  // O que pede ação: [e-mail, o que houve, detalhes, desde]
  var ATENCAO = (function () {
    var lin = [], parado = function (s) { return Date.now() - new Date(s).getTime() > PARADO_DIAS * 864e5; };
    var poe = function (id, oque, detalhe, desde) { lin.push(comId(id, [email(id), oque, detalhe, iso(desde)])); };
    VIDEOS.forEach(function (x) {
      if (x.sit === 'Com erro') poe(x.user_id, 'Vídeo com erro', (x.v.nome || 'Sem nome') + ': ' + x.v.erro, x.v.erroEm);
      if (x.sit === 'Atrasado') poe(x.user_id, 'Vídeo não saiu no horário', x.v.nome || 'Sem nome', x.v.agendado);
    });
    // Quando nenhuma conta recebe, o erro já está no vídeo; aqui entram as falhas em só parte das contas
    D.publicacoes.forEach(function (p) {
      if (p.estado === 'falhou' && !VIDEOS.some(function (x) { return x.user_id === p.user_id && x.v.id === p.video_id && x.sit === 'Com erro'; })) poe(p.user_id, 'Publicação falhou', (p.usuario ? '@' + p.usuario + ': ' : '') + p.erro, p.criado_em);
    });
    REEMBOLSOS.forEach(function (r) { if (r.estado === 'pedido') lin.push(comId(r.user_id, [r.email, 'Pediu reembolso', reais(Number(r.valor)) + (r.erro ? ': ' + r.erro : ''), iso(r.pedido_em)])); });
    D.contas.filter(vencida).forEach(function (c) { poe(c.user_id, 'Conexão do TikTok expirou', c.nome, c.refresh_expira_em); });
    D.onboarding.forEach(function (o) {
      var h = (o.dados || {}).hosted || {}, p = (o.dados || {}).plano || {};
      if (D.cobranca && p.status === 'vencida') poe(o.user_id, 'Pagamento vencido', PLANOS[p.escolhido], p.pagoAte);
      if (!h.pulou && h.contas && h.contas.length) poe(o.user_id, 'Pediu contas Hosted', h.contas.length + (h.contas.length > 1 ? ' contas' : ' conta'), o.atualizado_em);
    });
    D.usuarios.forEach(function (u) {
      if (u.bloqueado) return;
      var o = ob[u.id], desde = o ? o.atualizado_em : u.criado;
      if (!(o && o.concluido_em) && parado(desde)) poe(u.id, 'Não terminou o cadastro', o ? 'Parou no passo ' + o.passo : 'Não começou', desde);
    });
    return lin.sort(function (a, b) { return a[3] < b[3] ? 1 : -1; });
  })();

  function caminho() {
    var tem = function (f) { return D.usuarios.filter(f).length; }, total = D.usuarios.length;
    var video = function (f) { return tem(function (u) { return de(VIDEOS, u.id).some(f); }); };
    return [
      ['Criou a conta', total],
      ['Terminou o cadastro', tem(function (u) { return (ob[u.id] || {}).concluido_em; })],
      ['Criou um agente', tem(function (u) { return de(D.agentes, u.id).length; })],
      ['Conectou o TikTok', tem(function (u) { return de(D.contas, u.id).length; })],
      ['Enviou um vídeo', video(function () { return true; })],
      ['Agendou um vídeo', video(function (x) { return x.v.agendado; })],
      ['Publicou um vídeo', video(function (x) { return x.sit === 'Publicado'; })],
    ].map(function (l) { return [l[0], l[1], total ? Math.round(l[1] / total * 100) : 0]; });
  }

  // As contas do TikTok por onde o vídeo saiu, ou tentou sair, no horário mais recente
  function envios(x) {
    var ps = D.publicacoes.filter(function (p) { return p.user_id === x.user_id && p.video_id === x.v.id; }), ultimo = Math.max.apply(null, ps.map(function (p) { return p.agendado; }));
    return ps.filter(function (p) { return p.agendado === ultimo; });
  }
  function nomeConta(p) { return p.usuario ? '@' + p.usuario : p.nome; }
  function falhas(ps) { return ps.filter(function (p) { return p.estado === 'falhou'; }).map(function (p) { return nomeConta(p) + ': ' + p.erro; }).join(' · '); }
  function linhasVideos() {
    var lin = VIDEOS.map(function (x) {
      var ps = envios(x);
      return comId(x.user_id, [email(x.user_id), x.v.nome || 'Sem nome', x.sit, ps.map(nomeConta).join(', '), x.sit === 'Com erro' ? x.v.erro : falhas(ps), iso(x.v.agendado), iso(x.v.criado)]);
    });
    // O envio continua aqui mesmo quando a pessoa apaga o vídeo
    D.publicacoes.forEach(function (p) {
      if (!VIDEOS.some(function (x) { return x.user_id === p.user_id && x.v.id === p.video_id; })) lin.push(comId(p.user_id, [email(p.user_id), 'Vídeo apagado', ENVIO[p.estado] || p.estado, nomeConta(p), p.erro, iso(p.agendado), iso(p.criado_em)]));
    });
    return lin.sort(function (a, b) { return a[6] < b[6] ? 1 : -1; });
  }

  // As datas da assinatura são dias de Brasília (AAAA-MM-DD)
  var HOJE = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  function diaBr(d) { return d ? d.split('-').reverse().join('/') : ''; }
  function estadoDe(a) { return a.estado === 'ativa' && !(a.pago_ate >= HOJE) ? 'vencida' : a.estado; }
  function porMes(a) { return Number(a.valor) / (a.ciclo === 'anual' ? 12 : 1); }
  function reais(v) { return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  var EM_DIA = ASSINATURAS.filter(function (a) { return estadoDe(a) === 'ativa'; });
  var MENSAL = EM_DIA.reduce(function (s, a) { return s + porMes(a); }, 0);
  function gratis(id) { return ASSINATURAS.filter(function (a) { return a.user_id === id && a.estado === 'cortesia'; })[0]; }

  function planoDe(id) {
    var p = ((ob[id] || {}).dados || {}).plano || {}, g = gratis(id);
    if (p.escolhido && p.status !== 'cortesia' && !(g && !D.cobranca)) return PLANOS[p.escolhido] + (p.status === 'aguardando_pagamento' ? ' (a pagar)' : p.status === 'vencida' ? ' (vencido)' : '');
    return g ? PLANOS[g.plano] + ' (grátis)' : '';
  }
  function situacaoDe(u) { return u.bloqueado ? 'Bloqueado' : ativo(u) ? 'Ativo' : 'Inativo'; }
  function cadastroDe(id) { var o = ob[id]; return !o ? 'Não começou' : o.concluido_em ? 'Concluído' : 'Passo ' + o.passo; }

  // Cada tabela: colunas [nome, tipo, só no CSV] e linhas (arrays de valores crus). recebe(vis): as visitas do período.
  var TABELAS = {
    atencao: function () { return { col: [['E-mail'], ['O que houve'], ['Detalhes'], ['Desde', 'd']], lin: ATENCAO }; },
    geral: function (vis) {
      return { col: [['Indicador'], ['Valor']], lin: CARDS.geral(vis).map(function (c) { return [c[2], c[3]]; }).concat(caminho().map(function (l) { return [l[0], l[1]]; })) };
    },
    usuarios: function () {
      return {
        col: [['Usuário', 'u'], ['E-mail', '', true], ['Função', 'f'], ['Situação'], ['Plano'], ['Cadastro'], ['TikTok', 'n'], ['Entrou em', 'dia'],
          ['Objetivo', '', true], ['Conheceu por', '', true], ['Marca', '', true], ['Link do app', '', true], ['Tom', '', true], ['Frase', '', true], ['Agentes', '', true]],
        lin: D.usuarios.map(function (u) {
          var d = (ob[u.id] || {}).dados || {}, m = d.marca || {};
          return comId(u.id, [u.nome || (u.email || '').split('@')[0], u.email, u.admin ? 'Administrador' : 'Usuário', situacaoDe(u), planoDe(u.id), cadastroDe(u.id), de(D.contas, u.id).length, u.criado,
            OBJ[d.objetivo] || '', (ORIGENS[d.origem] || '') + (d.origemOutro ? ': ' + d.origemOutro : ''), m.nome || '', m.link || '', [].concat(m.tom || []).join(', '), m.frase || '', nomes(D.agentes, u.id)]);
        }),
      };
    },
    assinaturas: function () {
      return {
        col: [['E-mail'], ['Plano'], ['Situação'], ['Valor', 'rs'], ['Pagamento'], ['Renovou em', 'br'], ['Vale até', 'br']],
        lin: ASSINATURAS.filter(function (a) { return a.estado !== 'substituida'; }).map(function (a) {
          var g = a.estado === 'cortesia';
          return comId(a.user_id, [email(a.user_id), PLANOS[a.plano] + (g ? '' : a.ciclo === 'anual' ? ' anual' : ' mensal'), ESTADOS[estadoDe(a)] || a.estado, g ? '' : Number(a.valor), a.forma === 'pix' ? 'Pix' : a.forma ? 'Cartão' : '', a.pago_de, a.pago_ate]);
        }),
      };
    },
    pedidos: function () {
      var lin = [];
      D.onboarding.forEach(function (o) {
        var d = o.dados || {}, p = d.plano || {}, h = d.hosted || {}, poe = function (l) { lin.push(comId(o.user_id, [email(o.user_id)].concat(l, o.atualizado_em))); };
        // Com a cobrança ligada, quem assina já está na aba Assinaturas
        if (!D.cobranca && p.escolhido) poe(['Plano ' + PLANOS[p.escolhido], ESTADOS[p.status] || '', p.ciclo === 'anual' ? 'Anual' : 'Mensal']);
        if (!h.pulou && h.contas && h.contas.length) poe(['Contas Hosted', 'Aguardando criação', h.contas.map(function (c) { return (c.rede === 'tiktok' ? 'TikTok' : 'IG') + ' @' + c.handle; }).join(', ')]);
        (d.time || []).forEach(function (e) { poe(['Convite de time', 'Convite pendente', e]); });
      });
      return { col: [['E-mail'], ['Pedido'], ['Situação'], ['Detalhes'], ['Atualizado', 'd']], lin: lin };
    },
    pedidos_reembolso: function () { return reembolsos('pedido', [['Última tentativa', 'longo'], ['Reembolso', 'acao']], function (r) { return [r.erro, r.id]; }); },
    andamento: function () { return reembolsos('andamento', [['Aprovado por'], ['Reembolso', 'acao']], function (r) { return [r.aprovado_por, r.id]; }); },
    reembolsados: function () { return reembolsos('reembolsado', [['Reembolsado em', 'd'], ['Aprovado por']], function (r) { return [r.reembolsado_em, r.aprovado_por]; }); },
    negados: function () { return reembolsos('negado', [['Negado em', 'd'], ['Negado por']], function (r) { return [r.negado_em, r.negado_por]; }); },
    videos: function () { return { col: [['E-mail'], ['Vídeo'], ['Situação'], ['Conta'], ['Motivo'], ['Agendado para', 'd'], ['Enviado em', 'd', true]], lin: linhasVideos() }; },
    uso: function () {
      var g = {};
      usoDoPeriodo().forEach(function (x) {
        var l = g[x.user_id] || (g[x.user_id] = comId(x.user_id, [email(x.user_id), 0, 0, 0, x.criado_em]));
        l[1]++; l[2] += x.entrada; l[3] += x.saida;
      });
      return { col: [['E-mail'], ['Mensagens', 'barra'], ['Tokens lidos', 'n'], ['Tokens escritos', 'n'], ['Última', 'd']], lin: Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b[1] - a[1]; }) };
    },
    pessoas: function (vis) { return { col: [['Pessoa'], ['Visitas', 'barra'], ['Última entrada', 'd'], ['Primeira entrada', 'd']], lin: pessoas(vis) }; },
    paginas: function (vis) { return visitasPor('Página', porPagina(vis)); },
    origens: function (vis) { return visitasPor('Origem', agrupa(vis, function (v) { return v.utm && v.utm.source ? 'utm: ' + v.utm.source : host(v.origem); })); },
    locais: function (vis) { return visitasPor('País', agrupa(vis, function (v) { return v.pais === 'Brasil' || v.pais === 'BR' ? 'Brasil' : v.pais ? 'Outro país' : '(sem informação)'; })); },
  };
  function reembolsos(estado, colunas, resto) {
    return { col: [['E-mail'], ['Valor', 'rs'], ['Pedido em', 'd']].concat(colunas), lin: REEMBOLSOS.filter(function (r) { return r.estado === estado; }).map(function (r) { return comId(r.user_id, [r.email, Number(r.valor), r.pedido_em].concat(resto(r))); }) };
  }
  function visitasPor(nome, lin) { return { col: [[nome], ['Visitas', 'barra'], ['Visitantes', 'n']], lin: lin }; }
  function nomes(lista, id) { return de(lista, id).map(function (x) { return x.nome; }).join(', '); }
  function visitasDoPeriodo() { return D.visitas.filter(function (v) { return noPeriodo(v.criado_em); }); }
  function usoDoPeriodo() { return USO.filter(function (x) { return noPeriodo(x.criado_em); }); }

  function ativo(u) { return !!u.ultimo && Date.now() - new Date(u.ultimo).getTime() < ATIVO_DIAS * 864e5; }
  function iniciais(s) { return String(s || '?').trim().split(/[\s._-]+/).slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toUpperCase(); }
  function avatar(s) { var n = 0; String(s).split('').forEach(function (c) { n = (n * 31 + c.charCodeAt(0)) % 6; }); return '<span class="av c' + n + '" aria-hidden="true">' + esc(iniciais(s)) + '</span>'; }

  function barra(v, max) { return '<span class="trilho" aria-hidden="true"><i style="width:' + (max ? v / max * 100 : 0) + '%"></i></span>'; }
  // O valor cru vira texto só aqui: assim a tabela ordena por número e por data
  function texto(v, tipo) {
    if (v == null || v === '' || tipo === 'acao') return '';
    return tipo === 'd' ? data(v) : tipo === 'dia' ? dia(v) : tipo === 'br' ? diaBr(v) : tipo === 'rs' ? reais(v) : String(v);
  }
  function celula(v, tipo, l, max) {
    var txt = texto(v, tipo);
    if (tipo === 'acao') {
      var bt = function (classe, acao, nome) { return '<button type="button" class="bt' + classe + '" data-reembolso="' + v + '" data-faz="' + acao + '">' + nome + '</button>'; };
      return '<span class="dupla">' + (aba === 'andamento' ? bt('', 'conferir', 'Conferir') : bt(' sim', 'devolver', 'Reembolsar') + bt(' nao', 'negar', 'Negar')) + '</span>';
    }
    if (txt === '') return '<span class="vazio">—</span>';
    if (tipo === 'barra') return '<span class="medida">' + barra(v, max) + '<b>' + num(v) + '</b></span>';
    if (tipo === 'u') return '<span class="quem">' + avatar(l[1]) + '<span><button type="button" data-ficha="' + esc(l.id) + '">' + esc(txt) + '</button><small>' + esc(l[1]) + '</small></span></span>';
    if (tipo === 'n') return num(v);
    if (tipo === 'f') return '<span class="tag ' + (v === 'Administrador' ? 'gelo' : 'cinza') + '">' + (v === 'Administrador' ? ic('escudo') : '') + esc(txt) + '</span>';
    if (/^(Ativo|Concluído|Publicado)$/.test(txt)) return '<span class="tag verde ponto">' + txt + '</span>';
    if (/^(Bloqueado|Vencido|Cancelado|Estornado|Com erro|Falhou|Atrasado)$/.test(txt)) return '<span class="tag vermelha ponto">' + txt + '</span>';
    if (/^(Agendado|Publicando|Enviando|Processando)$/.test(txt)) return '<span class="tag azul">' + txt + '</span>';
    if (/^(Inativo|Não começou|Rascunho)$/.test(txt)) return '<span class="tag cinza">' + txt + '</span>';
    if (/^Grátis$/.test(txt)) return '<span class="tag gelo">' + txt + '</span>';
    if (/^(Aguardando|Passo|Convite pendente)/.test(txt)) return '<span class="tag amarela">' + esc(txt) + '</span>';
    return esc(txt);
  }

  var atual = null;
  function linhas() {
    var t = TABELAS[aba || vista](visitasDoPeriodo()), q = busca.toLowerCase();
    var lin = t.lin.filter(function (l) {
      if (q && l.join(' ').toLowerCase().indexOf(q) < 0) return false;
      if (vista !== 'usuarios') return true;
      return (!filtros.funcao || l[2] === filtros.funcao) && (!filtros.situacao || l[3] === filtros.situacao) && (!filtros.plano || (filtros.plano === '-' ? !l[4] : l[4].indexOf(filtros.plano) === 0));
    });
    if (ordem) {
      var i = ordem.c, s = ordem.dir;
      lin = lin.slice().sort(function (a, b) { var x = a[i], y = b[i]; if (x === y) return 0; if (x == null || x === '') return 1; if (y == null || y === '') return -1; return (typeof x === 'string' ? x.localeCompare(y, 'pt-BR') : x - y) * s; });
    }
    return { col: t.col, lin: lin };
  }
  function desenha() {
    atual = linhas();
    var us = vista === 'usuarios', comFicha = atual.lin.some(function (l) { return l.id; }), total = atual.lin.length, pags = Math.max(1, Math.ceil(total / POR_PAGINA));
    pagina = Math.min(pagina, pags);
    var de = (pagina - 1) * POR_PAGINA, vis = atual.lin.slice(de, de + POR_PAGINA);
    var cab = '<tr>' + (us ? '<th class="marca-l"><input type="checkbox" id="todos" aria-label="Marcar os desta página"' + (vis.length && vis.every(function (l) { return marcados[l.id]; }) ? ' checked' : '') + '></th>' : '') +
      atual.col.map(function (c, i) {
        if (c[2]) return '';
        if (c[1] === 'acao') return '<th>' + c[0] + '</th>';
        var o = ordem && ordem.c === i ? ordem.dir : 0;
        return '<th' + (c[1] === 'n' ? ' class="n"' : '') + ' aria-sort="' + (o ? (o > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" data-c="' + i + '">' + esc(c[0]) + '<i aria-hidden="true">' + (o ? (o > 0 ? '↑' : '↓') : '↕') + '</i></button></th>';
      }).join('') + (comFicha ? '<th class="n">Ações</th>' : '') + '</tr>';
    var max = atual.col.map(function (c, i) { return c[1] === 'barra' ? Math.max.apply(null, atual.lin.map(function (l) { return l[i]; })) : 0; });
    var corpo = vis.map(function (l) {
      return '<tr' + (us ? ' data-linha="' + esc(l.id) + '"' : '') + '>' + (us ? '<td class="marca-l"><input type="checkbox" data-id="' + esc(l.id) + '" aria-label="Marcar ' + esc(l[1]) + '"' + (marcados[l.id] ? ' checked' : '') + '></td>' : '') +
        l.map(function (v, c) { var tipo = atual.col[c][1]; return atual.col[c][2] ? '' : '<td' + (tipo === 'n' || tipo === 'longo' ? ' class="' + tipo + '"' : '') + '>' + celula(v, tipo, l, max[c]) + '</td>'; }).join('') +
        (comFicha ? '<td class="n"><button class="mais" type="button" data-ficha="' + esc(l.id) + '" aria-label="Ver detalhes de ' + esc(email(l.id)) + '">•••</button></td>' : '') + '</tr>';
    }).join('');
    $('#tabela').innerHTML = '<table><thead>' + cab + '</thead><tbody>' + corpo + '</tbody></table>' + (total ? '' : '<p class="nada">' + (busca || Object.keys(filtros).some(function (k) { return filtros[k]; }) ? 'Nada encontrado com esse filtro.' : 'Nada por aqui ainda.') + '</p>');
    var n = qtdMarcados();
    $('#info').textContent = total ? 'Mostrando ' + (de + 1) + '–' + (de + vis.length) + ' de ' + total + (n ? ' · ' + n + (n > 1 ? ' marcados' : ' marcado') : '') : '';
    $('#bt-csv').innerHTML = ic('baixar') + (n ? 'Exportar marcados' : 'Exportar CSV');
    var nums = []; for (var p = 1; p <= pags; p++) if (p === 1 || p === pags || Math.abs(p - pagina) < 2) nums.push(p);
    var bot = function (p, txt, rot, off, on) { return '<button type="button" data-p="' + p + '" aria-label="' + rot + '"' + (off ? ' disabled' : '') + (on ? ' aria-current="page"' : '') + '>' + txt + '</button>'; };
    $('#paginas').innerHTML = pags < 2 ? '' : bot(pagina - 1, '‹', 'Página anterior', pagina === 1) + nums.map(function (p, i) { return (i && p - nums[i - 1] > 1 ? '<span>…</span>' : '') + bot(p, p, 'Página ' + p, false, p === pagina); }).join('') + bot(pagina + 1, '›', 'Próxima página', pagina === pags);
  }
  function qtdMarcados() { return vista === 'usuarios' ? atual.lin.filter(function (l) { return marcados[l.id]; }).length : 0; }

  function conta(lista, f) { return lista.filter(f).length; }
  function diferentes(lista, f) { var m = {}; lista.forEach(function (x) { var k = f(x); if (k) m[k] = 1; }); return Object.keys(m).length; }
  function daPessoa(x) { return x.user_id; }
  // Os cartões do topo de cada página: [ícone, cor, nome, número, explicação]
  var CARDS = {
    geral: function (vis) {
      return [['pessoas', 'azul', 'Usuários', D.usuarios.length, conta(D.usuarios, function (u) { return noPeriodo(u.criado); }) + ' novos no período'],
        ['olho', 'verde', 'Visitas', vis.length, diferentes(vis, function (v) { return v.visitante; }) + ' visitantes diferentes'],
        ['conexao', 'gelo', 'Contas do TikTok', D.contas.length, 'de ' + diferentes(D.contas, daPessoa) + ' pessoas'],
        D.cobranca ? ['cartao', 'verde', 'Entra por mês', reais(MENSAL), 'de ' + EM_DIA.length + (EM_DIA.length === 1 ? ' assinatura' : ' assinaturas')] : ['video', 'cinza', 'Vídeos', VIDEOS.length, 'com horário marcado: ' + conta(VIDEOS, sit('Agendado'))]];
    },
    atencao: function () {
      var tipo = function (re) { return conta(ATENCAO, function (l) { return re.test(l[1]); }); };
      return [['alerta', 'vermelha', 'Para resolver', ATENCAO.length, 'no total'], ['video', 'amarela', 'Vídeos e publicações', tipo(/^(Vídeo|Publicação)/), 'com erro ou atraso'],
        ['conexao', 'azul', 'Conexões', tipo(/^Conexão/), 'do TikTok expiradas'], ['pessoa', 'cinza', 'Cadastros parados', tipo(/cadastro$/), 'há mais de ' + PARADO_DIAS + ' dias']];
    },
    usuarios: function () {
      var us = D.usuarios, at = conta(us, function (u) { return situacaoDe(u) === 'Ativo'; }), blo = conta(us, function (u) { return u.bloqueado; });
      return [['pessoas', 'azul', 'Total de usuários', us.length, conta(us, function (u) { return Date.now() - new Date(u.criado).getTime() < 30 * 864e5; }) + ' novos em 30 dias'],
        ['pessoa', 'verde', 'Ativos', at, 'entraram nos últimos ' + ATIVO_DIAS + ' dias'],
        ['pessoa', 'cinza', 'Inativos', us.length - at - blo, 'sem entrar há mais de ' + ATIVO_DIAS + ' dias' + (blo ? ', fora ' + blo + (blo > 1 ? ' bloqueados' : ' bloqueado') : '')],
        ['escudo', 'gelo', 'Administradores', conta(us, function (u) { return u.admin; }), 'com acesso a esta área']];
    },
    receita: function () {
      var est = function (s) { return conta(ASSINATURAS, function (a) { return estadoDe(a) === s; }); };
      return [['cartao', 'verde', 'Entra por mês', reais(MENSAL), 'o anual conta como 1/12'], ['pessoas', 'azul', 'Em dia', EM_DIA.length, 'pagando' + (est('cortesia') ? ', mais ' + est('cortesia') + ' grátis' : '')], ['alerta', 'amarela', 'Sem pagar', est('vencida') + est('aguardando'), 'vencidas ou esperando'],
        ['pessoa', 'cinza', 'Cancelaram', est('cancelada'), 'não renovam mais']];
    },
    videos: function () {
      return [['video', 'azul', 'Vídeos', VIDEOS.length, 'enviados'], ['cal', 'gelo', 'Agendados', conta(VIDEOS, sit('Agendado')), 'com horário marcado'], ['enviar', 'verde', 'Publicados', conta(VIDEOS, sit('Publicado')), 'já no ar'],
        ['alerta', 'vermelha', 'Com problema', conta(VIDEOS, function (x) { return x.sit === 'Com erro' || x.sit === 'Atrasado'; }), 'com erro ou atrasados']];
    },
    reembolsos: function () {
      var est = function (s) { return REEMBOLSOS.filter(function (r) { return r.estado === s; }); }, soma = function (l) { return reais(l.reduce(function (s, r) { return s + Number(r.valor); }, 0)); };
      var card = function (icone, cor, nome, l) { return [icone, cor, nome, l.length, soma(l)]; };
      return [card('alerta', 'amarela', 'Pedidos', est('pedido')), card('devolver', 'azul', 'Em andamento', est('andamento')), card('cartao', 'verde', 'Reembolsados', est('reembolsado'))];
    },
    uso: function () {
      var us = usoDoPeriodo(), gente = diferentes(us, daPessoa), soma = function (k) { return us.reduce(function (s, x) { return s + x[k]; }, 0); };
      return [['chat', 'azul', 'Mensagens', us.length, 'respondidas no período'], ['pessoas', 'verde', 'Pessoas', gente, 'usaram o chat'], ['olho', 'cinza', 'Tokens lidos', soma('entrada'), 'o que a IA recebeu'], ['chat', 'gelo', 'Tokens escritos', soma('saida'), 'o que a IA respondeu']];
    },
    visitas: function (vis) {
      var u = diferentes(vis, function (v) { return v.visitante; });
      return [['olho', 'azul', 'Visitas', vis.length, 'no período'], ['pessoa', 'verde', 'Visitantes', u, 'diferentes'], ['pessoas', 'gelo', 'Com conta', conta(vis, function (v) { return v.email; }), 'visitas de quem estava logado'],
        ['grafico', 'cinza', 'Visitas por visitante', u ? (vis.length / u).toFixed(1).replace('.', ',') : 0, 'em média']];
    },
  };
  function num(v) { return typeof v === 'number' ? v.toLocaleString('pt-BR') : v; }
  function sit(s) { return function (x) { return x.sit === s; }; }
  function cards(vis) {
    $('#cards').innerHTML = (CARDS[vista] ? CARDS[vista](vis) : []).map(function (x) { return '<div class="card"><span class="bola ' + x[1] + '">' + ic(x[0]) + '</span><div><span>' + x[2] + '</span><b>' + num(x[3]) + '</b><small>' + x[4] + '</small></div></div>'; }).join('');
  }

  // Colunas por dia (ou por hora, em "Hoje"). quando(x) dá a data de cada item.
  var MAX_DIAS = 60;
  function colunas(lista, quando) {
    var porHora = periodo === 1, passo = new Date(), cols = [], onde = {};
    var chave = function (d) { return porHora ? d.getHours() : d.toDateString(); };
    var n = porHora ? 24 : periodo || MAX_DIAS;
    if (!periodo) {
      var primeiro = lista.reduce(function (m, x) { return Math.min(m, new Date(quando(x)).getTime()); }, Date.now());
      n = Math.min(MAX_DIAS, Math.max(7, Math.ceil((Date.now() - primeiro) / 864e5) + 1));
    }
    passo.setHours(0, 0, 0, 0);
    if (!porHora) passo.setDate(passo.getDate() - n + 1);
    for (var i = 0; i < n; i++) {
      var d = new Date(passo); if (porHora) d.setHours(i); else d.setDate(d.getDate() + i);
      onde[chave(d)] = cols.length;
      cols.push({ rot: porHora ? i + 'h' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), v: 0 });
    }
    lista.forEach(function (x) { var d = new Date(quando(x)); if (d < passo) return; var c = cols[onde[chave(d)]]; if (c) c.v++; });
    return cols;
  }
  function teto(v) { if (v <= 4) return 4; var p = Math.pow(10, Math.floor(Math.log10(v))); return [1, 1.5, 2, 3, 4, 6, 8, 10].map(function (x) { return x * p; }).filter(function (x) { return x >= v && x % 2 === 0; })[0]; }
  function grafico(tit, lista, quando, um, varios) {
    var cols = colunas(lista, quando), max = teto(Math.max.apply(null, cols.map(function (c) { return c.v; }))), total = cols.reduce(function (s, c) { return s + c.v; }, 0);
    var pula = Math.ceil(cols.length / 6), nome = function (v) { return num(v) + ' ' + (v === 1 ? um : varios); };
    var pe = periodo === 1 ? 'por hora, hoje' : 'por dia, últimos ' + cols.length + ' dias';
    return quadro(tit, pe, '<div class="graf" role="img" aria-label="' + tit + ': ' + nome(total) + ', ' + pe + '"><div class="eixo"><span>' + num(max) + '</span><span>' + num(max / 2) + '</span><span>0</span></div><div class="cols">' +
      cols.map(function (c, i) {
        return '<div class="col' + (i < cols.length / 4 ? ' esq' : i > cols.length * 3 / 4 ? ' dir' : '') + '" data-dica="' + c.rot + ' · ' + nome(c.v) + '"><i style="height:' + c.v / max * 100 + '%"></i>' + (i % pula === 0 ? '<small>' + c.rot + '</small>' : '') + '</div>';
      }).join('') + '</div></div>');
  }
  function quadro(tit, sub, corpo, vai, naAba) {
    return '<section class="bloco"><header><div><h2>' + tit + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (vai ? '<button type="button" class="link" data-v="' + vai + '"' + (naAba ? ' data-aba="' + naAba + '"' : '') + ' aria-label="Ver tudo de ' + tit + '">Ver tudo</button>' : '') + '</header>' + corpo + '</section>';
  }
  function barras(lin, max, fim) {
    return lin.length ? '<ul class="barras">' + lin.map(function (l) { return '<li><span>' + esc(l[0]) + '</span><b>' + num(l[1]) + (fim ? ' <small>' + fim(l) + '</small>' : '') + '</b>' + barra(l[1], max) + '</li>'; }).join('') + '</ul>' : '<p class="nada">Nada por aqui ainda.</p>';
  }
  function quadroCaminho() { return quadro('Caminho do usuário', 'Quantas pessoas chegaram a cada etapa', barras(caminho(), D.usuarios.length, function (l) { return l[2] + '%'; })); }
  function quadroVisitas(vis) { return grafico('Visitas', vis, function (v) { return v.criado_em; }, 'visita', 'visitas'); }
  function quadroAtencao() {
    return quadro('Atenção', '', ATENCAO.length ? '<ul class="avisa">' + ATENCAO.slice(0, 5).map(function (l) { return '<li><button type="button" data-ficha="' + esc(l.id) + '"><b>' + esc(l[1]) + '</b><small>' + esc(l[0]) + '</small></button></li>'; }).join('') + '</ul>' : '<p class="nada">Tudo certo por aqui.</p>', 'atencao');
  }
  // Os quadros que aparecem acima da tabela (ou no lugar dela)
  var QUADROS = {
    geral: function (vis) {
      var pags = porPagina(vis).slice(0, 7);
      return '<div class="dois">' + quadroVisitas(vis) + quadroAtencao() + '</div><div class="tres">' + quadroCaminho() + quadro('Páginas mais vistas', 'No período', barras(pags, pags.length ? pags[0][1] : 0), 'visitas', 'paginas') +
        grafico('Novas contas', D.usuarios.filter(function (u) { return noPeriodo(u.criado); }), function (u) { return u.criado; }, 'conta', 'contas') + '</div>';
    },
    visitas: quadroVisitas,
    uso: function () { return grafico('Mensagens', usoDoPeriodo(), function (x) { return x.criado_em; }, 'mensagem', 'mensagens'); },
  };
  // O que ainda falta para a página ter dados
  function falta() {
    if (vista === 'receita' && !D.assinaturas) return 'Falta criar a tabela de assinaturas no Supabase (supabase/assinaturas.sql).';
    if (vista === 'receita' && !D.cobranca) return 'A cobrança está desligada: nada é cobrado ainda.';
    if (vista === 'reembolsos' && !D.reembolsos) return 'Falta criar a tabela de reembolsos no Supabase (supabase/reembolsos.sql).';
    if (vista === 'uso' && !D.uso) return 'Falta criar a tabela de uso da IA no Supabase (supabase/uso-ia.sql). A contagem começa depois disso.';
    return '';
  }
  function topo() {
    var vis = visitasDoPeriodo();
    $('#avisos').textContent = (D.avisos || []).concat(falta() || []).join(' ');
    cards(vis);
    $('#quadros').innerHTML = QUADROS[vista] ? QUADROS[vista](vis) : '';
  }
  function selects() {
    var sel = function (id, rot, ops, v) { return '<select data-f="' + id + '" aria-label="' + rot + '">' + ops.map(function (o) { return '<option value="' + o[0] + '"' + (String(v || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    $('#selects').innerHTML = vista === 'usuarios'
      ? sel('funcao', 'Função', [['', 'Todas as funções'], ['Administrador', 'Administrador'], ['Usuário', 'Usuário']], filtros.funcao) +
        sel('situacao', 'Situação', [['', 'Todas as situações'], ['Ativo', 'Ativo'], ['Inativo', 'Inativo'], ['Bloqueado', 'Bloqueado']], filtros.situacao) +
        sel('plano', 'Plano', [['', 'Todos os planos'], ['Basic', 'Basic'], ['Pro', 'Pro'], ['Plus', 'Plus'], ['Business', 'Business'], ['-', 'Sem plano']], filtros.plano) : '';
    $('#periodo').innerHTML = VISTAS[vista].periodo ? sel('periodo', 'Período', [['1', 'Hoje'], ['7', '7 dias'], ['30', '30 dias'], ['0', 'Tudo']], String(periodo)) : '';
  }
  // Os números ao lado do nome, no menu
  function pendentes(id) { return id === 'atencao' ? ATENCAO.length : id === 'reembolsos' ? conta(REEMBOLSOS, function (r) { return r.estado === 'pedido'; }) : 0; }
  function menu() {
    $('#menu').innerHTML = Object.keys(VISTAS).map(function (id) {
      var n = pendentes(id);
      return '<button type="button" class="nav" data-v="' + id + '">' + ic(VISTAS[id].ic) + VISTAS[id].tit + (n ? '<span class="conta">' + n + '<span class="so-leitor"> para resolver</span></span>' : '') + '</button>';
    }).join('');
  }
  function abas() {
    var a = VISTAS[vista].abas;
    $('#abas').hidden = !a;
    $('#abas').innerHTML = a ? Object.keys(a).map(function (id) { return '<button type="button" data-aba="' + id + '" aria-pressed="' + (id === aba) + '">' + a[id] + '</button>'; }).join('') : '';
  }
  function limpa() { busca = ''; ordem = null; pagina = 1; filtros = {}; marcados = {}; $('#busca').value = ''; }
  function endereco() { history.replaceState(null, '', '#' + vista + (aba ? '/' + aba : '')); }
  function abre(v, naAba) {
    var as = Object.keys(VISTAS[v].abas || {});
    vista = v; aba = as.indexOf(naAba) > -1 ? naAba : as[0] || ''; limpa();
    $('#busca').placeholder = v === 'usuarios' ? 'Buscar por nome ou e-mail' : 'Buscar nesta tabela';
    $('#titulo').textContent = VISTAS[v].tit; $('#sub').textContent = VISTAS[v].sub;
    document.querySelectorAll('#menu .nav').forEach(function (b) { if (b.dataset.v === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    $('#filtros').hidden = $('#quadro').hidden = v === 'geral';
    endereco(); menuAberto(false); selects(); abas(); topo(); desenha();
  }
  function trocaAba(id) { aba = id; limpa(); endereco(); abas(); desenha(); $('#abas [data-aba="' + id + '"]').focus(); }
  function menuAberto(sim) { $('#lado').classList.toggle('aberto', sim); $('#abre').setAttribute('aria-expanded', String(sim)); }

  function ha(s) {
    if (!s) return 'nunca';
    var m = Math.floor((Date.now() - new Date(s).getTime()) / 6e4), h = Math.floor(m / 60), d = Math.floor(h / 24);
    return m < 1 ? 'agora' : m < 60 ? m + ' min atrás' : h < 24 ? h + 'h atrás' : d < 60 ? d + (d > 1 ? ' dias atrás' : ' dia atrás') : dia(s);
  }
  function plural(n, um, varios) { return num(n) + ' ' + (n === 1 ? um : varios); }
  // Tempo no site, estimado: soma o intervalo entre as páginas abertas. Mais de 30 minutos parado começa outra sessão.
  function tempoNoSite(vs) {
    var h = vs.map(function (v) { return new Date(v.criado_em).getTime(); }).sort(function (a, b) { return a - b; }), ms = 0, sessoes = h.length ? 1 : 0;
    for (var i = 1; i < h.length; i++) { if (h[i] - h[i - 1] > 30 * 6e4) sessoes++; else ms += h[i] - h[i - 1]; }
    var min = Math.round(ms / 6e4);
    return { txt: !h.length ? '0 min' : min < 1 ? 'Menos de 1 min' : min < 60 ? min + ' min' : Math.floor(min / 60) + 'h ' + min % 60 + 'min', sessoes: sessoes };
  }
  // Os blocos do painel lateral. linhas: [nome, valor, tipo da célula]; as vazias não aparecem.
  function blocoFicha(icone, tit, corpo) { return '<section class="bloco"><h3>' + ic(icone) + tit + '</h3>' + corpo + '</section>'; }
  function dados(linhas) {
    return '<dl>' + linhas.filter(function (l) { return l[1] != null && l[1] !== ''; }).map(function (l) { return '<dt>' + l[0] + '</dt><dd>' + celula(l[1], l[2] || '') + '</dd>'; }).join('') + '</dl>';
  }
  function lista(itens, vazio) {
    return itens.length ? '<ul class="lista">' + itens.map(function (x) { return '<li><div><b>' + esc(x[0]) + '</b>' + (x[1] ? '<small>' + esc(x[1]) + '</small>' : '') + '</div>' + x[2] + '</li>'; }).join('') + '</ul>' : '<p class="vazio">' + vazio + '</p>';
  }
  function fichaPlano(id) {
    var p = ((ob[id] || {}).dados || {}).plano || {}, g = gratis(id), ls = ASSINATURAS.filter(function (x) { return x.user_id === id && x.estado !== 'substituida' && x.estado !== 'cortesia'; });
    // A que vale hoje: a ativa, depois a cancelada ainda paga, depois o plano grátis
    var paga = function (estado) { return ls.filter(function (x) { return x.estado === estado && x.pago_ate >= HOJE; })[0]; };
    var a = paga('ativa') || paga('cancelada') || (g ? null : ls[0]);
    if (a) return dados([['Plano', PLANOS[a.plano] + (a.ciclo === 'anual' ? ' anual' : ' mensal')], ['Situação', ESTADOS[estadoDe(a)] || a.estado], ['Valor', Number(a.valor), 'rs'], ['Pagamento', a.forma === 'pix' ? 'Pix' : a.forma ? 'Cartão' : ''], ['Vale até', a.pago_ate, 'br']]);
    if (g) return dados([['Plano', PLANOS[g.plano]], ['Situação', 'Grátis']]);
    return p.escolhido ? dados([['Plano', PLANOS[p.escolhido]], ['Situação', D.cobranca ? ESTADOS[p.status] : 'Sem cobrança']]) : '<p class="vazio">Sem plano.</p>';
  }
  function fichaTikTok(id) {
    var cs = de(D.contas, id);
    return lista(cs.map(function (c) { return [c.nome, 'Desde ' + dia(c.conectado_em), vencida(c) ? '<span class="tag vermelha ponto">Expirou</span>' : '<span class="tag verde ponto">Conectado</span>']; }), 'Nenhuma conta conectada.');
  }
  function fichaAcoes(u) {
    var g = gratis(u.id), ops = [['', 'Nenhum'], ['basic', 'Basic'], ['pro', 'Pro'], ['plus', 'Plus'], ['ultra', 'Business']];
    return '<div class="muda"><label for="gratis">Plano grátis<small>' + (D.cobranca ? 'Libera o plano sem cobrar.' : 'Passa a valer quando a cobrança for ligada.') + '</small></label><select id="gratis">' + ops.map(function (x) { return '<option value="' + x[0] + '"' + ((g ? g.plano : '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select><button type="button" class="bt" data-acao="gratis">Salvar</button></div>' +
      (u.admin ? '' : '<div class="muda"><span>' + (u.bloqueado ? 'Conta bloqueada<small>A pessoa não entra nem publica.</small>' : 'Bloquear a conta<small>A pessoa sai e não entra mais. Se ela assina, a assinatura é cancelada. Nada é apagado.</small>') + '</span><button type="button" class="bt' + (u.bloqueado ? '' : ' perigo') + '" data-acao="' + (u.bloqueado ? 'liberar' : 'bloquear') + '">' + (u.bloqueado ? 'Desbloquear' : 'Bloquear') + '</button></div>') +
      '<p class="erro" id="ficha-erro" role="alert"></p>';
  }
  function ficha(id) {
    var u = porId[id]; if (!u) return;
    var d = (ob[id] || {}).dados || {}, h = d.hosted || {}, m = d.marca || {}, a = d.automacao || {}, mail = (u.email || '').toLowerCase();
    var vs = D.visitas.filter(function (v) { return (v.email || '').toLowerCase() === mail; }), tempo = tempoNoSite(vs), videos = de(VIDEOS, id), pags = porPagina(vs), us = de(USO, id);
    var ultima = vs.reduce(function (x, v) { return !x || v.criado_em > x.criado_em ? v : x; }, null);
    var vistaEm = {}; vs.forEach(function (v) { if (!(vistaEm[v.caminho] > v.criado_em)) vistaEm[v.caminho] = v.criado_em; });
    var card = function (t, v, s) { return '<div class="bloco"><span>' + t + '</span><strong>' + v + '</strong><small>' + s + '</small></div>'; };
    $('#ficha').innerHTML = '<header class="ficha-barra"><span>Detalhes do usuário</span><button type="button" class="fecha" data-fecha aria-label="Fechar">' + ic('fechar') + '</button></header><div class="ficha-corpo">' +
      '<div class="ficha-topo">' + avatar(u.email) + '<div><h2 id="ficha-t">' + esc(u.nome || mail.split('@')[0]) + '</h2><p>Cadastro ' + data(u.criado) + ' · Último login ' + ha(u.ultimo) + '</p>' +
        '<div class="fichas"><button type="button" class="chip" data-copia="' + esc(u.email) + '" aria-label="Copiar o e-mail ' + esc(u.email) + '">' + ic('carta') + '<span aria-live="polite">' + esc(u.email) + '</span></button>' + celula(situacaoDe(u), '') + (u.admin ? celula('Administrador', 'f') : '') + '</div></div></div>' +
      '<div class="tres-n">' + card('Tempo no site', tempo.txt, 'estimado, ' + plural(tempo.sessoes, 'sessão', 'sessões')) + card('Visitas', num(vs.length), plural(pags.length, 'página diferente', 'páginas diferentes')) +
        (D.uso ? card('Mensagens para a IA', num(us.length), us.length ? 'última ' + ha(us[0].criado_em) : 'ainda não usou') : card('Vídeos', num(videos.length), plural(conta(videos, sit('Publicado')), 'publicado', 'publicados'))) + '</div>' +
      '<div class="par">' + blocoFicha('conexao', 'TikTok', fichaTikTok(id)) + blocoFicha('cartao', 'Assinatura', fichaPlano(id)) + '</div>' +
      blocoFicha('olho', 'Última página', lista(ultima ? [[ultima.caminho, '', '<time>' + ha(ultima.criado_em) + '</time>']] : [], 'Nenhuma visita com a conta aberta.')) +
      (pags.length > 1 ? blocoFicha('grafico', 'Páginas mais vistas', lista(pags.slice(0, 5).map(function (p) { return [p[0], '', '<time>' + ha(vistaEm[p[0]]) + '</time><span class="vezes">' + num(p[1]) + '×</span>']; }))) : '') +
      blocoFicha('video', 'Vídeos', lista(videos.slice().sort(function (x, y) { return y.v.criado - x.v.criado; }).slice(0, 5).map(function (x) { return [x.v.nome || 'Sem nome', x.sit === 'Com erro' ? x.v.erro : x.v.agendado ? 'Marcado para ' + data(x.v.agendado) : '', celula(x.sit, '')]; }), 'Nenhum vídeo enviado.') + (videos.length > 5 ? '<p class="vazio">E mais ' + (videos.length - 5) + '.</p>' : '')) +
      blocoFicha('pessoa', 'Marca e cadastro', dados([['Cadastro', cadastroDe(id)], ['Entrou com', u.provedor === 'google' ? 'Google' : 'E-mail e senha'], ['Marca', m.nome], ['Link do app', m.link], ['Tom', [].concat(m.tom || []).join(', ')], ['Frase', m.frase], ['Objetivo', OBJ[d.objetivo]], ['Conheceu por', (ORIGENS[d.origem] || '') + (d.origemOutro ? ': ' + d.origemOutro : '')],
        ['Quer responder', [a.comentarios && 'Comentários', a.dms && 'DMs'].filter(Boolean).join(' e ')], ['Agentes', nomes(D.agentes, id)], ['Contas Hosted', !h.pulou && h.contas && h.contas.length ? h.contas.length : '']])) +
      blocoFicha('escudo', 'Ações', fichaAcoes(u)) + '</div>';
    $('#ficha').dataset.id = id;
    if (!$('#ficha').open) $('#ficha').showModal();
    $('#ficha').scrollTop = 0;
  }
  function muda(b) {
    var id = $('#ficha').dataset.id, acao = b.dataset.acao, erro = $('#ficha-erro'), txt = b.textContent;
    // Bloquear pede um segundo clique
    if (acao === 'bloquear' && !b.dataset.certeza) { b.dataset.certeza = '1'; b.textContent = 'Confirmar bloqueio'; return; }
    envia('/api/auth/admin-usuario', { id: id, acao: acao, plano: $('#gratis').value }, b, txt, erro);
  }
  // Devolver e negar também pedem um segundo clique; o de devolver já mostra o valor
  function mudaReembolso(b) {
    var id = +b.dataset.reembolso, faz = b.dataset.faz, txt = b.textContent;
    if (faz !== 'conferir' && !b.dataset.certeza) {
      b.dataset.certeza = '1';
      b.textContent = faz === 'negar' ? 'Confirmar negação' : 'Confirmar ' + reais(Number(REEMBOLSOS.filter(function (r) { return r.id === id; })[0].valor));
      return;
    }
    envia('/api/auth/admin-reembolso', { id: id, acao: faz }, b, txt, $('#avisos'));
  }
  function envia(url, corpo, b, txt, erro) {
    b.disabled = true; b.textContent = 'Um momento…'; erro.textContent = '';
    fetch(D.acoes || url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.erro || 'Não deu certo agora. Tente de novo.'); }); })
      .then(function () { location.reload(); }, function (e) { erro.textContent = e instanceof TypeError ? 'Sem internet. Tente de novo.' : e.message; b.disabled = false; b.textContent = txt; });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (e.target === $('#ficha')) return $('#ficha').close();
    var tr = !b && e.target.closest('tr[data-linha]');
    if (tr && !e.target.closest('.marca-l') && !String(getSelection())) return ficha(tr.dataset.linha);
    if (!b) return;
    var x = b.dataset;
    if (x.v) { abre(x.v, x.aba); if (!b.isConnected) { $('#titulo').focus(); window.scrollTo(0, 0); } }
    else if (x.aba) trocaAba(x.aba);
    else if (x.acao) muda(b);
    else if (x.reembolso) mudaReembolso(b);
    else if (x.c) { ordem = { c: +x.c, dir: ordem && ordem.c === +x.c ? -ordem.dir : 1 }; desenha(); $('#tabela [data-c="' + x.c + '"]').focus(); }
    else if (x.p) { pagina = +x.p; desenha(); }
    else if (x.ficha) ficha(x.ficha);
    else if ('fecha' in x) $('#ficha').close();
    else if (x.copia) navigator.clipboard.writeText(x.copia).then(function () { b.querySelector('span').textContent = 'Copiado'; }, function () { b.querySelector('span').textContent = 'Não deu para copiar'; });
    else if (b.id === 'abre') menuAberto(!$('#lado').classList.contains('aberto'));
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.f === 'periodo') { periodo = +t.value; pagina = 1; topo(); desenha(); }
    else if (t.dataset.f) { filtros[t.dataset.f] = t.value; pagina = 1; desenha(); }
    else if (t.id === 'todos') { var de = (pagina - 1) * POR_PAGINA; atual.lin.slice(de, de + POR_PAGINA).forEach(function (l) { marcados[l.id] = t.checked; }); desenha(); $('#todos').focus(); }
    else if (t.dataset.id) { var id = t.dataset.id; marcados[id] = t.checked; desenha(); $('#tabela [data-id="' + id + '"]').focus(); }
  });
  $('#busca').addEventListener('input', function () { busca = this.value.trim(); pagina = 1; desenha(); });
  $('#bt-csv').onclick = function () {
    var lin = qtdMarcados() ? atual.lin.filter(function (l) { return marcados[l.id]; }) : atual.lin;
    var tudo = [atual.col.map(function (c) { return c[0]; })].concat(lin.map(function (l) { return l.map(function (v, i) { return texto(v, atual.col[i][1]); }); }));
    var csv = tudo.map(function (l) { return l.map(function (v) { v = v == null ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'perseu-' + (aba || vista) + '-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  };
  $('#voltar').innerHTML = ic('voltar') + 'Voltar ao painel'; $('#abre').innerHTML = ic('menu');
  $('#eu-av').textContent = iniciais($('.eu b').textContent);
  menu();
  var onde = location.hash.slice(1).split('/');
  abre(Object.keys(VISTAS).indexOf(onde[0]) > -1 ? onde[0] : 'geral', onde[1]);
})();

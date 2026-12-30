// Pixel da Meta: PageView, Lead, CompleteRegistration, InitiateCheckout e Purchase.
// Entra só nas páginas públicas, na criação da conta e em Planos. Nenhum evento leva e-mail, telefone, documento ou cartão.
// Bloqueado ou fora do ar, nada muda na página: quem chama window.pixelPerseu não depende dele.
(function () {
  var PIXEL = '1043652515462546'; // o mesmo de meta.js, no servidor
  var ENVIADOS = 'perseu:eventos', ESPERA = 'perseu:comprando';
  // No computador de quem programa e nas prévias da Vercel os eventos ficam em fbq.queue e não vão para a Meta
  var teste = /^(localhost|127\.0\.0\.1)$|\.vercel\.app$/.test(location.hostname);
  var tag = document.currentScript, iniciados = {};

  function le(chave) { try { return localStorage.getItem(chave); } catch (e) { return null; } }
  function grava(chave, v) { try { if (v === null) localStorage.removeItem(chave); else localStorage.setItem(chave, v); } catch (e) {} }

  function carrega() {
    if (window.fbq) return;
    var f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
    if (teste) return;
    var s = document.createElement('script');
    s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
  }
  function envia(evento, dados, id) {
    try { window.fbq('track', evento, dados || {}, id ? { eventID: id } : {}); } catch (e) {}
  }
  function enviaUmaVez(evento, dados, id) {
    var ids = (le(ENVIADOS) || '').split(',').filter(Boolean);
    if (ids.indexOf(id) >= 0) return;
    grava(ENVIADOS, ids.concat(id).slice(-20).join(','));
    envia(evento, dados, id);
  }
  function produto(p) {
    return { value: p.valor, currency: 'BRL', content_name: 'Perseu ' + p.nome, content_ids: [p.plano], content_type: 'product', content_category: p.ciclo };
  }

  // O servidor deixa este cookie só quando a conta acabou de ser criada (auth.js)
  function cadastro() {
    var m = document.cookie.match(/(?:^|; )perseu_cadastro=([\w-]+)/);
    if (!m) return;
    document.cookie = 'perseu_cadastro=; Path=/; SameSite=Lax; Max-Age=0';
    enviaUmaVez('CompleteRegistration', {}, 'cadastro_' + m[1]);
  }

  // Quem chama é a tela de pagar (painel-pagamento.js)
  var pixel = window.pixelPerseu = {
    iniciaPagamento: function (p) {
      var chave = p.plano + p.ciclo;
      if (iniciados[chave]) return;
      iniciados[chave] = true;
      envia('InitiateCheckout', produto(p));
    },
    // Marca o navegador em que se paga: se o Pix cair com a tela fechada, só ele conta a compra na próxima visita
    esperaCompra: function () { grava(ESPERA, '1'); },
    // c vem do servidor, depois do pagamento confirmado, e só na primeira compra (meta.js)
    compra: function (c) {
      if (!c) return;
      grava(ESPERA, null);
      enviaUmaVez('Purchase', produto(c), c.id);
    }
  };

  carrega();
  try {
    // Sem isto a Meta lê sozinha os botões e formulários da página, e aqui há login e cartão
    window.fbq('set', 'autoConfig', false, PIXEL);
    window.fbq('init', PIXEL);
  } catch (e) {}
  envia('PageView');
  cadastro();
  if (tag && tag.dataset.compra && le(ESPERA)) { try { pixel.compra(JSON.parse(tag.dataset.compra)); } catch (e) {} }

  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-lead]')) envia('Lead');
  }, true);
})();

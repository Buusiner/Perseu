// Painel do login: a Lia abre a pasta da semana e arrasta o vídeo para o TikTok, o Téo escreve a
// legenda (com sugestão de hashtag) e a Lia publica. A câmera aproxima em cada etapa. Roda em loop.
(function () {
  var cena = document.querySelector('[data-cena]');
  if (!cena || !window.matchMedia('(min-width: 1024px)').matches) return;
  function $(s) { return cena.querySelector(s); }
  var palco = $('[data-palco]'), lia = $('[data-cursor-lia]'), teo = $('[data-cursor-teo]');
  var pasta = $('[data-pasta]'), janela = $('[data-janela]'), arquivo = $('[data-arquivo]'), fantasma = $('[data-fantasma]');
  var solta = $('[data-solta]'), envio = $('[data-envio]'), envioTxt = $('[data-envio-txt]'), barra = $('[data-barra]');
  var caixa = $('[data-caixa]'), legenda = $('[data-legenda]'), sugest = $('[data-sugest]'), sugest1 = $('[data-sugest-1]');
  var publicar = $('[data-publicar]'), aviso = $('[data-aviso]');
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SUAVE = 'cubic-bezier(0.6, 0, 0.2, 1)';
  var FRASE = 'Bater a meta de água ficou fácil 💧 ', TAGS = '#zemly #rotina';

  /* ---------- Utilidades ---------- */
  var gen = 0, PARA = {}, anims = [];
  function checa(g) { if (g !== gen) throw PARA; }
  function espera(g, ms) { return new Promise(function (r) { setTimeout(r, ms); }).then(function () { checa(g); }); }
  function anima(g, el, frames, opts) {
    opts.fill = 'forwards';
    var a = el.animate(frames, opts);
    anims.push(a);
    return a.finished.then(function () {
      try { a.commitStyles(); } catch (e) { /* elemento fora da tela */ }
      a.cancel();
      checa(g);
    }, function () { throw PARA; });
  }
  // Ponto (fx, fy) de um elemento, nas coordenadas do palco (sem o zoom da câmera)
  function pos(el, fx, fy) {
    var x = 0, y = 0, w = el.offsetWidth, h = el.offsetHeight;
    while (el && el !== palco) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return [x + w * fx, y + h * fy];
  }
  function T(p, extra) { return 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)' + (extra || ''); }

  /* ---------- Cursores: andam em curva suave ---------- */
  var onde = new Map();
  function poe(cur, p) { onde.set(cur, p); cur.style.transform = T([p[0] - 3, p[1] - 3]); }
  function curva(de, ate, arco, n) {
    var dx = ate[0] - de[0], dy = ate[1] - de[1];
    var c = [(de[0] + ate[0]) / 2 - dy * arco, (de[1] + ate[1]) / 2 + dx * arco], pts = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, u = 1 - t;
      pts.push([u * u * de[0] + 2 * u * t * c[0] + t * t * ate[0], u * u * de[1] + 2 * u * t * c[1] + t * t * ate[1]]);
    }
    return pts;
  }
  function move(g, cur, ate, ms, arco) {
    var pts = curva(onde.get(cur), ate, arco == null ? 0.12 : arco, 16);
    onde.set(cur, ate);
    return anima(g, cur, pts.map(function (p) { return { transform: T([p[0] - 3, p[1] - 3]) }; }), { duration: ms, easing: SUAVE });
  }
  function clique(cur) {
    cur.classList.add('segura');
    setTimeout(function () { cur.classList.remove('segura'); }, 130);
    cur.querySelector('.anel').animate([{ opacity: 0.9, scale: 0.3 }, { opacity: 0, scale: 1.7 }], { duration: 480, easing: 'ease-out' });
  }

  /* ---------- Câmera ---------- */
  var cam = 'translate(0px,0px) scale(1)';
  function camera(g, s, foco, ms) {
    var novo = 'translate(' + (foco[0] * (1 - s)).toFixed(1) + 'px,' + (foco[1] * (1 - s)).toFixed(1) + 'px) scale(' + s + ')';
    var de = cam; cam = novo;
    return anima(g, palco, [{ transform: de }, { transform: novo }], { duration: ms, easing: SUAVE });
  }
  function centro() { return [palco.offsetWidth / 2, palco.offsetHeight / 2]; }

  /* ---------- Legenda ---------- */
  function desenha(txt) {
    legenda.innerHTML = txt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/#[\p{L}\p{N}_]+/gu, function (m) { return '<em>' + m + '</em>'; });
  }
  async function escreve(g, base, txt, vel) {
    var cs = Array.from(txt), atual = base;
    for (var i = 0; i < cs.length; i++) {
      atual += cs[i]; desenha(atual);
      await espera(g, vel + Math.random() * vel * 0.6 + (cs[i] === ' ' && Math.random() < 0.3 ? 120 : 0));
    }
    return atual;
  }

  /* ---------- Estado inicial ---------- */
  function zera() {
    anims.forEach(function (a) { a.cancel(); }); anims = [];
    solta.classList.remove('alvo', 'tem'); envio.classList.remove('on'); barra.style.transform = 'scaleX(0)'; envioTxt.textContent = 'Enviando 0%';
    caixa.classList.remove('foco', 'escrito'); desenha(''); sugest.classList.remove('on'); sugest1.classList.remove('on');
    publicar.classList.remove('pronto', 'enviando', 'feito', 'aperta'); aviso.classList.remove('on');
    pasta.classList.remove('aberta', 'aperta'); janela.classList.remove('on');
    arquivo.classList.remove('sel', 'sai', 'aperta'); fantasma.style.opacity = 0;
    lia.classList.remove('segura'); teo.classList.remove('segura');
    var w = palco.offsetWidth, h = palco.offsetHeight;
    poe(lia, [w * 0.06, h - 18]);
    poe(teo, pos(caixa, 0.78, 1.35));
    cam = 'translate(0px,0px) scale(1)'; palco.style.transform = cam; palco.style.opacity = 1;
  }

  /* ---------- A cena ---------- */
  async function roda(g) {
    zera();
    var c = centro();
    cam = 'translate(' + (c[0] * 0.06).toFixed(1) + 'px,' + (c[1] * 0.06).toFixed(1) + 'px) scale(0.94)';
    await anima(g, palco, [{ opacity: 0, transform: cam }, { opacity: 1, transform: 'translate(0px,0px) scale(1)' }], { duration: 700, easing: SUAVE });
    cam = 'translate(0px,0px) scale(1)';

    // 1. A Lia abre a pasta (dois cliques) e a câmera aproxima
    await move(g, lia, pos(pasta, 0.5, 0.35), 1000, -0.1);
    pasta.classList.add('aperta'); clique(lia); await espera(g, 140);
    pasta.classList.remove('aperta'); await espera(g, 60);
    pasta.classList.add('aperta'); clique(lia); await espera(g, 140);
    pasta.classList.remove('aperta'); pasta.classList.add('aberta'); janela.classList.add('on');
    var a0 = pos(solta, 0.5, 0.5), b0 = pos(janela, 0.5, 0.5);
    camera(g, 1.06, [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2], 1100).catch(function () {});
    await espera(g, 550);

    // 2. Escolhe o vídeo, segura e arrasta até o TikTok
    var img = arquivo.querySelector('img');
    var pega = pos(img, 0.5, 0.42);
    await move(g, lia, pega, 750, 0.08);
    arquivo.classList.add('sel', 'aperta'); lia.classList.add('segura');
    var anel = lia.querySelector('.anel');
    anel.animate([{ opacity: 0.9, scale: 0.3 }, { opacity: 0.5, scale: 1.2 }], { duration: 300, fill: 'forwards' });
    await espera(g, 280);
    var tl = pos(img, 0, 0), d = [pega[0] - tl[0], pega[1] - tl[1]];
    fantasma.style.width = img.offsetWidth + 'px'; fantasma.style.height = img.offsetHeight + 'px';
    fantasma.style.opacity = 1; arquivo.classList.add('sai');
    await anima(g, fantasma, [{ transform: T(tl, ' scale(1)') }, { transform: T(tl, ' rotate(-4deg) scale(1.08)') }], { duration: 200, easing: 'ease-out' });
    var alvo = pos(solta, 0.5, 0.45);
    var trilha = curva(pega, alvo, -0.14, 16);
    onde.set(lia, alvo);
    var dur = 1150;
    setTimeout(function () { if (g === gen) solta.classList.add('alvo'); }, dur * 0.55);
    await Promise.all([
      anima(g, lia, trilha.map(function (p) { return { transform: T([p[0] - 3, p[1] - 3]) }; }), { duration: dur, easing: SUAVE }),
      anima(g, fantasma, trilha.map(function (p, i) {
        var r = -4 + 6 * Math.sin(i / 16 * Math.PI);
        return { transform: T([p[0] - d[0], p[1] - d[1]], ' rotate(' + r.toFixed(1) + 'deg) scale(1.08)') };
      }), { duration: dur, easing: SUAVE })
    ]);

    // 3. Solta: o vídeo entra e sobe
    lia.classList.remove('segura'); anel.getAnimations().forEach(function (a) { a.cancel(); });
    arquivo.classList.remove('aperta');
    var zona = pos(solta, 0, 0), esc = solta.offsetWidth / img.offsetWidth;
    anima(g, fantasma, [{ opacity: 1 }, { transform: T(zona, ' rotate(0deg) scale(' + esc.toFixed(3) + ')'), opacity: 0 }], { duration: 380, easing: SUAVE }).catch(function () {});
    await espera(g, 160);
    solta.classList.remove('alvo'); solta.classList.add('tem'); envio.classList.add('on');
    await espera(g, 200);
    janela.classList.remove('on');
    setTimeout(function () { if (g === gen) pasta.classList.remove('aberta'); }, 300);
    move(g, lia, [palco.offsetWidth * 0.06, palco.offsetHeight - 18], 1000, 0.1).catch(function () {});
    var ini = performance.now(), T_ENVIO = 1300;
    anima(g, barra, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: T_ENVIO, easing: 'cubic-bezier(0.3, 0.1, 0.3, 1)' }).catch(function () {});
    while (performance.now() - ini < T_ENVIO) {
      var t = (performance.now() - ini) / T_ENVIO;
      envioTxt.textContent = 'Enviando ' + Math.round(100 * (1 - Math.pow(1 - t, 2))) + '%';
      await espera(g, 50);
    }
    envioTxt.textContent = 'Enviado'; await espera(g, 300);
    envio.classList.remove('on'); publicar.classList.add('pronto');

    // 4. O Téo escreve a legenda, com a câmera perto do campo
    var fc = pos(caixa, 0.5, 0.9);
    camera(g, 1.1, [(fc[0] + centro()[0]) / 2, fc[1]], 1000).catch(function () {});
    await move(g, teo, pos(caixa, 0.6, 1.02), 900, 0.15);
    clique(teo); caixa.classList.add('foco'); await espera(g, 250);
    var txt = await escreve(g, '', FRASE, 34);
    txt = await escreve(g, txt, '#hid', 85);
    sugest.classList.add('on'); await espera(g, 380);
    await move(g, teo, pos(sugest1, 0.35, 0.5), 520, 0.1);
    sugest1.classList.add('on'); await espera(g, 220);
    clique(teo); await espera(g, 120);
    sugest.classList.remove('on'); sugest1.classList.remove('on');
    txt = txt.replace(/#hid$/, '#hidratação '); desenha(txt); await espera(g, 300);
    txt = await escreve(g, txt, TAGS, 48);
    caixa.classList.add('escrito'); await espera(g, 450);
    caixa.classList.remove('foco');

    // 5. A câmera volta e a Lia publica
    camera(g, 1, centro(), 950).catch(function () {});
    move(g, teo, pos(caixa, 0.78, 1.35), 900, -0.1).catch(function () {});
    await move(g, lia, pos(publicar, 0.6, 0.6), 1000, 0.12);
    clique(lia); publicar.classList.add('aperta'); await espera(g, 140);
    publicar.classList.remove('aperta'); publicar.classList.add('enviando'); await espera(g, 1000);
    publicar.classList.remove('enviando'); publicar.classList.add('feito'); aviso.classList.add('on');
    await espera(g, 2900);
    await anima(g, palco, [{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-in' });
  }

  /* ---------- Sem movimento: mostra o resultado final ---------- */
  if (reduz) {
    zera();
    solta.classList.add('tem'); desenha(FRASE + '#hidratação ' + TAGS); caixa.classList.add('escrito');
    publicar.classList.add('pronto', 'feito'); aviso.classList.add('on');
    poe(lia, pos(publicar, 0.6, 0.6)); cena.classList.add('pronta');
    return;
  }

  /* ---------- Liga e desliga (aba escondida, mudança de tamanho) ---------- */
  async function laco() {
    var g = ++gen;
    try { for (;;) await roda(g); }
    catch (e) { if (e !== PARA) throw e; }
  }
  function liga() {
    if (document.hidden) { gen++; zera(); }
    else laco();
  }
  zera();
  requestAnimationFrame(function () { cena.classList.add('pronta'); });
  document.addEventListener('visibilitychange', liga);
  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { if (!document.hidden) { gen++; laco(); } }, 250);
  });
  laco();
})();

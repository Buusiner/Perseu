// Imagens do chat e da caixa do Novo chat: anexadas pelo botão +, coladas em qualquer lugar da página ou arrastadas.
// Ficam no IndexedDB deste navegador ("perseu-chat", loja "imagens"), fora do localStorage das conversas,
// que é pequeno; a mensagem guarda só os ids. Vão para a IA reduzidas (lado maior até LADO px).

// Roda no navegador: reduz, guarda, lê e apaga as imagens
function imagens() {
  var LADO = 1280, BANCO = 'perseu-chat', LOJA = 'imagens', banco = null;
  function abre() {
    if (banco) return banco;
    banco = new Promise(function (ok, falha) {
      if (!window.indexedDB) return falha(new Error('sem IndexedDB'));
      var r = indexedDB.open(BANCO, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(LOJA); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { falha(r.error); };
    });
    banco.catch(function () { banco = null; });
    return banco;
  }
  function loja(modo, faz) {
    return abre().then(function (b) {
      return new Promise(function (ok, falha) {
        var tx = b.transaction(LOJA, modo), res = faz(tx.objectStore(LOJA));
        tx.oncomplete = function () { ok(res && 'result' in res ? res.result : undefined); };
        tx.onerror = tx.onabort = function () { falha(tx.error); };
      });
    });
  }
  var I = {
    MAX: 4,
    ehImagem: function (f) { return f && /^image\//.test(f.type); },
    // Arquivo → data URL em WebP (ou o que o navegador souber gerar), com o lado maior até LADO px.
    reduz: function (f) {
      return createImageBitmap(f).then(function (img) {
        var k = Math.min(1, LADO / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); img.close();
        var url = cv.toDataURL('image/webp', 0.85);
        return /^data:image\/webp/.test(url) ? url : cv.toDataURL('image/jpeg', 0.85);
      });
    },
    guarda: function (urls) {
      var ids = urls.map(function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); });
      return loja('readwrite', function (s) { urls.forEach(function (u, i) { s.put(u, ids[i]); }); }).then(function () { return ids; });
    },
    // Ids → data URLs, na mesma ordem; a que sumiu vira ''
    le: function (ids) {
      return Promise.all(ids.map(function (id) {
        return loja('readonly', function (s) { return s.get(id); }).then(function (u) { return u || ''; }, function () { return ''; });
      }));
    },
    apaga: function (ids) { return ids.length ? loja('readwrite', function (s) { ids.forEach(function (id) { s.delete(id); }); }).catch(function () {}) : Promise.resolve(); },
    // Apaga as imagens que nenhuma conversa guardada usa mais (conversa apagada ou descartada por falta de espaço)
    limpa: function (usadas) {
      return loja('readonly', function (s) { return s.getAllKeys(); }).then(function (ids) {
        return I.apaga(ids.filter(function (id) { return usadas.indexOf(id) < 0; }));
      }).catch(function () {});
    },
  };
  // Copia uma imagem da conversa. A área de transferência só aceita PNG em todos os navegadores.
  I.copia = function (url) {
    if (!navigator.clipboard || !window.ClipboardItem) return Promise.reject(new Error('sem área de transferência'));
    var png = fetch(url).then(function (r) { return r.blob(); }).then(createImageBitmap).then(function (img) {
      var cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
      cv.getContext('2d').drawImage(img, 0, 0); img.close();
      return new Promise(function (ok, falha) { cv.toBlob(function (b) { if (b) ok(b); else falha(new Error('sem PNG')); }, 'image/png'); });
    });
    return navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
  };
  return I;
}

// Roda no navegador: as imagens escolhidas e ainda não enviadas de uma caixa de mensagem.
// o = { form, ta, area (onde aparecem), botao (+), zona (onde dá para soltar), fechar (ícone), mudou() }
function anexos(IM, o) {
  var lista = [], ta = o.ta, escolhe = document.createElement('input');
  escolhe.type = 'file'; escolhe.accept = 'image/*'; escolhe.multiple = true; escolhe.hidden = true; o.form.appendChild(escolhe);
  function pinta(aviso) {
    o.area.replaceChildren();
    lista.forEach(function (a, i) {
      var d = document.createElement('div'), x = document.createElement('button');
      d.className = 'ch-anexo';
      if (a.url) { var im = document.createElement('img'); im.src = a.url; im.alt = 'Imagem ' + (i + 1); d.appendChild(im); }
      x.type = 'button'; x.innerHTML = o.fechar; x.title = 'Remover imagem ' + (i + 1); x.setAttribute('aria-label', x.title);
      x.onclick = function () { tira(a); pinta(); ta.focus(); };
      d.appendChild(x); o.area.appendChild(d);
    });
    if (aviso) { var p = document.createElement('p'); p.className = 'ch-anexo-aviso'; p.setAttribute('role', 'status'); p.textContent = aviso; o.area.appendChild(p); }
    o.area.hidden = !lista.length && !aviso; o.mudou();
  }
  function tira(a) { var i = lista.indexOf(a); if (i > -1) lista.splice(i, 1); }
  function anexa(arquivos) {
    var todos = Array.prototype.slice.call(arquivos || []), fs = todos.filter(IM.ehImagem), cabe = Math.max(0, IM.MAX - lista.length);
    if (!todos.length) return;
    if (!fs.length) return pinta(todos.some(function (f) { return /^video\//.test(f.type); }) ? 'Aqui entram só imagens. Envie vídeos na página Vídeos.' : 'Esse arquivo não é uma imagem.');
    fs.slice(0, cabe).forEach(function (f) {
      var a = { url: '' }; lista.push(a);
      IM.reduz(f).then(function (u) { a.url = u; pinta(); }, function () { tira(a); pinta('Não consegui abrir essa imagem. Tente em PNG ou JPG.'); });
    });
    pinta(fs.length > cabe ? 'Até ' + IM.MAX + ' imagens por mensagem.' : '');
  }
  // Alguns navegadores só entregam a imagem copiada em items
  function coladas(dt) {
    var fs = Array.prototype.filter.call(dt.files || [], IM.ehImagem);
    if (!fs.length) Array.prototype.forEach.call(dt.items || [], function (i) { var f = i.kind === 'file' && i.getAsFile(); if (IM.ehImagem(f)) fs.push(f); });
    return fs;
  }
  function comArquivo(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') > -1; }
  o.botao.onclick = function () { escolhe.click(); };
  escolhe.onchange = function () { anexa(escolhe.files); escolhe.value = ''; };
  // Colar vale na página toda, menos com outro campo em foco ou uma janela aberta
  document.addEventListener('paste', function (e) {
    var campo = e.target.closest && e.target.closest('input,textarea,select,[contenteditable]');
    if (!o.form.isConnected || !e.clipboardData || (campo && campo !== ta) || document.querySelector('dialog[open]')) return;
    var fs = coladas(e.clipboardData);
    if (fs.length) { e.preventDefault(); anexa(fs); ta.focus(); }
  });
  o.zona.addEventListener('dragover', function (e) { if (comArquivo(e)) { e.preventDefault(); o.form.classList.add('solta'); } });
  o.zona.addEventListener('dragleave', function (e) { if (!o.zona.contains(e.relatedTarget)) o.form.classList.remove('solta'); });
  o.zona.addEventListener('drop', function (e) { o.form.classList.remove('solta'); if (comArquivo(e)) { e.preventDefault(); anexa(e.dataTransfer.files); } });
  return {
    tem: function () { return lista.length > 0; },
    // Todas já reduzidas: dá para enviar
    prontos: function () { return lista.every(function (a) { return a.url; }); },
    esvazia: function () { var us = lista.map(function (a) { return a.url; }); lista = []; pinta(); return us; },
  };
}

const css = `
.ch-caixa{flex-wrap:wrap}
.ch-anexos{display:flex;flex-wrap:wrap;gap:var(--s-2);width:100%;padding:4px 4px 2px}
.ch-anexos[hidden]{display:none}
.ch-anexo{position:relative;width:64px;height:64px;border-radius:var(--r-card);overflow:hidden;background:var(--bg-elev-2)}
.ch-anexo img{width:100%;height:100%;object-fit:cover;display:block}
.ch-anexo button{position:absolute;top:4px;right:4px;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--bg-modal);color:var(--text-forte)}
.ch-anexo button .ic{width:13px;height:13px}
.ch-anexo button:focus-visible{outline:none;box-shadow:var(--anel-foco)}
.ch-anexo-aviso{align-self:center;margin:0 4px;color:var(--text-3);font-size:var(--t-apoio)}
:is(.ch-caixa,.ln-caixa).solta{box-shadow:var(--anel-foco)}
.ch-fotos{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--s-2);max-width:73%;margin-bottom:var(--s-2)}
.ch-foto{position:relative}
.ch-foto button{position:absolute;top:var(--s-2);right:var(--s-2);display:grid;place-items:center;width:32px;height:32px;border-radius:var(--r-botao);background:var(--bg-modal);color:var(--text-forte);opacity:0;transition:opacity var(--dur-botao) var(--ease-botao)}
.ch-foto button .ic{width:16px;height:16px}
.ch-foto:is(:hover,:focus-within) button{opacity:1}
.ch-foto button:focus-visible{outline:none;box-shadow:var(--anel-foco)}
@media (hover:none){.ch-foto button{opacity:1}}
.ch-fotos img{width:auto;max-width:220px;max-height:220px;border-radius:14px;display:block;background:var(--bg-elev)}
.ch-fotos .sumiu{display:grid;place-items:center;width:120px;height:80px;border-radius:14px;background:var(--bg-elev);color:var(--text-3);font-size:var(--t-apoio)}
.ch-eu{flex-direction:column;align-items:flex-end}
`;

module.exports = { imagens, anexos, css };

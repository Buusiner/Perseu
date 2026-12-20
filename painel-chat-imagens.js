// Imagens do chat: anexadas pelo botão +, coladas ou arrastadas para a caixa.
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
  return I;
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
.ch-caixa.solta{border-color:var(--text-3)}
.ch-fotos{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--s-2);max-width:73%;margin-bottom:var(--s-2)}
.ch-fotos img{width:auto;max-width:220px;max-height:220px;border-radius:14px;display:block;background:var(--bg-elev)}
.ch-fotos .sumiu{display:grid;place-items:center;width:120px;height:80px;border-radius:14px;background:var(--bg-elev);color:var(--text-3);font-size:var(--t-apoio)}
.ch-eu{flex-direction:column;align-items:flex-end}
`;

module.exports = { imagens, css };

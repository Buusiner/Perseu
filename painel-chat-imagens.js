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
// o = { form, ta, area (onde aparecem), botao (que abre a escolha, se houver), fechar (ícone), dica (o que fazer com um vídeo), suporte (a mensagem é para a equipe, não para a IA), mudou() }
function anexos(IM, o) {
  var lista = [], ta = o.ta, dica = o.dica || 'Para usar um vídeo, envie pela página Vídeos.', escolhe = document.createElement('input');
  escolhe.type = 'file'; escolhe.accept = 'image/*'; escolhe.multiple = true; escolhe.hidden = true; o.form.appendChild(escolhe);
  function cria(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
  function pinta(aviso) {
    o.area.replaceChildren();
    lista.forEach(function (a) {
      var d = cria('div', 'ch-anexo'), foto = cria('span', 'ch-anexo-foto'), txt = cria('span', 'ch-anexo-txt'), x = cria('button');
      if (a.url) { var im = cria('img'); im.src = a.url; im.alt = ''; foto.appendChild(im); }
      txt.append(cria('b', '', a.nome), cria('small', '', a.url ? o.suporte ? 'Vai para o suporte' : 'Será usada no chat' : 'Preparando…'));
      x.type = 'button'; x.innerHTML = o.fechar; x.title = 'Remover ' + a.nome; x.setAttribute('aria-label', x.title);
      x.onclick = function () { tira(a); pinta(); ta.focus(); };
      d.append(foto, txt, x); o.area.appendChild(d);
    });
    if (aviso) { var p = cria('p', 'ch-anexo-aviso', aviso); p.setAttribute('role', 'status'); o.area.appendChild(p); }
    o.area.hidden = !lista.length && !aviso; o.mudou();
  }
  function tira(a) { var i = lista.indexOf(a); if (i > -1) lista.splice(i, 1); }
  function anexa(arquivos, coladas) {
    var todos = Array.prototype.slice.call(arquivos || []), fs = todos.filter(IM.ehImagem), cabe = Math.max(0, IM.MAX - lista.length), limite = fs.length > cabe ? 'Até ' + IM.MAX + ' imagens por mensagem.' : '';
    if (!todos.length) return;
    if (!fs.length) return pinta(todos.some(function (f) { return /^video\//.test(f.type); }) ? 'Aqui entram só imagens. ' + dica : 'Esse arquivo não é uma imagem.');
    fs.slice(0, cabe).forEach(function (f) {
      var a = { url: '', nome: coladas ? 'Imagem colada' : f.name || 'Imagem' }; lista.push(a);
      IM.reduz(f).then(function (u) { a.url = u; pinta(limite); }, function () { tira(a); pinta('Não consegui abrir essa imagem. Tente em PNG ou JPG.'); });
    });
    pinta(limite);
  }
  // Alguns navegadores só entregam a imagem copiada em items
  function coladas(dt) {
    var fs = Array.prototype.filter.call(dt.files || [], IM.ehImagem);
    if (!fs.length) Array.prototype.forEach.call(dt.items || [], function (i) { var f = i.kind === 'file' && i.getAsFile(); if (IM.ehImagem(f)) fs.push(f); });
    return fs;
  }
  function comArquivo(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') > -1; }
  function abre() { escolhe.click(); }
  if (o.botao) o.botao.onclick = abre;
  escolhe.onchange = function () { anexa(escolhe.files); escolhe.value = ''; ta.focus(); };
  // Colar vale na página toda, menos com outro campo em foco ou uma janela aberta
  document.addEventListener('paste', function (e) {
    var campo = e.target.closest && e.target.closest('input,textarea,select,[contenteditable]');
    if (!o.form.isConnected || !e.clipboardData || (campo && campo !== ta) || document.querySelector('dialog[open]')) return;
    var fs = coladas(e.clipboardData);
    if (fs.length) { e.preventDefault(); anexa(fs, true); ta.focus(); }
  });
  // Arrastando um arquivo sobre a página: a tela avisa que ele será usado no chat. Dá para soltar em qualquer lugar.
  var tela = null, some = 0;
  function vale(e) { return o.form.isConnected && !document.querySelector('dialog[open]') && comArquivo(e); }
  function escondeTela() { clearTimeout(some); if (tela) { tela.remove(); tela = null; } }
  function mostraTela(dt) {
    clearTimeout(some); if (tela) return;
    // Antes de soltar, o navegador só conta o tipo do arquivo (alguns, nem isso)
    var tipos = Array.prototype.filter.call(dt.items || [], function (i) { return i.kind === 'file' && i.type; }).map(function (i) { return i.type; });
    var serve = !tipos.length || tipos.some(function (t) { return /^image\//.test(t); }), cx = cria('div', 'ch-solta-caixa');
    tela = cria('div', 'ch-solta' + (serve ? '' : ' nao')); tela.setAttribute('role', 'status');
    cx.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3.5"/><circle cx="8.6" cy="9.4" r="1.7"/><path d="m3.6 17 4.6-4.4a2 2 0 0 1 2.7 0l2.3 2.1 1.8-1.7a2 2 0 0 1 2.7 0l3 2.8"/></svg>';
    cx.append(cria('b', '', serve ? o.suporte ? 'Solte para enviar ao suporte' : 'Solte para usar no chat' : 'Aqui entram só imagens'),
      cria('span', '', serve ? 'A imagem vai junto com a sua mensagem. Até ' + IM.MAX + ' por vez.' : dica));
    tela.appendChild(cx); document.body.appendChild(tela);
  }
  addEventListener('dragover', function (e) { if (vale(e)) { e.preventDefault(); mostraTela(e.dataTransfer); } });
  // Só esconde se o arquivo saiu mesmo da janela: passar de um elemento para outro também avisa "saiu"
  addEventListener('dragleave', function (e) { if (tela && !e.relatedTarget) { clearTimeout(some); some = setTimeout(escondeTela, 120); } });
  addEventListener('drop', function (e) { escondeTela(); if (vale(e)) { e.preventDefault(); anexa(e.dataTransfer.files); ta.focus(); } });
  return {
    abre: abre,
    tem: function () { return lista.length > 0; },
    // Todas já reduzidas: dá para enviar
    prontos: function () { return lista.every(function (a) { return a.url; }); },
    esvazia: function () { var us = lista.map(function (a) { return a.url; }); lista = []; pinta(); return us; },
    // O envio falhou: as imagens voltam para a caixa, antes das anexadas enquanto isso
    devolve: function (us) { lista = us.map(function (u) { return { url: u, nome: 'Imagem' }; }).concat(lista).slice(0, IM.MAX); pinta(); },
  };
}

const css = `
.ch-caixa{flex-wrap:wrap}
.ch-anexos{display:flex;flex-wrap:wrap;gap:var(--s-2);width:100%;padding:4px 4px 2px}
.ch-anexos[hidden]{display:none}
.ch-anexo{display:flex;align-items:center;gap:10px;min-width:0;max-width:min(280px,100%);padding:6px;border-radius:var(--r-card);background:var(--bg-elev-2)}
.ch-anexo-foto{flex:none;width:48px;height:48px;overflow:hidden;border-radius:var(--r-botao);background:var(--bg)}
.ch-anexo-foto img{width:100%;height:100%;object-fit:cover;display:block}
.ch-anexo-txt{flex:1;min-width:0}
.ch-anexo-txt :is(b,small){display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:500;line-height:18px;color:var(--text-forte)}.ch-anexo-txt small{font-weight:400;color:var(--text-2)}
.ch-anexo button{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;color:var(--text-2)}
.ch-anexo button:hover{background:var(--bg-modal);color:var(--text-forte)}
.ch-anexo button .ic{width:15px;height:15px}
.ch-anexo button:focus-visible{outline:none;box-shadow:var(--anel-foco)}
.ch-solta{position:fixed;inset:0;z-index:120;display:grid;place-items:center;padding:var(--s-4);background:color-mix(in srgb,var(--bg-fundo) 78%,transparent);pointer-events:none;animation:ch-solta-entra var(--dur-botao) var(--ease-entrada)}
.ch-solta-caixa{display:flex;flex-direction:column;align-items:center;gap:var(--s-1);width:min(420px,100%);box-sizing:border-box;padding:var(--s-6) var(--s-5);border:1.5px dashed var(--azul);border-radius:var(--r-moldura);background:var(--bg-modal);text-align:center}
.ch-solta-caixa svg{width:40px;height:40px;margin-bottom:var(--s-2);color:var(--azul-ceu)}
.ch-solta-caixa b{color:var(--text-forte);font-size:18px;font-weight:600;line-height:26px}.ch-solta-caixa span{color:var(--text-2);text-wrap:balance;font-size:var(--t-apoio);line-height:var(--t-apoio-lh)}
.ch-solta.nao .ch-solta-caixa{border-color:var(--text-3)}.ch-solta.nao svg{color:var(--text-3)}
@keyframes ch-solta-entra{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.ch-solta{animation:none}}
.ch-anexo-aviso{align-self:center;margin:0 4px;color:var(--text-3);font-size:var(--t-apoio)}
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

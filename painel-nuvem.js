// Vídeos na conta: cada página do painel guarda os vídeos no IndexedDB 'perseu-videos' (rápido, funciona sem rede)
// e este script mantém uma cópia na conta (/api/videos, ver videos.js), para eles aparecerem em qualquer navegador.
//   window.perseuNuvem.salva(lista)  depois de mudar nome, agenda ou publicação
//   window.perseuNuvem.sobe(video)   vídeo novo: sobe o arquivo e a capa; diz se chegou à conta (true ou false)
//   window.perseuNuvem.pendentes(ms) espera até ms os envios que faltam; devolve os que não chegaram: [{ nome, motivo }]
//   window.perseuNuvem.apaga(ids)    vídeo excluído
//   window.perseuNuvem.url(video)    endereço para tocar (o arquivo local ou o da conta)
//   window.perseuNuvem.arquivo(v)    o arquivo do vídeo, baixado da conta se este navegador não tem
//   window.perseuNuvem.sincroniza()  relê a conta (o Perseu mudou a agenda pelo chat)
// Ao abrir a página, traz da conta o que falta aqui (só a capa; o vídeo baixa quando alguém toca ou publica),
// sobe o que só existe aqui e avisa com o evento 'perseu:videos'.
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const MAX_NUVEM = 50 * 1048576; // o mesmo limite de videos.js (plano grátis do Supabase)

function cliente(DONO, API, MAX) {
  var fila = Promise.resolve(), LOCAL = ['id', 'dono', 'nuvem', 'remoto', 'capaV'], subindo = {};
  function pede(corpo) {
    var p = fila.then(function () {
      return fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    });
    fila = p.catch(function () {});
    return p;
  }
  function db() {
    return new Promise(function (ok, falha) {
      if (!window.indexedDB) return falha(new Error('sem indexedDB'));
      var r = indexedDB.open('perseu-videos', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('videos', { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { falha(r.error); };
    });
  }
  function loja(modo, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, falha) {
        var t = d.transaction('videos', modo), q = fn(t.objectStore('videos'));
        t.oncomplete = function () { d.close(); ok(q && q.result); };
        t.onerror = t.onabort = function () { d.close(); falha(t.error); };
      });
    });
  }
  function grava(l) { return loja('readwrite', function (o) { l.forEach(function (v) { o.put(v); }); }); }
  // O que vai para a conta: tudo menos os arquivos
  function dados(v) {
    var o = {};
    for (var k in v) if (!(v[k] instanceof Blob) && k !== 'dono' && k !== 'nuvem' && k !== 'remoto') o[k] = v[k];
    if (v.arquivo) o.tipo = v.arquivo.type || 'video/mp4';
    if (v.capa instanceof Blob) o.capaTipo = v.capa.type;
    return o;
  }
  function poe(url, blob) {
    return fetch(url, { method: 'PUT', headers: { 'content-type': blob.type || 'application/octet-stream' }, body: blob })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); });
  }
  function salva(l) {
    var vai = (l || []).filter(function (v) { return v && v.nuvem; });
    if (!vai.length) return Promise.resolve();
    var agora = Date.now();
    vai.forEach(function (v) { v.mudou = agora; });
    return grava(vai).then(function () { return pede({ salva: vai.map(dados) }); }).catch(function () {});
  }
  function sobe(v) {
    if (!v || !v.arquivo || v.nuvem) return Promise.resolve(true);
    if (v.arquivo.size > MAX) return Promise.resolve(false);
    // Um envio por vídeo: a página e a sincronização podem pedir o mesmo
    if (subindo[v.id]) return subindo[v.id];
    var capa = v.capa instanceof Blob ? v.capa : null;
    return subindo[v.id] = pede({ envio: { id: v.id, tamanho: v.arquivo.size, tipo: v.arquivo.type || 'video/mp4', capaTipo: capa ? capa.type : '' } })
      .then(function (e) {
        return poe(e.video, v.arquivo).then(function () { return capa && e.capa ? poe(e.capa, capa).then(function () { return true; }, function () { return false; }) : false; });
      })
      .then(function (comCapa) {
        var o = dados(v);
        if (!comCapa) delete o.capaTipo;
        o.mudou = Date.now();
        return pede({ salva: [o] }).then(function () { v.nuvem = 1; v.mudou = o.mudou; return grava([v]); });
      })
      .then(function () { return true; }, function () { return false; })
      .then(function (ok) { delete subindo[v.id]; return ok; });
  }
  function pendentes(ms) {
    var fim = Date.now() + ms;
    return loja('readonly', function (o) { return o.getAll(); }).then(function (l) {
      var falta = (l || []).filter(function (v) { return v && v.dono === DONO && v.arquivo && !v.nuvem && !v.publicado; });
      return Promise.all(falta.map(function (v) {
        var nome = v.titulo || v.nome || 'vídeo';
        if (v.arquivo.size > MAX) return { nome: nome, motivo: 'grande' };
        return Promise.race([
          sobe(v).then(function (ok) { return ok ? null : { nome: nome, motivo: 'falhou' }; }),
          new Promise(function (ok) { setTimeout(function () { ok({ nome: nome, motivo: 'enviando' }); }, Math.max(0, fim - Date.now())); }),
        ]);
      }));
    }).then(function (l) { return l.filter(Boolean); }, function () { return []; });
  }
  function apaga(ids) { return ids && ids.length ? pede({ apaga: ids }).catch(function () {}) : Promise.resolve(); }
  function url(v) { return v.arquivo ? null : API + '?ver=' + encodeURIComponent(v.id); }
  function arquivo(v) {
    if (v.arquivo) return Promise.resolve(v.arquivo);
    return fetch(url(v)).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
      .then(function (b) { v.arquivo = b; delete v.remoto; return grava([v]).catch(function () {}).then(function () { return b; }); });
  }
  function capaDe(id) {
    return fetch(API + '?capa=' + encodeURIComponent(id)).then(function (r) { return r.ok ? r.blob() : null; }).catch(function () { return null; });
  }

  // Junta a conta com este navegador: o que mudou por último vale
  function sincroniza() {
    return Promise.all([
      fetch(API, { headers: { accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }),
      loja('readonly', function (o) { return o.getAll(); }),
    ]).then(function (res) {
      var conta = (res[0] && res[0].videos) || [], aqui = {}, naConta = {}, muda = [], tira = [], novos = [];
      (res[1] || []).forEach(function (v) { if (v && v.dono === DONO) aqui[v.id] = v; });
      conta.forEach(function (s) {
        naConta[s.id] = 1;
        var l = aqui[s.id];
        if (!l) novos.push(s);
        else if ((s.mudou || 0) > (l.mudou || 0)) {
          Object.keys(l).forEach(function (k) { if (!(k in s) && !(l[k] instanceof Blob) && LOCAL.indexOf(k) < 0) delete l[k]; });
          Object.keys(s).forEach(function (k) { l[k] = s[k]; });
          l.nuvem = 1; muda.push(l);
        }
        else if (!l.nuvem) { l.nuvem = 1; muda.push(l); }
      });
      Object.keys(aqui).forEach(function (id) { if (aqui[id].nuvem && !naConta[id]) tira.push(id); });
      return Promise.all(novos.map(function (s) {
        return (s.capaExt ? capaDe(s.id) : Promise.resolve(null)).then(function (c) {
          var v = { dono: DONO, nuvem: 1, remoto: 1 };
          Object.keys(s).forEach(function (k) { v[k] = s[k]; });
          if (c) { v.capa = c; v.capaV = 2; }
          muda.push(v);
        });
      })).then(function () {
        if (!muda.length && !tira.length) return false;
        return loja('readwrite', function (o) { muda.forEach(function (v) { o.put(v); }); tira.forEach(function (id) { o.delete(id); }); }).then(function () { return true; });
      }).then(function (mudou) {
        if (mudou) { dispatchEvent(new Event('perseu:videos')); dispatchEvent(new Event('perseu:passos')); }
        // O que só existe neste navegador (vídeos de antes desta versão ou envios que falharam) sobe por trás, um de cada vez
        var falta = Object.keys(aqui).map(function (id) { return aqui[id]; }).filter(function (v) { return !v.nuvem && !naConta[v.id] && v.arquivo && v.arquivo.size <= MAX; });
        return falta.reduce(function (p, v) { return p.then(function () { return sobe(v); }); }, Promise.resolve());
      });
    }).catch(function () {});
  }

  window.perseuNuvem = { salva: salva, sobe: sobe, apaga: apaga, url: url, arquivo: arquivo, sincroniza: sincroniza, pendentes: pendentes };
  if (document.readyState === 'complete') setTimeout(sincroniza, 300);
  else addEventListener('load', function () { setTimeout(sincroniza, 300); });
}

const script = (email, base) => `(${cliente})(${J(String(email || ''))},${J(base === '/painel' ? '/api/videos' : '/api/videos-previa')},${MAX_NUVEM});`;

module.exports = { script, MAX_NUVEM };

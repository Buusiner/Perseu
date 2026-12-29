// Vídeos na conta: cada página do painel guarda os vídeos no IndexedDB 'perseu-videos' (rápido, funciona sem rede)
// e este script mantém uma cópia na conta (/api/videos, ver videos.js), para eles aparecerem em qualquer navegador.
//   window.perseuNuvem.salva(lista)  depois de mudar nome, agenda ou publicação; diz se chegou à conta (true ou false).
//                                    O que não chegou (v.falta) vai de novo na próxima sincronização
//   window.perseuNuvem.sobe(video)   vídeo novo: sobe o arquivo e a capa; diz se chegou à conta (true ou false)
//   window.perseuNuvem.pendentes(ms) espera até ms os envios que faltam; devolve os que não chegaram: [{ nome, motivo }]
//   window.perseuNuvem.apaga(ids)    vídeo excluído
//   window.perseuNuvem.url(video)    endereço para tocar (o arquivo local ou o da conta)
//   window.perseuNuvem.arquivo(v)    o arquivo do vídeo, baixado da conta se este navegador não tem
//   window.perseuNuvem.envio(v)      em que pé está o vídeo que ainda não chegou: { curto, longo, erro } ou null; muda com 'perseu:envio'
//   window.perseuNuvem.andamento()   o mesmo, do vídeo que está ficando leve ou subindo agora
//   window.perseuNuvem.motivo(m)     a explicação de um erro de arquivo()
//   window.perseuNuvem.sincroniza()  relê a conta (o Perseu mudou a agenda pelo chat)
// Ao abrir a página, traz da conta o que falta aqui (só a capa; o vídeo baixa quando alguém toca ou publica),
// sobe o que só existe aqui (o que passa do limite fica leve antes, em /assets/video-leve.js) e avisa com o evento 'perseu:videos'.
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const MAX_NUVEM = 50 * 1048576; // o mesmo limite de videos.js (plano grátis do Supabase)
const MAX_ENTRADA = 500 * 1048576; // o que a pessoa pode escolher: acima de MAX_NUVEM, o vídeo fica leve antes de subir

function cliente(DONO, API, MAX) {
  var fila = Promise.resolve(), LOCAL = ['id', 'dono', 'nuvem', 'remoto', 'capaV', 'falta'], subindo = {}, envios = {};
  var ERROS = {
    longo: 'Este vídeo é longo demais para caber em 50 MB com boa qualidade. Envie um de até 5 minutos.',
    formato: 'Este navegador não conseguiu deixar o vídeo leve. Envie em MP4 (H.264) ou use o Chrome atualizado.',
    falhou: 'O vídeo não chegou à sua conta. Confira a internet e recarregue a página para tentar de novo.',
  };
  function marca(id, e) { if (e) envios[id] = e; else delete envios[id]; dispatchEvent(new CustomEvent('perseu:envio', { detail: id })); }
  function texto(e) {
    if (!e) return null;
    if (e.erro) return { curto: 'Fora da sua conta', longo: ERROS[e.erro], erro: e.erro };
    if (e.pct == null) return { curto: 'Enviando…', longo: 'Enviando para a sua conta' };
    return { curto: 'Otimizando ' + e.pct + '%', longo: 'Deixando o vídeo mais leve: ' + e.pct + '%' };
  }
  function envio(v) { return v && v.arquivo && !v.nuvem ? texto(envios[v.id]) : null; }
  function andamento() { return texto(Object.keys(envios).map(function (id) { return envios[id]; }).filter(function (e) { return !e.erro; })[0]); }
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
  // Muda só estes campos no vídeo guardado: enquanto ele ficava leve ou subia, a pessoa pode ter mudado o resto. Diz como ele ficou.
  function ajusta(v, campos) {
    var fica = null;
    return loja('readwrite', function (o) {
      o.get(v.id).onsuccess = function (e) { fica = e.target.result; if (fica) o.put(Object.assign(fica, campos)); };
    }).then(function () { if (!fica) throw Object.assign(new Error('vídeo excluído'), { motivo: 'excluido' }); Object.assign(v, campos); return fica; });
  }
  function trabalha(v) {
    return new Promise(function (ok, falha) {
      var w = new Worker('/assets/video-leve.js');
      function fim(motivo, video) { w.terminate(); if (video) ok(video); else falha(Object.assign(new Error(motivo), { motivo: motivo })); }
      w.onmessage = function (e) { if (e.data.pct != null) marca(v.id, { pct: e.data.pct }); else fim(e.data.motivo, e.data.video); };
      w.onerror = function () { fim('formato'); };
      w.postMessage({ arquivo: v.arquivo, max: MAX });
    });
  }
  // Um vídeo por vez, também entre abas: outra aba pode já ter deixado este leve
  function deixaLeve(v) {
    if (v.arquivo.size <= MAX) return Promise.resolve();
    marca(v.id, { pct: 0 });
    function faz() {
      return ajusta(v, {}).then(function (a) {
        if (a.nuvem || a.arquivo.size <= MAX) { v.arquivo = a.arquivo; v.nome = a.nome; v.tamanho = a.tamanho; if (a.nuvem) v.nuvem = 1; return; }
        return trabalha(v).then(function (leve) { return ajusta(v, { arquivo: leve, tamanho: leve.size, nome: String(v.nome || 'video').replace(/\.\w{2,5}$/, '') + '.mp4' }); })
          .then(function () { dispatchEvent(new Event('perseu:videos')); }); // a página troca a cópia com o arquivo grande
      });
    }
    return navigator.locks ? navigator.locks.request('perseu-video-leve', faz) : faz();
  }
  // O que vai para a conta: tudo menos os arquivos
  function dados(v) {
    var o = {};
    for (var k in v) if (!(v[k] instanceof Blob) && k !== 'dono' && k !== 'nuvem' && k !== 'remoto' && k !== 'falta') o[k] = v[k];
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
    if (!vai.length) return Promise.resolve(true);
    var agora = Date.now();
    vai.forEach(function (v) { v.mudou = agora; delete v.falta; });
    return grava(vai).then(function () { return pede({ salva: vai.map(dados) }); }).then(function () { return true; }, function () {
      vai.forEach(function (v) { v.falta = 1; });
      return grava(vai).then(function () { return false; }, function () { return false; });
    });
  }
  function envia(v) {
    var capa = v.capa instanceof Blob ? v.capa : null;
    marca(v.id, {});
    return pede({ envio: { id: v.id, tamanho: v.arquivo.size, tipo: v.arquivo.type || 'video/mp4', capaTipo: capa ? capa.type : '' } })
      .then(function (e) {
        return poe(e.video, v.arquivo).then(function () { return capa && e.capa ? poe(e.capa, capa).then(function () { return true; }, function () { return false; }) : false; });
      })
      .then(function (comCapa) {
        var leve = { arquivo: v.arquivo, tamanho: v.arquivo.size, nome: v.nome };
        return ajusta(v, leve).then(function (atual) {
          var o = dados(atual);
          if (!comCapa) delete o.capaTipo;
          o.mudou = Date.now();
          return pede({ salva: [o] }).then(function () { return ajusta(v, Object.assign({ nuvem: 1, mudou: o.mudou }, leve)); });
        });
      });
  }
  function sobe(v) {
    if (!v || !v.arquivo || v.nuvem) return Promise.resolve(true);
    // Um envio por vídeo: a página e a sincronização podem pedir o mesmo
    if (subindo[v.id]) return subindo[v.id];
    return subindo[v.id] = deixaLeve(v).then(function () { return v.nuvem ? null : envia(v); })
      .then(function () { marca(v.id); dispatchEvent(new Event('perseu:videos')); return true; }, function (e) {
        if (e && e.motivo === 'excluido') { marca(v.id); return true; }
        marca(v.id, { erro: (e && e.motivo) || 'falhou' }); return false;
      })
      .then(function (ok) { delete subindo[v.id]; return ok; });
  }
  function pendentes(ms) {
    var fim = Date.now() + ms;
    return loja('readonly', function (o) { return o.getAll(); }).then(function (l) {
      var falta = (l || []).filter(function (v) { return v && v.dono === DONO && v.arquivo && !v.nuvem && !v.publicado; });
      return Promise.all(falta.map(function (v) {
        var nome = v.titulo || v.nome || 'vídeo';
        return Promise.race([
          sobe(v).then(function (ok) { return ok ? null : { nome: nome, motivo: (envios[v.id] || {}).erro || 'falhou' }; }),
          new Promise(function (ok) { setTimeout(function () { ok({ nome: nome, motivo: (envios[v.id] || {}).pct == null ? 'enviando' : 'otimizando' }); }, Math.max(0, fim - Date.now())); }),
        ]);
      }));
    }).then(function (l) { return l.filter(Boolean); }, function () { return []; });
  }
  function apaga(ids) { return ids && ids.length ? pede({ apaga: ids }).catch(function () {}) : Promise.resolve(); }
  function url(v) { return v.arquivo ? null : API + '?ver=' + encodeURIComponent(v.id); }
  function arquivo(v) {
    if (v.arquivo) return deixaLeve(v).then(function () { if (!subindo[v.id]) marca(v.id); return v.arquivo; }, function (e) { marca(v.id, { erro: e.motivo || 'falhou' }); throw e; });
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
      var conta = (res[0] && res[0].videos) || [], aqui = {}, naConta = {}, muda = [], tira = [], novos = [], faltou = [];
      (res[1] || []).forEach(function (v) { if (v && v.dono === DONO) aqui[v.id] = v; });
      conta.forEach(function (s) {
        naConta[s.id] = 1;
        var l = aqui[s.id];
        if (!l) novos.push(s);
        else if ((s.mudou || 0) > (l.mudou || 0)) {
          Object.keys(l).forEach(function (k) { if (!(k in s) && !(l[k] instanceof Blob) && LOCAL.indexOf(k) < 0) delete l[k]; });
          Object.keys(s).forEach(function (k) { l[k] = s[k]; });
          l.nuvem = 1; delete l.falta; muda.push(l);
        }
        else if (l.falta) faltou.push(l);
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
        salva(faltou);
        if (mudou) { dispatchEvent(new Event('perseu:videos')); dispatchEvent(new Event('perseu:passos')); }
        // O que só existe neste navegador (vídeos de antes desta versão ou envios que falharam) sobe por trás, um de cada vez
        var falta = Object.keys(aqui).map(function (id) { return aqui[id]; }).filter(function (v) { return !v.nuvem && !naConta[v.id] && v.arquivo; });
        return falta.reduce(function (p, v) { return p.then(function () { return sobe(v); }); }, Promise.resolve());
      });
    }).catch(function () {});
  }

  window.perseuNuvem = { salva: salva, sobe: sobe, apaga: apaga, url: url, arquivo: arquivo, sincroniza: sincroniza, pendentes: pendentes, envio: envio, andamento: andamento, motivo: function (m) { return ERROS[m] || ERROS.falhou; } };
  if (document.readyState === 'complete') setTimeout(sincroniza, 300);
  else addEventListener('load', function () { setTimeout(sincroniza, 300); });
  addEventListener('online', sincroniza);
}

const script = (email, base) => `(${cliente})(${J(String(email || ''))},${J(base === '/painel' ? '/api/videos' : '/api/videos-previa')},${MAX_NUVEM});`;

module.exports = { script, MAX_NUVEM, MAX_ENTRADA };

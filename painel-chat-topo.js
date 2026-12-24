// O botão do topo da conversa (#ch-tit) mostra o que a IA está fazendo, enquanto ela faz:
// pensando, procurando nos vídeos da conta, vendo a imagem enviada ou o vídeo citado, escrevendo.
// O vídeo de que a pessoa fala aparece no topo, com a capa, e continua ali enquanto a conversa estiver aberta.
// topo() roda no navegador (vai para a página com toString): recebe a config do chat e o botão do topo.
function topo(C, tit) {
  var txt = tit.querySelector('#ch-tit-txt'), titulo = txt.textContent, el = function (t, c) { var e = document.createElement(t); if (c) e.className = c; return e; };
  var capas = el('span', 'ch-tit-capas'), aviso = el('span', 'ch-tit-aviso');
  aviso.setAttribute('role', 'status'); tit.parentNode.appendChild(aviso);
  tit.insertBefore(capas, txt);
  var lista = null, segura = 0;

  // Os vídeos da conta (a mesma lista da página Vídeos).
  function busca() {
    return fetch(C.videos, { headers: { accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('vídeos ' + r.status); return r.json(); })
      .then(function (j) { return Array.isArray(j.videos) ? j.videos : []; });
  }
  function videos() {
    if (!lista) lista = busca().catch(function () { lista = null; return []; });
    return lista;
  }
  var limpa = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\.(mp4|mov|webm)$/, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
  var falaDeVideo = function (t) { return /\bv[ií]deos?\b/i.test(t); };
  // Os vídeos citados na mensagem: pelo nome do arquivo ou pelo título; "último vídeo" é o mais recente;
  // se a pessoa fala de vídeo e a conta só tem um, é ele.
  function citados(texto, vs) {
    var t = ' ' + limpa(texto) + ' ';
    var achados = vs.filter(function (v) {
      return [v.nome, v.titulo].some(function (n) { n = limpa(n); return n.length >= 3 && t.indexOf(' ' + n + ' ') > -1; });
    });
    if (!achados.length && /\bultimo video\b/.test(t)) achados = vs.slice().sort(function (a, b) { return (b.criado || 0) - (a.criado || 0); }).slice(0, 1);
    if (!achados.length && falaDeVideo(texto) && vs.length === 1) achados = vs.slice();
    return achados;
  }

  function capa(v) {
    var c = el('span', 'ch-tit-capa');
    c.title = v.titulo || v.nome || 'Vídeo';
    if (v.capaExt && !v.semCapa) { var im = el('img'); im.alt = ''; im.src = C.videos + '?capa=' + encodeURIComponent(v.id); im.onerror = function () { im.remove(); }; c.appendChild(im); }
    return c;
  }
  function mostraCapas(vs) {
    capas.replaceChildren.apply(capas, vs.map(capa));
    tit.classList.toggle('com-video', vs.length > 0);
  }
  // estado: '' (parado), 'pensa', 'procura', 've', 'agenda', 'escreve'
  function estado(e, texto) {
    tit.dataset.ia = e;
    txt.textContent = e ? texto : titulo;
    aviso.textContent = e ? texto : '';
  }
  var nome = function (v) { return '“' + String(v.titulo || v.nome || 'vídeo').replace(/\.(mp4|mov|webm)$/i, '') + '”'; };

  return {
    // A lista de agora, para o menu do +. Rejeita se não deu para ler.
    videos: function () { return busca().then(function (vs) { lista = Promise.resolve(vs); return vs; }); },
    // Antes de pedir a resposta: procura o vídeo citado e devolve os ids que a IA deve conhecer.
    comeca: function (texto, comImagem, jaVistos) {
      estado('pensa', 'Pensando');
      lista = null; // a cada mensagem, a lista do momento (um vídeo pode ter chegado depois de abrir a conversa)
      return videos().then(function (vs) {
        var guardados = vs.filter(function (v) { return (jaVistos || []).indexOf(v.id) > -1; });
        if (!falaDeVideo(texto) && !vs.some(function (v) { return citados(texto, [v]).length; })) {
          mostraCapas(guardados);
          if (comImagem) estado('ve', 'Vendo a imagem');
          return guardados.map(function (v) { return v.id; });
        }
        estado('procura', 'Procurando nos seus vídeos');
        var achados = citados(texto, vs), ordem = function (v) { var i = (jaVistos || []).indexOf(v.id); return i < 0 ? 99 : i; };
        // Nomes iguais: fica só o que a pessoa escolheu ou viu por último nesta conversa
        var gemeo = function (v) { return achados.some(function (x) { return x !== v && limpa(x.titulo || x.nome) === limpa(v.titulo || v.nome) && ordem(x) < ordem(v); }); };
        var novos = achados.filter(function (v) { return !gemeo(v); }).sort(function (a, b) { return ordem(a) - ordem(b); });
        var todos = novos.concat(guardados.filter(function (v) { return novos.indexOf(v) < 0 && !gemeo(v); })).slice(0, 3);
        // A resposta já é pedida; o topo segura a busca um instante para dar para ler antes de mostrar o vídeo.
        setTimeout(function () {
          mostraCapas(todos);
          if (tit.dataset.ia === 'procura') estado(novos.length ? 've' : 'pensa', novos.length ? 'Vendo ' + nome(novos[0]) : 'Pensando');
        }, 700);
        return todos.map(function (v) { return v.id; });
      });
    },
    // O Perseu mexeu na agenda: o topo mostra por um instante antes de voltar a escrever.
    agenda: function (ev) {
      segura = Date.now() + 1400;
      estado('agenda', ({ tirou: 'Tirando do calendário ', publicou: 'Publicando ', editou: 'Organizando ' }[ev.acao] || 'Agendando ') + '“' + ev.nome + '”');
    },
    escreve: function () { if (tit.dataset.ia !== 'escreve' && Date.now() > segura) estado('escreve', 'Escrevendo'); },
    termina: function () { estado('', ''); },
    // Ao abrir uma conversa que já falou de vídeos, eles voltam para o topo.
    lembra: function (ids) {
      if (ids && ids.length) videos().then(function (vs) { mostraCapas(vs.filter(function (v) { return ids.indexOf(v.id) > -1; })); });
    },
  };
}

// Os olhos procuram de um lado para o outro, olham para cima pensando e para baixo escrevendo (a boca mexe).
// As capas dos vídeos ficam em pé, como no TikTok, empilhadas ao lado do desenho.
const css = `.ch-tit-aviso{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ch-tit-capas{display:none;align-items:center;flex:none}.ch-tit.com-video .ch-tit-capas{display:flex}
.ch-tit-capa{display:block;width:18px;height:26px;border-radius:5px;overflow:hidden;background:var(--bg-elev-2);box-shadow:0 0 0 1.5px var(--bg-elev);animation:ch-capa-entra var(--dur-card) var(--ease-entrada) both}
.ch-tit-capa+.ch-tit-capa{margin-left:-8px}
.ch-tit-capa img{display:block;width:100%;height:100%;object-fit:cover}
.ch-tit[data-ia=pensa] .bicho .olhos{animation:ch-olho-pensa 1.8s ease-in-out infinite}
.ch-tit[data-ia=procura] .bicho .olhos{animation:ch-olho-procura 1.1s ease-in-out infinite}
.ch-tit[data-ia=ve] .bicho .olhos{animation:ch-olho-ve .5s ease-out both}
.ch-tit[data-ia=agenda] .bicho .olhos{animation:ch-olho-ve .5s ease-out both}
.ch-tit[data-ia=escreve] .bicho .olhos{animation:ch-olho-escreve .4s ease-out both}
.ch-tit[data-ia=escreve] .bicho .boca{animation:ch-boca-fala .32s ease-in-out infinite alternate}
.ch-tit[data-ia]:not([data-ia=""]) #ch-tit-txt{color:var(--text-2);background:linear-gradient(90deg,var(--text-3) 0%,var(--text-forte) 50%,var(--text-3) 100%) 0 0/200% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:ch-brilho 1.6s linear infinite}
@keyframes ch-olho-pensa{0%,100%{transform:translate(2px,-3px)}50%{transform:translate(-3px,-3px)}}
@keyframes ch-olho-procura{0%,100%{transform:translate(-4px,0)}50%{transform:translate(4px,0)}}
@keyframes ch-olho-ve{to{transform:translate(-4px,-1px)}}
@keyframes ch-olho-escreve{to{transform:translate(1px,3px)}}
@keyframes ch-boca-fala{from{transform:scale(1,1)}to{transform:scale(1.15,1.7)}}
@keyframes ch-brilho{to{background-position:-200% 0}}
@keyframes ch-capa-entra{from{opacity:0;transform:translateY(4px) scale(.8)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.ch-tit .bicho :is(.olhos,.boca),.ch-tit-capa{animation:none!important}.ch-tit #ch-tit-txt{animation:none!important;-webkit-text-fill-color:currentColor;background:none}}`;

module.exports = { topo, css };

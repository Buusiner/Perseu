// O que o Perseu está fazendo durante a resposta (/painel/chat): a logo girando enquanto ele pensa, a frase e os
// passos (feito, em andamento, por fazer, com erro), embaixo a linha de status com o tempo correndo e, no fim,
// quanto tempo a resposta levou.
// Tudo vem dos avisos de chat.js ({ tipo: 'plano' } e { tipo: 'passo' }): a página só desenha o que aconteceu.
// passos() roda no navegador (vai para a página com toString): recebe el() de painel-chat-lista.js e o
// matchMedia de prefers-reduced-motion.
function passos(el, calmo) {
  var ICONE = {
    feito: '<circle cx="10" cy="10" r="8.5" class="pp-cheio"/><path d="m6.4 10.3 2.4 2.4 4.8-5.1" class="pp-marca"/>',
    fazendo: '<circle cx="10" cy="10" r="7.5" class="pp-trilho"/><path d="M10 2.5a7.5 7.5 0 0 1 7.5 7.5" class="pp-arco"/>',
    espera: '<circle cx="10" cy="10" r="7.5" class="pp-traco"/>',
    erro: '<circle cx="10" cy="10" r="7.5" class="pp-borda"/><path d="M10 6.2v4.6M10 13.6v.2" class="pp-alerta"/>',
  };
  ICONE.parou = ICONE.espera;
  var LEITOR = { feito: 'feito', fazendo: 'em andamento', espera: 'por fazer', erro: 'não deu certo', parou: 'parou antes de terminar' };
  var mexe = function (n, q) { if (!calmo.matches) n.animate(q, { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' }); };

  function pinta(li, p, anima) {
    var ic = li.firstChild, tx = ic.nextSibling;
    li.dataset.estado = p.estado;
    ic.innerHTML = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">' + ICONE[p.estado] + '</svg>';
    tx.firstChild.textContent = p.texto;
    tx.lastChild.textContent = ' (' + LEITOR[p.estado] + ')';
    var dt = li.querySelector('.ch-passo-det');
    if (p.detalhe && !dt) li.appendChild(dt = el('span', 'ch-passo-det'));
    if (dt) dt.textContent = p.detalhe || '';
    if (anima) mexe(ic, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }]);
  }
  function linha(p) {
    var li = el('li', 'ch-passo'), tx = el('span', 'ch-passo-tx');
    tx.append(el('span'), el('span', 'ch-so-leitor'));
    li.append(el('span', 'ch-passo-ic'), tx);
    pinta(li, p);
    return li;
  }
  // A frase e a lista ficam soltas, sem moldura, acima do texto da resposta.
  function cartao(frase) {
    var fora = el('div', 'ch-plano'), caixa = el('div', 'ch-plano-caixa'), ol = el('ol', 'ch-passos');
    ol.setAttribute('aria-label', 'Passos');
    if (frase) caixa.appendChild(el('p', 'ch-plano-frase', frase));
    caixa.appendChild(ol); fora.appendChild(caixa);
    return { el: fora, ol: ol };
  }
  var tempo = function (ms, minimo) { var s = Math.max(minimo || 0, Math.floor(ms / 1000)); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + (s % 60) + ' s'; };
  function logo() { var l = el('span', 'ch-logo'); l.setAttribute('aria-hidden', 'true'); return l; }

  return {
    // Enquanto nada chegou: a logo dá voltas com ondas saindo dela, e o leitor de tela ouve quem está pensando.
    pensando: function (quem) {
      var p = el('div', 'ch-pensa'), giro = el('span', 'ch-pensa-logo'), tx = el('span', 'ch-pensa-tx');
      p.setAttribute('role', 'status'); giro.appendChild(logo());
      tx.setAttribute('aria-hidden', 'true'); p.append(giro, tx, el('span', 'ch-so-leitor', quem.charAt(0).toUpperCase() + quem.slice(1) + ' está pensando'));
      return p;
    },
    // Acima da resposta pronta: quanto ela levou. Com passos, o tempo todo; sem, até a primeira palavra chegar.
    levou: function (m) {
      var p = el('p', 'ch-levou');
      p.append(logo(), el('span', '', (m.plano ? 'Trabalhou por ' : 'Pensou por ') + tempo(m.levou, 1)));
      return p;
    },
    // De uma resposta guardada: { frase, passos: [{ texto, estado, detalhe? }] }
    guardado: function (plano) {
      var c = cartao(plano.frase);
      plano.passos.forEach(function (p) { c.ol.appendChild(linha(p)); });
      return c.el;
    },
    // Durante a resposta: w é a mensagem e inicio, quando o pedido saiu (o tempo conta dali).
    aoVivo: function (w, inicio) {
      var dados = null, itens = {}, c = null, status = null, txt = null, rel = 0, quanto = null;
      function contaTempo() { quanto.textContent = tempo(Date.now() - inicio); }
      // A linha de status diz o passo em andamento; o tempo fica fora do que o leitor de tela anuncia.
      function linhaStatus() {
        status = el('p', 'ch-status'); status.setAttribute('role', 'status');
        txt = el('span'); quanto = el('span', 'ch-status-tempo'); quanto.setAttribute('aria-hidden', 'true');
        status.append(logo(), txt, quanto); w.appendChild(status);
        contaTempo(); rel = setInterval(contaTempo, 1000);
      }
      function agora() {
        var p = dados.passos.filter(function (x) { return x.estado === 'fazendo'; })[0];
        var t = (p ? p.agora : 'Pensando') + '…';
        if (txt.textContent !== t) txt.textContent = t;
      }
      return {
        plano: function (ev) {
          if (!c) {
            dados = { frase: ev.frase, passos: [] }; c = cartao(ev.frase);
            w.insertBefore(c.el, w.firstChild); mexe(c.el, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }]);
            linhaStatus();
          }
          (ev.passos || []).forEach(function (p) {
            var d = { id: p.id, texto: p.texto, agora: p.agora, estado: 'espera' };
            dados.passos.push(d); c.ol.appendChild(itens[p.id] = linha(d));
          });
          agora();
        },
        passo: function (ev) {
          var d = dados && dados.passos.filter(function (x) { return x.id === ev.id; })[0];
          if (!d || !LEITOR[ev.estado]) return;
          d.estado = ev.estado;
          ['texto', 'agora', 'detalhe'].forEach(function (k) { if (ev[k]) d[k] = ev[k]; });
          pinta(itens[d.id], d, true); agora();
        },
        // A resposta acabou: a linha de status sai e o que ficou sem terminar é marcado. Devolve o cartão para guardar.
        fim: function () {
          clearInterval(rel); if (status) status.remove();
          if (!dados) return null;
          return {
            frase: dados.frase,
            passos: dados.passos.map(function (d) {
              if (d.estado === 'fazendo' || d.estado === 'espera') { d.estado = 'parou'; pinta(itens[d.id], d); }
              return { texto: d.texto, estado: d.estado, detalhe: d.detalhe };
            }),
          };
        },
      };
    },
  };
}

// Tudo na cor do agente da conversa (--cor-ia, de painel-chat.js); sem agente, no azul do Perseu.
// Feito, cheio; em andamento, um arco que gira; por fazer, tracejado. O texto apaga um tom quando o passo termina.
// A logo do Perseu (o redemoinho) gira e respira enquanto ele pensa.
const SIMBOLO = require('./arquivo')('/assets/perseu-simbolo-azul.png');
const css = `
.ch-ia>[hidden]{display:none}
.ch-plano,.ch-status{align-self:stretch;min-width:0}
.ch-plano-frase{margin:0 0 var(--s-2);color:var(--fala-texto);font-size:var(--t-corpo);line-height:24px;overflow-wrap:anywhere}
.ch-passos{display:flex;flex-direction:column;gap:var(--s-1);margin:0;padding:0;list-style:none}
.ch-passo{display:grid;grid-template-columns:20px minmax(0,1fr);column-gap:var(--s-2);align-items:start;font-size:var(--t-apoio);line-height:20px;color:var(--text-3)}
.ch-passo-ic{display:block;width:20px;height:20px}.ch-passo-ic svg{display:block;width:20px;height:20px}
.ch-passo-tx{overflow-wrap:anywhere}
.ch-passo-det{grid-column:2;color:var(--text-2);font-size:13px;line-height:18px}
.ch-passo[data-estado=feito]{color:var(--text-2)}
.ch-passo:is([data-estado=fazendo],[data-estado=erro]){color:var(--text-forte)}
.pp-cheio{fill:var(--cor-ia,var(--azul))}.pp-marca{stroke:var(--chat-fundo,var(--bg-fundo));stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pp-trilho{stroke:var(--line-strong);stroke-width:1.8}.pp-arco{stroke:var(--cor-ia,var(--azul));stroke-width:1.8;stroke-linecap:round}
.pp-traco{stroke:var(--text-3);stroke-width:1.5;stroke-dasharray:2.2 2.5}
.pp-borda{stroke:var(--text-2);stroke-width:1.6}.pp-alerta{stroke:var(--text-forte);stroke-width:2;stroke-linecap:round}
.ch-passo[data-estado=fazendo] svg{animation:ch-gira .9s linear infinite}
.ch-so-leitor{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ch-logo{display:block;flex:none;width:22px;height:22px;background:var(--cor-ia,var(--azul));-webkit-mask:url(${SIMBOLO}) center/contain no-repeat;mask:url(${SIMBOLO}) center/contain no-repeat;animation:ch-logo 1.6s cubic-bezier(.45,0,.55,1) infinite}
.ch-pensa{display:flex;align-items:center;height:32px}
.ch-pensa-tx{margin-left:var(--s-2);color:var(--text-2);font-size:var(--t-apoio);font-variant-numeric:tabular-nums}
.ch-pensa-logo{position:relative;display:grid;place-items:center;width:32px;height:32px;margin-left:calc(-1 * var(--s-1))}
.ch-pensa-logo::before,.ch-pensa-logo::after{content:"";position:absolute;inset:6px;border-radius:50%;background:var(--cor-ia,var(--azul));opacity:0;animation:ch-onda 2.4s cubic-bezier(.22,1,.36,1) infinite}
.ch-pensa-logo::after{animation-delay:1.2s}
.ch-pensa .ch-logo{position:relative;animation:ch-redemoinho 2.4s cubic-bezier(.65,0,.35,1) infinite}
.ch-levou{display:flex;align-items:center;gap:var(--s-2);margin:0;color:var(--text-3);font-size:var(--t-apoio);line-height:20px}
.ch-levou .ch-logo{width:16px;height:16px;background:var(--text-3);animation:none}
.ch-status{display:flex;align-items:center;gap:var(--s-2);margin:var(--s-1) 0 0;color:var(--text-2);font-size:var(--t-apoio);line-height:20px}
.ch-status .ch-logo{width:16px;height:16px}
.ch-status-tempo{color:var(--text-3);font-variant-numeric:tabular-nums}.ch-status-tempo::before{content:"·";margin-right:var(--s-2)}
@keyframes ch-gira{to{transform:rotate(360deg)}}
@keyframes ch-onda{0%{opacity:.3;transform:scale(.4)}100%{opacity:0;transform:scale(1.7)}}
@keyframes ch-redemoinho{0%{transform:rotate(0) scale(.88)}45%{transform:rotate(320deg) scale(1.08)}60%{transform:rotate(352deg) scale(.96)}75%,100%{transform:rotate(360deg) scale(.88)}}
@keyframes ch-logo{0%{transform:rotate(0) scale(.82);opacity:.75}50%{transform:rotate(180deg) scale(1);opacity:1}100%{transform:rotate(360deg) scale(.82);opacity:.75}}
@media (prefers-reduced-motion:reduce){.ch-passo svg,.ch-logo,.ch-pensa-logo::before,.ch-pensa-logo::after{animation:none!important}}`;

module.exports = { passos, css };

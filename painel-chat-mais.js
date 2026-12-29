// O menu do + na caixa do chat: imagens, vídeos da conta, envio de vídeo, comandos prontos e a publicação pelos agentes.
// Vídeos e comandos abrem no mesmo lugar, com a volta no topo: assim cabe também no celular.
const SVG = (d) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  clipe: SVG('<path d="m20 11.5-8.2 8.2a5 5 0 0 1-7.1-7.1l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.7"/>'),
  video: SVG('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10.2 9.2 4.6 2.8-4.6 2.8Z"/>'),
  sobe: SVG('<path d="M12 15.5V4M7.5 8.5 12 4l4.5 4.5M4 15.5V18a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 18v-2.5"/>'),
  barra: SVG('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m14 8-4 8"/>'),
  escudo: SVG('<path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6Z"/><path d="m9 12 2.2 2.2L15.2 10"/>'),
  vai: SVG('<path d="m9.5 6 6 6-6 6"/>'),
  volta: SVG('<path d="m14.5 6-6 6 6 6"/>'),
};

const html = ({ base }) => `
          <div class="ch-menu ch-mais-menu" role="menu" aria-label="Adicionar à conversa" hidden>
            <div data-painel="inicio">
              <button type="button" role="menuitem" data-faz="imagens">${IC.clipe}<span>Adicionar imagens</span><kbd></kbd></button>
              <button type="button" role="menuitem" data-abre="videos" aria-haspopup="menu">${IC.video}<span>Usar um vídeo seu</span>${IC.vai}</button>
              <a role="menuitem" href="${base}/videos?enviar=1" target="_blank" rel="noopener" title="Abre em outra aba">${IC.sobe}<span>Enviar vídeo novo</span></a>
              <button type="button" role="menuitem" data-abre="comandos" aria-haspopup="menu">${IC.barra}<span>Comandos</span><kbd>/</kbd>${IC.vai}</button>
              <button type="button" role="menuitem" data-faz="permissao">${IC.escudo}<span>Publicação pelos agentes</span><small></small></button>
            </div>
            <div data-painel="videos" hidden><button type="button" role="menuitem" class="ch-mais-volta" data-abre="inicio">${IC.volta}<span>Seus vídeos</span></button><div class="ch-mais-lista"></div></div>
            <div data-painel="comandos" hidden><button type="button" role="menuitem" class="ch-mais-volta" data-abre="inicio">${IC.volta}<span>Comandos</span></button><div class="ch-mais-lista"></div></div>
          </div>`;

// Roda no navegador. o = { menu, botao, el, api (dos vídeos), videos(), imagens(), permissao(), liberada(), usaVideo(v), escreve(texto) }
function mais(o) {
  // Cada comando só escreve o pedido na caixa: a pessoa muda o que quiser e envia
  var COMANDOS = [
    ['Agendar um vídeo', 'Agende o meu último vídeo para amanhã às 19:00.'],
    ['Publicar agora', 'Publique o meu último vídeo no TikTok agora.'],
    ['Escrever legenda', 'Escreva a legenda do meu último vídeo, com hashtags.'],
    ['Ver a agenda', 'O que está agendado para os próximos dias?'],
    ['Organizar a semana', 'Agende os meus vídeos sem data ao longo dos próximos 7 dias.'],
  ];
  var menu = o.menu, el = o.el, painel = function (n) { return menu.querySelector('[data-painel=' + n + ']'); };
  function itens() { return Array.prototype.filter.call(menu.querySelectorAll('a,button'), function (x) { return x.offsetParent; }); }
  function item(titulo, sub) {
    var b = el('button'), t = el('span'); b.type = 'button'; b.setAttribute('role', 'menuitem');
    t.appendChild(el('b', '', titulo)); if (sub) t.appendChild(el('small', '', sub));
    b.appendChild(t); return b;
  }
  function fecha() { menu.hidden = true; o.botao.setAttribute('aria-expanded', 'false'); }
  function situacao(v) {
    var d = function (t) { return new Date(t).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace('.', ''); };
    return v.publicado ? 'Publicado' : v.agendado > Date.now() ? 'Agendado para ' + d(v.agendado) : 'Sem data';
  }
  function carregaVideos() {
    var box = painel('videos').querySelector('.ch-mais-lista');
    box.replaceChildren(el('p', '', 'Abrindo seus vídeos…'));
    o.videos().then(function (vs) {
      if (!vs.length) return box.replaceChildren(el('p', '', 'Nenhum vídeo na sua conta ainda. Envie um para usar aqui.'));
      box.replaceChildren.apply(box, vs.slice().sort(function (a, b) { return (b.criado || 0) - (a.criado || 0); }).map(function (v) {
        var b = item(String(v.titulo || v.nome || 'Vídeo sem nome').replace(/\.(mp4|mov|webm)$/i, ''), situacao(v)), c = el('i');
        if (v.capaExt && !v.semCapa) { var im = el('img'); im.alt = ''; im.loading = 'lazy'; im.src = o.api + '?capa=' + encodeURIComponent(v.id); im.onerror = function () { im.remove(); }; c.appendChild(im); }
        b.insertBefore(c, b.firstChild);
        b.onclick = function () { fecha(); o.usaVideo(v); };
        return b;
      }));
    }, function () { box.replaceChildren(el('p', '', 'Não consegui abrir seus vídeos agora. Volte e tente de novo.')); });
  }
  function abre(n) {
    menu.hidden = false; o.botao.setAttribute('aria-expanded', 'true');
    ['inicio', 'videos', 'comandos'].forEach(function (x) { painel(x).hidden = x !== n; });
    if (n === 'videos') carregaVideos();
    if (n === 'inicio') menu.querySelector('[data-faz=permissao] small').textContent = o.liberada() ? 'Liberada' : 'Desligada';
    var l = itens(); (l[n === 'comandos' ? 1 : 0] || l[0]).focus();
  }
  painel('comandos').querySelector('.ch-mais-lista').append.apply(painel('comandos').querySelector('.ch-mais-lista'), COMANDOS.map(function (c) {
    var b = item(c[0], c[1]); b.onclick = function () { fecha(); o.escreve(c[1]); }; return b;
  }));
  menu.querySelector('kbd').textContent = /Mac|iP(hone|ad)/.test(navigator.platform) ? '⌘U' : 'Ctrl+U';

  o.botao.onclick = function () { if (menu.hidden) abre('inicio'); else fecha(); };
  // Enviar vídeo abre em outra aba: o que já está escrito e anexado aqui não se perde
  menu.querySelector('a').onclick = fecha;
  menu.addEventListener('click', function (e) {
    var b = e.target.closest('[data-abre],[data-faz]'); if (!b) return;
    if (b.dataset.abre) return abre(b.dataset.abre);
    fecha(); o[b.dataset.faz]();
  });
  menu.addEventListener('keydown', function (e) {
    var l = itens(), i = l.indexOf(document.activeElement), n = painel('inicio').hidden;
    if (e.key === 'Escape' || (e.key === 'ArrowLeft' && n)) { e.preventDefault(); if (n) abre('inicio'); else { fecha(); o.botao.focus(); } }
    else if (e.key === 'ArrowRight' && l[i] && l[i].dataset.abre && !n) { e.preventDefault(); abre(l[i].dataset.abre); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); }
    else if (e.key === 'Tab') fecha();
  });
  document.addEventListener('pointerdown', function (e) { if (!menu.hidden && !menu.contains(e.target) && !o.botao.contains(e.target)) fecha(); });
  document.addEventListener('keydown', function (e) {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'u' || !menu.isConnected || document.querySelector('dialog[open]')) return;
    e.preventDefault(); fecha(); o.imagens();
  });
  return { abre: abre, fecha: fecha };
}

const css = `
.ch-caixa{position:relative}
.ch-menu.ch-mais-menu{top:auto;bottom:calc(var(--s-2) + 44px);left:var(--s-2);width:min(330px,calc(100% - var(--s-4)));margin:0;border-radius:var(--r-modal);transform-origin:0 100%}
.ch-mais-menu :is(a,button){min-height:42px;font-size:var(--t-corpo);color:var(--text-forte)}
.ch-mais-menu .ic{width:20px;height:20px;color:var(--text)}.ch-mais-menu span~.ic{width:16px;height:16px;color:var(--text-3)}
.ch-mais-menu :is(kbd,button>small){flex:none;color:var(--text-3);font:inherit;font-size:var(--t-apoio)}
.ch-mais-lista{max-height:min(300px,45dvh);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.ch-mais-lista button{min-height:52px}
.ch-mais-lista :is(b,span small){display:block;overflow:hidden;text-overflow:ellipsis;font-weight:450;line-height:20px}
.ch-mais-lista span small{color:var(--text-3);font-size:13px;font-weight:400}
.ch-mais-lista i{flex:none;width:30px;height:42px;overflow:hidden;border-radius:6px;background:var(--bg-elev-2)}
.ch-mais-lista img{display:block;width:100%;height:100%;object-fit:cover}
.ch-mais-lista p{margin:0;padding:var(--s-2) 10px var(--s-3);color:var(--text-2);font-size:var(--t-apoio);line-height:var(--t-apoio-lh)}
.ch-mais[aria-expanded=true]{background:var(--bg-elev-2)}
@media (hover:none){.ch-mais-menu kbd{display:none}}`;

module.exports = { html, mais, css };

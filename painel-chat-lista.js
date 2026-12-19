// Coluna da esquerda do chat (/painel/chat): o histórico de conversas e os agentes ainda sem conversa.
// As linhas vêm de painel-lateral.js (secaoChats), as mesmas da lateral nas outras páginas.
// Cada agente tem uma conversa só dele, guardada com o id "ag-<id do agente>" junto das outras (ver painel-chat.js).

// Roda no navegador: conversas guardadas, datas e o desenho do agente
function ferramentas(C) {
  var DIA = 864e5, n = 0;
  function meia(t) { return new Date(t).setHours(0, 0, 0, 0); }
  var F = {
    todas: function () { try { var l = JSON.parse(localStorage.getItem(C.chave) || '[]'); return Array.isArray(l) ? l.filter(function (c) { return c && c.id; }) : []; } catch (e) { return []; } },
    // Guarda as 40 conversas avulsas mais recentes; as dos agentes ficam sempre.
    salva: function (l) {
      var soltas = l.filter(function (c) { return !F.idAgente(c.id); }), fora = soltas.slice(0, Math.max(0, soltas.length - 40));
      localStorage.setItem(C.chave, JSON.stringify(l.filter(function (c) { return fora.indexOf(c) < 0; })));
      dispatchEvent(new Event('perseu:chats'));
    },
    idAgente: function (id) { return String(id).indexOf('ag-') === 0 ? String(id).slice(3) : ''; },
    el: function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; },
    // O desenho do agente usa ids de recorte: cada cópia na página precisa dos seus.
    figura: function (a) { var s = F.el('span'); n++; s.innerHTML = a.av.replace(/(id="|url\(#)([\w-]+)/g, '$1$2-c' + n); return s.firstElementChild; },
    hora: function (t) { return new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); },
    diasAtras: function (t) { return Math.round((meia(Date.now()) - meia(t)) / DIA); },
    dia: function (t) {
      var d = F.diasAtras(t);
      return d === 0 ? 'Hoje' : d === 1 ? 'Ontem' : new Date(t).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
    },
  };
  return F;
}

const html = ({ chats, lixo }) => `
      <div class="cl" id="cl">
        ${chats}
        <div class="ch-menu cl-menu" id="cl-menu" role="menu" popover><button type="button" role="menuitem" class="ch-perigo" id="cl-excluir" autofocus>${lixo}<span>Excluir agente</span></button></div>
      </div>`;

// Roda no navegador: o menu dos 3 pontinhos abre junto do botão; sem o agente da conversa aberta, vai para a próxima
function menuAgente(C) {
  var menu = document.getElementById('cl-menu'), dono;
  document.getElementById('cl').addEventListener('click', function (e) {
    var b = e.target.closest('.conversa-mais'); if (!b) return;
    var r = b.getBoundingClientRect(); dono = b;
    menu.style.left = Math.max(8, r.right - 190) + 'px';
    menu.style.top = Math.min(r.bottom + 4, innerHeight - 60) + 'px';
  });
  menu.addEventListener('toggle', function (e) { if (dono) dono.parentNode.classList.toggle('com-menu', e.newState === 'open'); });
  document.getElementById('cl').addEventListener('scroll', function () { menu.hidePopover(); }, { passive: true });
  document.getElementById('cl-excluir').onclick = function () {
    var id = dono.dataset.id;
    menu.hidePopover();
    excluiAgente({ id: id, nome: dono.dataset.nome }, function () {
      if (new URLSearchParams(location.search).get('c') === 'ag-' + id) location.replace(C.base + '/chat?agentes=1');
    });
  };
}

const css = `
/* Chat em duas partes: as conversas à esquerda, a conversa ao lado. O tom do fundo separa, sem linha. */
.duo{--chat-fundo:var(--bg-fundo);flex:1;min-height:0;background:var(--chat-fundo);display:grid;grid-template-columns:292px minmax(0,1fr)}
.cl{position:relative;min-height:0;overflow-y:auto;padding:0 var(--s-3) var(--s-4);background:var(--bg-lista);scrollbar-width:thin}
.cl .rot-chat{height:64px;margin:0;padding:0 4px 0 12px;color:var(--text-forte);font-size:17px;font-weight:600}
.cl .rot-chat>a:not(.rot-mais){margin-right:auto}@media (min-width:801px){.app.compacta .cl .rot-chat{padding-left:4px}}.cl #bt-mostrar{margin:0 4px 0 0;color:var(--text-2)}
.cl .rot-mais{width:34px;height:34px;margin:0;border-radius:50%;background:var(--bg-elev);color:var(--text)}.cl .rot-mais .ic{width:17px;height:17px}.cl .rot-mais:hover{background:var(--bg-elev-2)}
.cl [hidden]{display:none!important}
.cl .lado-conversas{gap:4px}.cl #lado-historico:not(:empty)+.lado-nota+#lado-parados{margin-top:4px}
.cl .nav.conversa{height:54px;gap:10px;padding:0 12px 0 8px;border-radius:var(--r-card)}
/* Só a linha apontada ganha fundo; a conversa aberta aparece no topo, ao lado */
.cl .nav.ativo::before{content:none}
.cl .nav.conversa:hover,.cl .conversa-linha:is(:hover,.com-menu)>.nav{background:var(--bg-elev)}
.cl .conversa>.ag-av{width:36px;height:36px;margin:0}
.cl .conversa-txt b{color:var(--text-forte);font-size:15px;line-height:21px}.cl .conversa-txt small{color:var(--text-2);font-size:14px;line-height:20px}
.cl .lado-nota{margin-left:12px}
.conversa-linha{position:relative}.conversa-linha:has(>[hidden]){display:none}
.conversa-mais{position:absolute;top:50%;right:8px;display:grid;place-items:center;width:30px;height:30px;margin-top:-15px;border-radius:var(--r-botao);color:var(--text-2)}
.conversa-mais .ic{width:18px;height:18px}.conversa-mais:hover,.com-menu .conversa-mais{background:var(--bg-modal);color:var(--text-forte)}
/* Com mouse, os 3 pontinhos tomam o lugar do ponto azul só na linha apontada; no toque, ficam sempre à vista */
@media (hover:none){.cl .conversa-linha>.nav{padding-right:44px}}
@media (hover:hover){.conversa-mais{opacity:0}.conversa-linha:is(:hover,.com-menu,:has(:focus-visible)) .conversa-mais{opacity:1}
  .cl .conversa-linha:is(:hover,.com-menu,:has(:focus-visible))>.nav{padding-right:44px}.conversa-linha:is(:hover,.com-menu,:has(:focus-visible)) .por-ver{display:none}}
.ch-menu.cl-menu{position:fixed;inset:auto;width:190px;margin:0;border:0}
.cl button:focus-visible,.cl a:focus-visible{outline:none;box-shadow:inset var(--anel-foco)}
/* No celular, uma parte de cada vez: a lista ou a conversa aberta */
@media (max-width:1000px){.duo{grid-template-columns:240px minmax(0,1fr)}}
@media (max-width:800px){.duo{grid-template-columns:minmax(0,1fr)}.duo.aberta .cl,.duo:not(.aberta)>:not(.cl){display:none}}
`;

module.exports = { ferramentas, menuAgente, html, css };

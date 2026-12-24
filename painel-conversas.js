// As conversas do chat, guardadas neste navegador (localStorage "perseu:chats:<email>"): uma só por agente, para sempre.
// "perseu" é a do Perseu e "ag-<id do agente>" a de cada agente: { id, ag: nome do agente ou '', f: formato, videos, msgs, em }.
// Todas as páginas do painel usam window.perseuChats: a lateral, o chat, o Novo chat e os Conteúdos postados.

// Roda no navegador: chave das conversas e os agentes da conta [{ id, nome }]
function conversas(CHAVE, ags) {
  var P = { PERSEU: 'perseu' };
  function fixa(id) { return id === P.PERSEU || String(id).indexOf('ag-') === 0; }
  function porData(a, b) { return a.em - b.em; }

  P.le = function () { try { var l = JSON.parse(localStorage.getItem(CHAVE) || '[]'); return Array.isArray(l) ? l.filter(function (c) { return c && c.id; }) : []; } catch (e) { return []; } };
  // Sem espaço no navegador, saem as mensagens mais antigas da maior conversa, até caber. Não cabendo nem assim, dá erro.
  P.salva = function (l) {
    for (;;) {
      try { localStorage.setItem(CHAVE, JSON.stringify(l)); break; } catch (e) {
        var maior = l.filter(function (c) { return c.msgs && c.msgs.length > 2; }).sort(function (a, b) { return JSON.stringify(b.msgs).length - JSON.stringify(a.msgs).length; })[0];
        if (!maior) throw e;
        maior.msgs = maior.msgs.slice(Math.ceil(maior.msgs.length / 10));
      }
    }
    dispatchEvent(new Event('perseu:chats'));
  };
  // De quem é a conversa; null se o agente não existe mais
  P.dono = function (id) { return id === P.PERSEU ? { id: '', nome: 'Perseu' } : ags.filter(function (a) { return 'ag-' + a.id === id; })[0] || null; };
  // As conversas já começadas, da mais recente para a mais antiga
  P.lista = function () {
    return P.le().filter(function (c) { return c.msgs && c.msgs.length && P.dono(c.id); }).sort(function (a, b) { return (b.em || 0) - (a.em || 0); });
  };
  // Põe uma mensagem na conversa do agente (id vazio: a do Perseu) e devolve o id dela
  P.escreve = function (agente, m, formato) {
    var id = agente ? 'ag-' + agente : P.PERSEU, l = P.le(), c = l.filter(function (x) { return x.id === id; })[0] || { id: id, msgs: [] };
    c.ag = agente ? P.dono(id).nome : ''; c.f = formato; c.em = m.em; c.msgs = (c.msgs || []).concat(m);
    P.salva(l.filter(function (x) { return x.id !== id; }).concat(c));
    return id;
  };

  // Antes, cada pedido do Novo chat abria uma conversa. Elas entram na conversa fixa de quem respondia, em ordem de data.
  (function junta() {
    var l = P.le(), grupos = {};
    if (l.every(function (c) { return fixa(c.id); })) return;
    l.forEach(function (c) {
      var a = !fixa(c.id) && c.ag && ags.filter(function (x) { return x.nome === c.ag; })[0], id = fixa(c.id) ? c.id : a ? 'ag-' + a.id : P.PERSEU;
      (grupos[id] = grupos[id] || []).push(c);
    });
    var juntas = Object.keys(grupos).map(function (id) {
      var cs = grupos[id].sort(porData), ultima = cs[cs.length - 1], vistas = {}, msgs = [];
      cs.forEach(function (c) {
        var ms = c.msgs || [], nasceu = fixa(c.id) ? 0 : parseInt(String(c.id).slice(0, 8), 36);
        // Mensagem sem hora: a primeira tem a hora em que a conversa nasceu, que está no id; as outras, a da seguinte
        for (var i = ms.length - 1; i >= 0; i--) if (!ms[i].em) ms[i].em = !i && nasceu > 16e11 && nasceu <= c.em ? nasceu : i + 1 < ms.length ? ms[i + 1].em : c.em || 1;
        ms.forEach(function (m) { var k = m.p + m.em + m.t; if (!vistas[k]) { vistas[k] = 1; msgs.push(m); } });
      });
      return Object.assign({}, ultima, { id: id, ag: id === P.PERSEU ? '' : ultima.ag, msgs: msgs.sort(porData) });
    });
    try { P.salva(juntas.sort(porData)); } catch (e) {}
  })();
  return P;
}

const script = (email, ags) => `
  window.perseuChats=(${conversas.toString()})(${[`perseu:chats:${email || ''}`, ags.map(({ id, nome }) => ({ id, nome }))].map((v) => JSON.stringify(v).replace(/</g, '\\u003c')).join(',')});`;

module.exports = { script, conversas };

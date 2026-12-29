// Janela em que a pessoa libera, uma vez por conta do TikTok, a publicação do que ela agenda no Calendário ou pede no chat.
// As escolhas que o TikTok exige são dela e começam vazias ou desligadas; o servidor fica em permissoes.js.
const MUSICA = 'https://www.tiktok.com/legal/page/global/music-usage-confirmation/en';
const MARCA = 'https://www.tiktok.com/legal/page/global/bc-policy/en';

const html = ({ fechar, titulo = 'Publicação pelos agentes' }) => `
<dialog class="pm-jan" id="pm-jan" aria-labelledby="pm-tit">
  <form method="dialog" novalidate>
    <header><h2 id="pm-tit">${titulo}</h2><button type="button" class="pm-x" aria-label="Fechar">${fechar}</button></header>
    <p class="pm-intro">Com a sua permissão, o Perseu publica no TikTok o que você agendar no Calendário e o que você pedir a ele ou aos seus agentes no chat. As escolhas abaixo valem para todos esses posts.</p>
    <div class="pm-corpo" aria-live="polite"></div>
    <p class="pm-erro" role="alert" hidden></p>
    <footer hidden>
      <p>Ao liberar, você concorda com a <a href="${MUSICA}" target="_blank" rel="noopener">Confirmação de uso de música</a> e, em conteúdo de marca, com a <a href="${MARCA}" target="_blank" rel="noopener">Política de conteúdo de marca</a> do TikTok.</p>
      <div><button type="button" class="pm-tira" hidden>Tirar permissão</button><button type="submit" class="pm-ok">Liberar publicação</button></div>
    </footer>
  </form>
</dialog>`;

// Roda no navegador (vai para a página com toString). abre(feito): feito(permissao) é chamado depois de liberar; liberada(): se há permissão.
function janela(previa, dada) {
  var API = '/api/auth/tiktok-permissao', dlg = document.getElementById('pm-jan'), feito = null, contas = [];
  var $ = function (s) { return dlg.querySelector(s); };
  var corpo = $('.pm-corpo'), erro = $('.pm-erro'), pe = $('footer'), ok = $('.pm-ok'), tira = $('.pm-tira');
  var PRIV = { PUBLIC_TO_EVERYONE: 'Todos', MUTUAL_FOLLOW_FRIENDS: 'Amigos', FOLLOWER_OF_CREATOR: 'Seguidores', SELF_ONLY: 'Só eu' };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  function falha(t) { erro.textContent = t || ''; erro.hidden = !t; }
  function marca(nome, texto, ligado, travado) {
    var l = el('label', 'pm-marca'), i = el('input');
    i.type = 'checkbox'; i.name = nome; i.checked = !!ligado && !travado; i.disabled = !!travado;
    l.append(i, el('span', '', texto + (travado ? ' (desligado na conta)' : '')));
    return l;
  }
  function pede(corpoPedido) {
    return fetch(API, corpoPedido ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpoPedido) } : undefined)
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.erro || 'Não deu certo agora. Tente de novo.'); return j; }); });
  }
  function linha(c, p) {
    var f = el('fieldset', 'pm-conta'), rot = el('label', 'pm-priv'), s = el('select');
    f.dataset.id = c.open_id; f.appendChild(el('legend', '', c.usuario ? '@' + c.usuario : c.nome));
    if (c.erro) { f.appendChild(el('p', 'pm-nota', c.erro)); return f; }
    [['', 'Não publicar nesta conta']].concat(c.privacidades.map(function (k) { return [k, PRIV[k] || k]; })).forEach(function (o) { var x = el('option', '', o[1]); x.value = o[0]; s.appendChild(x); });
    s.value = p && c.privacidades.indexOf(p.privacidade) > -1 ? p.privacidade : '';
    rot.append(el('span', '', 'Quem pode ver'), s);
    var op = el('div', 'pm-marcas');
    op.append(marca('comentarios', 'Comentários', p && p.comentarios, c.semComentario), marca('duet', 'Duet', p && p.duet, c.semDuet), marca('stitch', 'Stitch', p && p.stitch, c.semStitch));
    f.append(rot, op);
    if (c.privacidades.indexOf('PUBLIC_TO_EVERYONE') < 0) f.appendChild(el('p', 'pm-nota', 'O TikTok não oferece “Todos” para esta conta agora.'));
    return f;
  }
  function pinta(j) {
    contas = j.contas; var p = j.permissao; dada = !!p;
    corpo.replaceChildren();
    if (!contas.length) { corpo.appendChild(el('p', 'pm-nota', 'Nenhuma conta do TikTok conectada. Conecte uma na página Contas.')); return; }
    contas.forEach(function (c) { corpo.appendChild(linha(c, p && p.contas.filter(function (x) { return x.open_id === c.open_id; })[0])); });
    var com = el('fieldset', 'pm-conta pm-com'), op = el('div', 'pm-marcas');
    com.appendChild(el('legend', '', 'Conteúdo comercial'));
    op.append(marca('marcaPropria', 'Promove a minha marca', p && p.marcaPropria), marca('marcaParceria', 'Promove outra marca (parceria paga)', p && p.marcaParceria));
    com.append(el('p', 'pm-nota', 'Marque se os vídeos promovem algo. O TikTok mostra um selo no post.'), op);
    corpo.appendChild(com);
    pe.hidden = !contas.some(function (c) { return !c.erro; }); tira.hidden = !p;
    ok.textContent = p ? 'Salvar permissão' : 'Liberar publicação';
  }
  function escolhido() {
    var com = $('.pm-com'), v = function (f, n) { return f.querySelector('[name=' + n + ']').checked; };
    return {
      marcaPropria: v(com, 'marcaPropria'), marcaParceria: v(com, 'marcaParceria'),
      contas: Array.prototype.filter.call(dlg.querySelectorAll('.pm-conta[data-id]'), function (f) { var s = f.querySelector('select'); return s && s.value; }).map(function (f) {
        var c = contas.filter(function (x) { return x.open_id === f.dataset.id; })[0];
        return { open_id: c.open_id, nome: c.nome, privacidade: f.querySelector('select').value, comentarios: v(f, 'comentarios'), duet: v(f, 'duet'), stitch: v(f, 'stitch') };
      }),
    };
  }
  function grava(pedido, fim) {
    falha(); ok.disabled = tira.disabled = true;
    pede(pedido).then(function (j) { dada = !!j.permissao; perseuNuvem.sincroniza(); dlg.close(); if (fim) fim(j.permissao); }, function (e) { falha(e.message); }).then(function () { ok.disabled = tira.disabled = false; });
  }
  $('.pm-x').onclick = function () { dlg.close(); };
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  tira.onclick = function () { grava({ tirar: true }); };
  $('form').addEventListener('submit', function (e) {
    e.preventDefault(); var p = escolhido();
    if (!p.contas.length) return falha('Escolha quem pode ver os vídeos em pelo menos uma conta.');
    if (p.marcaParceria && p.contas.some(function (c) { return c.privacidade === 'SELF_ONLY'; })) return falha('Conteúdo de outra marca não pode ficar como “Só eu”.');
    grava({ permissao: p }, feito);
  });
  return {
    liberada: function () { return !!dada; },
    abre: function (depois) {
      feito = depois || null; falha(); pe.hidden = true;
      corpo.replaceChildren(el('p', 'pm-nota', previa ? 'Na prévia não há conta do TikTok. Entre no Perseu com a sua conta para liberar a publicação.' : 'Lendo as suas contas no TikTok…'));
      dlg.showModal();
      if (!previa) pede().then(pinta, function (e) { corpo.replaceChildren(); falha(e.message); });
    },
  };
}

const css = `
.pm-jan{width:min(520px,calc(100vw - 32px));max-height:calc(100dvh - 32px);padding:0;border:0;border-radius:var(--r-modal);background:var(--bg-modal);color:var(--text);font-size:var(--t-apoio);line-height:var(--t-apoio-lh);overscroll-behavior:contain}
.pm-jan::backdrop{background:rgba(0,0,0,.6)}
.pm-jan form{display:flex;flex-direction:column;gap:var(--s-4);padding:var(--s-5)}
.pm-jan :is(p,h2,fieldset){margin:0}
.pm-jan header{display:flex;align-items:center;justify-content:space-between;gap:var(--s-3)}
.pm-jan h2{color:var(--text-forte);font-size:20px;font-weight:600;letter-spacing:-.02em}
.pm-x{display:grid;place-items:center;width:36px;height:36px;border-radius:var(--r-botao);color:var(--text-2)}.pm-x:hover{background:var(--bg-elev-2)}
.pm-x .ic{width:18px;height:18px}
.pm-intro,.pm-nota,.pm-jan footer p{color:var(--text-2)}
.pm-corpo{display:flex;flex-direction:column;gap:var(--s-3)}
.pm-conta{display:flex;flex-direction:column;gap:var(--s-3);min-width:0;padding:var(--s-4);border:0;border-radius:var(--r-card);background:var(--bg-elev)}
.pm-conta legend{float:left;padding:0;color:var(--text-forte);font-weight:600}
.pm-priv{display:flex;align-items:center;justify-content:space-between;gap:var(--s-3)}
.pm-priv select{min-width:0;max-width:260px;height:40px;padding:0 var(--s-3);border:0;border-radius:var(--r-campo);background:var(--bg-elev-2);color:var(--text-forte);font:inherit}
.pm-marcas{display:flex;flex-wrap:wrap;gap:var(--s-2) var(--s-4)}
.pm-marca{display:inline-flex;align-items:center;gap:var(--s-2);min-height:32px;cursor:pointer}
.pm-marca input{width:18px;height:18px;margin:0;accent-color:var(--azul)}
.pm-marca:has(:disabled){color:var(--text-3);cursor:not-allowed}
.pm-erro{color:#FCA5A5}
.pm-jan footer{display:flex;flex-direction:column;gap:var(--s-4)}.pm-jan [hidden]{display:none}
.pm-jan footer a{color:var(--azul-ceu);text-decoration:underline;text-underline-offset:2px}
.pm-jan footer div{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--s-2)}
:is(.pm-ok,.pm-tira){height:40px;padding:0 var(--s-4);border-radius:var(--r-botao);font-weight:600}
.pm-ok{background:var(--grad-acento);color:var(--text-forte)}.pm-tira{background:var(--bg-elev-2);color:var(--text)}
:is(.pm-ok,.pm-tira):disabled{opacity:.6;cursor:default}
.pm-jan :is(button,select,input,a):focus-visible{outline:none;box-shadow:var(--anel-foco)}
@media (max-width:480px){.pm-priv{flex-direction:column;align-items:stretch}.pm-priv select{max-width:none}}`;

module.exports = { html, janela, css };

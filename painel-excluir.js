// Excluir um agente: o aviso e o pedido ao servidor, iguais na página Agentes e nos 3 pontinhos do chat.
// Quem usa chama excluiAgente({ id, nome }, pronto); pronto() roda depois que o agente e a conversa dele somem.
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const dialogo = ({ lixo, email, base }) => `
      <dialog class="dlg dlg-confirma" id="dlg-excluir" aria-labelledby="exc-tit">
        <div class="conf-caixa">
          <span class="conf-ic">${lixo}</span>
          <h2 id="exc-tit">Tem certeza que deseja excluir o agente “<span id="exc-nome"></span>”?</h2>
          <p>A conversa com ele também some. Essa ação não pode ser desfeita.</p>
          <p class="dlg-erro" id="exc-erro" role="alert"></p>
          <div class="conf-acoes"><button type="button" class="bt-nao" id="exc-nao">Não desejo isso</button><button type="button" class="bt-perigo" id="exc-sim">Tenho certeza disso</button></div>
        </div>
      </dialog>
      <script>(${cliente})(${J('perseu:chats:' + String(email || ''))},${J(base === '/painel' ? '/api/onboarding' : '/api/onboarding-previa')});</script>`;

// Roda no navegador (chave das conversas guardadas e rota do cadastro)
function cliente(chave, api) {
  var $ = function (id) { return document.getElementById(id); }, dlg = $('dlg-excluir'), sim = $('exc-sim'), erro = $('exc-erro'), alvo, depois;
  function apagaConversa(id) {
    try { localStorage.setItem(chave, JSON.stringify(JSON.parse(localStorage.getItem(chave) || '[]').filter(function (c) { return c.id !== 'ag-' + id; }))); } catch (e) {}
    var linha = document.querySelector('#lado-parados [data-agente="' + id + '"]');
    if (linha) (linha.closest('.conversa-linha') || linha).remove();
    dispatchEvent(new Event('perseu:chats'));
  }
  $('exc-nao').onclick = function () { dlg.close(); };
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  sim.onclick = function () {
    var a = alvo, pronto = depois;
    sim.disabled = true; erro.textContent = '';
    fetch(api, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ excluirAgente: { id: a.id } }) })
      .then(function (r) { if (!r.ok) throw 0; apagaConversa(a.id); dlg.close(); pronto(); })
      .catch(function () { erro.textContent = 'Não deu para excluir agora. Tente de novo.'; })
      .then(function () { sim.disabled = false; });
  };
  window.excluiAgente = function (a, pronto) {
    alvo = a; depois = pronto;
    $('exc-nome').textContent = a.nome; erro.textContent = '';
    dlg.showModal(); $('exc-nao').focus();
  };
}

module.exports = { dialogo };

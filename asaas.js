// Chamadas à API do Asaas (https://docs.asaas.com). O ambiente sai da própria chave: as do Sandbox começam com $aact_hmlg_.
const { valor } = require('./configuracoes');
const chave = () => valor('ASAAS_API_KEY');
const base = () => process.env.ASAAS_URL || (chave().startsWith('$aact_hmlg_') ? 'https://api-sandbox.asaas.com/v3' : 'https://api.asaas.com/v3');

async function asaas(metodo, caminho, corpo, espera = 20e3) {
  try {
    const r = await fetch(base() + caminho, {
      method: metodo,
      headers: { access_token: chave(), 'content-type': 'application/json', 'user-agent': 'Perseu/1.0' },
      ...(corpo ? { body: JSON.stringify(corpo) } : {}),
      signal: AbortSignal.timeout(espera),
    });
    const body = await r.json().catch(() => ({}));
    const erro = r.ok ? '' : ((body.errors || [])[0] || {}).description || 'erro ' + r.status;
    if (erro) console.error('[asaas]', metodo, caminho.split('?')[0], r.status, erro);
    return { ok: r.ok, status: r.status, body, erro };
  } catch (e) {
    console.error('[asaas]', metodo, caminho.split('?')[0], e.message);
    return { ok: false, status: 0, body: {}, erro: 'O Asaas não respondeu.' };
  }
}

module.exports = { asaas, configurado: () => !!chave() };

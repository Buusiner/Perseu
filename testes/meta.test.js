const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { mundo, zera, pede, UID, COOKIE, TOKEN_META } = require('./servicos-falsos');
const assinatura = require('../assinatura');
const auth = require('../auth');
const meta = require('../meta');

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const CARTAO = { numero: '4111 1111 1111 1111', validade: '12/40', cvv: '123', cep: '01001-000', endereco: '10', telefone: '(11) 99999-8888' };
const pedido = (mais) => ({ acao: 'assinar', plano: 'pro', ciclo: 'mensal', contas: 1, forma: 'pix', nome: 'Ana Exemplo', documento: '529.982.247-25', ...mais });
const NAVEGADOR = {
  'user-agent': 'Navegador de teste', 'x-real-ip': '203.0.113.7', referer: 'https://www.perseu.dev/painel/planos?x=segredo',
  cookie: COOKIE + '; _fbp=fb.1.1700000000000.123456; _fbc=fb.1.1700000000000.IwAR_abc-1',
};
const assina = (mais) => pede(assinatura.api, 'POST', '/api/auth/assinatura', pedido(mais), NAVEGADOR);
const confere = () => pede(assinatura.api, 'GET', '/api/auth/assinatura?conferir=1', null, NAVEGADOR);
const aviso = (id = 'pay_1', event = 'PAYMENT_CONFIRMED') => pede(assinatura.webhook, 'POST', '/api/auth/asaas', { event, payment: { id, subscription: id.replace('pay', 'sub') } }, { cookie: '', 'asaas-access-token': 'webhook' });

// Um meta.js novo, sem nada na memória, como numa instância nova da Vercel
function metaNova() {
  delete require.cache[require.resolve('../meta')];
  return require('../meta');
}
const LINHA = { id: 'sub_9', user_id: UID, plano: 'pro', ciclo: 'mensal' }, COBRANCA = { value: 249 };
const enviados = () => mundo.meta.map((m) => m.corpo.access_token);

let erros;
test.beforeEach((t) => { zera(); erros = []; t.mock.method(console, 'error', (...a) => erros.push(a.join(' '))); });

test('sem o token, o plano é liberado e nada vai para a Meta nem é guardado', async () => {
  await assina();
  mundo.cobrancas[0].status = 'RECEIVED';
  assert.equal((await aviso()).st, 200);
  assert.equal(mundo.assinaturas[0].estado, 'ativa');
  assert.equal(mundo.meta.length, 0);
  assert.equal(mundo.meta_compras.length, 0);
});

test('Pix: a compra sai com o mesmo id, valor e moeda do navegador e com os dados de quem assinou', async () => {
  process.env.META_CAPI_ACCESS_TOKEN = TOKEN_META;
  await assina();
  assert.equal(mundo.meta.length, 0, 'gerar o QR Code não é compra');
  mundo.cobrancas[0].status = 'RECEIVED';
  await aviso();
  const { corpo: { compra } } = await confere();
  assert.deepEqual(compra, { id: 'purchase_sub_1', plano: 'pro', nome: 'Pro', ciclo: 'mensal', valor: 249 });

  assert.equal(mundo.meta.length, 1);
  const { url, corpo } = mundo.meta[0], [e] = corpo.data;
  assert.match(url, /\/1043652515462546\/events$/);
  assert.equal(corpo.access_token, TOKEN_META);
  assert.equal(e.event_name, 'Purchase');
  assert.equal(e.event_id, compra.id);
  assert.equal(e.custom_data.value, compra.valor);
  assert.equal(e.custom_data.currency, 'BRL');
  assert.equal(e.event_source_url, 'https://www.perseu.dev/painel/planos');
  assert.ok(Math.abs(e.event_time - Date.now() / 1000) < 60);
  assert.deepEqual(e.user_data, {
    em: [sha('ana@exemplo.com')], external_id: [sha(UID)], client_ip_address: '203.0.113.7', client_user_agent: 'Navegador de teste',
    fbp: 'fb.1.1700000000000.123456', fbc: 'fb.1.1700000000000.IwAR_abc-1',
  });
  assert.doesNotMatch(JSON.stringify(corpo), /exemplo|52998224725|529\.982|4111|99999/i);
  assert.equal(mundo.meta_compras.length, 0, 'depois de enviada, a origem é apagada');
});

test('avisos repetidos e ao mesmo tempo que a tela mandam a compra uma vez só', async () => {
  process.env.META_CAPI_ACCESS_TOKEN = TOKEN_META;
  await assina();
  mundo.cobrancas[0].status = 'CONFIRMED';
  await Promise.all([aviso(), aviso(), confere(), confere()]);
  mundo.cobrancas[0].status = 'RECEIVED';
  await aviso('pay_1', 'PAYMENT_RECEIVED');
  assert.equal(mundo.meta.length, 1);
  assert.equal(mundo.assinaturas[0].estado, 'ativa');
});

test('cartão aprovado manda a compra; recusado, não', async () => {
  process.env.META_CAPI_ACCESS_TOKEN = TOKEN_META;
  assert.equal((await assina({ forma: 'cartao', cartao: { ...CARTAO, cvv: '000' } })).st, 402);
  assert.equal(mundo.meta.length, 0);
  assert.deepEqual((await assina({ forma: 'cartao', cartao: CARTAO })).corpo, { pago: true });
  assert.equal(mundo.meta.length, 1);
  assert.equal(mundo.meta[0].corpo.data[0].event_id, 'purchase_sub_2');
});

test('renovação e troca de plano não são compra nova', async () => {
  process.env.META_CAPI_ACCESS_TOKEN = TOKEN_META;
  await assina();
  mundo.cobrancas[0].status = 'RECEIVED';
  await aviso();
  const venc = mundo.assinaturas[0].pago_ate;
  mundo.cobrancas.push({ id: 'pay_x', subscription: 'sub_1', status: 'RECEIVED', value: 249, dueDate: venc });
  await confere();
  assert.equal(mundo.assinaturas[0].pago_de, venc, 'a renovação foi aplicada');
  await assina({ plano: 'ultra', forma: 'cartao', cartao: CARTAO });
  assert.equal(mundo.assinaturas[1].estado, 'ativa');
  assert.equal(mundo.meta.length, 1);
  assert.equal((await confere()).corpo.compra.id, 'purchase_sub_1');
});

test('Meta fora do ar, recusando ou sem a tabela: o plano vale e o token não vai para o log', async () => {
  for (const [responde, vezes] of [[() => { throw new Error('caiu'); }, 2], [() => [500, {}], 2], [() => [400, { error: { code: 190, message: 'Malformed access token ' + TOKEN_META } }], 1]]) {
    zera();
    process.env.META_CAPI_ACCESS_TOKEN = TOKEN_META;
    mundo.respostaMeta = responde; mundo.semTabelaMeta = true;
    assert.ok((await assina()).corpo.pix);
    mundo.cobrancas[0].status = 'RECEIVED';
    assert.equal((await aviso()).st, 200);
    assert.equal(mundo.assinaturas[0].estado, 'ativa');
    assert.equal(mundo.meta.length, vezes);
  }
  assert.ok(erros.length);
  assert.doesNotMatch(erros.join('\n'), new RegExp(TOKEN_META));
});

test('o navegador só recebe a compra recente, paga e não devolvida', () => {
  const l = { id: 'sub_1', plano: 'basic', ciclo: 'anual', valor: '270.00', estado: 'ativa', pago_em: new Date().toISOString() };
  assert.equal(meta.compraRecente([l]).valor, 270);
  assert.equal(meta.compraRecente([{ ...l, pago_em: null }]), null);
  assert.equal(meta.compraRecente([{ ...l, estado: 'estornada' }]), null);
  assert.equal(meta.compraRecente([{ ...l, pago_em: new Date(Date.now() - 25 * 36e5).toISOString() }]), null);
});

test('cadastro: o cookie sai só na conta criada, por senha ou Google', async () => {
  const tem = (r) => r.cookies.some((c) => c.startsWith('perseu_cadastro=' + UID + ';'));
  const senha = (b) => pede(auth.senha, 'POST', '/api/auth/senha', { senha: 'segredo1', ...b });
  const google = () => pede(auth.session, 'POST', '/api/auth/session', { access_token: 'a', refresh_token: 'r' });
  assert.equal(tem(await senha({ email: 'nova@exemplo.com', criar: true })), true);
  assert.equal(tem(await senha({ email: 'nova@exemplo.com' })), false);
  const repetido = await senha({ email: 'repetido@exemplo.com', criar: true });
  assert.equal(repetido.st, 409);
  assert.equal(tem(repetido), false);
  assert.equal(tem(await google()), false, 'conta antiga entrando de novo');
  const agora = new Date().toISOString();
  mundo.usuario = { ...mundo.usuario, created_at: agora, last_sign_in_at: agora };
  const r = await google();
  assert.equal(r.st, 204);
  assert.equal(tem(r), true);
  assert.equal(r.cookies.length, 2);
});

test('o pixel do navegador é o mesmo do servidor, e a tag escapa os dados', () => {
  const arquivo = fs.readFileSync(path.join(__dirname, '../site/assets/pixel.js'), 'utf8');
  assert.ok(arquivo.includes(`'${meta.PIXEL}'`));
  assert.doesNotMatch(meta.tagPixel({ id: '"><script>' }), /"><script>/);
  assert.doesNotMatch(meta.tagPixel(null), /data-compra/);
});

test('token: o das variáveis de ambiente vale primeiro, sem consultar o Supabase', async () => {
  process.env.META_CAPI_ACCESS_TOKEN = TOKEN_META;
  mundo.vault = () => [200, 'token-do-vault'];
  await metaNova().enviaCompra(LINHA, COBRANCA);
  assert.deepEqual(enviados(), [TOKEN_META]);
  assert.equal(mundo.leiturasVault, 0);
});

test('token: vem do Supabase e fica guardado; uma troca vale depois de alguns minutos', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const nova = metaNova();
  mundo.vault = () => [200, ' token-do-vault\n'];
  await Promise.all([nova.enviaCompra(LINHA, COBRANCA), nova.enviaCompra(LINHA, COBRANCA)]);
  await nova.enviaCompra(LINHA, COBRANCA);
  assert.deepEqual(enviados(), ['token-do-vault', 'token-do-vault', 'token-do-vault']);
  assert.equal(mundo.leiturasVault, 1);
  mundo.vault = () => [200, 'token-trocado'];
  t.mock.timers.tick(6 * 60e3);
  await nova.enviaCompra(LINHA, COBRANCA);
  assert.equal(enviados().at(-1), 'token-trocado');
  assert.equal(mundo.leiturasVault, 2);
});

test('token: sem nenhum, nada sai e o Supabase não é consultado a cada compra; salvar passa a valer sozinho', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const nova = metaNova();
  await nova.enviaCompra(LINHA, COBRANCA);
  await nova.enviaCompra(LINHA, COBRANCA);
  assert.equal(mundo.leiturasVault, 1);
  assert.equal(mundo.meta.length, 0);
  assert.equal(erros.length, 0, 'não ter token não é erro');
  mundo.vault = () => [200, 'token-do-vault'];
  t.mock.timers.tick(6 * 60e3);
  await nova.enviaCompra(LINHA, COBRANCA);
  assert.deepEqual(enviados(), ['token-do-vault']);
});

test('token: se a leitura falha, a compra segue e vale o token que já se sabia, sem ele ir para o log', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const nova = metaNova();
  for (const falha of [() => { throw new Error('caiu'); }, () => [404, { message: 'função não existe' }], () => [200, { valor: 'x' }]]) {
    mundo.vault = falha;
    await nova.enviaCompra(LINHA, COBRANCA);
    t.mock.timers.tick(6 * 60e3);
  }
  assert.equal(mundo.meta.length, 0);
  mundo.vault = () => [200, 'token-do-vault'];
  await nova.enviaCompra(LINHA, COBRANCA);
  t.mock.timers.tick(6 * 60e3);
  mundo.vault = () => [500, { message: 'token-do-vault' }];
  mundo.respostaMeta = () => [400, { error: { code: 190, message: 'Malformed access token token-do-vault' } }];
  await nova.enviaCompra(LINHA, COBRANCA);
  assert.deepEqual(enviados(), ['token-do-vault', 'token-do-vault']);
  assert.ok(erros.length >= 4);
  assert.doesNotMatch(erros.join('\n'), /token-do-vault/);
});

test('token: uma falha na leitura não vale como falta de token por minutos', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const nova = metaNova();
  mundo.vault = () => [503, {}];
  await nova.enviaCompra(LINHA, COBRANCA);
  await nova.enviaCompra(LINHA, COBRANCA);
  assert.equal(mundo.leiturasVault, 1);
  mundo.vault = () => [200, 'token-do-vault'];
  t.mock.timers.tick(6e3);
  await nova.enviaCompra(LINHA, COBRANCA);
  assert.deepEqual(enviados(), ['token-do-vault']);
});

test('token: com o Supabase falhando na leitura, a assinatura é liberada', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 60 * 60e3 });
  mundo.vault = () => { throw new Error('caiu'); };
  assert.ok((await assina()).corpo.pix);
  mundo.cobrancas[0].status = 'RECEIVED';
  assert.equal((await aviso()).st, 200);
  assert.equal(mundo.assinaturas[0].estado, 'ativa');
  assert.ok(mundo.leiturasVault > 0);
});

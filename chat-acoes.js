// As ferramentas do Perseu no chat: agendar um vídeo (ou mudar o horário) e tirar do horário.
// O Gemini pede a ferramenta; chat.js chama executa(), que confere tudo e grava na lista de vídeos da conta.
// A página fica sabendo pelos eventos que chat.js manda no meio do texto: o plano(), cada passo de executa() e o que mudou.

const { escolhas, noAr } = require('./publicacao');

const DIA = 864e5;
const declaracoes = [{
  functionDeclarations: [
    {
      name: 'agendar_video',
      description: 'Agenda um vídeo da biblioteca do usuário no calendário, ou muda o horário de um vídeo já agendado. Não publica nada: só marca o dia e a hora.',
      parameters: {
        type: 'object',
        properties: {
          video_id: { type: 'string', description: 'O id do vídeo, como aparece na lista de vídeos.' },
          data_hora: { type: 'string', description: 'Dia e hora no horário de Brasília, no formato AAAA-MM-DDTHH:MM (ex.: 2026-12-21T19:00).' },
        },
        required: ['video_id', 'data_hora'],
      },
    },
    {
      name: 'tirar_do_horario',
      description: 'Tira um vídeo do calendário: ele volta para a lista dos vídeos sem data.',
      parameters: {
        type: 'object',
        properties: { video_id: { type: 'string', description: 'O id do vídeo, como aparece na lista de vídeos.' } },
        required: ['video_id'],
      },
    },
  ],
}];

// Brasília não tem horário de verão desde 2019: o fuso é sempre -03:00.
function horario(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(texto || '').trim());
  if (!m) return NaN;
  const t = Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00-03:00`);
  return Number.isFinite(t) && new Date(t - 3 * 36e5).getUTCDate() === +m[3] ? t : NaN;
}

const nomeDe = (v) => String(v.titulo || v.nome || 'vídeo').replace(/\.(mp4|mov|webm)$/i, '');
const BRT = { timeZone: 'America/Sao_Paulo' };
const quandoTxt = (t) => `${new Date(t).toLocaleDateString('pt-BR', { ...BRT, weekday: 'short', day: '2-digit', month: '2-digit' })} às ${new Date(t).toLocaleTimeString('pt-BR', { ...BRT, hour: '2-digit', minute: '2-digit' })}`;
const doPedido = (c, lista) => lista.find((x) => x && x.id === String((c.args || {}).video_id || ''));

// Um passo na página: o que vai fazer (texto) e, na linha de baixo, o que está fazendo (agora).
// Antes de ler a lista da conta (v vazio), o vídeo ainda não tem nome.
function descreve(c, v) {
  const nome = v ? `“${nomeDe(v)}”` : 'o vídeo';
  if (c.name === 'tirar_do_horario') return { texto: `Tirar ${nome} do calendário`, agora: `Tirando ${nome} do calendário` };
  const t = horario((c.args || {}).data_hora), para = Number.isFinite(t) ? ` para ${quandoTxt(t)}` : '';
  return v && v.agendado > 0
    ? { texto: `Mudar ${nome}${para}`, agora: `Mudando ${nome} de horário` }
    : { texto: `Agendar ${nome}${para}`, agora: `Agendando ${nome}` };
}

// O que a página mostra assim que o Gemini pede as ferramentas: uma frase e os passos, todos ainda por fazer.
function plano(chamadas) {
  const n = chamadas.length, tira = chamadas.filter((c) => c.name === 'tirar_do_horario').length;
  const frase = !tira ? (n === 1 ? 'Vou colocar o vídeo no seu calendário.' : `Vou agendar ${n} vídeos no seu calendário.`)
    : tira === n ? (n === 1 ? 'Vou tirar o vídeo do calendário.' : `Vou tirar ${n} vídeos do calendário.`)
      : 'Vou mexer no seu calendário.';
  return { frase, passos: [{ id: 'agenda', texto: 'Abrir sua agenda', agora: 'Abrindo sua agenda' }, ...chamadas.map((c, i) => ({ id: `c${i}`, ...descreve(c) }))] };
}

// Aplica o pedido numa cópia da lista. Devolve { lista, resposta para o Gemini, evento para a página }.
function aplica(chamada, lista, semConta) {
  const a = chamada.args || {}, v = doPedido(chamada, lista);
  if (!v) return { resposta: { ok: false, erro: 'Não existe vídeo com esse id na conta.' } };
  if (v.publicado) return { resposta: { ok: false, erro: 'Esse vídeo já foi publicado.' } };
  if (typeof v.publicando === 'number') return { resposta: { ok: false, erro: 'Esse vídeo está sendo enviado ao TikTok agora.' } };
  // Mudar ou tirar o horário começa de novo: o erro da tentativa anterior sai
  const novo = { ...v, mudou: Date.now() };
  delete novo.tratado; delete novo.erro; delete novo.erroEm;
  if (chamada.name === 'agendar_video') {
    if (semConta) return { resposta: { ok: false, erro: 'Nenhuma conta foi adicionada. Para agendar, adicione uma conta do TikTok ou do Instagram na aba Contas.' } };
    const t = horario(a.data_hora), agora = Date.now();
    if (!Number.isFinite(t)) return { resposta: { ok: false, erro: 'Data e hora inválidas. Use AAAA-MM-DDTHH:MM.' } };
    if (t < agora + 60e3) return { resposta: { ok: false, erro: 'Esse horário já passou.' } };
    if (t > agora + 366 * DIA) return { resposta: { ok: false, erro: 'Só dá para agendar até um ano à frente.' } };
    const mudou = v.agendado > 0;
    novo.agendado = t;
    if (!Array.isArray(novo.agendadoEm)) novo.agendadoEm = [];
    return {
      lista: lista.map((x) => (x === v ? novo : x)),
      resposta: { ok: true, video: nomeDe(v), agendado_para: a.data_hora, era: mudou ? 'mudou de horário' : 'agendado',
        publicacao: !noAr() ? 'manual: o usuário publica na hora' : escolhas(v.publicar) ? 'automática no TikTok' : 'manual: faltam as escolhas de publicação do TikTok' },
      evento: { acao: mudou ? 'moveu' : 'agendou', id: v.id, nome: nomeDe(v), quando: t },
    };
  }
  if (chamada.name === 'tirar_do_horario') {
    if (!v.agendado) return { resposta: { ok: false, erro: 'Esse vídeo não está agendado.' } };
    delete novo.agendado; delete novo.agendadoEm;
    return {
      lista: lista.map((x) => (x === v ? novo : x)),
      resposta: { ok: true, video: nomeDe(v), agora: 'sem data' },
      evento: { acao: 'tirou', id: v.id, nome: nomeDe(v) },
    };
  }
  return { resposta: { ok: false, erro: 'Ferramenta desconhecida.' } };
}

// Executa as chamadas de uma vez: lê a lista da conta, aplica em ordem e grava uma vez só.
// le() devolve a lista atual; grava(lista) devolve true se gravou; semConta impede agendar (nenhuma conta para publicar). avisa(id, estado, extra) conta cada passo do plano()
// quando ele começa ('fazendo') e quando termina ('feito' ou 'erro', com o detalhe); um pedido só fica feito depois de gravado.
async function executa(chamadas, { le, grava, semConta }, avisa = () => {}) {
  avisa('agenda', 'fazendo');
  let lista = await le();
  avisa('agenda', 'feito');
  const feitas = chamadas.map((c, i) => {
    avisa(`c${i}`, 'fazendo', descreve(c, doPedido(c, lista)));
    const r = aplica(c, lista, semConta);
    if (r.lista) lista = r.lista;
    else avisa(`c${i}`, 'erro', { detalhe: r.resposta.erro });
    return r;
  });
  const salvou = !feitas.some((r) => r.lista) || await grava(lista);
  feitas.forEach((r, i) => { if (r.lista) avisa(`c${i}`, salvou ? 'feito' : 'erro', salvou ? {} : { detalhe: 'Não consegui salvar na conta agora.' }); });
  if (!salvou) return feitas.map((r) => ({ resposta: r.lista ? { ok: false, erro: 'Não consegui salvar na conta agora. Tente de novo.' } : r.resposta }));
  return feitas.map((r) => ({ resposta: r.resposta, evento: r.evento }));
}

module.exports = { declaracoes, plano, executa };

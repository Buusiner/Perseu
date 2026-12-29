// As ferramentas dos agentes no chat: agendar, publicar agora, tirar do horário e editar (título, legenda, fixar).
// O Gemini pede a ferramenta; chat.js chama executa(), que confere tudo e grava na lista de vídeos da conta.
// A página fica sabendo pelos eventos que chat.js manda no meio do texto: o plano(), cada passo de executa() e o que mudou.
// Publicar no TikTok depende da permissão que a pessoa deu uma vez (permissoes.js): as escolhas dela vão para o vídeo.
const { noAr } = require('./publicacao');
const { noDia, TEXTO } = require('./limites');

const DIA = 864e5;
const VIDEO_ID = { type: 'string', description: 'O id do vídeo, como aparece na lista de vídeos.' };
const LEGENDA = { type: 'string', description: 'Legenda do post: o texto exato que o usuário aprovou ou escreveu na conversa, com as hashtags no fim (até 2200 caracteres). Vazia só se ele pediu sem legenda.' };
const CONTAS = { type: 'array', items: { type: 'string' }, description: 'Ids das contas do TikTok, como aparecem na lista de contas. Sem este campo, vão todas as contas conectadas (ou, ao mudar só o horário, as que o vídeo já tinha).' };
const declaracoes = [{
  functionDeclarations: [
    {
      name: 'agendar_video',
      description: 'Agenda um vídeo da biblioteca, ou muda o horário de um já agendado. Com a permissão do usuário, o vídeo sai sozinho no TikTok nesse horário.',
      parameters: {
        type: 'object',
        properties: {
          video_id: VIDEO_ID,
          data_hora: { type: 'string', description: 'Dia e hora no horário de Brasília, no formato AAAA-MM-DDTHH:MM (ex.: 2026-12-21T19:00).' },
          legenda: LEGENDA,
          contas: CONTAS,
        },
        required: ['video_id', 'data_hora'],
      },
    },
    {
      name: 'publicar_agora',
      description: 'Publica um vídeo no TikTok neste momento. Não dá para desfazer: use só quando o usuário pedir claramente para publicar ou postar agora.',
      parameters: { type: 'object', properties: { video_id: VIDEO_ID, legenda: LEGENDA, contas: CONTAS }, required: ['video_id', 'legenda'] },
    },
    {
      name: 'tirar_do_horario',
      description: 'Tira um vídeo do calendário: ele volta para a lista dos vídeos sem data.',
      parameters: { type: 'object', properties: { video_id: VIDEO_ID }, required: ['video_id'] },
    },
    {
      name: 'editar_video',
      description: 'Organiza um vídeo da biblioteca: muda o título, a legenda ou fixa no topo da lista. Mande só o que for mudar.',
      parameters: {
        type: 'object',
        properties: { video_id: VIDEO_ID, titulo: { type: 'string', description: 'Novo título na biblioteca (até 120 caracteres).' }, legenda: LEGENDA, fixado: { type: 'boolean', description: 'true fixa no topo da lista, false solta.' } },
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
const nomes = (cs) => cs.map((c) => c.nome || 'conta do TikTok').join(', ');
const BRT = { timeZone: 'America/Sao_Paulo' };
const quandoTxt = (t) => `${new Date(t).toLocaleDateString('pt-BR', { ...BRT, weekday: 'short', day: '2-digit', month: '2-digit' })} às ${new Date(t).toLocaleTimeString('pt-BR', { ...BRT, hour: '2-digit', minute: '2-digit' })}`;
const doPedido = (c, lista) => lista.find((x) => x && x.id === String((c.args || {}).video_id || ''));

// Um passo na página: o que vai fazer (texto) e, na linha de baixo, o que está fazendo (agora).
// Antes de ler a lista da conta (v vazio), o vídeo ainda não tem nome.
function descreve(c, v) {
  const nome = v ? `“${nomeDe(v)}”` : 'o vídeo';
  if (c.name === 'tirar_do_horario') return { texto: `Tirar ${nome} do calendário`, agora: `Tirando ${nome} do calendário` };
  if (c.name === 'publicar_agora') return { texto: `Publicar ${nome} no TikTok`, agora: `Publicando ${nome} no TikTok` };
  if (c.name === 'editar_video') return { texto: `Organizar ${nome}`, agora: `Organizando ${nome}` };
  const t = horario((c.args || {}).data_hora), para = Number.isFinite(t) ? ` para ${quandoTxt(t)}` : '';
  return v && v.agendado > 0
    ? { texto: `Mudar ${nome}${para}`, agora: `Mudando ${nome} de horário` }
    : { texto: `Agendar ${nome}${para}`, agora: `Agendando ${nome}` };
}

// O que a página mostra assim que o Gemini pede as ferramentas: uma frase e os passos, todos ainda por fazer.
const FRASES = {
  agendar_video: ['Vou colocar o vídeo no seu calendário.', (n) => `Vou agendar ${n} vídeos no seu calendário.`],
  tirar_do_horario: ['Vou tirar o vídeo do calendário.', (n) => `Vou tirar ${n} vídeos do calendário.`],
  publicar_agora: ['Vou publicar o vídeo no TikTok.', (n) => `Vou publicar ${n} vídeos no TikTok.`],
  editar_video: ['Vou organizar o vídeo.', (n) => `Vou organizar ${n} vídeos.`],
};
function plano(chamadas, conversa) {
  const n = chamadas.length, f = chamadas.every((c) => c.name === chamadas[0].name) && FRASES[chamadas[0].name];
  const frase = chamadas.some((c) => !naConversa(limpaLegenda((c.args || {}).legenda), conversa)) ? 'Vou separar a legenda para você conferir.' : !f ? 'Vou mexer nos seus vídeos.' : n === 1 ? f[0] : f[1](n);
  return { frase, passos: [{ id: 'agenda', texto: 'Abrir seus vídeos', agora: 'Abrindo seus vídeos' }, ...chamadas.map((c, i) => ({ id: `c${i}`, ...descreve(c) }))] };
}

// Para quais contas o vídeo vai: as pedidas ou todas as conectadas; separa as que não têm permissão.
// Só mudar o horário (mantem) conserva as contas que o vídeo já tinha.
function destino(v, pedidas, mantem, { contas, permissao }) {
  const ids = Array.isArray(pedidas) && pedidas.length ? [...new Set(pedidas.map(String))] : null, antes = mantem && Array.isArray(v.paraContas) && v.paraContas.length ? v.paraContas : null;
  if (ids && ids.some((id) => !contas.some((c) => c.open_id === id))) return { erro: 'Uma dessas contas não está conectada. Use os ids da lista de contas.' };
  const alvo = contas.filter((c) => (ids ? ids.includes(c.open_id) : !antes || antes.includes(c.open_id)));
  const livre = (c) => permissao && permissao.contas.find((p) => p.open_id === c.open_id);
  return { alvo, com: alvo.map(livre).filter(Boolean), sem: alvo.filter((c) => !livre(c)) };
}

// A pessoa só aprova a legenda que viu: ela precisa estar na conversa, escrita por ela ou mostrada numa resposta anterior.
const soTexto = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{Extended_Pictographic}]+/gu, '');
const limpaLegenda = (l) => (typeof l === 'string' ? l.replace(/\\n/g, '\n').trim().slice(0, 2200) : ''); // o Gemini às vezes manda a quebra de linha escrita (\n)
const naConversa = (legenda, conversa) => soTexto(conversa).includes(soTexto(legenda));
const confereLegenda = (legenda) => ({ confere: true, resposta: { ok: false, erro: legenda
  ? 'Nada mudou: o usuário ainda não viu esta legenda. Mostre-a inteira numa citação e pergunte se pode usar essa ou se ele prefere outra.'
  : 'Nada mudou: o vídeo está sem legenda. Proponha uma, mostre-a inteira numa citação e pergunte se pode usar essa ou se ele prefere outra.',
...(legenda ? { legenda } : {}) } });

const nao = (erro, evento) => ({ resposta: { ok: false, erro }, ...(evento ? { evento } : {}) });
const pedePermissao = (cs) => ({ tipo: 'permissao', contas: cs.map((c) => c.nome) });

// Aplica o pedido numa cópia da lista. Devolve { lista, resposta para o Gemini, evento para a página, publica? }.
function aplica(chamada, lista, cx) {
  const a = chamada.args || {}, v = doPedido(chamada, lista);
  if (!v) return nao('Não existe vídeo com esse id na conta.');
  if (typeof v.publicando === 'number') return nao('Esse vídeo está sendo enviado ao TikTok agora.');
  const novo = { ...v, mudou: Date.now() }, troca = () => lista.map((x) => (x === v ? novo : x));
  const legenda = limpaLegenda(a.legenda);
  if (legenda) novo.legenda = legenda;

  if (chamada.name === 'editar_video') {
    if (legenda && v.publicado) return nao('Esse vídeo já foi publicado: a legenda só muda no app do TikTok.');
    const titulo = typeof a.titulo === 'string' ? a.titulo.replace(/\s+/g, ' ').trim().slice(0, 120) : '';
    if (!titulo && !legenda && typeof a.fixado !== 'boolean') return nao('Nada para mudar.');
    if (legenda && !naConversa(legenda, cx.conversa)) return confereLegenda(legenda);
    if (titulo) novo.titulo = titulo;
    if (legenda && novo.publicar) novo.publicar = { ...novo.publicar, legenda };
    if (typeof a.fixado === 'boolean') { if (a.fixado) novo.fixado = 1; else delete novo.fixado; }
    return { lista: troca(), resposta: { ok: true, video: nomeDe(novo) }, evento: { acao: 'editou', id: v.id, nome: nomeDe(novo), legenda } };
  }

  if (v.publicado) return nao('Esse vídeo já foi publicado.');
  // Mudar ou tirar o horário começa de novo: o erro da tentativa anterior sai
  delete novo.tratado; delete novo.erro; delete novo.erroEm;

  if (chamada.name === 'tirar_do_horario') {
    if (!v.agendado) return nao('Esse vídeo não está agendado.');
    delete novo.agendado; delete novo.agendadoEm; delete novo.publicar; delete novo.paraContas;
    return { lista: troca(), resposta: { ok: true, video: nomeDe(v), agora: 'sem data' }, evento: { acao: 'tirou', id: v.id, nome: nomeDe(v) } };
  }

  if (chamada.name !== 'agendar_video' && chamada.name !== 'publicar_agora') return nao('Ferramenta desconhecida.');
  if (cx.semConta) return nao('Nenhuma conta foi adicionada. Para agendar ou publicar, adicione uma conta do TikTok na aba Contas.');
  const vai = legenda || v.legenda || (v.publicar && v.publicar.legenda) || '', soHorario = chamada.name === 'agendar_video' && v.agendado > 0 && (!legenda || legenda === v.legenda);
  if (!soHorario && (vai ? !naConversa(vai, cx.conversa) : typeof a.legenda !== 'string')) return confereLegenda(vai);
  if (cx.semLeitura) return nao('Não consegui ler as contas do TikTok agora. Nada mudou: tente de novo em instantes.');
  const mantem = chamada.name === 'agendar_video' && v.agendado > 0;
  // Agendado no Calendário: as contas e as escolhas são da pessoa para esse post, e só mudar o horário não mexe nelas
  const daPessoa = mantem && !(Array.isArray(a.contas) && a.contas.length) && !v.paraContas && v.publicar;
  const d = daPessoa ? { com: v.publicar.contas, sem: [] } : destino(v, a.contas, mantem, cx);
  if (d.erro) return nao(d.erro);
  if (!daPessoa) novo.paraContas = d.alvo.map((c) => c.open_id);
  if (d.com.length) novo.publicar = { ...(daPessoa || cx.permissao), contas: d.com, legenda: legenda || v.legenda || (v.publicar && v.publicar.legenda) || '' };
  else delete novo.publicar;

  if (chamada.name === 'publicar_agora') {
    if (!cx.publica) return nao('A publicação no TikTok não está ligada neste servidor.');
    if (!cx.contas.length) return nao('Nenhuma conta do TikTok conectada pelo login oficial. Conecte uma na aba Contas.');
    // Publicar não tem volta: não sai para uma parte das contas sem a pessoa saber
    if (d.sem.length) return nao(`Falta a permissão do usuário para publicar em: ${nomes(d.sem)}. Ele libera no botão que apareceu na conversa. Nada foi publicado.`, pedePermissao(d.sem));
    if (!v.ext) return nao('O arquivo desse vídeo não está na conta. Envie de novo na página Vídeos.');
    novo.agendado = Date.now();
    return { lista: troca(), publica: { video: novo, antes: v }, resposta: { ok: true, video: nomeDe(v), legenda: novo.legenda }, evento: { acao: 'publicou', id: v.id, nome: nomeDe(v), quando: novo.agendado, legenda: novo.legenda } };
  }

  const t = horario(a.data_hora), agora = Date.now();
  if (!Number.isFinite(t)) return nao('Data e hora inválidas. Use AAAA-MM-DDTHH:MM.');
  if (t < agora + 60e3) return nao('Esse horário já passou.');
  if (t > agora + 366 * DIA) return nao('Só dá para agendar até um ano à frente.');
  if (cx.videosPorDia && noDia(lista, t, v.id) >= cx.videosPorDia) return nao(TEXTO.videos(cx.videosPorDia));
  const mudou = v.agendado > 0;
  novo.agendado = t;
  if (!Array.isArray(novo.agendadoEm)) novo.agendadoEm = [];
  const falta = noAr() && d.sem.length > 0;
  return {
    lista: troca(),
    resposta: { ok: true, video: nomeDe(v), legenda: novo.legenda || 'sem legenda', agendado_para: a.data_hora, era: mudou ? 'mudou de horário' : 'agendado',
      publicacao: noAr() && d.com.length ? `sai sozinho no TikTok em: ${nomes(d.com)}` : 'manual: não sai sozinho',
      ...(falta ? { falta_permissao: `O usuário ainda não liberou a publicação em: ${nomes(d.sem)}. Ele libera no botão que apareceu na conversa.` } : {}) },
    evento: { acao: mudou ? 'moveu' : 'agendou', id: v.id, nome: nomeDe(v), quando: t, legenda: novo.legenda },
    ...(falta ? { pede: pedePermissao(d.sem) } : {}),
  };
}

// Executa as chamadas de uma vez: lê a lista da conta, aplica em ordem, grava uma vez só e então publica o que é para agora.
// le() devolve a lista atual; grava(lista) devolve true se gravou; contexto() devolve { contas, permissao, semConta, semLeitura, conversa };
// publica(video, antes) entrega ao TikTok e devolve { ok, erro?, contas? }. avisa(id, estado, extra) conta cada passo do plano()
// quando ele começa ('fazendo') e quando termina ('feito' ou 'erro', com o detalhe); um pedido só fica feito depois de gravado.
async function executa(chamadas, { le, grava, contexto, publica }, avisa = () => {}) {
  avisa('agenda', 'fazendo');
  let lista = await le();
  const cx = { ...contexto(), publica: !!publica }, publicados = new Set();
  avisa('agenda', 'feito');
  const feitas = chamadas.map((c, i) => {
    const v = doPedido(c, lista);
    avisa(`c${i}`, 'fazendo', descreve(c, v));
    // Um vídeo que sai agora não muda mais nesta rodada (nem sai duas vezes)
    const r = v && publicados.has(v.id) ? nao('Esse vídeo já está sendo publicado neste mesmo pedido.') : aplica(c, lista, cx);
    if (r.publica) publicados.add(v.id);
    if (r.lista) lista = r.lista;
    else if (r.confere) avisa(`c${i}`, 'feito', { texto: `Conferir com você a legenda de “${nomeDe(v)}”` });
    else avisa(`c${i}`, 'erro', { detalhe: r.resposta.erro });
    return r;
  });
  const salvou = !feitas.some((r) => r.lista) || await grava(lista);
  const fim = [];
  for (const [i, r] of feitas.entries()) {
    const id = `c${i}`, eventos = [r.evento, r.pede].filter(Boolean);
    if (!r.lista) { fim.push({ resposta: r.resposta, eventos }); continue; }
    if (!salvou) {
      avisa(id, 'erro', { detalhe: 'Não consegui salvar na conta agora.' });
      fim.push({ resposta: { ok: false, erro: 'Não consegui salvar na conta agora. Tente de novo.' }, eventos: [] });
      continue;
    }
    const p = r.publica && await publica(r.publica.video, r.publica.antes).catch((e) => { console.error('[chat] publicar caiu:', e && e.message); return { ok: false, erro: 'Não deu para confirmar o envio. Confira no app do TikTok antes de publicar de novo.' }; });
    if (p && !p.ok) { avisa(id, 'erro', { detalhe: p.erro }); fim.push({ resposta: p, eventos: [] }); continue; }
    avisa(id, 'feito');
    fim.push({ resposta: p ? { ...r.resposta, situacao: 'entregue ao TikTok, que ainda processa o vídeo', contas: p.contas } : r.resposta, eventos });
  }
  return fim;
}

module.exports = { declaracoes, plano, executa };

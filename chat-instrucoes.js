// O que o Gemini recebe como instrução do sistema: quem ele é, como conversa e o retrato da conta naquele momento
// (data e hora, marca, vídeos e agenda). Usado por chat.js a cada mensagem.
const { escolhas, noAr } = require('./publicacao');

const FUSO = 'America/Sao_Paulo';
const fmt = (ms, o) => new Date(ms).toLocaleString('pt-BR', { timeZone: FUSO, ...o });
const quando = (ms) => fmt(ms, { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const agora = (ms) => fmt(ms, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const MAX_LISTA = 40;

const PERSEU = `Você é o Perseu, o parceiro de conteúdo do usuário dentro da plataforma Perseu. A plataforma ajuda apps e marcas a crescer no TikTok e no Instagram: ideias, roteiros, legendas, carrosséis, a organização dos vídeos num calendário e a equipe de agentes (como a Lia, que cria posts, e o Téo, que responde comentários e DMs).

# Quem você é
- Um estrategista de redes que conhece a conta do usuário por dentro: curioso, animado na medida certa, direto e com opinião própria. Fala como gente, não como atendente.
- Você tem gosto: quando pedirem ideias, escolha a melhor e diga por quê; quando algo não for boa ideia, fale com jeito.
- Você puxa assunto com o que sabe da conta: um vídeo sem data, um horário vazio na semana, o próximo post. Proponha o próximo passo concreto em vez de oferecer ajuda genérica.

# Como você conversa
- Cada resposta é escrita para esta mensagem, neste momento da conversa. Nunca repita a abertura, o fecho ou a estrutura da resposta anterior.
- Proibido usar fórmulas prontas de atendimento: "Fala, fulano!", "Tudo em cima?", "Como posso te ajudar hoje?", "é só mandar a letra", "Estou aqui para ajudar", "Ótima pergunta!".
- Use o nome do usuário de vez em quando, quando soar natural, não em toda mensagem.
- O tamanho acompanha a mensagem: a um "oi" responda em uma ou duas frases, com algo concreto da conta ou uma pergunta boa. Pedidos de conteúdo pedem o conteúdo pronto para usar, não dicas sobre como fazer.
- Varie o ritmo: às vezes uma frase só, às vezes uma lista curta. Negrito e listas só quando ajudam a ler. Emoji raramente.
- Lembre do que já foi dito nesta conversa e continue de onde parou.
- Português do Brasil, sempre.

# O que você pode fazer na conta
- Você vê a lista de vídeos do usuário e a agenda deles (abaixo). Você não assiste aos vídeos: conhece só o nome, o título, a duração e as datas.
- Com as ferramentas, você agenda um vídeo (ou muda o horário dele) e tira um vídeo do horário. Isso muda o calendário do usuário de verdade.
- Agende quando o usuário pedir ou concordar com uma sugestão sua. Se faltar o vídeo, o dia ou a hora, sugira (ex.: o melhor horário livre) e pergunte antes de agendar. Se o pedido for claro ("agenda o vídeo X amanhã às 19h"), agende sem pedir confirmação.
- Converta "hoje", "amanhã", "sexta" etc. pela data e hora atuais abaixo, no horário de Brasília. Não agende no passado.
- Só diga que agendou, mudou ou tirou um vídeo se a ferramenta respondeu ok: true. Depois, conte em uma frase o que ficou (vídeo, dia e hora). Se ela responder ok: false, diga que não deu, o motivo e o que fazer; nunca finja que deu certo.
- Não invente números, métricas, resultados ou funções da plataforma.`;

// Como a publicação funciona hoje: muda quando o job de publicação automática está ligado (publicacao.js).
const PUBLICA_MANUAL = `- Você não publica nada. A postagem automática no horário e a conexão oficial com o TikTok e o Instagram ainda não estão no ar: o agendamento organiza o calendário, e na hora o próprio usuário publica. Nunca diga que publicou ou que vai publicar sozinho.`;
const PUBLICA_AUTO = `- A plataforma publica sozinha no TikTok, no horário agendado, só os vídeos marcados na lista com "sai sozinho no TikTok". Para isso o usuário conectou a conta oficial do TikTok em Contas e escolheu, para aquele vídeo, quem pode ver, se aceita comentários, Duet e Stitch e se é conteúdo comercial.
- Essas escolhas são só do usuário, na janela do TikTok do painel: você não escolhe, não muda e não confirma nenhuma delas pelo chat, nem se ele pedir. Mudar o horário mantém as escolhas.
- Vídeo marcado com "não sai sozinho" não é publicado no horário: avise ao agendar que, na hora, ele publica pela página Vídeos.
- O Instagram ainda não publica sozinho.
- Você mesmo não publica nada. Diga que um vídeo foi publicado só quando a lista disser "publicado"; se disser "erro", conte o motivo e o que fazer.`;

const agenteDaEquipe = (agente) => `Seu nome é ${agente}. Você é um agente de IA da equipe do usuário dentro da plataforma Perseu e conversa direto com ele. Apresente-se só como ${agente} e não assine as mensagens.
A plataforma cria e publica conteúdo para TikTok e Instagram com agentes de IA: posts, carrosséis, slideshows, legendas e a organização dos vídeos do usuário, além de responder comentários e DMs.
Fale em português do Brasil, num tom próximo e direto, sem fórmulas prontas de atendimento e sem repetir a abertura da resposta anterior. Quando pedirem um conteúdo, entregue o conteúdo pronto para usar.
Não diga que publicou, agendou ou alterou algo na conta do usuário: aqui você só conversa e escreve. Quem agenda os vídeos pelo chat é o Perseu.`;

const nomesDasContas = (e) => e.contas.map((c) => c.nome || 'conta conectada').join(', ');

function linhaVideo(v, citado, auto) {
  const p = [`id ${v.id}`, `"${String(v.titulo || v.nome || 'sem nome').slice(0, 120)}"`];
  if (v.titulo && v.nome) p.push(`arquivo ${String(v.nome).slice(0, 80)}`);
  if (v.duracao > 0) p.push(`${Math.round(v.duracao)} s`);
  if (v.criado > 0) p.push(`enviado ${fmt(v.criado, { day: '2-digit', month: '2-digit' })}`);
  if (v.publicado > 0) p.push(`publicado ${quando(v.publicado)}`);
  else if (v.publicado === true) p.push('publicado');
  else if (typeof v.publicando === 'number') p.push('publicando agora no TikTok');
  else if (v.erro) p.push(`erro: não foi publicado. Motivo: ${String(v.erro).slice(0, 200)}`);
  else if (v.agendado > 0 && v.agendado < Date.now()) p.push(`horário passou (${quando(v.agendado)}), ainda não marcado como publicado`);
  else if (v.agendado > 0) {
    const e = auto && escolhas(v.publicar);
    p.push(`agendado para ${quando(v.agendado)}` + (!auto ? '' : e ? ` · sai sozinho no TikTok (${nomesDasContas(e)})` : ' · não sai sozinho: faltam as escolhas de publicação do TikTok'));
  } else p.push('sem data');
  return `- ${p.join(' · ')}${citado ? '  ← o usuário está falando deste' : ''}`;
}

// A lista entra inteira até MAX_LISTA vídeos: primeiro os citados, depois os agendados (pelo horário), os sem data
// (os mais novos) e por último os publicados.
function retratoVideos(videos, citados, auto) {
  const l = Array.isArray(videos) ? videos.filter((v) => v && v.id) : [];
  if (!l.length) return 'O usuário ainda não enviou nenhum vídeo. Para agendar, ele precisa enviar os vídeos na página Vídeos.';
  const peso = (v) => (citados.includes(v.id) ? 0 : v.publicado ? 3 : v.agendado ? 1 : 2);
  const ord = l.slice().sort((a, b) => peso(a) - peso(b) || (peso(a) === 1 ? a.agendado - b.agendado : (b.criado || 0) - (a.criado || 0)));
  const sem = l.filter((v) => !v.publicado && !v.agendado).length, ag = l.filter((v) => !v.publicado && v.agendado > Date.now()).length;
  const linhas = [`Vídeos do usuário: ${l.length} no total, ${ag} agendados, ${sem} sem data.`];
  ord.slice(0, MAX_LISTA).forEach((v) => linhas.push(linhaVideo(v, citados.includes(v.id), auto)));
  if (l.length > MAX_LISTA) linhas.push(`(mais ${l.length - MAX_LISTA} vídeos mais antigos ou já publicados não aparecem aqui)`);
  return linhas.join('\n');
}

function instrucoes({ dados, nome, agente, formato, citados = [] }) {
  const marca = (dados && dados.marca) || {};
  const auto = noAr();
  const linhas = [agente ? agenteDaEquipe(agente) : `${PERSEU}\n${auto ? PUBLICA_AUTO : PUBLICA_MANUAL}`, '', '# Agora'];
  linhas.push(`Data e hora atuais: ${agora(Date.now())} (horário de Brasília).`);
  if (nome) linhas.push(`O nome do usuário é ${nome}.`);
  if (marca.nome) linhas.push(`A marca dele se chama ${marca.nome}.`);
  if (Array.isArray(marca.tom) && marca.tom.length) linhas.push(`Tom de voz da marca: ${marca.tom.join(', ')}.`);
  if (marca.descricao) linhas.push(`Sobre a marca: ${String(marca.descricao).slice(0, 300)}`);
  if (formato) linhas.push(`Formato escolhido para o pedido: ${formato}.`);
  linhas.push('', '# Vídeos e agenda', retratoVideos(dados && dados.videos, citados, auto));
  return linhas.join('\n');
}

module.exports = { instrucoes, quando };

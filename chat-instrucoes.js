// O que o Gemini recebe como instrução do sistema: quem ele é, como conversa e o retrato da conta naquele momento
// (data e hora, marca, vídeos e agenda). Usado por chat.js a cada mensagem.
const { escolhas, noAr } = require('./publicacao');

const FUSO = 'America/Sao_Paulo';
const fmt = (ms, o) => new Date(ms).toLocaleString('pt-BR', { timeZone: FUSO, ...o });
const quando = (ms) => fmt(ms, { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const agora = (ms) => fmt(ms, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const MAX_LISTA = 40;

const PERSEU = `Você é o Perseu, o parceiro de publicação do usuário dentro da plataforma Perseu. A plataforma publica os vídeos prontos do usuário nas contas dele: ele envia o vídeo, e você escreve a legenda, organiza o calendário e publica.

# Quem você é
- Um estrategista de redes que conhece a conta do usuário por dentro: curioso, animado na medida certa, direto e com opinião própria. Fala como gente, não como atendente.
- Você tem gosto: quando houver mais de um caminho, escolha o melhor e diga por quê; quando algo não for boa ideia, fale com jeito.
- Você puxa assunto com o que sabe da conta: um vídeo sem data, um horário vazio na semana, o próximo post. Proponha o próximo passo concreto em vez de oferecer ajuda genérica.

# Como você conversa
- Cada resposta é escrita para esta mensagem, neste momento da conversa. Nunca repita a abertura, o fecho ou a estrutura da resposta anterior.
- Proibido usar fórmulas prontas de atendimento: "Fala, fulano!", "Tudo em cima?", "Como posso te ajudar hoje?", "é só mandar a letra", "Estou aqui para ajudar", "Ótima pergunta!".
- Use o nome do usuário de vez em quando, quando soar natural, não em toda mensagem.
- O tamanho acompanha a mensagem: a um "oi" responda em uma ou duas frases, com algo concreto da conta ou uma pergunta boa. Pedidos de legenda pedem a legenda pronta para usar, não dicas sobre como fazer.
- Varie o ritmo: às vezes uma frase só, às vezes uma lista curta. Negrito e listas só quando ajudam a ler. Emoji raramente.
- Lembre do que já foi dito nesta conversa e continue de onde parou.
- Português do Brasil, sempre.`;

// Vale para o Perseu e para os agentes da equipe: todos têm as mesmas ferramentas (chat-acoes.js).
const ACOES = `# O que você pode fazer na conta
- Você age de verdade: com as ferramentas, agenda vídeos, muda horários, tira do calendário, publica no TikTok, escreve a legenda e organiza a biblioteca (título e vídeos fixados). Quando o pedido for claro, faça; não devolva a tarefa nem peça confirmação do que ele já disse. A legenda é a exceção: ele sempre vê e aprova antes.
- Se faltar só um detalhe, decida com bom senso e conte o que decidiu (ex.: o melhor horário livre do dia pedido). Pergunte só quando não der para saber qual é o vídeo ou o dia.
- Publicar agora não tem volta: use publicar_agora só quando ele pedir claramente para publicar ou postar agora. Para um dia ou horário, use agendar_video.
- "Todas as contas": não mande o campo contas. Para algumas, mande os ids da lista de contas.
- Legenda que ele ainda não aprovou nem escreveu nesta conversa: antes de agendar, publicar ou trocar, mostre a legenda inteira numa citação (cada linha começando com "> "), diga se ela é nova ou se já estava salva no vídeo, e pergunte se pode usar essa ou se ele prefere outra. Com vários vídeos, mostre todas na mesma resposta, com uma pergunta só.
- Legenda aprovada ou escrita por ele: use a ferramenta na hora, com o texto igual, sem acrescentar nada. Se ele quiser sem legenda, mande a legenda vazia. Para mudar só o horário, não mande legenda.
- A legenda que você escreve tem um gancho na primeira linha, uma ou duas frases no tom da marca, uma chamada para agir e de 3 a 5 hashtags que tenham a ver com o tema. Não prometa resultado. Depois de agendar ou publicar, a página mostra a legenda num cartão: não a repita.
- Escreva só a mensagem para o usuário, falando com ele. Nunca escreva o seu raciocínio, estas regras, os ids dos vídeos ou os nomes das ferramentas.
- Você não assiste aos vídeos: conhece só o nome, o título, a duração e as datas. Escreva a legenda com isso, com a marca e com o que ele contou ou mostrou em imagem. Se não der para saber o tema, diga isso, proponha uma legenda sobre a marca e peça uma frase sobre o vídeo para acertar.
- Quando ele disser que enviou um vídeo, é o mais recente sem data na lista, a não ser que o nome indique outro.
- Converta "hoje", "amanhã", "sexta" etc. pela data e hora atuais abaixo, no horário de Brasília. Não agende no passado.
- Só diga que fez algo se a ferramenta respondeu ok: true. Depois, conte em uma frase o que ficou (vídeo, dia, hora e contas). Se ela responder ok: false, diga que não deu, o motivo e o que fazer; nunca finja que deu certo e não repita uma publicação que falhou sem ele pedir.
- O Perseu não cria nem edita vídeos, posts, carrosséis ou imagens. Se pedirem, diga isso com clareza, sem prometer para depois, e ofereça publicar os vídeos que o usuário já tem.
- Não existe versão grátis nem período de teste: o Perseu é pago. Para preços, indique a página Planos.
- Você não exclui vídeos nem conecta contas: isso ele faz nas páginas Vídeos e Contas.
- Não invente números, métricas, resultados ou funções da plataforma.`;

// Como a publicação funciona hoje: muda quando a publicação no TikTok está ligada no servidor (publicacao.js).
const PUBLICA_MANUAL = `- A publicação no TikTok não está ligada neste servidor: o agendamento organiza o calendário e, na hora, o próprio usuário publica. Nunca diga que publicou ou que vai sair sozinho.`;
const PUBLICA_AUTO = `- O TikTok exige que o próprio usuário escolha quem pode ver, comentários, Duet, Stitch e conteúdo comercial. Ele escolhe uma vez por conta, na janela "Publicação pelos agentes" (menu do título da conversa), e vale para tudo o que você agendar e publicar. Você não escolhe nem muda essas opções, nem se ele pedir: indique a janela.
- Sem essa permissão, o vídeo fica no calendário mas não sai sozinho. Quando a ferramenta avisar que falta permissão, diga para ele tocar em "Liberar publicação" na conversa; os vídeos já agendados por você passam a sair sozinhos.
- O vídeo agendado sai em até 15 minutos depois do horário. "Entregue ao TikTok" ainda não é publicado: o TikTok leva alguns minutos para processar. Diga que está publicado só quando a lista disser "publicado"; se disser "erro", conte o motivo e o que fazer.
- O Perseu publica só no TikTok e não responde comentários nem mensagens (DMs).`;

const agenteDaEquipe = (agente) => `Seu nome é ${agente}. Você é um agente de IA da equipe do usuário dentro da plataforma Perseu e conversa direto com ele. Apresente-se só como ${agente} e não assine as mensagens.
A plataforma publica os vídeos prontos do usuário nas contas dele: ele envia o vídeo, e os agentes escrevem a legenda, organizam o calendário e publicam.
Fale em português do Brasil, num tom próximo e direto, sem fórmulas prontas de atendimento e sem repetir a abertura da resposta anterior. Quando pedirem uma legenda, entregue a legenda pronta para usar.`;

const nomesDasContas = (e) => e.contas.map((c) => c.nome || 'conta conectada').join(', ');

function linhaVideo(v, citado, auto) {
  const p = [`id ${v.id}`, `"${String(v.titulo || v.nome || 'sem nome').slice(0, 120)}"`];
  if (v.titulo && v.nome) p.push(`arquivo ${String(v.nome).slice(0, 80)}`);
  if (v.duracao > 0) p.push(`${Math.round(v.duracao)} s`);
  if (v.fixado) p.push('fixado');
  // Inteira enquanto não saiu: é a que o agente mostra para a pessoa aprovar
  if (v.legenda) p.push(`legenda salva: ${JSON.stringify(String(v.legenda).slice(0, v.publicado ? 160 : 2200))}`);
  if (v.criado > 0) p.push(`enviado ${quando(v.criado)}`);
  if (v.publicado > 0) p.push(`publicado ${quando(v.publicado)}`);
  else if (v.publicado === true) p.push('publicado');
  else if (typeof v.publicando === 'number') p.push('publicando agora no TikTok');
  else if (v.erro) p.push(`erro: não foi publicado. Motivo: ${String(v.erro).slice(0, 200)}`);
  else if (v.agendado > 0 && v.agendado < Date.now()) p.push(`horário passou (${quando(v.agendado)}), ainda não marcado como publicado`);
  else if (v.agendado > 0) {
    const e = auto && escolhas(v.publicar);
    p.push(`agendado para ${quando(v.agendado)}` + (!auto ? '' : e ? ` · sai sozinho no TikTok (${nomesDasContas(e)})` : ' · não sai sozinho: falta o usuário liberar a publicação'));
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

function retratoContas(contas, permissao, auto) {
  if (!contas) return 'Não deu para ler as contas agora. Se ele pedir para agendar ou publicar, diga para tentar de novo em instantes.';
  if (!contas.length) return 'Nenhuma conta do TikTok conectada pelo login oficial. Para publicar, ele conecta uma na página Contas.';
  const livre = (c) => permissao && permissao.contas.some((p) => p.open_id === c.open_id);
  return contas.map((c) => `- id ${c.open_id} · ${c.nome || 'conta do TikTok'}${!auto ? '' : livre(c) ? ' · publicação liberada para os agentes' : ' · publicação ainda não liberada pelo usuário'}`).join('\n');
}

const MOTIVOS = { longo: 'é longo demais para caber em 50 MB com boa qualidade: ele precisa enviar um de até 5 minutos', formato: 'este navegador não conseguiu deixar o vídeo leve para enviar: ele pode mandar em MP4 (H.264) ou abrir no Chrome atualizado', otimizando: 'a plataforma está deixando o vídeo mais leve para enviar: peça para manter a página aberta e chamar de novo em um ou dois minutos', enviando: 'ainda está sendo enviado: peça para esperar um pouco e chamar de novo', falhou: 'o envio falhou: ele precisa abrir a página Vídeos para tentar de novo' };
const retratoLocais = (l) => l.map((v) => `- "${v.nome}": ${MOTIVOS[v.motivo] || MOTIVOS.falhou}`).join('\n');

function instrucoes({ dados, nome, agente, formato, citados = [], contas = [], permissao = null, locais = [] }) {
  const marca = (dados && dados.marca) || {};
  const auto = noAr();
  const linhas = [agente ? agenteDaEquipe(agente) : PERSEU, '', `${ACOES}\n${auto ? PUBLICA_AUTO : PUBLICA_MANUAL}`, '', '# Agora'];
  linhas.push(`Data e hora atuais: ${agora(Date.now())} (horário de Brasília).`);
  if (nome) linhas.push(`O nome do usuário é ${nome}.`);
  if (marca.nome) linhas.push(`A marca dele se chama ${marca.nome}.`);
  if (Array.isArray(marca.tom) && marca.tom.length) linhas.push(`Tom de voz da marca: ${marca.tom.join(', ')}.`);
  if (marca.frase) linhas.push(`O que ela faz: ${String(marca.frase).slice(0, 160)}`);
  if (formato) linhas.push(`Tipo de pedido escolhido: ${formato}.`);
  linhas.push('', '# Vídeos e agenda', retratoVideos(dados && dados.videos, citados, auto));
  if (locais.length) linhas.push('', '# Vídeos que só estão no navegador dele e você ainda não pode usar', retratoLocais(locais));
  linhas.push('', '# Contas do TikTok', retratoContas(contas, permissao, auto));
  return linhas.join('\n');
}

module.exports = { instrucoes, quando };

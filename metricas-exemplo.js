// Números de EXEMPLO da página Métricas, só para a prévia local (/painel-previa/metricas, em server.js). O site no ar não usa este arquivo.
const { analisa, REGRA } = require('./metricas-regra');

// posts: [dias atrás, conta, visualizações, curtidas, comentários, compartilhamentos, legenda]
const EXEMPLO = {
  contas: [['suamarca', 2480], ['suamarca.dicas', 1260], ['suamarca.br', 940], ['suamarca.bastidores', 610]],
  posts: [
    [1, 0, 4200, 318, 24, 41, 'O que muda na sua rotina em uma semana'],
    [3, 1, 12800, 1140, 86, 152, 'Testei por 7 dias e anotei tudo'],
    [5, 2, 6900, 512, 37, 64, '3 jeitos de fazer isso mais rápido'],
    [8, 3, 3100, 204, 15, 22, 'Respondendo a pergunta que mais chega'],
    [10, 0, 18400, 1730, 141, 268, 'Ninguém me contou isso antes'],
    [13, 1, 7600, 588, 42, 73, 'Antes e depois, sem edição'],
    [16, 2, 5200, 371, 29, 38, 'Antes e depois, sem edição'],
    [19, 0, 9800, 842, 61, 117, 'Passo a passo em 30 segundos'],
    [23, 3, 4700, 336, 21, 34, 'Bastidores de um dia de trabalho'],
    [26, 1, 3600, 247, 18, 27, 'Vale a pena? Minha opinião sincera'],
    [30, 0, 14200, 1105, 118, 161, 'Três dúvidas em um minuto'],
    [33, 2, 9100, 690, 71, 94, 'Como eu organizo a semana'],
    [37, 1, 6400, 471, 52, 58, 'O detalhe que quase todo mundo ignora'],
    [41, 0, 12300, 968, 109, 139, 'Refiz do zero e mostrei o resultado'],
    [44, 3, 6100, 447, 47, 56, 'Uma manhã inteira em 20 segundos'],
    [52, 2, 11200, 876, 109, 124, 'Comparando as duas opções'],
    [60, 0, 5400, 381, 36, 44, 'Se eu começasse hoje, faria assim'],
    [67, 1, 4800, 352, 26, 39, 'Primeira semana: o que aprendi'],
    [75, 2, 3600, 243, 21, 27, 'O que eu faria diferente'],
    [83, 3, 2900, 188, 17, 22, 'Mostrando como funciona por dentro'],
    [95, 0, 21600, 1820, 204, 247, 'A dica que mais me pediram'],
    [108, 1, 17300, 1390, 163, 198, 'Fiz o teste na frente da câmera'],
    [121, 0, 24900, 2060, 231, 290, 'Isso economiza uma hora por dia'],
    [137, 2, 15800, 1240, 149, 171, 'Pequena mudança, grande diferença'],
    [152, 1, 19200, 1510, 177, 203, 'Cinco coisas que eu queria saber antes'],
    [168, 0, 13700, 1080, 122, 146, 'Primeiro vídeo da conta'],
  ],
};

function exemplo() {
  const agora = Date.now();
  const contas = EXEMPLO.contas.map(([user, seguidores], i) => ({
    open_id: user, user, nome: user, foto: '', seguidores, estado: 'lida', lidaEm: agora, desde: 0, erro: '', ler: false, falta: 312 * 6e4,
    posts: EXEMPLO.posts.filter((p) => p[1] === i).map(([dias, , views, curtidas, comentarios, envios, texto], n) => ({ id: `${i}${n}`, texto, url: '', capa: '', em: agora - dias * 864e5, seg: 30, views, curtidas, comentarios, envios, lido: agora })),
  }));
  return { regra: REGRA, contas: analisa(contas) };
}

module.exports = { exemplo };

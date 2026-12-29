// Endereço de um arquivo de site/ usado pelo painel. Na Vercel leva o número da publicação (?pub=): o navegador guarda
// o arquivo e a troca de tela não espera a rede (cabeçalho em vercel.json); publicar de novo muda o endereço.
const PUBLICACAO = (process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || '').slice(-10);
module.exports = (caminho) => caminho + (PUBLICACAO && '?pub=' + PUBLICACAO);

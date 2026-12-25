// POST /api/chat — conversa com o Perseu (Gemini). Ver chat.js
module.exports = require('../configuracoes').comConfiguracoes((req, res) => require('../chat').api(req, res));

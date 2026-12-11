// POST /api/chat — conversa com o Perseu (Gemini). Ver chat.js
module.exports = (req, res) => require('../chat').api(req, res);

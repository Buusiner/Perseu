// GET /api/tiktok?user=... — lê o perfil público do TikTok (Apify). Ver tiktok.js
module.exports = (req, res) => require('../tiktok').perfil(req, res);

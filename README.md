# Perseu

Site do Perseu (landing page, login e painel), hospedado na Vercel.

## Como funciona

- `site/` — arquivos estáticos (servidos direto pela Vercel)
- `api/` — funções serverless: login com Google via Supabase, `/painel` e `/_next/image`
- `auth.js` — lógica do login, usada pelas funções e pelo servidor local
- `vercel.json` — rotas, cabeçalhos e pasta publicada

Cada `git push` na branch `main` publica uma nova versão na Vercel.

## Rodar localmente

```powershell
node server.js
```

Abra http://localhost:4321. O servidor local imita as rotas da Vercel.

## Variáveis de ambiente

Locais em `.env` (não vai para o Git) e na Vercel em **Settings → Environment Variables**:

```
SUPABASE_URL=https://SEU-PROJETO.supabase.co
SUPABASE_ANON_KEY=sb_publishable_...
```

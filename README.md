# Perseu

Site do Perseu (landing page, login e painel).

## Rodar localmente

```powershell
node server.js
```

Abra http://localhost:4321.

## Configuração

Copie as chaves do Supabase para um arquivo `.env` na raiz (ele não vai para o Git):

```
SUPABASE_URL=https://SEU-PROJETO.supabase.co
SUPABASE_ANON_KEY=...
```

## Estrutura

- `server.js` — servidor local que serve os arquivos de `site/`
- `auth.js` — login com Google via Supabase (`/api/auth/google`, `/auth/callback`, `/painel`, `/api/auth/sair`)
- `site/` — arquivos do site

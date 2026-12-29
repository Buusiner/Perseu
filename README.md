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
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
```

- `SUPABASE_URL` e `SUPABASE_ANON_KEY`: Supabase → Project Settings → API (Project URL e a chave publishable/anon). Sem elas, o login responde "Login ainda não configurado."
- `SUPABASE_SERVICE_ROLE_KEY`: mesma tela, chave secret/service_role. Só fica no servidor; é ela que cria a conta com e-mail e senha. Sem ela, "Criação de conta ainda não configurada."

Numa worktree (`.claude/worktrees/<nome>`) sem `.env` próprio, o `server.js` usa o `.env` da pasta principal do projeto.

## Métricas do TikTok

Desligadas até existir `METRICAS_OFICIAL=1`. Para ligar, nesta ordem:

1. Rodar `supabase/metricas.sql` no Supabase.
2. No painel do TikTok for Developers, pedir os escopos `user.info.stats` e `video.list` para o app e esperar a aprovação. Antes dela, ligar a variável quebra o login do TikTok.
3. Criar `METRICAS_OFICIAL=1` na Vercel ou na tabela `configuracoes` (rode antes `supabase/configuracoes.sql` de novo, que passou a aceitar esse nome). Quem já conectou uma conta precisa conectar de novo.

`METRICAS_APIFY=1` lê pelo perfil público as contas sem esses escopos. Cada leitura é paga (até 30 vídeos por conta).

Com uma das duas ligada, cada conta com plano é lida sozinha uma vez por dia, pela tarefa que roda a cada 15 minutos (`publicacao.js`).

## Cobrança (Asaas)

Desligada até existir `COBRAR_PLANOS=1`. Para ligar, nesta ordem:

1. Rodar `supabase/assinaturas.sql` e `supabase/reembolsos.sql` no Supabase. O primeiro deixa de graça quem já tem plano e lista essas contas.
2. Rodar `supabase/configuracoes.sql` e preencher `ADMIN_EMAILS`, `ASAAS_API_KEY` e `ASAAS_WEBHOOK_TOKEN` na tabela `configuracoes`. No seu computador, as do `.env` valem primeiro.
3. No Asaas, criar o webhook para `https://www.perseu.dev/api/auth/asaas`, com o mesmo token e os eventos de cobrança.
4. Trocar `COBRAR_PLANOS` para `1` na mesma tabela. Vale em até um minuto, sem publicar.

A página Uso da IA do `/admin` precisa de `supabase/uso-ia.sql`, que também se roda uma vez no Supabase.

Os preços ficam em `planos.js` (o que se cobra), `painel-planos.js` e `site/assets/comecar/app.js` (o que se mostra).

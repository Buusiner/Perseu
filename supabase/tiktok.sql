-- Perseu — contas do TikTok conectadas pelo login oficial (Login Kit).
-- Rodar uma vez no Supabase: SQL Editor → New query → colar tudo → Run.
-- Guarda as chaves de acesso de cada conta. Só o servidor (chave secreta) lê e grava:
-- a tabela não dá acesso nenhum para a chave pública, então nenhum navegador vê essas chaves.

create table if not exists public.tiktok_contas (
  user_id           uuid not null references auth.users (id) on delete cascade,
  open_id           text not null,
  nome              text not null default '',
  foto              text not null default '',
  escopos           text not null default '',
  access_token      text not null,
  refresh_token     text not null default '',
  expira_em         timestamptz,
  refresh_expira_em timestamptz,
  conectado_em      timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  primary key (user_id, open_id)
);

alter table public.tiktok_contas enable row level security;
revoke all on public.tiktok_contas from anon, authenticated;
grant select, insert, update, delete on public.tiktok_contas to service_role;

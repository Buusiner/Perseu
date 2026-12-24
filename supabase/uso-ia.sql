-- Perseu — uso da IA: uma linha por mensagem respondida no chat (ver chat.js). Aparece em /admin, na página Uso da IA.
-- Rodar uma vez no Supabase: SQL Editor → New query → colar tudo → Run.
-- Guarda só a quantidade: o texto das conversas não entra aqui.

create table if not exists public.uso_ia (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  criado_em  timestamptz not null default now(),
  entrada    int not null default 0,   -- tokens que a IA leu
  saida      int not null default 0    -- tokens que a IA escreveu, com o raciocínio
);

create index if not exists uso_ia_criado_em on public.uso_ia (criado_em desc);

alter table public.uso_ia enable row level security;
revoke all on public.uso_ia from anon, authenticated;
grant select, insert on public.uso_ia to service_role;

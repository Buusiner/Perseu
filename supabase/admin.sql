-- Perseu — visitas ao site (para a área de admin).
-- Rodar no Supabase: SQL Editor → New query → colar tudo → Run. Pode rodar de novo sem problema.
-- Não guarda IP, cidade, região nem aparelho: só página, origem, se veio do Brasil ou de outro país e, se logado, o usuário.

create table if not exists public.page_views (
  id          bigint generated always as identity primary key,
  criado_em   timestamptz not null default now(),
  caminho     text not null,
  origem      text,              -- de onde veio (referrer)
  utm         jsonb,             -- utm_source, utm_medium, utm_campaign
  visitante   text,              -- id aleatório guardado no navegador
  user_id     uuid references auth.users (id) on delete set null,
  email       text,
  pais        text               -- 'Brasil' ou 'Outro'
);

create index if not exists page_views_criado_em on public.page_views (criado_em desc);

-- Apaga o que era guardado antes e não é mais (região, cidade, aparelho, navegador).
alter table public.page_views
  drop column if exists regiao,
  drop column if exists cidade,
  drop column if exists aparelho,
  drop column if exists navegador;
update public.page_views set pais = case when pais = 'BR' then 'Brasil' else 'Outro' end
  where pais is not null and pais not in ('Brasil', 'Outro');

-- Ninguém de fora lê nem escreve: só o servidor, com a chave secreta (service role).
alter table public.page_views enable row level security;
revoke all on public.page_views from anon, authenticated;

-- O servidor (chave secreta) grava as visitas e lê tudo para a área de admin.
grant select, insert on public.page_views to service_role;

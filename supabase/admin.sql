-- Perseu — visitas ao site (para a área de admin).
-- Rodar uma vez no Supabase: SQL Editor → New query → colar tudo → Run.
-- Não guarda IP: só página, origem, país/cidade (vindos da Vercel), aparelho e, se logado, o usuário.

create table if not exists public.page_views (
  id          bigint generated always as identity primary key,
  criado_em   timestamptz not null default now(),
  caminho     text not null,
  origem      text,              -- de onde veio (referrer)
  utm         jsonb,             -- utm_source, utm_medium, utm_campaign
  visitante   text,              -- id aleatório guardado no navegador
  user_id     uuid references auth.users (id) on delete set null,
  email       text,
  pais        text,
  regiao      text,
  cidade      text,
  aparelho    text,              -- celular / computador / tablet
  navegador   text
);

create index if not exists page_views_criado_em on public.page_views (criado_em desc);

-- Ninguém de fora lê nem escreve: só o servidor, com a chave secreta (service role).
alter table public.page_views enable row level security;
revoke all on public.page_views from anon, authenticated;

-- O servidor (chave secreta) grava as visitas e lê tudo para a área de admin.
grant select, insert on public.page_views to service_role;

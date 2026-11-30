-- Perseu — progresso da criação de conta (onboarding).
-- Rodar uma vez no Supabase: SQL Editor → New query → colar tudo → Run.

create table if not exists public.onboarding (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  passo         int  not null default 1,
  dados         jsonb not null default '{}'::jsonb,
  concluido_em  timestamptz,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Cada pessoa só vê e altera a própria linha.
alter table public.onboarding enable row level security;

grant select, insert, update on public.onboarding to authenticated;

drop policy if exists "onboarding: ver o próprio" on public.onboarding;
create policy "onboarding: ver o próprio" on public.onboarding
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "onboarding: criar o próprio" on public.onboarding;
create policy "onboarding: criar o próprio" on public.onboarding
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "onboarding: editar o próprio" on public.onboarding;
create policy "onboarding: editar o próprio" on public.onboarding
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- O servidor (chave secreta) lê tudo para a área de admin.
grant select on public.onboarding to service_role;

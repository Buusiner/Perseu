-- Perseu — pedidos de reembolso (ver reembolso.js). Aparecem em /admin, na página Reembolsos.
-- Rodar uma vez no Supabase: SQL Editor → New query → colar tudo → Run.
-- Só o servidor lê e grava. O pedido fica guardado mesmo se a conta for apagada.

create table if not exists public.reembolsos (
  id              bigint generated always as identity primary key,
  user_id         uuid references auth.users (id) on delete set null,
  email           text not null default '',
  valor           numeric(10, 2) not null,           -- tudo o que a pessoa pagou e ainda não foi devolvido
  cobrancas       jsonb not null,                    -- ids das cobranças pagas no Asaas (pay_...)
  estado          text not null default 'pedido' check (estado in ('pedido', 'andamento', 'reembolsado')),
  erro            text not null default '',          -- por que a última tentativa não foi
  aprovado_por    text not null default '',
  pedido_em       timestamptz not null default now(),
  reembolsado_em  timestamptz
);

-- Um pedido aberto por pessoa
create unique index if not exists reembolsos_aberto on public.reembolsos (user_id) where estado <> 'reembolsado';

alter table public.reembolsos enable row level security;
revoke all on public.reembolsos from anon, authenticated;
grant select, insert, update on public.reembolsos to service_role;

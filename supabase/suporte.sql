-- Perseu — atendimentos do suporte (ver suporte.js). A pessoa abre em Configurações e conversa em /painel/suporte;
-- a equipe responde em /admin, na página Suporte.
-- Rodar no Supabase: SQL Editor → New query → colar tudo → Run. Rodar de novo é seguro.
-- Só o servidor lê e grava. Quando a conta é apagada, os atendimentos dela vão junto.

create table if not exists public.suporte_pedidos (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  email            text not null default '',
  assunto          text not null default 'outros',
  titulo           text not null,                       -- o começo da primeira mensagem
  estado           text not null default 'aberto' check (estado in ('aberto', 'resolvido')),
  criado_em        timestamptz not null default now(),
  ultima           text not null,                       -- o começo da última mensagem
  ultima_de        text not null default 'pessoa' check (ultima_de in ('pessoa', 'equipe')),
  ultima_em        timestamptz not null default now(),
  visto_pessoa_em  timestamptz not null default now()   -- até quando a pessoa já leu
);
create index if not exists suporte_pedidos_pessoa on public.suporte_pedidos (user_id, ultima_em desc);
create index if not exists suporte_pedidos_ultima on public.suporte_pedidos (ultima_em desc);

create table if not exists public.suporte_mensagens (
  id         bigint generated always as identity primary key,
  pedido_id  uuid not null references public.suporte_pedidos (id) on delete cascade,
  de         text not null check (de in ('pessoa', 'equipe')),
  autor      text not null default '',                  -- o e-mail de quem respondeu pela equipe
  texto      text not null check (char_length(texto) between 1 and 2000),
  criado_em  timestamptz not null default now()
);
create index if not exists suporte_mensagens_pedido on public.suporte_mensagens (pedido_id, id);

alter table public.suporte_pedidos enable row level security;
alter table public.suporte_mensagens enable row level security;
revoke all on public.suporte_pedidos, public.suporte_mensagens from anon, authenticated;
grant select, insert, update, delete on public.suporte_pedidos, public.suporte_mensagens to service_role;

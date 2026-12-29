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
  texto      text not null,
  imagens    text[] not null default '{}',              -- caminhos no bucket suporte-imagens
  criado_em  timestamptz not null default now()
);
-- Quem já tinha a tabela ganha as imagens; a mensagem precisa de texto ou de imagem
alter table public.suporte_mensagens add column if not exists imagens text[] not null default '{}';
alter table public.suporte_mensagens drop constraint if exists suporte_mensagens_texto_check;
alter table public.suporte_mensagens add constraint suporte_mensagens_texto_check
  check (char_length(texto) <= 2000 and cardinality(imagens) <= 4 and (texto <> '' or cardinality(imagens) > 0));
create index if not exists suporte_mensagens_pedido on public.suporte_mensagens (pedido_id, id);

alter table public.suporte_pedidos enable row level security;
alter table public.suporte_mensagens enable row level security;
revoke all on public.suporte_pedidos, public.suporte_mensagens from anon, authenticated;
grant select, insert, update, delete on public.suporte_pedidos, public.suporte_mensagens to service_role;

-- As imagens que a equipe manda. Bucket privado e sem regra de acesso: só abre com um link assinado pelo servidor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('suporte-imagens', 'suporte-imagens', false, 10485760, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

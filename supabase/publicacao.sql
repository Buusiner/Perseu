-- Perseu — fila da publicação automática no TikTok (ver publicacao.js).
-- Rodar uma vez no Supabase: SQL Editor → New query → colar tudo → Run. Precisa de supabase/tiktok.sql antes.
-- Uma linha por vídeo, conta e horário: a chave única impede publicar duas vezes quando a Vercel repete a chamada.
-- Só o servidor (chave secreta) lê e grava.

create table if not exists public.tiktok_publicacoes (
  user_id       uuid   not null references auth.users (id) on delete cascade,
  video_id      text   not null,
  open_id       text   not null,
  agendado      bigint not null,                    -- o horário do vídeo, em ms, quando o job pegou
  estado        text   not null default 'enviando'
                check (estado in ('enviando', 'processando', 'publicado', 'falhou')),
  publish_id    text   not null default '',
  nome          text   not null default '',
  usuario       text   not null default '',
  url           text   not null default '',
  erro          text   not null default '',
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, video_id, open_id, agendado)
);

create index if not exists tiktok_publicacoes_abertas on public.tiktok_publicacoes (criado_em)
  where estado in ('enviando', 'processando');

alter table public.tiktok_publicacoes enable row level security;
revoke all on public.tiktok_publicacoes from anon, authenticated;
grant select, insert, update, delete on public.tiktok_publicacoes to service_role;

-- O job grava o resultado no próprio vídeo (onboarding.dados.videos): o servidor precisa poder editar a linha.
grant update on public.onboarding to service_role;

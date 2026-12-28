-- Perseu — métricas dos vídeos do TikTok (ver metricas.js e a página Métricas).
-- Rodar uma vez no Supabase: SQL Editor → New query → colar tudo → Run. Precisa de supabase/tiktok.sql antes.
-- Só o servidor (chave secreta) lê e grava. Desconectar a conta do TikTok apaga as métricas dela.

-- A última leitura de cada conta, com os vídeos.
create table if not exists public.tiktok_metricas (
  user_id     uuid not null,
  open_id     text not null,
  usuario     text not null default '',
  seguidores  int,
  posts       jsonb not null default '[]'::jsonb,
  desde       timestamptz,                       -- a lista de vídeos está completa a partir daqui
  lida_em     timestamptz,                       -- última leitura que deu certo
  tentou_em   timestamptz,
  lendo_desde timestamptz,                       -- leitura em andamento
  fonte       text not null default '',
  erro        text not null default '',
  primary key (user_id, open_id),
  foreign key (user_id, open_id) references public.tiktok_contas (user_id, open_id) on delete cascade
);

-- O histórico: uma linha por conta e dia. videos = { id do post: [visualizações, curtidas, comentários, compartilhamentos] }
create table if not exists public.tiktok_metricas_dias (
  user_id    uuid not null,
  open_id    text not null,
  dia        date not null,
  seguidores int,
  videos     jsonb not null default '{}'::jsonb,
  primary key (user_id, open_id, dia),
  foreign key (user_id, open_id) references public.tiktok_contas (user_id, open_id) on delete cascade
);

alter table public.tiktok_metricas enable row level security;
alter table public.tiktok_metricas_dias enable row level security;
revoke all on public.tiktok_metricas, public.tiktok_metricas_dias from anon, authenticated;
grant select, insert, update, delete on public.tiktok_metricas, public.tiktok_metricas_dias to service_role;

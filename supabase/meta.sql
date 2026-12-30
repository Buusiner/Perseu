-- Perseu — de onde veio cada compra, para a API de Conversões da Meta (ver meta.js).
-- Rodar uma vez no Supabase: SQL Editor → New query → colar tudo → Run. Precisa de supabase/assinaturas.sql antes.
-- A linha é criada ao assinar e apagada quando a compra é enviada; a de quem não pagou sai depois de 30 dias.
-- Sem esta tabela a compra é enviada do mesmo jeito, só que sem o navegador, o IP e os códigos do anúncio.

create table if not exists public.meta_compras (
  assinatura_id  text primary key references public.assinaturas (id) on delete cascade,
  ip             text,
  navegador      text,          -- user agent
  fbp            text,          -- cookie _fbp do pixel
  fbc            text,          -- cookie _fbc: o clique no anúncio
  pagina         text,          -- endereço da página, sem o que vem depois do "?"
  criado_em      timestamptz not null default now()
);

create index if not exists meta_compras_criado on public.meta_compras (criado_em);

alter table public.meta_compras enable row level security;
revoke all on public.meta_compras from anon, authenticated;
grant select, insert, update, delete on public.meta_compras to service_role;

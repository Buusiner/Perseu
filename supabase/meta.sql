-- Perseu — API de Conversões da Meta (ver meta.js): de onde veio cada compra e a leitura do token.
-- Rodar no Supabase: SQL Editor → New query → colar tudo → Run. Rodar de novo é seguro. Precisa de supabase/assinaturas.sql antes.
-- O token não entra aqui: salve em Vault → Secrets, com o nome META_CAPI_ACCESS_TOKEN.
-- O resultado mostra se a tabela existe e se o token foi salvo, sem mostrar o token.

begin;

-- A linha é criada ao assinar e apagada quando a compra é enviada; a de quem não pagou sai depois de 30 dias.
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
revoke all on public.meta_compras from public, anon, authenticated;
grant select, insert, update, delete on public.meta_compras to service_role;

-- Devolve só este segredo do Vault, e só para o servidor (chave secreta).
create extension if not exists supabase_vault;

create or replace function public.meta_capi_token()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.decrypted_secret from vault.decrypted_secrets as s where s.name = 'META_CAPI_ACCESS_TOKEN' limit 1
$$;

revoke all on function public.meta_capi_token() from public, anon, authenticated;
grant execute on function public.meta_capi_token() to service_role;

commit;

-- A API do Supabase passa a enxergar a tabela e a função na hora
notify pgrst, 'reload schema';

select
  to_regclass('public.meta_compras') is not null as tabela_pronta,
  coalesce(length(trim(public.meta_capi_token())), 0) > 0 as token_salvo,
  has_function_privilege('anon', 'public.meta_capi_token()', 'execute')
    or has_function_privilege('authenticated', 'public.meta_capi_token()', 'execute') as exposto_ao_publico;

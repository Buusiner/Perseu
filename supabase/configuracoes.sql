-- Perseu — chaves e ajustes do site (ver configuracoes.js).
-- Rodar no Supabase: SQL Editor → New query → colar tudo → Run. Rodar de novo é seguro.
-- Depois, preencher a coluna "valor" em Table Editor → configuracoes. A troca vale no site em até um minuto.
-- Só o servidor lê, com a chave secreta. Quem tem acesso ao painel do Supabase também vê os valores.

create table if not exists public.configuracoes (
  nome   text primary key check (nome in ('ADMIN_EMAILS', 'ASAAS_API_KEY', 'ASAAS_WEBHOOK_TOKEN', 'COBRAR_PLANOS', 'PRECO_TESTE', 'METRICAS_OFICIAL', 'METRICAS_APIFY')),
  valor  text not null default ''
);

-- Tabelas criadas antes de existirem o PRECO_TESTE e as METRICAS_*
alter table public.configuracoes
  drop constraint if exists configuracoes_nome_check,
  add constraint configuracoes_nome_check check (nome in ('ADMIN_EMAILS', 'ASAAS_API_KEY', 'ASAAS_WEBHOOK_TOKEN', 'COBRAR_PLANOS', 'PRECO_TESTE', 'METRICAS_OFICIAL', 'METRICAS_APIFY'));

alter table public.configuracoes enable row level security;
revoke all on public.configuracoes from anon, authenticated, service_role;
grant select on public.configuracoes to service_role;

insert into public.configuracoes (nome, valor) values
  ('ADMIN_EMAILS', ''),         -- separados por vírgula
  ('ASAAS_API_KEY', ''),
  ('ASAAS_WEBHOOK_TOKEN', ''),  -- 32 a 255 caracteres, sem espaços
  ('COBRAR_PLANOS', '0'),       -- 1 liga a cobrança
  ('METRICAS_OFICIAL', ''),     -- 1 liga a leitura pela API do TikTok; só depois de o TikTok aprovar os escopos (README)
  ('METRICAS_APIFY', ''),       -- 1 liga a leitura paga pela Apify
  ('PRECO_TESTE', '')           -- "e-mail valor": Business por esse valor ao mês, só para esse e-mail
on conflict (nome) do nothing;

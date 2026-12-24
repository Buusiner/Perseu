-- Perseu — assinaturas pagas pelo Asaas (ver assinatura.js).
-- Rodar uma vez no Supabase: SQL Editor → New query → colar tudo → Run. Precisa de supabase/onboarding.sql antes.
-- Uma linha por assinatura do Asaas. Só o servidor (chave secreta) lê e grava: ninguém muda o próprio plano pelo navegador.

create table if not exists public.assinaturas (
  id             text primary key,                  -- id da assinatura no Asaas (sub_...), ou cortesia-<user_id>
  user_id        uuid not null references auth.users (id) on delete cascade,
  plano          text not null check (plano in ('basic', 'pro', 'plus', 'ultra')),
  ciclo          text not null default 'mensal' check (ciclo in ('mensal', 'anual')),
  contas         int  not null default 1,
  valor          numeric(10, 2) not null default 0, -- o que se cobra por período
  forma          text not null default '' check (forma in ('', 'cartao', 'pix')),
  estado         text not null default 'aguardando'
                 check (estado in ('aguardando', 'ativa', 'cancelada', 'substituida', 'estornada', 'cortesia')),
  dia            int  not null default 1,           -- dia do vencimento (31 vira o último dia nos meses curtos)
  pago_de        date,                              -- vencimento da última cobrança paga
  pago_ate       date,                              -- próximo vencimento: o acesso vale até o fim deste dia, em Brasília
  pago_em        timestamptz,                       -- quando a primeira cobrança foi paga: o prazo do reembolso conta daqui
  pagamento_id   text not null default '',
  proximo        jsonb,                             -- { plano, ciclo, contas } da próxima cobrança; com ela paga, em = dia em que começa
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create index if not exists assinaturas_user on public.assinaturas (user_id);

alter table public.assinaturas enable row level security;
revoke all on public.assinaturas from anon, authenticated;
grant select, insert, update, delete on public.assinaturas to service_role;

-- Quem já tinha plano antes da cobrança continua de graça. O resultado lista essas contas: confira.
-- Para tirar alguém: delete from public.assinaturas where id = 'cortesia-<user_id>';
insert into public.assinaturas (id, user_id, plano, estado)
select 'cortesia-' || o.user_id, o.user_id, o.dados -> 'plano' ->> 'escolhido', 'cortesia'
from public.onboarding o
where o.concluido_em is not null and o.dados -> 'plano' ->> 'escolhido' in ('basic', 'pro', 'plus', 'ultra')
on conflict (id) do nothing;

select u.email, a.plano from public.assinaturas a join auth.users u on u.id = a.user_id where a.estado = 'cortesia';

-- ============================================================
--  Café do Feirante MS — Origem do pedido (site x manual)
--  Cole no SQL Editor do Supabase e clique RUN.
--  source  = 'site' (checkout automático) ou 'manual' (lançado no painel)
--  channel = de onde veio o pedido manual: WhatsApp, Feira, Mercado Livre…
--  Pedidos antigos ficam como 'site'. Seguro rodar mais de uma vez.
-- ============================================================

alter table cafe_diego_orders
  add column if not exists source text not null default 'site';
alter table cafe_diego_orders
  add column if not exists channel text not null default '';
alter table cafe_diego_orders
  add column if not exists notes text not null default '';

alter table cafe_diego_orders
  drop constraint if exists cafe_diego_orders_source_chk;
alter table cafe_diego_orders
  add constraint cafe_diego_orders_source_chk check (source in ('site','manual'));

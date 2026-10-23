-- ============================================================
--  Café do Feirante MS — Link do Mercado Livre por produto
--  Cole no SQL Editor do Supabase e clique RUN.
--  Acrescenta a coluna "mercadolivre_url" (link do anúncio do
--  produto no Mercado Livre). Vazio = sem botão do ML na loja.
--  Seguro rodar mais de uma vez.
-- ============================================================

alter table cafe_diego_products
  add column if not exists mercadolivre_url text not null default '';

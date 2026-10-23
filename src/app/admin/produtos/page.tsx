import { getSupabaseServer } from "@/lib/supabase/server";
import { T } from "@/lib/tables";
import type { Product } from "@/lib/types";
import { ProductForm } from "@/components/admin/ProductForm";
import { HelpButton } from "@/components/admin/HelpButton";
import { PageHeader } from "@/components/admin/PageHeader";
import {
  EmptyState,
  PRODUCT_ROW_GRID,
  SectionHeader,
} from "@/components/admin/ui";
import { Icon } from "@/components/admin/icons";

export const dynamic = "force-dynamic";

export default async function AdminProducts() {
  const sb = await getSupabaseServer();
  const { data } = await sb
    .from(T.products)
    .select("*")
    .order("sort", { ascending: true });
  const products = (data ?? []) as Product[];

  const activeCount = products.filter((p) => p.active).length;
  const mlCount = products.filter((p) => p.mercadolivre_url).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Produtos"
        description="Catálogo da loja: preço, estoque, fotos e onde cada item aparece."
        help={
          <HelpButton title="Como cadastrar produtos">
            <p>
              Edite um produto existente em <strong>Editar</strong> ou cadastre
              um novo no final da página.
            </p>
            <ul className="ml-4 list-disc space-y-0.5">
              <li>
                <strong>Imagem principal e galeria:</strong> suba as fotos
                direto do seu computador (clique e escolha o arquivo). Para
                apagar uma foto já enviada, clique no <strong>×</strong>{" "}
                vermelho no canto dela e salve.
              </li>
              <li>
                <strong>Preço, peso e estoque:</strong> aparecem na loja em
                tempo real.
              </li>
              <li>
                <strong>Mercado Livre:</strong> cole o link do anúncio do
                produto e a loja mostra o botão “Comprar no Mercado Livre”.
                Deixe vazio para não mostrar.
              </li>
              <li>
                <strong>Produto ativo:</strong> desligue para esconder da loja
                sem apagar.
              </li>
              <li>
                <strong>Ordem na loja:</strong> use as setas ↑ ↓ ao lado de cada
                produto para mudar a posição na página.
              </li>
            </ul>
          </HelpButton>
        }
        actions={
          <a
            href="#novo-produto"
            className="btn-gold inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"
          >
            <Icon name="plus" className="h-4 w-4" />
            Novo produto
          </a>
        }
      />

      <section className="glass rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-cream">
              Catálogo
            </h2>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-xs font-medium tabular-nums text-cream/60">
              {products.length}
            </span>
          </div>
          <p className="text-xs tabular-nums text-cream/50">
            {activeCount} ativo{activeCount === 1 ? "" : "s"} ·{" "}
            {products.length - activeCount} inativo
            {products.length - activeCount === 1 ? "" : "s"} · {mlCount} no
            Mercado Livre
          </p>
        </div>

        {products.length === 0 ? (
          <div className="p-5">
            <EmptyState icon="package">
              Nenhum produto ainda. Cadastre o primeiro logo abaixo.
            </EmptyState>
          </div>
        ) : (
          <>
            {/* cabeçalho da tabela (telas largas) */}
            <div
              className={`${PRODUCT_ROW_GRID} hidden border-b border-white/[0.07] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/40 xl:grid`}
            >
              <span className="text-center">Ord.</span>
              <span>Produto</span>
              <span>Categoria</span>
              <span>Peso</span>
              <span className="text-right">Preço</span>
              <span className="text-right">Estoque</span>
              <span>Status</span>
              <span className="sr-only">Ações</span>
            </div>
            <ul className="divide-y divide-white/[0.06]">
              {products.map((p, i) => (
                <li key={p.id}>
                  <ProductForm product={p} index={i} total={products.length} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section id="novo-produto" className="scroll-mt-28 lg:scroll-mt-8">
        <SectionHeader title="Adicionar novo produto" />
        <ProductForm />
      </section>
    </div>
  );
}

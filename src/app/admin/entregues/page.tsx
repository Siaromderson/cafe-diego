import { getSupabaseServer } from "@/lib/supabase/server";
import { T } from "@/lib/tables";
import { BRL } from "@/lib/types";
import { HelpButton } from "@/components/admin/HelpButton";
import { PageHeader } from "@/components/admin/PageHeader";
import { EmptyState, SectionHeader, StatCard } from "@/components/admin/ui";
import { DateRangeFilter } from "@/components/admin/DateRangeFilter";
import { ExportButton } from "@/components/admin/ExportButton";
import { OrderCard, type OrderRow } from "@/components/admin/OrderCard";
import { FilterBar, OriginFilter } from "@/components/admin/OriginFilter";
import { toReportRow } from "@/components/admin/report-rows";
import { resolveRange, inRange } from "@/lib/admin-range";
import { matchesOrigin, resolveOriginFilter } from "@/lib/order-origin";

export const dynamic = "force-dynamic";

export default async function AdminDelivered({
  searchParams,
}: {
  searchParams: Promise<{
    range?: string;
    from?: string;
    to?: string;
    origem?: string;
  }>;
}) {
  const sp = await searchParams;
  // padrão "tudo" aqui — o histórico de entregas costuma ser consultado inteiro
  const range = resolveRange({
    range: sp.range ?? "all",
    from: sp.from,
    to: sp.to,
  });
  const origin = resolveOriginFilter(sp.origem);

  const sb = await getSupabaseServer();
  const { data } = await sb
    .from(T.orders)
    .select("*, order_items:cafe_diego_order_items(*)")
    .eq("status", "delivered")
    .order("created_at", { ascending: false })
    .limit(500);

  const all = (data ?? []) as (OrderRow & {
    address_json?: { city?: string };
  })[];
  const list = all.filter(
    (o) => inRange(o.created_at, range) && matchesOrigin(o, origin)
  );
  const revenue = list.reduce((n, o) => n + (o.total_cents ?? 0), 0);

  const reportRows = list.map(toReportRow);

  return (
    <div>
      <PageHeader
        title="Entregues"
        description="Seu histórico de entregas, com filtro de data e relatório."
        help={
          <HelpButton title="Pedidos entregues">
            <p>
              Quando você marca um pedido como <strong>Entregue</strong> na tela
              de pedidos, ele sai de lá e aparece aqui — seu histórico de
              entregas.
            </p>
            <p>Filtre por data e exporte o relatório quando precisar.</p>
          </HelpButton>
        }
        actions={
          <ExportButton rows={reportRows} filename={`entregues-${range.key}`} />
        }
      />

      <FilterBar>
        <DateRangeFilter />
        <OriginFilter />
      </FilterBar>

      <div className="mt-5 grid max-w-2xl grid-cols-2 gap-3 sm:gap-4">
        <StatCard
          icon="truck"
          label="Entregas"
          value={list.length.toLocaleString("pt-BR")}
          note={range.label}
        />
        <StatCard
          icon="banknote"
          label="Faturado"
          value={BRL(revenue)}
          note={
            list.length
              ? `média ${BRL(Math.round(revenue / list.length))}`
              : "sem entregas"
          }
        />
      </div>

      <div className="mt-8">
        <SectionHeader title="Pedidos entregues" count={list.length} />
        {list.length === 0 ? (
          <EmptyState icon="truck">
            Nenhum pedido entregue neste período.
          </EmptyState>
        ) : (
          <div className="space-y-3">
            {list.map((o) => (
              <OrderCard key={o.id} o={o} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

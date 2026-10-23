import { getSupabaseServer } from "@/lib/supabase/server";
import { T } from "@/lib/tables";
import { BRL } from "@/lib/types";
import { HelpButton } from "@/components/admin/HelpButton";
import { PageHeader } from "@/components/admin/PageHeader";
import { EmptyState, SectionHeader, StatCard } from "@/components/admin/ui";
import { Icon } from "@/components/admin/icons";
import { SalesChart, type ChartPoint } from "@/components/admin/SalesChart";
import { ViewsChart } from "@/components/admin/ViewsChart";
import { DateRangeFilter } from "@/components/admin/DateRangeFilter";
import { ExportButton } from "@/components/admin/ExportButton";
import { OrderCard, type OrderRow } from "@/components/admin/OrderCard";
import { FilterBar, OriginFilter } from "@/components/admin/OriginFilter";
import { toReportRow } from "@/components/admin/report-rows";
import {
  ManualOrderButton,
  type ManualProduct,
} from "@/components/admin/ManualOrder";
import { resolveRange, inRange } from "@/lib/admin-range";
import { matchesOrigin, resolveOriginFilter } from "@/lib/order-origin";
import { getShippingConfig } from "@/lib/shipping";
import {
  formatDateKeyInTz,
  getZonedParts,
  startOfDayInTz,
} from "@/lib/timezone";
import { buildViewsChart, viewsChartWindow } from "@/lib/views-chart";

export const dynamic = "force-dynamic";

export default async function AdminOrders({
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
  const range = resolveRange(sp);
  const origin = resolveOriginFilter(sp.origem);

  const sb = await getSupabaseServer();
  const [{ data: orders }, { data: productRows }, shipCfg] = await Promise.all([
    sb
      .from(T.orders)
      .select("*, order_items:cafe_diego_order_items(*)")
      .order("created_at", { ascending: false })
      .limit(500),
    // Produtos ativos para o formulário de pedido manual.
    sb
      .from(T.products)
      .select("id, name, price_cents, stock")
      .eq("active", true)
      .order("sort", { ascending: true }),
    getShippingConfig(),
  ]);
  const manualProducts = (productRows ?? []) as ManualProduct[];

  // ---- Acessos ao site (métrica de visitas) ----
  const startToday = startOfDayInTz();
  const viewsCount = () =>
    sb.from(T.pageViews).select("*", { count: "exact", head: true });
  let periodViewsQ = viewsCount();
  if (range.from)
    periodViewsQ = periodViewsQ.gte("created_at", range.from.toISOString());
  if (range.to)
    periodViewsQ = periodViewsQ.lte("created_at", range.to.toISOString());
  const [totalRes, todayRes, periodRes] = await Promise.all([
    viewsCount(),
    viewsCount().gte("created_at", startToday.toISOString()),
    periodViewsQ,
  ]);
  const viewsTotal = totalRes.count ?? 0;
  const viewsToday = todayRes.count ?? 0;
  const viewsPeriod = periodRes.count ?? 0;

  // ---- Série de visitas para o gráfico (segue o filtro de data) ----
  const chartWindow = viewsChartWindow(range);
  const { data: viewRows } = await sb
    .from(T.pageViews)
    .select("created_at")
    .gte("created_at", chartWindow.from.toISOString())
    .lte("created_at", chartWindow.to.toISOString())
    .order("created_at", { ascending: true });
  const viewsChart = buildViewsChart(range, viewRows ?? []);

  const all = (orders ?? []) as (OrderRow & {
    paid_at?: string;
    address_json?: { city?: string };
  })[];

  // Filtra pelo período e pela origem (site / manual) selecionados
  const inWindow = all.filter(
    (o) => inRange(o.created_at, range) && matchesOrigin(o, origin)
  );

  // "Entregue" e "Cancelado" saem da lista de pedidos ativos
  const active = inWindow.filter(
    (o) => o.status !== "delivered" && o.status !== "canceled"
  );
  const paid = inWindow.filter(
    (o) => o.status === "paid" || o.status === "delivered"
  );
  const revenue = paid.reduce((n, o) => n + (o.total_cents ?? 0), 0);
  const pendingCount = inWindow.filter((o) => o.status === "pending").length;
  const ticket = paid.length ? Math.round(revenue / paid.length) : 0;

  // ---- Série diária para o gráfico (dentro do período; máx ~30 barras) ----
  const today = new Date();
  let start = range.from ? new Date(range.from) : null;
  const end = range.to ? new Date(range.to) : today;
  if (!start) {
    start = new Date(end);
    start.setDate(end.getDate() - 13);
  }
  const dayMs = 86_400_000;
  let span = Math.floor((end.getTime() - start.getTime()) / dayMs) + 1;
  if (span < 1) span = 1;
  if (span > 31) {
    start = new Date(end);
    start.setDate(end.getDate() - 30);
    span = 31;
  }
  const series: ChartPoint[] = [];
  for (let i = 0; i < span; i++) {
    const d = new Date(start.getTime() + i * dayMs);
    const key = formatDateKeyInTz(d);
    const dayOrders = paid.filter(
      (o) => formatDateKeyInTz(o.paid_at || o.created_at || "") === key
    );
    const { day, month } = getZonedParts(d);
    series.push({
      label: `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`,
      revenueCents: dayOrders.reduce((n, o) => n + (o.total_cents ?? 0), 0),
      orders: dayOrders.length,
    });
  }

  // ---- Linhas para exportar (relatório do período) ----
  const reportRows = inWindow.map(toReportRow);

  return (
    // pb extra no celular: espaço para o botão flutuante "Novo pedido"
    <div className="pb-16 lg:pb-0">
      <PageHeader
        title="Visão geral"
        description="Pedidos, faturamento e acessos do período escolhido."
        help={
          <HelpButton title="O que é esta tela?">
            <p>
              Seu <strong>resumo do negócio</strong>. Os cards e o gráfico
              mostram os números do período escolhido no filtro de data.
            </p>
            <p>
              <strong>Filtro de data:</strong> escolha Hoje, Ontem, Semana, Mês
              ou um período Personalizado — tudo na tela se ajusta.
            </p>
            <p>
              <strong>Novo pedido manual:</strong> lance as vendas feitas fora
              do site (WhatsApp, feira, Mercado Livre, balcão). Elas entram na
              lista, nos números e no relatório, com o selo “Manual”.
            </p>
            <p>
              <strong>Origem:</strong> filtre por pedidos do Site ou Manuais.
            </p>
            <p>
              <strong>Exportar relatório:</strong> baixa uma planilha (.csv) com
              todos os pedidos do período, pronta pro Excel.
            </p>
          </HelpButton>
        }
        actions={
          <>
            <ExportButton rows={reportRows} filename={`pedidos-${range.key}`} />
            <ManualOrderButton
              products={manualProducts}
              cgFeeCents={shipCfg.cgDeliveryCents}
              outFeeCents={shipCfg.outDeliveryCents}
            />
          </>
        }
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
        <FilterBar>
          <DateRangeFilter />
          <OriginFilter />
        </FilterBar>
        <span className="inline-flex items-center gap-1.5 text-xs text-cream/50">
          <Icon name="calendar" className="h-3.5 w-3.5" />
          {range.label}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          icon="orders"
          label="Pedidos"
          value={inWindow.length.toLocaleString("pt-BR")}
          note={`${paid.length} pago${paid.length === 1 ? "" : "s"}`}
        />
        <StatCard
          icon="banknote"
          label="Faturamento"
          value={BRL(revenue)}
          note="pagos + entregues"
        />
        <StatCard
          icon="trending"
          label="Ticket médio"
          value={BRL(ticket)}
          note="por pedido pago"
        />
        <StatCard
          icon="clock"
          label="Aguardando"
          value={pendingCount.toLocaleString("pt-BR")}
          note={pendingCount > 0 ? "pagamento pendente" : "nada pendente"}
          tone={pendingCount > 0 ? "alert" : "default"}
        />
      </div>

      {/* Acessos ao site — faixa de números */}
      <section className="glass mt-4 rounded-2xl">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-6 sm:p-6">
          <div className="flex items-center gap-3 sm:w-52 sm:shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold/20 bg-gold/[0.08] text-gold">
              <Icon name="eye" className="h-4 w-4" />
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/55">
              Acessos ao site
            </span>
            <HelpButton title="Acessos ao site">
              <p>
                Quantas vezes o site foi aberto. Bom para acompanhar a campanha
                do Instagram e o link que você mandou pros contatos.
              </p>
              <p>
                <strong>Hoje</strong> e <strong>Total</strong> são gerais;{" "}
                <strong>No período</strong> e o gráfico abaixo seguem o filtro
                de data acima.
              </p>
            </HelpButton>
          </div>
          <dl className="grid flex-1 grid-cols-3 divide-x divide-white/[0.08]">
            {[
              { k: "Hoje", v: viewsToday },
              { k: "No período", v: viewsPeriod },
              { k: "Total", v: viewsTotal },
            ].map((s) => (
              <div key={s.k} className="px-3 first:pl-0 sm:px-6">
                <dt className="truncate text-xs text-cream/50">{s.k}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums tracking-tight text-cream sm:text-2xl">
                  {s.v.toLocaleString("pt-BR")}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <SalesChart data={series} />
        <ViewsChart meta={viewsChart} />
      </div>

      <div className="mt-10">
        <SectionHeader
          title="Pedidos ativos"
          count={active.length}
          help={
            <HelpButton title="Como gerenciar pedidos">
              <p>
                Aqui ficam os pedidos <strong>em andamento</strong>. Use o
                seletor de status de cada um:
              </p>
              <ul className="ml-4 list-disc space-y-0.5">
                <li>
                  <strong>Aguardando</strong> — cliente ainda não pagou
                </li>
                <li>
                  <strong>Pago</strong> — confirmado (baixa o estoque sozinho)
                </li>
                <li>
                  <strong>Entregue</strong> — sai daqui e vai pra aba
                  “Entregues”
                </li>
                <li>
                  <strong>Cancelar pedido</strong> — remove o pedido da lista
                </li>
              </ul>
            </HelpButton>
          }
        />

        {active.length === 0 ? (
          <EmptyState icon="inbox">
            {origin === "manual"
              ? "Nenhum pedido manual ativo neste período. Use “Novo pedido manual” para lançar uma venda."
              : "Nenhum pedido ativo neste período."}
          </EmptyState>
        ) : (
          <div className="space-y-3">
            {active.map((o) => (
              <OrderCard key={o.id} o={o} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

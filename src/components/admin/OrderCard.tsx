import { BRL } from "@/lib/types";
import { OrderStatus } from "./OrderStatus";
import { ConfirmButton } from "./ConfirmButton";
import { cancelOrder, deleteOrder } from "@/app/admin/actions";
import { formatDateTimeBR, formatPlainDateBR } from "@/lib/timezone";
import {
  DELIVERY_QUOTE_KEY,
  PICKUP_KEY,
  QUOTE_LABEL,
} from "@/lib/shipping-city";
import { isManual, originLabel, paymentLabel } from "@/lib/order-origin";
import { Icon } from "./icons";
import { Expandable } from "./Expandable";
import { formatPhone } from "@/lib/phone";
import { pickupTextFromOrder } from "@/lib/pickup";

const STATUS_BADGE: Record<
  string,
  { label: string; cls: string; dot: string }
> = {
  pending: {
    label: "Aguardando",
    cls: "border-amber/30 bg-amber/10 text-amber-bright",
    dot: "bg-amber-bright",
  },
  paid: {
    label: "Pago",
    cls: "border-gold/30 bg-gold/10 text-gold",
    dot: "bg-gold",
  },
  delivered: {
    label: "Entregue",
    cls: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
    dot: "bg-emerald-300",
  },
  canceled: {
    label: "Cancelado",
    cls: "border-wine-bright/30 bg-wine-bright/10 text-wine-bright",
    dot: "bg-wine-bright",
  },
};

interface Address {
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  district?: string;
  city?: string;
  reference?: string;
}

export interface OrderRow {
  id: string;
  created_at: string;
  delivery_eta?: string | null;
  status: string;
  total_cents?: number;
  shipping_cents?: number;
  shipping_method?: string | null;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  address_json?: Address | null;
  order_items?: { id: string; qty: number; name: string }[];
  /** 'site' (checkout) ou 'manual' (lançado no painel). */
  source?: string | null;
  channel?: string | null;
  notes?: string | null;
  payment_method?: string | null;
}

/** Selo de origem: "Site" ou "Manual · WhatsApp". */
export function OriginBadge({ o }: { o: Pick<OrderRow, "source" | "channel"> }) {
  const manual = isManual(o);
  return (
    <span
      title={manual ? "Pedido lançado à mão no painel" : "Pedido feito pelo site"}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        manual
          ? "border-gold/25 bg-transparent text-gold/90"
          : "border-white/10 bg-white/[0.03] text-cream/55"
      }`}
    >
      <Icon name={manual ? "pencil" : "store"} className="h-3 w-3" />
      {originLabel(o)}
    </span>
  );
}

/** Texto do frete (regras de Campo Grande / a combinar). */
function shippingText(o: OrderRow) {
  if (o.shipping_method === PICKUP_KEY) return "Grátis (retirada)";
  if (o.shipping_method === DELIVERY_QUOTE_KEY) {
    return o.shipping_cents
      ? `${BRL(o.shipping_cents)} (fora de Campo Grande)`
      : `${QUOTE_LABEL} (fora de Campo Grande)`;
  }
  return o.shipping_cents
    ? `${BRL(o.shipping_cents)} (${o.shipping_method ?? "-"})`
    : "Grátis";
}

const colLabel =
  "mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/45";

export function OrderCard({ o }: { o: OrderRow }) {
  const addr = (o.address_json ?? {}) as Address;
  const badge = STATUS_BADGE[o.status] ?? STATUS_BADGE.pending;
  const items = o.order_items ?? [];
  const qty = items.reduce((n, it) => n + (it.qty ?? 0), 0);
  const pickup = o.shipping_method === PICKUP_KEY;
  const pickupPlace = pickup ? pickupTextFromOrder(o.address_json) : "";
  // Pedidos antigos de retirada podem ter guardado o endereço do cliente:
  // ele não é o destino, então não aparece aqui.
  const hasAddress =
    !pickup && Boolean(addr.street || addr.district || addr.cep);
  const pay = paymentLabel(o.payment_method);

  const name = o.customer_name || "Cliente";
  const statusPill = (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
      {badge.label}
    </span>
  );

  // Resumo compacto (sempre visível): toque para ver tudo.
  const summary = (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <p className="truncate font-medium text-cream">{name}</p>
          <span className="hidden shrink-0 text-xs tabular-nums text-cream/40 sm:inline">
            {formatDateTimeBR(o.created_at)}
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
          {statusPill}
          <OriginBadge o={o} />
          <span className="text-xs tabular-nums text-cream/40 sm:hidden">
            {formatDateTimeBR(o.created_at)}
          </span>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-base font-semibold tabular-nums tracking-tight text-gold sm:text-lg">
          {BRL(o.total_cents ?? 0)}
        </p>
        <p className="text-xs tabular-nums text-cream/45">
          {qty} {qty === 1 ? "item" : "itens"}
        </p>
      </div>
    </div>
  );

  return (
    <Expandable summary={summary} label={`Pedido de ${name}, ${BRL(o.total_cents ?? 0)}, ${badge.label}`}>
      <p className="px-4 pt-3 font-mono text-[11px] text-cream/35 sm:px-5">
        Pedido #{o.id.slice(0, 8)} · {formatDateTimeBR(o.created_at)}
      </p>

      {/* Corpo: cliente · itens · entrega */}
      <div className="grid gap-5 px-4 pb-4 pt-3 sm:px-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="min-w-0">
          <p className={colLabel}>Cliente</p>
          <p className="truncate font-medium text-cream">
            {o.customer_name || "Cliente"}
          </p>
          <ul className="mt-1 space-y-0.5 text-sm text-cream/60">
            {o.customer_phone && (
              <li className="flex items-center gap-2">
                <Icon name="phone" className="h-3.5 w-3.5 text-cream/40" />
                <span className="truncate tabular-nums">
                  {formatPhone(o.customer_phone)}
                </span>
              </li>
            )}
            {o.customer_email && (
              <li className="flex items-center gap-2">
                <Icon name="mail" className="h-3.5 w-3.5 text-cream/40" />
                <span className="truncate">{o.customer_email}</span>
              </li>
            )}
          </ul>
        </div>

        <div className="min-w-0">
          <p className={colLabel}>
            Itens{" "}
            <span className="font-normal normal-case tracking-normal text-cream/35">
              · {qty} un.
            </span>
          </p>
          <ul className="space-y-1 text-sm text-cream/80">
            {items.map((it) => (
              <li key={it.id} className="flex gap-2">
                <span className="w-7 shrink-0 tabular-nums text-cream/45">
                  {it.qty}×
                </span>
                <span className="min-w-0">{it.name}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0">
          <p className={colLabel}>
            {pickup ? "Retirada" : "Entrega"}
            {o.delivery_eta && (
              <span className="font-normal normal-case tracking-normal text-cream/35">
                {" "}
                · até {formatPlainDateBR(o.delivery_eta)}
              </span>
            )}
          </p>
          {hasAddress ? (
            <div className="flex gap-2 text-sm text-cream/80">
              <Icon name="mapPin" className="mt-0.5 h-3.5 w-3.5 text-cream/40" />
              <p className="min-w-0">
                {[addr.street, addr.number].filter(Boolean).join(", ")}
                {addr.complement ? ` — ${addr.complement}` : ""}
                <br />
                <span className="text-cream/60">
                  {[addr.district, addr.city].filter(Boolean).join(", ")}
                  {addr.cep ? ` · CEP ${addr.cep}` : ""}
                </span>
                {addr.reference && (
                  <>
                    <br />
                    <span className="text-cream/50">Ref: {addr.reference}</span>
                  </>
                )}
              </p>
            </div>
          ) : (
            <p className="flex gap-2 text-sm text-cream/80">
              <Icon name={pickup ? "store" : "mapPin"} className="mt-0.5 h-3.5 w-3.5 text-cream/40" />
              <span>
                {pickup
                  ? pickupPlace || "Retirada no local"
                  : "Endereço não informado"}
                {!pickup && addr.city ? ` · ${addr.city}` : ""}
              </span>
            </p>
          )}
          <p className="mt-1.5 flex gap-2 text-sm text-cream/55">
            <Icon name="truck" className="mt-0.5 h-3.5 w-3.5 text-cream/40" />
            <span>Frete: {shippingText(o)}</span>
          </p>
          {pay && isManual(o) && (
            <p className="mt-1 flex gap-2 text-sm text-cream/55">
              <Icon name="card" className="mt-0.5 h-3.5 w-3.5 text-cream/40" />
              <span>Pagamento: {pay}</span>
            </p>
          )}
        </div>
      </div>

      {o.notes?.trim() && (
        <div className="mx-4 mb-4 flex gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-sm text-cream/75 sm:mx-5">
          <Icon name="message" className="mt-0.5 h-3.5 w-3.5 text-gold/80" />
          <p className="min-w-0 whitespace-pre-line">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/45">
              Obs.{" "}
            </span>
            {o.notes}
          </p>
        </div>
      )}

      {/* Rodapé: status à esquerda, ações à direita */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/45">
            Status
          </span>
          <OrderStatus id={o.id} status={o.status} />
        </div>
        <div className="ml-auto flex items-center gap-2">
          {o.status !== "canceled" && (
            <ConfirmButton
              label="Cancelar pedido"
              className="rounded-lg px-3 py-2 text-sm text-cream/65 transition-colors hover:bg-white/[0.06] hover:text-cream"
              title="Cancelar este pedido?"
              message={
                <>
                  O pedido de <strong>{o.customer_name || "cliente"}</strong>{" "}
                  sai da lista de ativos, mas continua no histórico. Dá pra
                  reverter mudando o status depois.
                </>
              }
              confirmLabel="Cancelar pedido"
              successMessage="Pedido cancelado."
              action={cancelOrder.bind(null, o.id)}
            />
          )}
          <ConfirmButton
            label={
              <span className="inline-flex items-center gap-1.5">
                <Icon name="trash" className="h-3.5 w-3.5" />
                Excluir
              </span>
            }
            className="rounded-lg border border-wine-bright/25 px-3 py-2 text-sm text-wine-bright transition-colors hover:bg-wine-bright/10"
            title="Excluir este pedido?"
            message={
              <>
                Isso apaga o pedido de{" "}
                <strong>{o.customer_name || "cliente"}</strong> em definitivo,
                com todos os itens. <strong>Não dá pra desfazer.</strong>
              </>
            }
            confirmLabel="Excluir de vez"
            danger
            successMessage="Pedido excluído."
            action={deleteOrder.bind(null, o.id)}
          />
        </div>
      </footer>
    </Expandable>
  );
}

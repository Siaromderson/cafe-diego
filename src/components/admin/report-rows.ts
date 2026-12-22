import { originLabel, paymentLabel } from "@/lib/order-origin";
import { PICKUP_KEY } from "@/lib/shipping-city";
import { pickupTextFromOrder } from "@/lib/pickup";
import type { ReportRow } from "./ExportButton";
import type { OrderRow } from "./OrderCard";

/**
 * Converte um pedido do banco numa linha do relatório (.csv).
 * Arquivo sem "use client": pode ser chamado nas páginas (servidor).
 */
export function toReportRow(o: OrderRow): ReportRow {
  const pickupPlace =
    o.shipping_method === PICKUP_KEY ? pickupTextFromOrder(o.address_json) : "";
  return {
    id: o.id,
    created_at: o.created_at,
    customer_name: o.customer_name ?? "",
    customer_phone: o.customer_phone ?? "",
    customer_email: o.customer_email ?? "",
    status: o.status,
    total_cents: o.total_cents ?? 0,
    shipping_cents: o.shipping_cents ?? 0,
    shipping_method: pickupPlace
      ? `Retirada: ${pickupPlace}`
      : o.shipping_method ?? "",
    city: o.address_json?.city ?? "",
    items: (o.order_items ?? []).map((it) => `${it.qty}x ${it.name}`).join(", "),
    origin: originLabel(o),
    payment: paymentLabel(o.payment_method),
    notes: (o.notes ?? "").trim(),
  };
}

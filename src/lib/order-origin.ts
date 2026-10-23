/**
 * Origem dos pedidos (site x manual) — helpers "puros", sem imports de
 * servidor. Usado no painel (lista, filtro, relatório) e no formulário de
 * pedido manual.
 */

export type OrderSource = "site" | "manual";

/** De onde veio um pedido lançado à mão no painel. */
export const MANUAL_CHANNELS = [
  "WhatsApp",
  "Feira",
  "Mercado Livre",
  "Balcão",
  "Outro",
] as const;

/** Formas de pagamento de um pedido manual (gravadas em `payment_method`). */
export const MANUAL_PAYMENTS = [
  { key: "pix", label: "Pix" },
  { key: "dinheiro", label: "Dinheiro" },
  { key: "cartao", label: "Cartão" },
  { key: "mercadolivre", label: "Mercado Livre" },
  { key: "outro", label: "Outro" },
] as const;

export type ManualPaymentKey = (typeof MANUAL_PAYMENTS)[number]["key"];

/** Rótulos amigáveis para o `payment_method` (manual e site). */
const PAYMENT_LABEL: Record<string, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  cartao: "Cartão",
  mercadolivre: "Mercado Livre",
  outro: "Outro",
  // valores que chegam dos webhooks do site
  credit_card: "Cartão de crédito",
  debit_card: "Cartão de débito",
  account_money: "Saldo Mercado Pago",
  bank_transfer: "Pix",
  ticket: "Boleto",
  mercadopago: "Mercado Pago",
  nupay: "NuPay",
};

export function paymentLabel(method?: string | null): string {
  if (!method) return "";
  return PAYMENT_LABEL[method] ?? method;
}

/** O pedido foi lançado à mão no painel? */
export const isManual = (o: { source?: string | null }) =>
  o.source === "manual";

/** "Site" ou "Manual · WhatsApp" (para o selo e o relatório). */
export function originLabel(o: {
  source?: string | null;
  channel?: string | null;
}): string {
  if (!isManual(o)) return "Site";
  const ch = (o.channel ?? "").trim();
  return ch ? `Manual · ${ch}` : "Manual";
}

/** Filtro de origem da lista de pedidos (?origem=site|manual). */
export type OriginFilter = "all" | OrderSource;

export function resolveOriginFilter(v?: string | null): OriginFilter {
  return v === "site" || v === "manual" ? v : "all";
}

export function matchesOrigin(
  o: { source?: string | null },
  filter: OriginFilter
): boolean {
  if (filter === "all") return true;
  return filter === "manual" ? isManual(o) : !isManual(o);
}

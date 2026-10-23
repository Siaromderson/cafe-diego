"use client";

import { BRL } from "@/lib/types";
import type { CustomerView } from "@/lib/customers";
import { DeleteCustomerButton } from "@/components/admin/DeleteCustomerButton";
import { formatDateBR } from "@/lib/timezone";
import { formatPhone, preparePhone } from "@/lib/phone";
import { Icon } from "./icons";
import { Expandable } from "./Expandable";

const STATUS: Record<string, string> = {
  pending: "Aguardando",
  paid: "Pago",
  delivered: "Entregue",
  canceled: "Cancelado",
};

function nextLabel(c: CustomerView) {
  if (c.nextPurchase == null || c.daysUntilNext == null) return null;
  const date = formatDateBR(c.nextPurchase);
  if (c.daysUntilNext < 0)
    return {
      text: `Atrasado ${Math.abs(c.daysUntilNext)}d (previsto ${date})`,
      tone: "red",
    };
  if (c.daysUntilNext <= 7)
    return { text: `Em ~${c.daysUntilNext}d (${date})`, tone: "gold" };
  return { text: `~${date}`, tone: "cream" };
}

/** Etiqueta da previsão da próxima compra. */
function NextPill({
  next,
  compact = false,
}: {
  next: ReturnType<typeof nextLabel>;
  compact?: boolean;
}) {
  if (!next) {
    // No resumo compacto, "sem previsão" só polui — some.
    if (compact) return null;
    return (
      <span className="inline-flex rounded-full border border-white/[0.06] px-2.5 py-1 text-xs text-cream/40">
        sem previsão ainda
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-medium ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      } ${
        next.tone === "red"
          ? "border-wine-bright/30 bg-wine-bright/10 text-wine-bright"
          : next.tone === "gold"
            ? "border-gold/30 bg-gold/10 text-gold"
            : "border-white/10 bg-white/[0.04] text-cream/70"
      }`}
      title="Previsão da próxima compra com base na frequência"
    >
      <Icon name="sparkle" className="h-3.5 w-3.5" />
      {next.text}
    </span>
  );
}

const chip =
  "rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-xs tabular-nums text-cream/70";

export function CustomerCard({ c }: { c: CustomerView }) {
  const next = nextLabel(c);
  const initial = (c.name || "?").trim().charAt(0).toUpperCase() || "?";
  const name = c.name || "Cliente";
  const wa = preparePhone(c.phone);

  // Resumo compacto: avatar · nome · contato · compras/total · previsão.
  const summary = (
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/20 bg-gold/[0.08] text-sm font-semibold text-gold">
        {initial}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-cream">{name}</p>
        <p className="truncate text-xs text-cream/50">
          {[c.phone && formatPhone(c.phone), c.email].filter(Boolean).join(" · ") || "sem contato"}
        </p>
        <div className="mt-1.5 sm:hidden">
          <NextPill next={next} compact />
        </div>
      </div>
      <div className="hidden shrink-0 sm:block">
        <NextPill next={next} compact />
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold tabular-nums text-gold">
          {BRL(c.totalCents)}
        </p>
        <p className="text-xs tabular-nums text-cream/45">
          {c.paidCount} compra{c.paidCount === 1 ? "" : "s"}
        </p>
      </div>
    </div>
  );

  return (
    <Expandable summary={summary} label={`Cliente ${name}`}>
      <div className="px-4 pb-4 pt-4 sm:px-5">
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          <span className={chip}>
            {c.orderCount} pedido{c.orderCount === 1 ? "" : "s"}
          </span>
          {c.avgIntervalDays != null && (
            <span className={chip}>Compra a cada ~{c.avgIntervalDays}d</span>
          )}
          {c.lastOrder && (
            <span className={chip}>Última compra {formatDateBR(c.lastOrder)}</span>
          )}
          {wa && (
            <a
              href={`https://wa.me/55${wa}`}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/[0.08] px-3 py-1 text-xs font-medium text-gold transition-colors hover:bg-gold/15"
            >
              <Icon name="message" className="h-3.5 w-3.5" />
              Chamar no WhatsApp
            </a>
          )}
        </div>

        {c.addresses.length > 0 && (
          <div className="mb-4">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/45">
              Endereços
            </p>
            <ul className="space-y-1 text-sm text-cream/75">
              {c.addresses.map((a, i) => (
                <li key={i} className="flex gap-2">
                  <Icon
                    name="mapPin"
                    className="mt-0.5 h-3.5 w-3.5 text-cream/40"
                  />
                  <span className="min-w-0">{a}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/45">
          Histórico de pedidos
        </p>
        {c.history.length === 0 ? (
          <p className="text-sm text-cream/50">Nenhum pedido ainda.</p>
        ) : (
          <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-black/10">
            {c.history.map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <span className="tabular-nums text-cream/80">
                    {formatDateBR(h.date)}
                  </span>
                  <span className="ml-2 text-cream/55">{h.items}</span>
                </div>
                <div className="flex items-center gap-3 whitespace-nowrap">
                  <span className="text-xs text-cream/45">
                    {STATUS[h.status] ?? h.status}
                  </span>
                  <span className="font-medium tabular-nums text-gold">
                    {BRL(h.total_cents)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex justify-end">
          <DeleteCustomerButton
            name={c.name}
            phone={c.phone}
            email={c.email}
          />
        </div>
      </div>
    </Expandable>
  );
}

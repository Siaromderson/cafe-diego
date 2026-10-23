"use client";

import { BRL } from "@/lib/types";
import { Icon } from "./icons";

export interface ChartPoint {
  label: string; // ex: "23/06"
  revenueCents: number;
  orders: number;
}

/** Valor curto para o eixo (ex.: "R$ 1,2 mil"). */
const compactBRL = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    notation: "compact",
    maximumFractionDigits: cents >= 100_000 ? 1 : 0,
  });

/** Mostra só 1 rótulo a cada N barras, para não embolar no celular. */
export const labelVisibility = (i: number, n: number) => {
  const xs = Math.max(1, Math.ceil(n / 6));
  const sm = Math.max(1, Math.ceil(n / 12));
  return `${i % xs === 0 ? "visible" : "invisible"} ${
    i % sm === 0 ? "sm:visible" : "sm:invisible"
  }`;
};

/** Alinha o balão nas pontas para ele não sair do cartão. */
export const tipAlign = (i: number, n: number) =>
  i < n / 5
    ? "left-0"
    : i >= n - n / 5
      ? "right-0"
      : "left-1/2 -translate-x-1/2";

/**
 * Gráfico de barras de faturamento por dia (últimos dias).
 * HTML puro — sem bibliotecas. Barras douradas sólidas, balão ao passar o mouse.
 */
export function SalesChart({ data }: { data: ChartPoint[] }) {
  const max = Math.max(1, ...data.map((d) => d.revenueCents));
  const total = data.reduce((n, d) => n + d.revenueCents, 0);
  const totalOrders = data.reduce((n, d) => n + d.orders, 0);
  const n = data.length;

  return (
    <div className="glass min-w-0 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/55">
            <Icon name="banknote" className="h-4 w-4 text-gold" />
            Faturamento por dia
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-cream">
            {BRL(total)}
          </p>
        </div>
        <div className="text-right text-xs text-cream/50">
          <p>Últimos {n} dias</p>
          <p className="mt-0.5 tabular-nums">
            {totalOrders} pedido{totalOrders === 1 ? "" : "s"} pago
            {totalOrders === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {/* Área do gráfico */}
      <div className="relative mt-6 h-44 ml-14 sm:h-48">
        {/* grade: topo, meio e base */}
        {[1, 0.5, 0].map((t) => (
          <div
            key={t}
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-white/[0.07]"
            style={{ bottom: `${t * 100}%` }}
          >
            <span className="absolute right-full top-0 mr-2 -translate-y-1/2 whitespace-nowrap text-[10px] tabular-nums text-cream/40">
              {compactBRL(Math.round(max * t))}
            </span>
          </div>
        ))}

        <div className="absolute inset-0 flex items-end gap-[3px] sm:gap-1.5">
          {data.map((d, i) => {
            const pct = (d.revenueCents / max) * 100;
            const has = d.revenueCents > 0;
            return (
              <div
                key={i}
                className="group relative flex h-full min-w-0 flex-1 items-end"
                aria-label={`${d.label}: ${BRL(d.revenueCents)}, ${d.orders} pedido(s)`}
                role="img"
              >
                <div
                  className={`w-full origin-bottom rounded-t-[4px] transition-colors motion-safe:animate-[grow-bar_0.6s_cubic-bezier(0.22,1,0.36,1)_both] ${
                    has
                      ? "bg-gold/70 group-hover:bg-gold"
                      : "bg-white/[0.08] group-hover:bg-white/15"
                  }`}
                  style={{
                    height: has ? `${Math.max(pct, 3)}%` : "2px",
                    animationDelay: `${i * 25}ms`,
                  }}
                />
                {/* balão */}
                <div
                  className={`pointer-events-none absolute z-10 mb-2 whitespace-nowrap rounded-lg border border-white/10 bg-[rgba(18,11,7,0.92)] px-2.5 py-1.5 text-[11px] hidden shadow-xl group-hover:block ${tipAlign(i, n)}`}
                  style={{ bottom: has ? `${Math.max(pct, 3)}%` : "2px" }}
                >
                  <p className="text-cream/55">{d.label}</p>
                  <p className="font-semibold tabular-nums text-gold">
                    {BRL(d.revenueCents)}
                  </p>
                  <p className="tabular-nums text-cream/55">
                    {d.orders} pedido{d.orders === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* eixo X */}
      <div className="mt-2 flex gap-[3px] ml-14 sm:gap-1.5">
        {data.map((d, i) => (
          <div
            key={i}
            className={`flex min-w-0 flex-1 justify-center ${labelVisibility(i, n)}`}
          >
            <span className="whitespace-nowrap text-[10px] tabular-nums text-cream/45">
              {d.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

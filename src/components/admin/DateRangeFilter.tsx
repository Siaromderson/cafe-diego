"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState } from "react";
import { RANGE_OPTIONS, type RangeKey } from "@/lib/admin-range";
import { inputSmCls } from "./ui";

export function DateRangeFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = (params.get("range") as RangeKey) || "month";
  const [from, setFrom] = useState(params.get("from") ?? "");
  const [to, setTo] = useState(params.get("to") ?? "");

  function go(range: RangeKey, extra?: Record<string, string>) {
    // Mantém os outros filtros da página (ex.: ?origem=manual).
    const sp = new URLSearchParams(params.toString());
    sp.set("range", range);
    sp.delete("from");
    sp.delete("to");
    if (extra?.from) sp.set("from", extra.from);
    if (extra?.to) sp.set("to", extra.to);
    router.push(`${pathname}?${sp.toString()}`);
  }

  return (
    <div className="flex shrink-0 flex-nowrap items-center gap-2 sm:min-w-0 sm:max-w-full sm:flex-wrap">
      {/* Controle segmentado — no celular a barra de filtros inteira rola na horizontal */}
      <div
        role="group"
        aria-label="Período"
        className="glass-soft flex shrink-0 items-center gap-0.5 rounded-xl p-1 sm:max-w-full sm:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {RANGE_OPTIONS.map((o) => {
          const active = current === o.key;
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={active}
              onClick={() =>
                go(o.key, o.key === "custom" ? { from, to } : undefined)
              }
              className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-colors ${
                active
                  ? "bg-gold/[0.14] text-gold ring-1 ring-inset ring-gold/35"
                  : "text-cream/60 hover:bg-white/[0.06] hover:text-cream"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>

      {current === "custom" && (
        <div className="flex shrink-0 items-center gap-2 sm:flex-wrap">
          <input
            type="date"
            aria-label="Data inicial"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={`${inputSmCls} [color-scheme:dark]`}
          />
          <span className="text-xs text-cream/40">até</span>
          <input
            type="date"
            aria-label="Data final"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={`${inputSmCls} [color-scheme:dark]`}
          />
          <button
            type="button"
            onClick={() => go("custom", { from, to })}
            className="btn-ghost rounded-lg px-3 py-1.5 text-xs font-semibold"
          >
            Aplicar
          </button>
        </div>
      )}
    </div>
  );
}

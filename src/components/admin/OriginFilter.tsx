"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { resolveOriginFilter, type OriginFilter as Filter } from "@/lib/order-origin";

const OPTIONS: { key: Filter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "site", label: "Site" },
  { key: "manual", label: "Manual" },
];

/**
 * Barra de filtros: no celular fica numa linha só que rola na horizontal
 * (encosta nas bordas da tela); a partir do sm quebra linha normalmente.
 */
export function FilterBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-4 flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
      {children}
    </div>
  );
}

/** Filtro de origem dos pedidos (Todos · Site · Manual) — via ?origem=. */
export function OriginFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = resolveOriginFilter(params.get("origem"));

  function go(key: Filter) {
    const sp = new URLSearchParams(params.toString());
    if (key === "all") sp.delete("origem");
    else sp.set("origem", key);
    const qs = sp.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <div
      role="group"
      aria-label="Origem do pedido"
      className="glass-soft flex shrink-0 items-center gap-0.5 rounded-xl p-1"
    >
      {OPTIONS.map((o) => {
        const active = current === o.key;
        return (
          <button
            key={o.key}
            type="button"
            aria-pressed={active}
            onClick={() => go(o.key)}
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
  );
}

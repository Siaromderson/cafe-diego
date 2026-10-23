import { COFFEE_TIERS, type CoffeeTier } from "@/lib/types";

// Largura de cada faixa da pirâmide (topo -> base), em % da base.
const WIDTHS = [34, 56, 78, 100];

/** Pirâmide do Café em faixas de CSS (clip-path), com o nível do produto aceso. */
export function CoffeePyramid({ tier }: { tier: CoffeeTier }) {
  return (
    <div>
      <p className="eyebrow">Pirâmide do Café</p>
      <div className="mt-3 flex items-center gap-5">
        <div
          className="flex w-28 shrink-0 flex-col items-center gap-1"
          role="img"
          aria-label={`Nível ${tier} na pirâmide do café`}
        >
          {COFFEE_TIERS.map(({ key }, i) => (
            <span
              key={key}
              className={`block h-5 ${key === tier ? "bg-gold" : "bg-cream/10"}`}
              style={{
                width: `${WIDTHS[i]}%`,
                clipPath: i === 0 ? "polygon(50% 0, 100% 100%, 0 100%)" : "polygon(9% 0, 91% 0, 100% 100%, 0 100%)",
              }}
            />
          ))}
        </div>
        <ul className="flex-1 space-y-1.5">
          {COFFEE_TIERS.map(({ key, label }) => (
            <li
              key={key}
              className={`text-sm ${key === tier ? "font-semibold text-gold" : "text-cream/45"}`}
            >
              {label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

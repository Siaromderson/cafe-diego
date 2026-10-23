import { SENSORY_ATTRS, type Product } from "@/lib/types";

/**
 * Perfil sensorial em formato de ficha de prova: nome do atributo, nota em
 * serifa e uma régua dourada fina (CSS puro — sem bolinhas, sem SVG).
 */

const clamp5 = (v: number) => Math.max(0, Math.min(5, Number(v) || 0));

/** Lista de réguas a partir de valores soltos (usada também na prévia do painel). */
export function SensoryBars({
  values,
  columns = 1,
}: {
  values: number[];
  columns?: 1 | 2;
}) {
  return (
    <dl className={columns === 2 ? "grid grid-cols-2 gap-x-6 gap-y-3" : "space-y-2.5"}>
      {SENSORY_ATTRS.map(({ key, label }, i) => {
        const v = clamp5(values[i]);
        return (
          <div key={key}>
            <div className="flex items-baseline justify-between text-[13px]">
              <dt className="text-cream/70">{label}</dt>
              <dd className="font-display text-base leading-none text-cream [font-variant-numeric:lining-nums_tabular-nums]">
                {v}
                <span className="text-xs text-cream/35">/5</span>
              </dd>
            </div>
            <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-cream/10" aria-hidden="true">
              <div
                className="h-full origin-left rounded-full bg-gradient-to-r from-gold/60 to-gold"
                style={{ transform: `scaleX(${v / 5})` }}
              />
            </div>
          </div>
        );
      })}
    </dl>
  );
}

export function SensoryMeters({
  product,
  large = false,
}: {
  product: Product;
  large?: boolean;
}) {
  const values = SENSORY_ATTRS.map(({ key }) => clamp5(product[key] as number));
  return (
    <div>
      <p className="eyebrow mb-3">Perfil sensorial</p>
      <SensoryBars values={values} columns={large ? 2 : 2} />
    </div>
  );
}

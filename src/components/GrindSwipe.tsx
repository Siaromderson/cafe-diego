"use client";

import { Children, useRef, useState, type ReactNode } from "react";

/**
 * Carrossel de arrastar (celular/tablet) do guia de moagem: rolagem
 * horizontal nativa com encaixe, dica "Arraste para o lado" que some depois
 * do primeiro arraste, contador e barra de progresso.
 */
export function GrindSwipe({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const total = Children.count(children);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [touched, setTouched] = useState(false);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const p = max > 0 ? el.scrollLeft / max : 0;
    setProgress(p);
    setIndex(Math.round(p * (total - 1)));
    if (el.scrollLeft > 8) setTouched(true);
  };

  return (
    <div>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6">
        <p
          className={`flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-gold transition-opacity duration-500 ${
            touched ? "opacity-40" : "opacity-100"
          }`}
          aria-hidden={touched}
        >
          Arraste para o lado
          <span className="grind-nudge inline-block text-base" aria-hidden="true">
            →
          </span>
        </p>
        <span className="font-display text-lg text-cream/70 [font-variant-numeric:lining-nums_tabular-nums]">
          {index + 1}
          <span className="text-cream/35"> / {total}</span>
        </span>
      </div>

      <div
        ref={ref}
        onScroll={onScroll}
        className="mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-6 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ scrollPaddingInline: "1.5rem" }}
        aria-label="Métodos de preparo, da moagem mais grossa à mais fina"
      >
        {Children.map(children, (child) => (
          <div className="w-[78vw] max-w-[340px] shrink-0 snap-start">{child}</div>
        ))}
        {/* respiro no fim para o último cartão encaixar */}
        <div className="w-2 shrink-0" aria-hidden="true" />
      </div>

      <div className="mx-6 mt-5 h-[3px] overflow-hidden rounded-full bg-cream/10" aria-hidden="true">
        <div
          className="h-full origin-left rounded-full bg-gold transition-transform duration-200"
          style={{ transform: `scaleX(${Math.max(1 / total, progress)})` }}
        />
      </div>
    </div>
  );
}

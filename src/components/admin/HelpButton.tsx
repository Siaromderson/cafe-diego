"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./icons";

/**
 * Botão de dúvida "?" que abre um balão explicando como aquela
 * parte do painel funciona. Use ao lado de cada título de seção.
 */
export function HelpButton({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Mantém o balão dentro da tela (no celular ele estourava pela direita).
  useLayoutEffect(() => {
    const el = pop.current;
    if (!open || !el) return;
    el.style.left = "0px";
    const r = el.getBoundingClientRect();
    const overflow = r.right - (window.innerWidth - 12);
    if (overflow > 0) {
      el.style.left = `${-Math.min(overflow, r.left - 12)}px`;
    }
  }, [open]);

  return (
    <div ref={ref} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Ajuda: ${title}`}
        aria-expanded={open}
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
          open
            ? "bg-gold/15 text-gold"
            : "text-cream/40 hover:bg-white/[0.06] hover:text-gold"
        }`}
      >
        <Icon name="help" className="h-[18px] w-[18px]" />
      </button>

      {open && (
        <div
          ref={pop}
          role="dialog"
          aria-label={title}
          className="animate-pop-in glass-strong absolute top-8 z-40 w-72 bg-[rgba(18,11,7,0.95)] rounded-2xl p-4 text-left font-sans shadow-2xl sm:w-80"
        >
          <div className="mb-2 flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gold/[0.12] text-gold">
              <Icon name="lightbulb" className="h-3.5 w-3.5" />
            </span>
            <p className="text-sm font-semibold text-cream">{title}</p>
          </div>
          <div className="space-y-2 text-xs font-normal leading-relaxed tracking-normal text-cream/70 normal-case">
            {children}
          </div>
        </div>
      )}
    </div>
  );
}

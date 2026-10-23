"use client";

import { useId, useState, type ReactNode } from "react";
import { Icon } from "./icons";

/**
 * Cartão compacto que abre ao toque: o resumo fica sempre visível e os
 * detalhes deslizam (altura + opacidade) ao expandir. Os detalhes podem vir
 * renderizados no servidor (children), então serve para qualquer lista.
 */
export function Expandable({
  summary,
  children,
  className = "",
  defaultOpen = false,
  label,
}: {
  summary: ReactNode;
  children: ReactNode;
  className?: string;
  defaultOpen?: boolean;
  /** Nome acessível do botão (ex.: "Pedido de Maria"). */
  label?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();

  return (
    <article
      className={`glass rounded-2xl transition-[border-color,box-shadow] ${
        open ? "ring-1 ring-inset ring-gold/15" : ""
      } ${className}`}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        aria-label={label}
        className="flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left transition-colors hover:bg-white/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 sm:px-5"
      >
        <div className="min-w-0 flex-1">{summary}</div>
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
            open
              ? "border-gold/30 bg-gold/10 text-gold"
              : "border-white/10 text-cream/45"
          }`}
        >
          <Icon
            name="chevronDown"
            className={`h-4 w-4 transition-transform duration-300 ${
              open ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      {/* grid-rows 0fr → 1fr anima a altura sem medir o conteúdo */}
      <div
        id={id}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-white/[0.07]">{children}</div>
        </div>
      </div>
    </article>
  );
}

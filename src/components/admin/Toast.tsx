"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";

/*
 * Avisos rápidos ("toasts") do painel. Qualquer Client Component chama
 * `toast("Pedido salvo")` — sem contexto/provider. O <Toaster /> (montado
 * uma vez no layout do painel) escuta e mostra no topo da tela.
 */

export type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

const EVENT = "admin-toast";

export function toast(message: string, tone: ToastTone = "success") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(EVENT, { detail: { message, tone } })
  );
}

const TONE = {
  success: {
    icon: "checkCircle",
    cls: "border-gold/35 text-cream",
    iconCls: "text-gold",
  },
  error: {
    icon: "alert",
    cls: "border-wine-bright/45 text-cream",
    iconCls: "text-wine-bright",
  },
  info: {
    icon: "info",
    cls: "border-white/15 text-cream",
    iconCls: "text-cream/60",
  },
} as const;

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  useEffect(() => {
    const onToast = (e: Event) => {
      const { message, tone } = (e as CustomEvent).detail as {
        message: string;
        tone: ToastTone;
      };
      const id = ++seq.current;
      setItems((list) => [...list.slice(-2), { id, message, tone }]);
      window.setTimeout(
        () => setItems((list) => list.filter((t) => t.id !== id)),
        tone === "error" ? 7000 : 4200
      );
    };
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);

  // Só existe item depois de um evento no navegador — seguro para o SSR.
  if (items.length === 0) return null;

  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-3 z-[80] flex flex-col items-center gap-2 px-4 sm:top-5 lg:left-60"
    >
      {items.map((t) => {
        const s = TONE[t.tone];
        return (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={`animate-pop-in pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border bg-[rgba(18,11,7,0.94)] px-4 py-3 text-sm shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl ${s.cls}`}
          >
            <Icon name={s.icon} className={`mt-0.5 h-4 w-4 shrink-0 ${s.iconCls}`} />
            <p className="min-w-0 flex-1 leading-relaxed">{t.message}</p>
            <button
              type="button"
              aria-label="Fechar aviso"
              onClick={() =>
                setItems((list) => list.filter((x) => x.id !== t.id))
              }
              className="-mr-1 rounded-md p-0.5 text-cream/40 transition-colors hover:text-cream"
            >
              <Icon name="x" className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>,
    document.body
  );
}

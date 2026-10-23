"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";
import { toast } from "./Toast";

/**
 * Botão de ação com tela de confirmação (modal).
 * Reutilizável para qualquer ação destrutiva: cancelar/excluir pedido,
 * limpar pedidos, excluir produto, etc.
 *
 * - `successMessage`: aviso rápido (toast) quando a ação dá certo.
 * - `requireText`: exige digitar uma palavra (ex.: "APAGAR") para liberar
 *   o botão — para ações que apagam muita coisa de uma vez.
 */
export function ConfirmButton({
  label,
  className = "",
  title,
  message,
  confirmLabel = "Confirmar",
  danger = false,
  action,
  onDone,
  successMessage,
  requireText,
  disabled = false,
}: {
  label: React.ReactNode;
  className?: string;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  action: () => Promise<unknown> | unknown;
  onDone?: () => void;
  successMessage?: string;
  requireText?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [pending, start] = useTransition();

  const unlocked =
    !requireText ||
    typed.trim().toLowerCase() === requireText.trim().toLowerCase();

  const close = () => {
    if (pending) return;
    setOpen(false);
    setTyped("");
  };

  const confirm = () => {
    if (!unlocked) return;
    start(async () => {
      try {
        const r = await action();
        // Ações que devolvem { ok:false, error } também contam como erro.
        if (r && typeof r === "object" && "ok" in r && !r.ok) {
          const err = (r as { error?: string }).error;
          toast(err || "Não deu certo. Tente de novo.", "error");
          return;
        }
        setOpen(false);
        setTyped("");
        if (successMessage) toast(successMessage);
        onDone?.();
      } catch {
        toast("Não deu certo. Confira a internet e tente de novo.", "error");
      }
    });
  };

  // Esc fecha (quando não está processando).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) {
        setOpen(false);
        setTyped("");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, pending]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        className={className}
      >
        {label}
      </button>

      {/* Portal: o modal sai de dentro dos cartões de vidro (backdrop-filter
          prende elementos "fixed" dentro do cartão). */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <button
              type="button"
              aria-label="Fechar"
              onClick={close}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label={title}
              className="glass-strong animate-pop-in relative w-full max-w-sm rounded-2xl p-6 text-center shadow-2xl"
            >
              <div
                className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full border ${
                  danger
                    ? "border-wine-bright/30 bg-wine-bright/10 text-wine-bright"
                    : "border-gold/25 bg-gold/10 text-gold"
                }`}
              >
                <Icon name={danger ? "alert" : "help"} className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-cream">
                {title}
              </h3>
              <div className="mt-2 text-sm leading-relaxed text-cream/65">
                {message}
              </div>

              {requireText && (
                <div className="mt-4 text-left">
                  <label
                    htmlFor="confirm-type"
                    className="mb-1.5 block text-center text-xs text-cream/60"
                  >
                    Para confirmar, digite{" "}
                    <strong className="tracking-widest text-cream">
                      {requireText}
                    </strong>
                  </label>
                  <input
                    id="confirm-type"
                    autoFocus
                    autoComplete="off"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && confirm()}
                    placeholder={requireText}
                    className="w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-center text-sm tracking-widest text-cream placeholder:text-cream/25 outline-none focus:border-wine-bright/60 focus:ring-2 focus:ring-wine-bright/20"
                  />
                </div>
              )}

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={close}
                  disabled={pending}
                  className="btn-ghost flex-1 rounded-full px-4 py-2.5 text-sm disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirm}
                  disabled={pending || !unlocked}
                  className={`flex-1 rounded-full px-4 py-2.5 text-sm disabled:opacity-40 ${
                    danger ? "btn-red" : "btn-gold"
                  }`}
                >
                  {pending ? "Aguarde…" : confirmLabel}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

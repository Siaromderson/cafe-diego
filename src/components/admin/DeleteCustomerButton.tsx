"use client";

import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { deleteCustomer } from "@/app/admin/actions";
import { Icon } from "./icons";
import { toast } from "./Toast";

/**
 * Exclusão de cliente com dupla confirmação:
 * 1) abre o aviso e a pessoa clica em "Sim, quero excluir";
 * 2) digita uma palavra de confirmação (o nome do cliente, "APAGAR" ou
 *    "DELETAR") para liberar o botão de excluir de verdade.
 */
export function DeleteCustomerButton({
  name,
  phone,
  email,
}: {
  name: string;
  phone?: string;
  email?: string;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();

  const accepted = [name, "APAGAR", "DELETAR", "EXCLUIR"]
    .filter(Boolean)
    .map((w) => w.trim().toLowerCase());
  const canDelete = accepted.includes(text.trim().toLowerCase());

  function close() {
    if (pending) return;
    setOpen(false);
    setStep(1);
    setText("");
  }

  function confirm() {
    if (!canDelete) return;
    start(async () => {
      try {
        await deleteCustomer({ phone, email });
        setOpen(false);
        setStep(1);
        setText("");
        toast(`${name || "Cliente"} foi excluído.`);
      } catch {
        toast("Não foi possível excluir. Tente de novo.", "error");
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-wine-bright/25 px-3 py-1.5 text-xs font-medium text-wine-bright/90 transition-colors hover:bg-wine-bright/10 hover:text-wine-bright"
      >
        <Icon name="trash" className="h-3.5 w-3.5" />
        Excluir cliente
      </button>

      {/* Portal: o modal sai de dentro dos cartões de vidro (backdrop-filter
          prende elementos "fixed" dentro do cartão). */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <button
              type="button"
              aria-label="Fechar"
              onClick={close}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label={`Excluir ${name || "cliente"}`}
              className="glass-strong animate-pop-in relative w-full max-w-sm rounded-2xl p-6 text-center shadow-2xl"
            >
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-wine-bright/30 bg-wine-bright/10 text-wine-bright">
                <Icon name="alert" className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-cream">
                Excluir {name || "cliente"}?
              </h3>

              {step === 1 ? (
                <>
                  <div className="mt-2 text-sm text-cream/65">
                    Isso apaga{" "}
                    <strong>o cliente, os pedidos e o histórico</strong> dele em
                    definitivo. <strong>Não dá pra desfazer.</strong>
                  </div>
                  <div className="mt-6 flex gap-3">
                    <button
                      type="button"
                      onClick={close}
                      className="btn-ghost flex-1 rounded-full px-4 py-2.5 text-sm"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="btn-red flex-1 rounded-full px-4 py-2.5 text-sm"
                    >
                      Sim, quero excluir
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="mt-2 text-sm text-cream/65">
                    Para confirmar, digite{" "}
                    <strong className="text-cream">APAGAR</strong> (ou o nome do
                    cliente) abaixo.
                  </div>
                  <input
                    autoFocus
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && confirm()}
                    placeholder="APAGAR"
                    className="mt-4 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-center text-sm tracking-widest text-cream placeholder:text-cream/30 outline-none focus:border-wine-bright/60 focus:ring-2 focus:ring-wine-bright/20"
                  />
                  <div className="mt-5 flex gap-3">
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
                      disabled={!canDelete || pending}
                      className="btn-red flex-1 rounded-full px-4 py-2.5 text-sm disabled:opacity-40"
                    >
                      {pending ? "Excluindo…" : "Excluir definitivamente"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

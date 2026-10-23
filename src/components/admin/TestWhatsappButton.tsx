"use client";

import { useState, useTransition } from "react";
import { Icon } from "./icons";

type Result = { ok: boolean; message: string };

/**
 * Botão "Enviar teste" do WhatsApp. Chama a server action e mostra o
 * resultado (sucesso/erro) logo abaixo, sem recarregar a página.
 */
export function TestWhatsappButton({
  action,
}: {
  action: () => Promise<Result>;
}) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<Result | null>(null);

  const run = () =>
    start(async () => {
      setResult(null);
      try {
        setResult(await action());
      } catch {
        setResult({
          ok: false,
          message: "Erro inesperado ao enviar. Tente de novo.",
        });
      }
    });

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={run}
        disabled={pending}
        className="btn-gold inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm disabled:opacity-60"
      >
        <Icon name="message" className="h-4 w-4" />
        {pending ? "Enviando…" : "Enviar teste"}
      </button>
      {result && (
        <p
          role="status"
          className={`flex max-w-xs items-start gap-1.5 text-right text-sm ${
            result.ok ? "text-gold" : "text-wine-bright"
          }`}
        >
          <Icon
            name={result.ok ? "checkCircle" : "alert"}
            className="mt-0.5 h-4 w-4"
          />
          <span>{result.message}</span>
        </p>
      )}
    </div>
  );
}

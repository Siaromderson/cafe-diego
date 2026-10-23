"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { saveSettings } from "@/app/admin/actions";
import { ConfirmButton } from "./ConfirmButton";
import { Icon } from "./icons";
import { toast } from "./Toast";

/*
 * Peças do formulário único de configurações (telas Conteúdo e
 * Configurações): o estado dos campos com "o que mudou", a barra fixa de
 * salvar e o aviso ao sair com alterações não salvas.
 */

type Values = Record<string, string>;

/**
 * Estado de um formulário de settings: valores atuais x valores salvos.
 * `save()` grava só o que mudou (em lote) e mostra o aviso de sucesso.
 */
export function useSettingsForm(
  initial: Values,
  opts: {
    validate?: (values: Values) => Record<string, string>;
    successMessage?: string;
  } = {}
) {
  const [values, setValues] = useState<Values>(initial);
  const [saved, setSaved] = useState<Values>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const changed = useMemo(
    () =>
      Object.keys(values).filter((k) => (values[k] ?? "") !== (saved[k] ?? "")),
    [values, saved]
  );
  const { validate } = opts;
  const errors = useMemo(() => validate?.(values) ?? {}, [validate, values]);

  const setValue = useCallback((key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setError(null);
  }, []);

  const discard = useCallback(() => {
    setValues(saved);
    setError(null);
    setShowErrors(false);
    toast("Alterações descartadas.", "info");
  }, [saved]);

  const successMessage =
    opts.successMessage ?? "Alterações salvas — já estão no site.";

  const save = useCallback(async () => {
    if (saving || changed.length === 0) return;
    const bad = changed.filter((k) => errors[k]);
    if (bad.length) {
      setShowErrors(true);
      const msg = "Confira os campos marcados em vermelho antes de salvar.";
      setError(msg);
      toast(msg, "error");
      document
        .getElementById(`field-${bad[0]}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const snapshot = { ...values };
    const entries: Values = {};
    for (const k of changed) entries[k] = snapshot[k] ?? "";
    setSaving(true);
    setError(null);
    try {
      const r = await saveSettings(entries);
      if (r.ok) {
        // Grava como "salvo" o que foi enviado (se digitou durante o envio,
        // o que mudou depois continua marcado como pendente).
        setSaved((prev) => ({ ...prev, ...entries }));
        setShowErrors(false);
        toast(successMessage);
      } else {
        const msg = r.error ?? "Não foi possível salvar. Tente de novo.";
        setError(msg);
        toast(msg, "error");
      }
    } catch {
      const msg = "Não foi possível salvar. Confira a internet e tente de novo.";
      setError(msg);
      toast(msg, "error");
    } finally {
      setSaving(false);
    }
  }, [saving, changed, errors, values, successMessage]);

  return {
    values,
    setValue,
    changed,
    dirty: changed.length > 0,
    isChanged: (k: string) => changed.includes(k),
    errors: showErrors ? errors : pickChangedErrors(errors, changed),
    saving,
    error,
    save,
    discard,
  };
}

/** Mostra o erro de um campo assim que ele é alterado (não antes). */
function pickChangedErrors(errors: Record<string, string>, changed: string[]) {
  const out: Record<string, string> = {};
  for (const k of changed) if (errors[k]) out[k] = errors[k];
  return out;
}

/**
 * Barra fixa no rodapé que só aparece quando há alterações não salvas:
 * "Você tem N alterações não salvas" · [Descartar] [Salvar alterações].
 * Atalho: Ctrl/Cmd + S salva.
 */
export function SaveBar({
  count,
  saving,
  error,
  onSave,
  onDiscard,
}: {
  count: number;
  saving: boolean;
  error?: string | null;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const visible = count > 0 || saving;

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        onSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, onSave]);

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 px-3 pb-2 sm:px-6 lg:bottom-0 lg:left-60 lg:px-10 lg:pb-5">
      <div
        role="region"
        aria-label="Alterações não salvas"
        className="animate-pop-in pointer-events-auto mx-auto flex w-full max-w-6xl flex-col gap-3 rounded-2xl border border-gold/25 bg-[rgba(18,11,7,0.94)] px-4 py-3 shadow-[0_-10px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:flex-row sm:items-center sm:px-5"
      >
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <span className="relative mt-1.5 flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold/60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-cream">
              {saving ? (
                "Salvando alterações…"
              ) : (
                <>
                  Você tem{" "}
                  <span className="tabular-nums text-gold">{count}</span>{" "}
                  {count === 1 ? "alteração não salva" : "alterações não salvas"}
                </>
              )}
            </p>
            {error ? (
              <p className="mt-0.5 text-xs text-wine-bright">{error}</p>
            ) : (
              <p className="mt-0.5 hidden text-xs text-cream/45 sm:block">
                Nada muda no site até você salvar.
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ConfirmButton
            label={
              <span className="inline-flex items-center gap-1.5">
                <Icon name="undo" className="h-4 w-4" />
                Descartar
              </span>
            }
            disabled={saving}
            className="btn-ghost flex-1 rounded-full px-4 py-2.5 text-sm disabled:opacity-40 sm:flex-none"
            title="Descartar as alterações?"
            message={
              <>
                Os campos voltam a ficar como estão <strong>no site agora</strong>.
                O que você digitou e não salvou será perdido.
              </>
            }
            confirmLabel="Descartar"
            action={onDiscard}
          />
          <button
            type="button"
            onClick={onSave}
            disabled={saving || count === 0}
            className="btn-gold inline-flex flex-[2] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm disabled:opacity-60 sm:flex-none"
          >
            {saving ? (
              <>
                <Spinner />
                Salvando…
              </>
            ) : (
              <>
                <Icon name="check" className="h-4 w-4" />
                Salvar alterações
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
    />
  );
}

/**
 * Avisa antes de sair com alterações não salvas:
 * - fechar/recarregar a aba → aviso do navegador (beforeunload);
 * - clicar num link do painel → pergunta aqui mesmo.
 */
export function LeaveGuard({ when }: { when: boolean }) {
  const router = useRouter();
  const [href, setHref] = useState<string | null>(null);
  const leaving = useRef(false);

  useEffect(() => {
    if (!when) return;
    leaving.current = false;

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (leaving.current) return;
      e.preventDefault();
      e.returnValue = "";
    };

    // Captura no window: roda antes do <Link> do Next (que escuta no document).
    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement)) return;
      if (a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return; // externo: beforeunload
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      )
        return; // âncora na mesma página
      e.preventDefault();
      e.stopPropagation();
      setHref(url.pathname + url.search + url.hash);
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("click", onClick, true);
    };
  }, [when]);

  useEffect(() => {
    if (!href) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setHref(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [href]);

  if (!href) return null;

  const leave = () => {
    leaving.current = true;
    const to = href;
    setHref(null);
    router.push(to);
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Fechar aviso"
        onClick={() => setHref(null)}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label="Sair sem salvar?"
        className="glass-strong animate-pop-in relative w-full max-w-sm rounded-2xl p-6 text-center shadow-2xl"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-amber/30 bg-amber/10 text-amber-bright">
          <Icon name="alert" className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-lg font-semibold tracking-tight text-cream">
          Sair sem salvar?
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-cream/65">
          Você tem alterações que ainda <strong>não foram salvas</strong>. Se
          sair agora, elas serão perdidas.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => setHref(null)}
            className="btn-gold flex-1 rounded-full px-4 py-2.5 text-sm"
          >
            Continuar editando
          </button>
          <button
            type="button"
            onClick={leave}
            className="btn-ghost flex-1 rounded-full px-4 py-2.5 text-sm"
          >
            Sair sem salvar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Marca discreta "alterado" ao lado do rótulo de um campo. */
export function ChangedDot({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span
      title="Alterado — ainda não salvo"
      className="ml-1.5 inline-block h-1.5 w-1.5 translate-y-[-1px] rounded-full bg-gold align-middle"
    />
  );
}

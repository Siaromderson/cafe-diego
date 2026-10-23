"use client";

import { ChangedDot } from "./SettingsForm";
import { tileCls } from "./ui";

/**
 * Liga/desliga (controlado). Faz parte do formulário único da página: a
 * mudança só vale depois de "Salvar alterações".
 * Usado, por ex., para ativar/desativar formas de pagamento no checkout.
 */
export function ToggleField({
  settingKey,
  label,
  hint,
  checked,
  onChange,
  changed = false,
}: {
  settingKey: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  changed?: boolean;
}) {
  return (
    <div
      id={`field-${settingKey}`}
      className={`${tileCls} flex items-center justify-between gap-4 ${
        changed ? "border-gold/30" : ""
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-cream">
          {label}
          <ChangedDot show={changed} />
        </p>
        {hint && <p className="mt-0.5 text-xs text-cream/45">{hint}</p>}
        <p
          className={`mt-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] ${
            checked ? "text-gold" : "text-cream/35"
          }`}
        >
          {checked ? "Ligado" : "Desligado"}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50 ${
          checked ? "border-gold/60 bg-gold/80" : "border-white/10 bg-white/10"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-[18px] w-[18px] rounded-full shadow transition-transform duration-200 ${
            checked ? "translate-x-5 bg-espresso" : "translate-x-0 bg-cream/70"
          }`}
        />
      </button>
    </div>
  );
}

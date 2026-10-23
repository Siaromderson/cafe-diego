"use client";

import type { ReactNode } from "react";
import { ChangedDot } from "./SettingsForm";
import { SelectBox, hintCls, inputCls, labelCls } from "./ui";

/**
 * Campo de um formulário de configurações (controlado). Não salva sozinho:
 * quem salva é a barra "Salvar alterações" da página (ver SettingsForm).
 */
export function SettingField({
  settingKey,
  label,
  value,
  onChange,
  hint,
  multiline = false,
  rows = 4,
  options,
  changed = false,
  error,
  prefix,
  suffix,
  placeholder,
  inputMode,
  className = "",
}: {
  settingKey: string;
  label: ReactNode;
  value: string;
  onChange: (v: string) => void;
  hint?: ReactNode;
  multiline?: boolean;
  rows?: number;
  /** Quando definido, vira um seletor (em vez de campo de texto). */
  options?: { value: string; label: string }[];
  /** Mostra a marquinha dourada de "alterado". */
  changed?: boolean;
  error?: string;
  /** Texto fixo antes/depois do campo (ex.: "R$", "%"). */
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  inputMode?: "text" | "decimal" | "numeric" | "tel" | "url" | "email";
  className?: string;
}) {
  const id = `field-${settingKey}`;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const ring = error
    ? "border-wine-bright/60 focus:border-wine-bright/70 focus:ring-wine-bright/20"
    : changed
      ? "border-gold/35"
      : "";

  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className={labelCls}>
        {label}
        <ChangedDot show={changed} />
      </label>

      {options ? (
        <SelectBox
          id={id}
          value={value}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          className={ring}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectBox>
      ) : multiline ? (
        <textarea
          id={id}
          value={value}
          rows={rows}
          placeholder={placeholder}
          aria-describedby={describedBy}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} resize-y leading-relaxed ${ring}`}
        />
      ) : (
        <div className="relative">
          {prefix && (
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-cream/40">
              {prefix}
            </span>
          )}
          <input
            id={id}
            value={value}
            placeholder={placeholder}
            inputMode={inputMode}
            aria-describedby={describedBy}
            aria-invalid={Boolean(error)}
            onChange={(e) => onChange(e.target.value)}
            className={`${inputCls} ${prefix ? "pl-10" : ""} ${
              suffix ? "pr-10" : ""
            } ${inputMode === "decimal" || inputMode === "numeric" || inputMode === "tel" ? "tabular-nums" : ""} ${ring}`}
          />
          {suffix && (
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-cream/40">
              {suffix}
            </span>
          )}
        </div>
      )}

      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-wine-bright">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className={hintCls}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}

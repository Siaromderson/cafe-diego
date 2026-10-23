import type { ReactNode, SelectHTMLAttributes } from "react";
import { Icon, type IconName } from "./icons";

/*
 * Peças visuais compartilhadas do painel (CRM). Tudo aqui é "burro" (sem
 * estado), então serve tanto para Server quanto para Client Components.
 * Um só estilo de campo, de rótulo e de cartão para o painel inteiro.
 */

/** Campo de texto/número/select padrão — foco com anel dourado. */
export const inputCls =
  "w-full rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-sm text-cream placeholder:text-cream/30 outline-none transition-colors focus:border-gold/60 focus:ring-2 focus:ring-gold/20 disabled:opacity-50";

/** Versão compacta (barras de filtro, seletor de status). */
export const inputSmCls =
  "rounded-lg border border-white/10 bg-black/25 px-2.5 py-1.5 text-xs text-cream outline-none transition-colors focus:border-gold/60 focus:ring-2 focus:ring-gold/20 disabled:opacity-50";

/** Rótulo em versalete pequeno. */
export const labelCls =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/55";

/** Texto de ajuda embaixo do campo. */
export const hintCls = "mt-1.5 text-xs leading-relaxed text-cream/45";

/** Input de arquivo com botão "pílula" dourado. */
export const fileCls =
  "block w-full text-xs text-cream/60 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-gold/15 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-gold hover:file:bg-gold/25";

/** Bloco de campo dentro de um painel (mais leve que o vidro). */
export const tileCls =
  "rounded-xl border border-white/[0.07] bg-white/[0.025] p-4";

/** Select com seta própria (o nativo some com appearance-none). */
export function SelectBox({
  className = "",
  small = false,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { small?: boolean }) {
  return (
    <div className={`relative ${small ? "inline-block" : "w-full"}`}>
      <select
        {...props}
        className={`${small ? inputSmCls : inputCls} w-full cursor-pointer appearance-none ${
          small ? "pr-7" : "pr-9"
        } [&>option]:bg-coffee-2 ${className}`}
      >
        {children}
      </select>
      <Icon
        name="chevronDown"
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-cream/45 ${
          small ? "right-2 h-3.5 w-3.5" : "right-3 h-4 w-4"
        }`}
      />
    </div>
  );
}

/** Aviso em linha: dica (neutro), sucesso (dourado), alerta (âmbar) ou erro (vinho). */
export function Notice({
  tone,
  children,
}: {
  tone: "info" | "success" | "warning" | "error";
  children: ReactNode;
}) {
  const styles = {
    info: {
      cls: "border-white/10 bg-white/[0.03] text-cream/70",
      icon: "info",
    },
    success: {
      cls: "border-gold/30 bg-gold/[0.08] text-gold",
      icon: "checkCircle",
    },
    warning: {
      cls: "border-amber/40 bg-amber/10 text-amber-bright",
      icon: "alert",
    },
    error: {
      cls: "border-wine-bright/40 bg-wine-bright/10 text-wine-bright",
      icon: "alert",
    },
  } as const;
  const s = styles[tone];
  return (
    <div
      role={tone === "warning" || tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-relaxed ${s.cls}`}
    >
      <Icon name={s.icon} className="mt-0.5 h-4 w-4" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Estado vazio: ícone + uma frase. */
export function EmptyState({
  icon = "inbox",
  children,
}: {
  icon?: IconName;
  children: ReactNode;
}) {
  return (
    <div className="glass flex flex-col items-center justify-center gap-3 rounded-2xl px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-cream/50">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <p className="max-w-sm text-sm text-cream/60">{children}</p>
    </div>
  );
}

/** Cartão de indicador (KPI): ícone, rótulo, valor grande e nota opcional. */
export function StatCard({
  icon,
  label,
  value,
  note,
  tone = "default",
}: {
  icon: IconName;
  label: string;
  value: ReactNode;
  note?: ReactNode;
  tone?: "default" | "alert";
}) {
  const alert = tone === "alert";
  return (
    <div className="glass card-hover flex min-h-[7.5rem] flex-col justify-between rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/55">
          {label}
        </span>
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
            alert
              ? "border-amber/30 bg-amber/10 text-amber-bright"
              : "border-gold/20 bg-gold/[0.08] text-gold"
          }`}
        >
          <Icon name={icon} className="h-4 w-4" />
        </span>
      </div>
      <div>
        <div
          className={`mt-3 truncate text-2xl font-semibold tabular-nums tracking-tight sm:text-[1.7rem] ${
            alert ? "text-amber-bright" : "text-cream"
          }`}
        >
          {value}
        </div>
        {note && (
          <div className="mt-0.5 truncate text-xs text-cream/45">{note}</div>
        )}
      </div>
    </div>
  );
}

/** Painel de seção (vidro) com cabeçalho opcional. */
export function Panel({
  title,
  description,
  help,
  icon,
  actions,
  tone = "default",
  children,
  bodyClassName = "",
}: {
  title?: ReactNode;
  description?: ReactNode;
  help?: ReactNode;
  icon?: IconName;
  actions?: ReactNode;
  tone?: "default" | "danger";
  children: ReactNode;
  bodyClassName?: string;
}) {
  const danger = tone === "danger";
  return (
    <section
      className={`overflow-visible rounded-2xl ${
        danger ? "border border-wine-bright/25 bg-wine-bright/[0.04]" : "glass"
      }`}
    >
      {title && (
        <div
          className={`flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4 sm:px-6 ${
            danger ? "border-wine-bright/15" : "border-white/[0.07]"
          }`}
        >
          <div className="flex min-w-0 items-start gap-3">
            {icon && (
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                  danger
                    ? "border-wine-bright/30 bg-wine-bright/10 text-wine-bright"
                    : "border-gold/20 bg-gold/[0.08] text-gold"
                }`}
              >
                <Icon name={icon} className="h-4 w-4" />
              </span>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  className={`text-base font-semibold tracking-tight ${
                    danger ? "text-wine-bright" : "text-cream"
                  }`}
                >
                  {title}
                </h2>
                {help}
              </div>
              {description && (
                <p className="mt-0.5 text-sm text-cream/55">{description}</p>
              )}
            </div>
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={`p-5 sm:p-6 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

/** Título de bloco dentro da página (ex.: "Pedidos ativos"). */
export function SectionHeader({
  title,
  count,
  help,
  actions,
}: {
  title: ReactNode;
  count?: number;
  help?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <h2 className="text-base font-semibold tracking-tight text-cream">
          {title}
        </h2>
        {count != null && (
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-xs font-medium tabular-nums text-cream/60">
            {count}
          </span>
        )}
        {help}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/**
 * Colunas da lista de produtos (cabeçalho na página + linhas no ProductForm).
 * Telas largas (xl): tabela completa. Abaixo disso: ordem · produto · ação.
 */
export const PRODUCT_ROW_GRID =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 xl:grid-cols-[2.25rem_minmax(0,1fr)_4.75rem_4.25rem_6.25rem_4.5rem_5.75rem_5.5rem] xl:gap-4";

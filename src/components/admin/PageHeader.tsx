import type { ReactNode } from "react";

/**
 * Cabeçalho padrão das telas do painel: título, uma linha de descrição,
 * botão de ajuda (opcional) e ações à direita (opcional).
 */
export function PageHeader({
  title,
  description,
  help,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** Normalmente um <HelpButton>. */
  help?: ReactNode;
  /** Botões/links alinhados à direita. */
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-cream sm:text-[2.15rem]">
            {title}
          </h1>
          {help}
        </div>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-cream/60">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  );
}

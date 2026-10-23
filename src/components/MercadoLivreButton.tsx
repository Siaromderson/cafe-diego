/** Botão secundário que leva ao anúncio (ou à loja) no Mercado Livre. */
export function MercadoLivreButton({
  href,
  label = "Mercado Livre",
  className = "",
}: {
  href: string;
  label?: string;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`btn-ghost inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-3.5 text-sm uppercase tracking-[0.08em] ${className}`}
      aria-label={`${label} (abre em nova aba)`}
    >
      {label}
      <span aria-hidden="true">↗</span>
    </a>
  );
}

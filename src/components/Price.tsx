/** Preço em serifa com "R$" e centavos menores — leitura de cardápio. */
export function Price({ cents }: { cents: number }) {
  const [reais, centavos] = (cents / 100)
    .toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .split(",");
  return (
    <span className="font-display tabular whitespace-nowrap font-semibold text-gold">
      <span className="mr-1 align-[0.55em] text-sm font-medium text-gold/70">R$</span>
      <span className="text-[2.1rem] leading-none">{reais}</span>
      <span className="align-[0.55em] text-base">,{centavos}</span>
    </span>
  );
}

/**
 * Resumo curto de um texto longo, terminando no fim de uma frase.
 * Pega até ~`max` caracteres e corta no último ponto final (., ! ou ?)
 * dentro desse limite. Sem frase completa ali, corta na última palavra e
 * põe reticências. Usado no resumo de "O Legado" (home e prévia do painel).
 */
export function summarizeAtSentence(text: string, max = 220): string {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;

  const head = clean.slice(0, max + 1);
  let cut = -1;
  const re = /[.!?…](?=\s|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(head))) cut = m.index + 1;
  // Frase muito curta (menos de 1/3 do limite)? Melhor cortar na palavra.
  if (cut >= Math.floor(max / 3)) return clean.slice(0, cut).trim();

  const space = clean.lastIndexOf(" ", max);
  return `${clean.slice(0, space > 0 ? space : max).replace(/[,;:—-]+$/, "").trim()}…`;
}

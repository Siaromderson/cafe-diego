/**
 * Organiza a descrição livre que o Diego digita no painel para a página do
 * produto: tira as linhas de "......" usadas como separador, transforma
 * "Rótulo: valor" em ficha técnica, linhas com "- " em lista e a primeira
 * linha curta de cada bloco em subtítulo. Também acha um link do Mercado
 * Livre colado no texto (para virar botão, e não aparecer cru).
 */

export type DescBlock =
  | { type: "heading"; text: string }
  | { type: "p"; text: string }
  | { type: "list"; items: string[] };

export interface ProductContent {
  blocks: DescBlock[];
  specs: { label: string; value: string }[];
  mlUrl: string; // link do Mercado Livre encontrado na descrição ("" se não houver)
  summary: string; // frase curta para o card da vitrine
}

const URL_RE = /https?:\/\/\S+/i;
const ML_RE = /https?:\/\/(?:meli\.la|(?:\w+\.)?mercadolivre\.com\.br|(?:\w+\.)?mercadolibre\.com)\S*/i;
const ONLY_PUNCT = /^[\s.·•_\-–—=*|]+$/;
const SPEC_RE = /^([^:]{2,60}):\s+(.+)$/;

const clean = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .replace(/[;,]\s*$/, "")
    .trim();

export function parseProductDescription(raw: string | null | undefined): ProductContent {
  const text = String(raw ?? "")
    .replace(/\r\n?/g, "\n")
    // "............" (separador digitado à mão) vira quebra de linha
    .replace(/\s*\.{4,}\s*/g, "\n");

  let mlUrl = "";
  const specs: { label: string; value: string }[] = [];
  const blocks: DescBlock[] = [];

  // Blocos = trechos separados por linha em branco.
  const rawBlocks = text.split(/\n\s*\n/);
  for (const rb of rawBlocks) {
    const lines = rb
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !ONLY_PUNCT.test(l));

    const rest: string[] = [];
    for (const line of lines) {
      const ml = line.match(ML_RE);
      if (ml) {
        if (!mlUrl) mlUrl = ml[0];
        const without = clean(line.replace(ML_RE, ""));
        if (without) rest.push(without);
        continue;
      }
      const spec = line.match(SPEC_RE);
      if (spec && !URL_RE.test(spec[1]) && spec[1].split(" ").length <= 8 && spec[2].trim()) {
        let value = clean(spec[2]);
        // fecha parêntese esquecido: "(une o conceito ... produtores" → "...)"
        const open = (value.match(/\(/g) ?? []).length - (value.match(/\)/g) ?? []).length;
        if (open > 0) value += ")".repeat(open);
        specs.push({ label: clean(spec[1]), value });
        continue;
      }
      rest.push(line);
    }
    if (!rest.length) continue;

    let i = 0;
    // 1ª linha curta (ou terminada em ":") com conteúdo depois = subtítulo
    const first = rest[0].replace(/^[-•·*]\s+/, "");
    if (rest.length > 1 && (first.endsWith(":") || (first.length <= 60 && !/[.!?]$/.test(first)))) {
      blocks.push({ type: "heading", text: clean(first.replace(/:$/, "")) });
      i = 1;
    }
    const body = rest.slice(i);
    const bullets = body.every((l) => /^[-•·*]\s+/.test(l));
    const shortLines = body.length > 1 && body.every((l) => l.length <= 90 && !/[.!?]$/.test(l));
    if (bullets || shortLines) {
      const items: string[] = [];
      for (const l of body) {
        // "Algo:" no meio de uma lista curta vira um novo subtítulo
        if (l.endsWith(":") && !bullets) {
          if (items.length) blocks.push({ type: "list", items: items.splice(0) });
          blocks.push({ type: "heading", text: clean(l.replace(/:$/, "")) });
          continue;
        }
        items.push(clean(l.replace(/^[-•·*]\s+/, "")));
      }
      if (items.length) blocks.push({ type: "list", items });
    } else if (body.length) {
      blocks.push({ type: "p", text: clean(body.join(" ")) });
    }
  }

  // Resumo do card: notas sensoriais (cafés) ou o primeiro texto corrido.
  const notes = specs.find((s) => /avalia|notas|sabor/i.test(s.label));
  const origin = specs.find((s) => /origem/i.test(s.label));
  let summary = "";
  if (notes) summary = `Notas de ${notes.value.toLowerCase()}`;
  if (origin) summary = summary ? `${summary}. ${origin.label}: ${origin.value}` : `${origin.label}: ${origin.value}`;
  if (!summary) {
    const firstText = blocks.find((b) => b.type === "p" || b.type === "heading");
    const firstList = blocks.find((b) => b.type === "list");
    summary =
      firstText && "text" in firstText
        ? firstText.text
        : firstList && "items" in firstList
          ? firstList.items.slice(0, 3).join(" · ")
          : "";
  }

  return { blocks, specs, mlUrl, summary };
}

/** Corta um texto no fim de frase mais próximo de `max` caracteres. */
export function excerpt(text: string, max = 240): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return end > max * 0.45 ? cut.slice(0, end + 1) : `${cut.replace(/\s+\S*$/, "")}…`;
}

/** URL da página do produto (slugs podem ter acento). */
export const productHref = (slug: string) => `/produto/${encodeURIComponent(slug)}`;

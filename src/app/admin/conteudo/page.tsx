import { getSupabaseServer } from "@/lib/supabase/server";
import { T } from "@/lib/tables";
import { HelpButton } from "@/components/admin/HelpButton";
import { PageHeader } from "@/components/admin/PageHeader";
import { ContentEditor } from "@/components/admin/ContentEditor";
import { CONTENT_DEFAULTS, CONTENT_KEYS, KEYS } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function AdminConteudo() {
  const sb = await getSupabaseServer();
  const { data } = await sb.from(T.settings).select("*");
  const map = new Map((data ?? []).map((s) => [s.key, s.value]));

  // Estado inicial: valor salvo ou o padrão de cada chave de conteúdo.
  const initial: Record<string, string> = {};
  for (const key of CONTENT_KEYS) {
    const field = KEYS[key];
    if (!field) continue;
    const saved = map.get(key);
    initial[key] =
      saved != null && String(saved).trim() !== ""
        ? String(saved)
        : CONTENT_DEFAULTS[field];
  }

  return (
    <div>
      <PageHeader
        title="Conteúdo do site"
        description="Textos da loja — topo, história, entrega, rodapé e contatos."
        help={
          <HelpButton title="Editar os textos da página">
            <p>
              Mude os textos da loja: topo, história, entrega, rodapé e
              contatos. A <strong>prévia ao lado</strong> (ou no botão{" "}
              <strong>Prévia</strong>, em telas menores) atualiza enquanto você
              digita.
            </p>
            <p>
              Pode mudar quantos campos quiser. Quando terminar, clique em{" "}
              <strong>Salvar alterações</strong> na barra que aparece embaixo —
              só aí as mudanças vão para o site. Se se arrepender, use{" "}
              <strong>Descartar</strong>.
            </p>
          </HelpButton>
        }
      />

      <ContentEditor initial={initial} />
    </div>
  );
}

import { getSupabaseServer } from "@/lib/supabase/server";
import { T } from "@/lib/tables";
import { hasUazapi } from "@/lib/env";
import { HelpButton } from "@/components/admin/HelpButton";
import { PageHeader } from "@/components/admin/PageHeader";
import { ConfigForm } from "@/components/admin/ConfigForm";

export const dynamic = "force-dynamic";

export default async function AdminConfig() {
  const sb = await getSupabaseServer();
  const { data } = await sb.from(T.settings).select("*");
  const map = new Map<string, string>(
    (data ?? []).map((s) => [s.key, String(s.value ?? "")])
  );

  // Valor salvo de cada chave — ou o padrão que a loja usa quando não há valor.
  const initial: Record<string, string> = {
    ship_cg_fee: map.get("ship_cg_fee") ?? "15,00",
    ship_out_fee: map.get("ship_out_fee") ?? "",
    whatsapp: map.get("whatsapp") ?? "5567992220619",
    pay_pix_on: map.get("pay_pix_on") ?? "on",
    pay_saldo_on: map.get("pay_saldo_on") ?? "on",
    pay_credit_on: map.get("pay_credit_on") ?? "on",
    fee_pix_pct: map.get("fee_pix_pct") ?? "0",
    fee_saldo_pct: map.get("fee_saldo_pct") ?? map.get("fee_debit_pct") ?? "0",
    fee_credit_pct: map.get("fee_credit_pct") ?? "0",
  };

  return (
    <div>
      <PageHeader
        title="Configurações"
        description="Frete, contato, formas de pagamento e taxas da loja."
        help={
          <HelpButton title="O que dá pra configurar aqui">
            <p>
              Ajustes gerais da loja. Mude o que quiser e clique em{" "}
              <strong>Salvar alterações</strong> na barra que aparece embaixo.
              Nada muda no site antes disso.
            </p>
            <ul className="ml-4 list-disc space-y-0.5">
              <li>
                <strong>Frete dentro de Campo Grande:</strong> valor cobrado na
                entrega em Campo Grande (padrão <strong>R$ 15,00</strong>).
                Deixe <strong>vazio</strong> para entrega{" "}
                <strong>grátis</strong>. Retirada no local nunca tem custo.
              </li>
              <li>
                <strong>Frete fora de Campo Grande:</strong> deixe{" "}
                <strong>vazio</strong> para aparecer como{" "}
                <strong>“A combinar”</strong> (você acerta o valor com o cliente
                depois). Se preencher um valor, ele passa a ser cobrado no
                checkout e mostrado no site automaticamente.
              </li>
              <li>
                <strong>WhatsApp:</strong> número de contato (só números, com
                DDD). Também é o número que recebe o aviso automático de novos
                pedidos.
              </li>
            </ul>
          </HelpButton>
        }
      />

      <ConfigForm initial={initial} hasUazapi={hasUazapi} />
    </div>
  );
}

import { BRL } from "@/lib/types";
import { getCustomers } from "@/lib/customers";
import { HelpButton } from "@/components/admin/HelpButton";
import { PageHeader } from "@/components/admin/PageHeader";
import { EmptyState, SectionHeader, StatCard } from "@/components/admin/ui";
import { CustomerCard } from "@/components/admin/CustomerCard";

export const dynamic = "force-dynamic";

export default async function AdminCustomers() {
  const customers = await getCustomers();

  const totalSpent = customers.reduce((n, c) => n + c.totalCents, 0);
  const recurring = customers.filter((c) => c.paidCount >= 2).length;
  const dueSoon = customers.filter(
    (c) => c.daysUntilNext != null && c.daysUntilNext <= 7
  ).length;

  return (
    <div>
      <PageHeader
        title="Clientes"
        description="Quem comprou ou se cadastrou, com histórico e previsão da próxima compra."
        help={
          <HelpButton title="Como funciona a aba de clientes">
            <p>
              Lista <strong>todo mundo que comprou ou se cadastrou</strong>.
              Clique em um cliente para ver os endereços e o histórico completo
              de pedidos.
            </p>
            <p>
              <strong>Previsão de próxima compra:</strong> o sistema calcula a
              frequência média entre as compras pagas do cliente e estima quando
              ele deve comprar de novo. Quanto mais ele compra, mais precisa
              fica a previsão (precisa de pelo menos 2 compras).
            </p>
            <p>
              A etiqueta fica <span className="text-gold">dourada</span> quando
              a compra está chegando e{" "}
              <span className="text-wine-bright">vermelha</span> quando já
              passou da data prevista — boa hora pra chamar no WhatsApp!
            </p>
          </HelpButton>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          icon="users"
          label="Clientes"
          value={customers.length.toLocaleString("pt-BR")}
        />
        <StatCard
          icon="repeat"
          label="Recorrentes"
          value={recurring.toLocaleString("pt-BR")}
          note="2 compras ou mais"
        />
        <StatCard
          icon="sparkle"
          label="Compra prevista (7d)"
          value={dueSoon.toLocaleString("pt-BR")}
          note="nos próximos 7 dias"
        />
        <StatCard
          icon="banknote"
          label="Receita total"
          value={BRL(totalSpent)}
        />
      </div>

      <div className="mt-8">
        <SectionHeader title="Todos os clientes" count={customers.length} />
        {customers.length === 0 ? (
          <EmptyState icon="users">
            Nenhum cliente ainda. Assim que alguém comprar, aparece aqui com
            todo o histórico.
          </EmptyState>
        ) : (
          <div className="space-y-2.5">
            {customers.map((c) => (
              <CustomerCard key={c.id} c={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

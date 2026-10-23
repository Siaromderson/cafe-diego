"use client";

import { useState, useTransition } from "react";
import { setOrderStatus } from "@/app/admin/actions";
import { SelectBox } from "./ui";
import { toast } from "./Toast";

const OPTIONS = [
  { value: "pending", label: "Aguardando" },
  { value: "paid", label: "Pago" },
  { value: "delivered", label: "Entregue" },
];

const DONE: Record<string, string> = {
  pending: "Pedido marcado como Aguardando.",
  paid: "Pedido marcado como Pago — estoque atualizado.",
  delivered: "Pedido marcado como Entregue — foi para a aba Entregues.",
  canceled: "Pedido marcado como Cancelado.",
};

export function OrderStatus({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  const [value, setValue] = useState(status);
  const options =
    status === "canceled"
      ? [...OPTIONS, { value: "canceled", label: "Cancelado" }]
      : OPTIONS;

  return (
    <div className="w-40">
      <SelectBox
        aria-label="Status do pedido"
        value={value}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          const prev = value;
          setValue(next);
          start(async () => {
            try {
              await setOrderStatus(id, next);
              toast(DONE[next] ?? "Status atualizado.");
            } catch {
              setValue(prev);
              toast("Não foi possível mudar o status. Tente de novo.", "error");
            }
          });
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </SelectBox>
    </div>
  );
}

/**
 * Pontos de retirada da loja — SEM imports de servidor (usado no checkout,
 * na API, no aviso do WhatsApp e no painel).
 *
 * Para mudar um endereço ou incluir outro ponto, edite só esta lista. O `id`
 * fica gravado nos pedidos: não troque o de um ponto que já existe.
 */
export interface PickupPoint {
  id: string;
  /** Nome curto que o cliente reconhece (bairro). */
  name: string;
  address: string;
}

export const PICKUP_POINTS: readonly PickupPoint[] = [
  {
    id: "giocondo-orsi",
    name: "Giocondo Orsi",
    address: "Rua Cláudia, 521",
  },
  {
    id: "sao-francisco",
    name: "São Francisco",
    address: "Rua Dr. Arthur Jorge, 1602",
  },
];

export const findPickupPoint = (
  id: string | null | undefined
): PickupPoint | undefined => PICKUP_POINTS.find((p) => p.id === id);

/** "Giocondo Orsi (Rua Cláudia, 521)" */
export const pickupPointText = (p: Pick<PickupPoint, "name" | "address">) =>
  `${p.name} (${p.address})`;

/**
 * O que vai em `address_json` num pedido de retirada. Guarda nome e endereço
 * do momento da compra, para o pedido antigo não mudar se a lista mudar.
 */
export interface PickupSnapshot {
  pickup_point: string;
  pickup_name: string;
  pickup_address: string;
}

export const toPickupSnapshot = (p: PickupPoint): PickupSnapshot => ({
  pickup_point: p.id,
  pickup_name: p.name,
  pickup_address: p.address,
});

/** Local escolhido, lido do pedido. Vazio em pedidos sem essa escolha. */
export function pickupTextFromOrder(addressJson: unknown): string {
  const a = (addressJson ?? {}) as Partial<PickupSnapshot>;
  if (!a.pickup_name) return "";
  return a.pickup_address
    ? pickupPointText({ name: a.pickup_name, address: a.pickup_address })
    : a.pickup_name;
}

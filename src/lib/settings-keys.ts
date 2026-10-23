import { CONTENT_KEYS } from "./content-data";

/**
 * Chaves de `cafe_diego_settings` editáveis pelo painel (Configurações e
 * Conteúdo). O salvamento em lote só aceita estas chaves.
 */
export const CONFIG_KEYS = [
  "ship_cg_fee",
  "ship_out_fee",
  "whatsapp",
  "pay_pix_on",
  "pay_saldo_on",
  "pay_credit_on",
  "fee_pix_pct",
  "fee_saldo_pct",
  "fee_credit_pct",
] as const;

export const EDITABLE_SETTING_KEYS: ReadonlySet<string> = new Set<string>([
  ...CONFIG_KEYS,
  ...CONTENT_KEYS,
]);

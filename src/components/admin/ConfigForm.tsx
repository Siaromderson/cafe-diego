"use client";

import { whatsappDisplay } from "@/lib/content-data";
import { BRL } from "@/lib/types";
import { clearAllOrders, sendTestWhatsapp } from "@/app/admin/actions";
import { SettingField } from "./SettingField";
import { ToggleField } from "./ToggleField";
import { LeaveGuard, SaveBar, useSettingsForm } from "./SettingsForm";
import { HelpButton } from "./HelpButton";
import { ConfirmButton } from "./ConfirmButton";
import { TestWhatsappButton } from "./TestWhatsappButton";
import { Icon } from "./icons";
import { Notice, Panel } from "./ui";

type Values = Record<string, string>;

const MONEY_RE = /^\s*(R\$)?\s*\d{1,6}([.,]\d{1,2})?\s*$/i;
const PCT_KEYS = ["fee_pix_pct", "fee_saldo_pct", "fee_credit_pct"];

/** "15,00" → centavos; vazio → null. */
function moneyCents(v: string): number | null {
  const s = v.trim();
  if (!s || !/\d/.test(s)) return null;
  const n = Number(s.replace(/[^0-9.,]/g, "").replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

function validate(v: Values): Record<string, string> {
  const e: Record<string, string> = {};
  for (const k of ["ship_cg_fee", "ship_out_fee"]) {
    const s = (v[k] ?? "").trim();
    if (s && !MONEY_RE.test(s)) e[k] = "Use só números, ex.: 15,00 (ou deixe vazio).";
  }
  for (const k of PCT_KEYS) {
    const s = (v[k] ?? "").trim().replace("%", "");
    if (!s) continue;
    const n = Number(s.replace(",", "."));
    if (!Number.isFinite(n) || n < 0 || n > 100)
      e[k] = "Use um número de 0 a 100, ex.: 4,5";
  }
  const w = (v.whatsapp ?? "").replace(/\D/g, "");
  if (!w) e.whatsapp = "Informe o WhatsApp da loja.";
  else if (w.length < 10 || w.length > 13)
    e.whatsapp = "Número incompleto. Use DDD + número, ex.: 5567992220619";
  return e;
}

const PAYMENTS = [
  { key: "pay_pix_on", label: "Pix", hint: "Aparece no checkout" },
  {
    key: "pay_saldo_on",
    label: "Saldo do Mercado Pago",
    hint: "Pagamento com saldo em conta MP",
  },
  {
    key: "pay_credit_on",
    label: "Crédito",
    hint: "Cartão de crédito (permite parcelar)",
  },
];

const isOn = (v?: string) => String(v ?? "on").toLowerCase() !== "off";

/**
 * Tela de Configurações em um formulário só: frete, contato, formas de
 * pagamento e taxas — um único "Salvar alterações" no rodapé.
 * O teste do WhatsApp e a limpeza de pedidos continuam sendo ações na hora,
 * fora do formulário.
 */
export function ConfigForm({
  initial,
  hasUazapi,
}: {
  initial: Values;
  hasUazapi: boolean;
}) {
  const form = useSettingsForm(initial, { validate });
  const { values, setValue, errors } = form;

  const field = (key: string) => ({
    settingKey: key,
    value: values[key] ?? "",
    onChange: (v: string) => setValue(key, v),
    changed: form.isChanged(key),
    error: errors[key],
  });

  const cg = moneyCents(values.ship_cg_fee ?? "");
  const out = moneyCents(values.ship_out_fee ?? "");
  const allOff = PAYMENTS.every((p) => !isOn(values[p.key]));

  return (
    <>
      <LeaveGuard when={form.dirty} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          form.save();
        }}
        className="space-y-5"
      >
        <Panel
          icon="truck"
          title="Entrega"
          description="Quanto o cliente paga de frete no checkout."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <SettingField
              {...field("ship_cg_fee")}
              label="Frete dentro de Campo Grande"
              prefix="R$"
              inputMode="decimal"
              placeholder="Grátis"
              hint="Padrão 15,00. Deixe vazio para entrega grátis em Campo Grande."
            />
            <SettingField
              {...field("ship_out_fee")}
              label="Frete fora de Campo Grande"
              prefix="R$"
              inputMode="decimal"
              placeholder="A combinar"
              hint="Deixe vazio para aparecer “A combinar” — você acerta o valor com o cliente depois."
            />
          </div>
          {/* Como fica no site — resumo didático, muda enquanto digita */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-xs text-cream/55">
            <span className="font-semibold uppercase tracking-[0.12em] text-cream/45">
              No site fica
            </span>
            <span>
              Campo Grande:{" "}
              <strong className="font-semibold tabular-nums text-cream">
                {cg ? BRL(cg) : "Grátis"}
              </strong>
            </span>
            <span>
              Fora de CG:{" "}
              <strong className="font-semibold tabular-nums text-cream">
                {out != null ? BRL(out) : "A combinar"}
              </strong>
            </span>
            <span>
              Retirada no local:{" "}
              <strong className="font-semibold text-cream">Grátis</strong>
            </span>
          </div>
        </Panel>

        <Panel
          icon="phone"
          title="Contato"
          description="O WhatsApp que aparece no site e recebe o aviso de novos pedidos."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <SettingField
              {...field("whatsapp")}
              onChange={(v) => setValue("whatsapp", v.replace(/\D/g, ""))}
              label="WhatsApp da loja"
              inputMode="tel"
              placeholder="5567992220619"
              hint={
                <>
                  Só números, com DDD (o 55 do Brasil é opcional). Aparece no
                  site como{" "}
                  <span className="tabular-nums text-cream/70">
                    {whatsappDisplay(values.whatsapp || "")}
                  </span>
                  .
                </>
              }
            />
          </div>
        </Panel>

        <Panel
          icon="card"
          title="Formas de pagamento"
          description="O que estiver desligado some do checkout depois de salvar."
          help={
            <HelpButton title="Ativar/desativar formas de pagamento">
              <p>
                Ligue ou desligue cada forma de pagamento que aparece no
                checkout e clique em <strong>Salvar alterações</strong>.
              </p>
              <p>
                Mantenha pelo menos uma ligada. Se desligar todas, a loja mostra
                todas como segurança (pra não ficar sem opção de pagar).
              </p>
            </HelpButton>
          }
        >
          <div className="grid gap-3 md:grid-cols-3">
            {PAYMENTS.map((p) => (
              <ToggleField
                key={p.key}
                settingKey={p.key}
                label={p.label}
                hint={p.hint}
                checked={isOn(values[p.key])}
                onChange={(on) => setValue(p.key, on ? "on" : "off")}
                changed={form.isChanged(p.key)}
              />
            ))}
          </div>
          {allOff && (
            <div className="mt-3">
              <Notice tone="warning">
                Todas desligadas: nesse caso a loja mostra <strong>todas</strong>{" "}
                as formas, para ninguém ficar sem conseguir pagar.
              </Notice>
            </div>
          )}
        </Panel>

        <Panel
          icon="percent"
          title="Taxas de pagamento"
          description="Percentual somado ao total do cliente em cada forma. 0 = sem taxa."
          help={
            <HelpButton title="Taxas repassadas ao cliente">
              <p>
                Percentual somado ao total na forma escolhida. O valor aparece
                como <strong>“Taxa de pagamento”</strong> no checkout e é
                cobrado do cliente.
              </p>
              <p>
                Vale para <strong>qualquer forma</strong> (inclusive Pix). O
                Mercado Pago não envia a taxa dele automaticamente, então defina
                aqui o quanto repassar. Deixe <strong>0</strong> para não
                cobrar.
              </p>
            </HelpButton>
          }
        >
          <div className="grid gap-4 md:grid-cols-3">
            <SettingField
              {...field("fee_pix_pct")}
              label="Taxa do Pix"
              suffix="%"
              inputMode="decimal"
              hint="Geralmente 0"
            />
            <SettingField
              {...field("fee_saldo_pct")}
              label="Taxa do saldo MP"
              suffix="%"
              inputMode="decimal"
              hint="Saldo do Mercado Pago"
            />
            <SettingField
              {...field("fee_credit_pct")}
              label="Taxa do crédito"
              suffix="%"
              inputMode="decimal"
              hint="Ex.: 4,5"
            />
          </div>
        </Panel>

        {/* Enter em qualquer campo salva (o botão visível fica na barra). */}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>

      {/* ---- Ações na hora (fora do formulário) ---- */}
      <div className={`mt-5 space-y-5 ${form.dirty ? "pb-36 sm:pb-28" : ""}`}>
        <p className="flex items-center gap-2 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-cream/40">
          <Icon name="sparkle" className="h-3.5 w-3.5" />
          Ações que acontecem na hora
        </p>

        <Panel
          icon="message"
          title="Aviso de venda no WhatsApp"
          description="A loja recebe uma mensagem quando um pedido é feito e quando é pago."
          help={
            <HelpButton title="Aviso automático de venda no WhatsApp">
              <p>
                Quando um pedido é <strong>pago</strong>, a loja recebe um aviso
                no WhatsApp com o número do pedido, cliente, total e itens.
              </p>
              <p>
                A mensagem vai para o <strong>WhatsApp salvo acima</strong> (ou
                para o número dedicado <code>UAZAPI_NOTIFY_NUMBER</code>, se
                definido no servidor). Precisa da UAZAPI configurada (
                <code>UAZAPI_URL</code> e <code>UAZAPI_TOKEN</code>).
              </p>
              <p>
                Use <strong>Enviar teste</strong> para conferir se está
                chegando.
              </p>
            </HelpButton>
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                  hasUazapi ? "bg-gold" : "bg-wine-bright"
                }`}
              />
              <div>
                <p className="text-sm font-medium text-cream">
                  Integração:{" "}
                  {hasUazapi ? (
                    <span className="text-gold">conectada</span>
                  ) : (
                    <span className="text-wine-bright">não configurada</span>
                  )}
                </p>
                <p className="mt-0.5 text-sm text-cream/55">
                  {hasUazapi
                    ? "Envia um WhatsApp de teste para o número salvo da loja."
                    : "Defina UAZAPI_URL e UAZAPI_TOKEN no servidor e reinicie para ligar."}
                </p>
                {form.isChanged("whatsapp") && (
                  <p className="mt-1 text-xs text-amber-bright">
                    Você mudou o número: salve antes de testar — o teste vai
                    para o número que está salvo.
                  </p>
                )}
              </div>
            </div>
            <TestWhatsappButton action={sendTestWhatsapp} />
          </div>
        </Panel>

        <Panel
          tone="danger"
          icon="alert"
          title="Zona de perigo"
          description="Ações que apagam dados. Sempre pedem confirmação."
          help={
            <HelpButton title="Cuidado: ações que apagam dados">
              <p>
                <strong>Limpar todos os pedidos</strong> apaga toda a lista de
                pedidos (ativos, entregues e manuais) para você começar do zero
                — útil depois das simulações de teste.
              </p>
              <p>
                Os <strong>produtos</strong> e os{" "}
                <strong>cadastros de clientes</strong> não são apagados. Para
                confirmar, é preciso digitar <strong>APAGAR</strong>.
              </p>
            </HelpButton>
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-cream">
                Limpar todos os pedidos
              </p>
              <p className="mt-0.5 text-sm text-cream/55">
                Apaga todos os pedidos e itens (inclusive os de teste). Não
                desfaz.
              </p>
            </div>
            <ConfirmButton
              label="Limpar pedidos"
              className="btn-red rounded-full px-5 py-2.5 text-sm"
              title="Apagar TODOS os pedidos?"
              message={
                <>
                  Isso apaga <strong>todos os pedidos e itens</strong> da loja,
                  de uma vez — inclusive os lançados à mão. Produtos e clientes
                  ficam. <strong>Não dá pra desfazer.</strong>
                </>
              }
              requireText="APAGAR"
              confirmLabel="Apagar tudo"
              danger
              successMessage="Todos os pedidos foram apagados."
              action={clearAllOrders}
            />
          </div>
        </Panel>
      </div>

      <SaveBar
        count={form.changed.length}
        saving={form.saving}
        error={form.error}
        onSave={form.save}
        onDiscard={form.discard}
      />
    </>
  );
}

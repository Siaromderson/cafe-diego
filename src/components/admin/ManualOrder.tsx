"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { createManualOrder } from "@/app/admin/actions";
import { BRL } from "@/lib/types";
import { formatPhoneAsYouType } from "@/lib/phone";
import {
  MANUAL_CHANNELS,
  MANUAL_PAYMENTS,
  type ManualPaymentKey,
} from "@/lib/order-origin";
import {
  DELIVERY_KEY,
  DELIVERY_QUOTE_KEY,
  PICKUP_KEY,
} from "@/lib/shipping-city";
import { Icon, type IconName } from "./icons";
import { toast } from "./Toast";
import { Notice, SelectBox, hintCls, inputCls, labelCls } from "./ui";

export interface ManualProduct {
  id: string;
  name: string;
  price_cents: number;
  stock?: number | null;
}

type ShipKey = typeof PICKUP_KEY | typeof DELIVERY_KEY | typeof DELIVERY_QUOTE_KEY;

interface Line {
  uid: number;
  productId: string;
  qty: number;
  price: string; // em reais, como digitado ("59,90")
}

interface FormState {
  channel: string;
  otherChannel: string;
  name: string;
  phone: string;
  email: string;
  lines: Line[];
  ship: ShipKey;
  shipFee: string;
  address: {
    cep: string;
    street: string;
    number: string;
    complement: string;
    district: string;
    city: string;
    reference: string;
  };
  payment: ManualPaymentKey;
  paid: boolean;
  notes: string;
}

/** centavos → "59,90" (para preencher campos). */
const centsToInput = (c: number) => (c / 100).toFixed(2).replace(".", ",");

/** "59,90" / "59.9" / "R$ 59" → centavos; inválido → null. */
function parseReais(v: string): number | null {
  const s = v.trim();
  if (!s) return null;
  const n = Number(s.replace(/[^0-9.,]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

const emptyAddress = {
  cep: "",
  street: "",
  number: "",
  complement: "",
  district: "",
  city: "Campo Grande",
  reference: "",
};

function freshState(uid: number): FormState {
  return {
    channel: "WhatsApp",
    otherChannel: "",
    name: "",
    phone: "",
    email: "",
    lines: [{ uid, productId: "", qty: 1, price: "" }],
    ship: PICKUP_KEY,
    shipFee: "",
    address: { ...emptyAddress },
    payment: "pix",
    paid: false,
    notes: "",
  };
}

/**
 * Botão "Novo pedido manual" + painel lateral com o formulário.
 * Para vendas feitas fora do site (WhatsApp, feira, Mercado Livre, balcão).
 */
export function ManualOrderButton({
  products,
  cgFeeCents,
  outFeeCents,
}: {
  products: ManualProduct[];
  cgFeeCents: number;
  outFeeCents: number | null;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Desktop: botão no cabeçalho da página */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-gold hidden items-center gap-2 rounded-full px-5 py-2.5 text-sm lg:inline-flex"
      >
        <Icon name="plus" className="h-4 w-4" />
        Novo pedido manual
      </button>
      {/* Celular/tablet: botão flutuante logo acima da barra de abas */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Novo pedido manual"
        className="btn-gold fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-30 inline-flex items-center gap-2 rounded-full py-3.5 pl-4 pr-5 text-sm font-semibold shadow-[0_12px_30px_rgba(0,0,0,0.5)] lg:hidden"
      >
        <Icon name="plus" className="h-5 w-5" strokeWidth={2} />
        Novo pedido
      </button>
      {open && (
        <ManualOrderDrawer
          products={products}
          cgFeeCents={cgFeeCents}
          outFeeCents={outFeeCents}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function ManualOrderDrawer({
  products,
  cgFeeCents,
  outFeeCents,
  onClose,
}: {
  products: ManualProduct[];
  cgFeeCents: number;
  outFeeCents: number | null;
  onClose: () => void;
}) {
  const uid = useRef(1);
  const [initial] = useState(() => freshState(1));
  const [f, setF] = useState<FormState>(initial);
  const [error, setError] = useState<string | null>(null);
  const [askDiscard, setAskDiscard] = useState(false);
  const [pending, start] = useTransition();
  const nameRef = useRef<HTMLInputElement>(null);

  const byId = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setError(null);
  };
  const setAddr = (k: keyof FormState["address"], v: string) =>
    setF((prev) => ({ ...prev, address: { ...prev.address, [k]: v } }));
  const setLine = (u: number, patch: Partial<Line>) =>
    setF((prev) => ({
      ...prev,
      lines: prev.lines.map((l) => (l.uid === u ? { ...l, ...patch } : l)),
    }));

  // ---- Totais ----
  const lineCents = (l: Line) => (parseReais(l.price) ?? 0) * (l.qty || 0);
  const subtotal = f.lines.reduce(
    (n, l) => n + (l.productId ? lineCents(l) : 0),
    0
  );
  const shipCents = f.ship === PICKUP_KEY ? 0 : parseReais(f.shipFee) ?? 0;
  const total = subtotal + shipCents;
  const units = f.lines.reduce((n, l) => n + (l.productId ? l.qty : 0), 0);

  // ---- Fechar (com "descartar?" se mexeu) ----
  const requestClose = () => {
    if (pending) return;
    if (dirty) setAskDiscard(true);
    else onClose();
  };
  const requestCloseRef = useRef(requestClose);
  const askRef = useRef(askDiscard);
  useEffect(() => {
    requestCloseRef.current = requestClose;
    askRef.current = askDiscard;
  });

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (askRef.current) setAskDiscard(false);
      else requestCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const chooseShip = (k: ShipKey) => {
    setF((prev) => ({
      ...prev,
      ship: k,
      shipFee:
        k === DELIVERY_KEY
          ? cgFeeCents
            ? centsToInput(cgFeeCents)
            : ""
          : k === DELIVERY_QUOTE_KEY
            ? outFeeCents != null
              ? centsToInput(outFeeCents)
              : ""
            : "",
      address: {
        ...prev.address,
        city:
          k === DELIVERY_QUOTE_KEY && prev.address.city === "Campo Grande"
            ? ""
            : k === DELIVERY_KEY && !prev.address.city
              ? "Campo Grande"
              : prev.address.city,
      },
    }));
  };

  // ---- Salvar ----
  const submit = () => {
    if (pending) return;
    const name = f.name.trim();
    if (!name) {
      setError("Escreva o nome do cliente.");
      nameRef.current?.focus();
      return;
    }
    const chosen = f.lines.filter((l) => l.productId);
    if (chosen.length === 0) {
      setError("Escolha pelo menos um produto.");
      return;
    }
    if (chosen.some((l) => !l.qty || l.qty < 1)) {
      setError("A quantidade de cada produto precisa ser 1 ou mais.");
      return;
    }
    if (chosen.some((l) => parseReais(l.price) == null)) {
      setError("Confira o preço dos produtos (ex.: 59,90).");
      return;
    }
    if (f.ship !== PICKUP_KEY && f.shipFee.trim() && parseReais(f.shipFee) == null) {
      setError("Confira o valor do frete (ex.: 15,00).");
      return;
    }

    const channel =
      f.channel === "Outro" ? f.otherChannel.trim() || "Outro" : f.channel;

    start(async () => {
      try {
        const r = await createManualOrder({
          channel,
          customer: { name, phone: f.phone, email: f.email },
          items: chosen.map((l) => ({
            productId: l.productId,
            qty: l.qty,
            unitPriceCents: parseReais(l.price) ?? 0,
          })),
          shipping: {
            method: f.ship,
            cents: shipCents,
            address: f.ship === PICKUP_KEY ? undefined : f.address,
          },
          paymentMethod: f.payment,
          paid: f.paid,
          notes: f.notes,
        });
        if (!r.ok) {
          setError(r.error ?? "Não foi possível salvar o pedido.");
          toast(r.error ?? "Não foi possível salvar o pedido.", "error");
          return;
        }
        toast(
          `Pedido de ${name} lançado${f.paid ? " como pago" : ""} — ${BRL(total)}.`
        );
        if (r.warning) toast(r.warning, "error");
        onClose();
      } catch {
        const msg = "Não foi possível salvar. Confira a internet e tente de novo.";
        setError(msg);
        toast(msg, "error");
      }
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-end sm:items-stretch">
      <button
        type="button"
        aria-label="Fechar"
        onClick={requestClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manual-order-title"
        className="animate-pop-in relative flex h-[calc(100dvh-0.75rem)] w-full flex-col overflow-hidden rounded-t-3xl border-t border-white/10 bg-[rgba(20,12,7,0.97)] shadow-[0_0_80px_rgba(0,0,0,0.6)] sm:h-full sm:max-w-xl sm:rounded-none sm:border-l sm:border-t-0"
      >
        {/* "Alça" da folha no celular */}
        <span aria-hidden="true" className="mx-auto mt-2 block h-1 w-10 shrink-0 rounded-full bg-white/15 sm:hidden" />
        {/* Cabeçalho */}
        <header className="flex items-start gap-3 border-b border-white/[0.08] px-5 pb-4 pt-2 sm:px-6 sm:pt-4">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/25 bg-gold/[0.08] text-gold">
            <Icon name="orders" className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="manual-order-title"
              className="font-display text-2xl font-semibold leading-tight text-cream"
            >
              Novo pedido manual
            </h2>
            <p className="mt-0.5 text-sm text-cream/55">
              Venda feita fora do site — WhatsApp, feira, Mercado Livre, balcão.
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Fechar"
            className="-mr-1 rounded-lg p-1.5 text-cream/50 transition-colors hover:bg-white/[0.06] hover:text-cream"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </header>

        {/* Corpo (rola) */}
        <form
          id="manual-order-form"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex-1 space-y-7 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {/* 1 · Origem */}
          <Step n={1} title="De onde veio o pedido?">
            <Segmented
              label="Origem do pedido"
              value={f.channel}
              onChange={(v) => set("channel", v)}
              options={MANUAL_CHANNELS.map((c) => ({ value: c, label: c }))}
            />
            {f.channel === "Outro" && (
              <input
                aria-label="Qual outro canal?"
                value={f.otherChannel}
                onChange={(e) => set("otherChannel", e.target.value)}
                placeholder="Qual? Ex.: Instagram, indicação…"
                className={`${inputCls} mt-2`}
              />
            )}
          </Step>

          {/* 2 · Cliente */}
          <Step n={2} title="Cliente">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="mo-name" className={labelCls}>
                  Nome <span className="text-gold">*</span>
                </label>
                <input
                  id="mo-name"
                  ref={nameRef}
                  value={f.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="Nome do cliente"
                  autoComplete="off"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="mo-phone" className={labelCls}>
                  WhatsApp <span className="font-normal normal-case tracking-normal text-cream/35">(opcional)</span>
                </label>
                <input
                  id="mo-phone"
                  value={f.phone}
                  onChange={(e) => set("phone", formatPhoneAsYouType(e.target.value))}
                  placeholder="(67) 99999-0000"
                  inputMode="tel"
                  autoComplete="off"
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="mo-email" className={labelCls}>
                  E-mail <span className="font-normal normal-case tracking-normal text-cream/35">(opcional)</span>
                </label>
                <input
                  id="mo-email"
                  type="email"
                  value={f.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="cliente@email.com"
                  autoComplete="off"
                  className={inputCls}
                />
              </div>
            </div>
            <p className={hintCls}>
              Com o WhatsApp, o pedido entra no histórico do cliente na aba
              Clientes.
            </p>
          </Step>

          {/* 3 · Itens */}
          <Step
            n={3}
            title="Produtos"
            aside={
              units > 0 ? (
                <span className="text-xs tabular-nums text-cream/45">
                  {units} un.
                </span>
              ) : undefined
            }
          >
            {products.length === 0 ? (
              <Notice tone="warning">
                Nenhum produto ativo. Cadastre ou ative um produto em Produtos.
              </Notice>
            ) : (
              <ul className="space-y-2.5">
                {f.lines.map((l, i) => {
                  const p = byId.get(l.productId);
                  const lowStock =
                    p && p.stock != null && f.paid && l.qty > p.stock;
                  return (
                    <li
                      key={l.uid}
                      className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3"
                    >
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <SelectBox
                            aria-label={`Produto ${i + 1}`}
                            value={l.productId}
                            onChange={(e) => {
                              const np = byId.get(e.target.value);
                              setLine(l.uid, {
                                productId: e.target.value,
                                price: np ? centsToInput(np.price_cents) : "",
                              });
                              setError(null);
                            }}
                          >
                            <option value="">Escolha o produto…</option>
                            {products.map((op) => (
                              <option key={op.id} value={op.id}>
                                {op.name} · {BRL(op.price_cents)}
                              </option>
                            ))}
                          </SelectBox>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setF((prev) => ({
                              ...prev,
                              lines:
                                prev.lines.length > 1
                                  ? prev.lines.filter((x) => x.uid !== l.uid)
                                  : [{ uid: ++uid.current, productId: "", qty: 1, price: "" }],
                            }))
                          }
                          aria-label={`Remover produto ${i + 1}`}
                          title="Remover"
                          className="mt-1 rounded-lg p-1.5 text-cream/40 transition-colors hover:bg-wine-bright/10 hover:text-wine-bright"
                        >
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-end gap-3">
                        <div>
                          <span className={labelCls}>Qtd.</span>
                          <Stepper
                            value={l.qty}
                            onChange={(q) => setLine(l.uid, { qty: q })}
                            label={`Quantidade do produto ${i + 1}`}
                          />
                        </div>
                        <div className="w-32">
                          <label htmlFor={`mo-price-${l.uid}`} className={labelCls}>
                            Preço un.
                          </label>
                          <div className="relative">
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-cream/40">
                              R$
                            </span>
                            <input
                              id={`mo-price-${l.uid}`}
                              value={l.price}
                              onChange={(e) => setLine(l.uid, { price: e.target.value })}
                              inputMode="decimal"
                              placeholder="0,00"
                              className={`${inputCls} pl-9 tabular-nums`}
                            />
                          </div>
                        </div>
                        <div className="ml-auto text-right">
                          <span className={labelCls}>Total</span>
                          <p className="py-2.5 text-sm font-semibold tabular-nums text-cream">
                            {BRL(l.productId ? lineCents(l) : 0)}
                          </p>
                        </div>
                      </div>

                      {p && parseReais(l.price) !== p.price_cents && l.price && (
                        <p className="mt-1.5 text-xs text-cream/45">
                          Preço do site: {BRL(p.price_cents)} ·{" "}
                          <button
                            type="button"
                            onClick={() =>
                              setLine(l.uid, { price: centsToInput(p.price_cents) })
                            }
                            className="text-gold underline-offset-2 hover:underline"
                          >
                            usar preço do site
                          </button>
                        </p>
                      )}
                      {lowStock && (
                        <p className="mt-1.5 text-xs text-amber-bright">
                          Estoque atual: {p.stock}. Ao salvar como pago, o
                          estoque fica negativo.
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {products.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setF((prev) => ({
                    ...prev,
                    lines: [
                      ...prev.lines,
                      { uid: ++uid.current, productId: "", qty: 1, price: "" },
                    ],
                  }))
                }
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-gold transition-colors hover:bg-gold/[0.08]"
              >
                <Icon name="plus" className="h-4 w-4" />
                Adicionar outro produto
              </button>
            )}
            <p className={hintCls}>
              O preço vem do site, mas você pode mudar (desconto, preço de feira).
            </p>
          </Step>

          {/* 4 · Entrega */}
          <Step n={4} title="Entrega">
            <div role="radiogroup" aria-label="Entrega" className="grid gap-2 sm:grid-cols-3">
              <ShipCard
                active={f.ship === PICKUP_KEY}
                onClick={() => chooseShip(PICKUP_KEY)}
                icon="store"
                title="Retirada no local"
                note="Ou entregue na hora"
                price="Grátis"
              />
              <ShipCard
                active={f.ship === DELIVERY_KEY}
                onClick={() => chooseShip(DELIVERY_KEY)}
                icon="truck"
                title="Entrega em Campo Grande"
                note="Valor da loja"
                price={cgFeeCents ? BRL(cgFeeCents) : "Grátis"}
              />
              <ShipCard
                active={f.ship === DELIVERY_QUOTE_KEY}
                onClick={() => chooseShip(DELIVERY_QUOTE_KEY)}
                icon="mapPin"
                title="Fora de Campo Grande"
                note="Você define o valor"
                price={outFeeCents != null ? BRL(outFeeCents) : "A combinar"}
              />
            </div>

            {f.ship !== PICKUP_KEY && (
              <div className="mt-3 space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 sm:p-4">
                <div className="w-40">
                  <label htmlFor="mo-shipfee" className={labelCls}>
                    Valor do frete
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-cream/40">
                      R$
                    </span>
                    <input
                      id="mo-shipfee"
                      value={f.shipFee}
                      onChange={(e) => set("shipFee", e.target.value)}
                      inputMode="decimal"
                      placeholder={f.ship === DELIVERY_QUOTE_KEY ? "A combinar" : "0,00"}
                      className={`${inputCls} pl-9 tabular-nums`}
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-6">
                  <AddrInput label="Rua" span="sm:col-span-4" value={f.address.street} onChange={(v) => setAddr("street", v)} />
                  <AddrInput label="Número" span="sm:col-span-2" value={f.address.number} onChange={(v) => setAddr("number", v)} />
                  <AddrInput label="Bairro" span="sm:col-span-3" value={f.address.district} onChange={(v) => setAddr("district", v)} />
                  <AddrInput label="Complemento" span="sm:col-span-3" value={f.address.complement} onChange={(v) => setAddr("complement", v)} />
                  <AddrInput label="Cidade" span="sm:col-span-4" value={f.address.city} onChange={(v) => setAddr("city", v)} />
                  <AddrInput label="CEP" span="sm:col-span-2" value={f.address.cep} onChange={(v) => setAddr("cep", v)} inputMode="numeric" />
                  <AddrInput label="Ponto de referência" span="sm:col-span-6" value={f.address.reference} onChange={(v) => setAddr("reference", v)} />
                </div>
                <p className="text-xs text-cream/40">
                  Endereço opcional — preencha o que tiver.
                </p>
              </div>
            )}
          </Step>

          {/* 5 · Pagamento */}
          <Step n={5} title="Pagamento">
            <Segmented
              label="Forma de pagamento"
              value={f.payment}
              onChange={(v) => set("payment", v as ManualPaymentKey)}
              options={MANUAL_PAYMENTS.map((p) => ({ value: p.key, label: p.label }))}
            />
            <label
              className={`mt-3 flex cursor-pointer items-center justify-between gap-4 rounded-xl border p-4 transition-colors ${
                f.paid
                  ? "border-gold/40 bg-gold/[0.07]"
                  : "border-white/[0.08] bg-white/[0.025]"
              }`}
            >
              <span>
                <span className="block text-sm font-medium text-cream">
                  Já foi pago
                </span>
                <span className="text-xs text-cream/50">
                  {f.paid
                    ? "Entra como “Pago” e já dá baixa no estoque."
                    : "Entra como “Aguardando”. Mude para Pago quando receber."}
                </span>
              </span>
              <span className="relative inline-flex shrink-0">
                <input
                  type="checkbox"
                  checked={f.paid}
                  onChange={(e) => set("paid", e.target.checked)}
                  className="peer sr-only"
                />
                <span className="h-6 w-11 rounded-full border border-white/10 bg-white/10 transition-colors peer-checked:border-gold/60 peer-checked:bg-gold/80 peer-focus-visible:ring-2 peer-focus-visible:ring-gold/50" />
                <span className="pointer-events-none absolute left-0.5 top-0.5 h-[18px] w-[18px] rounded-full bg-cream/70 shadow transition-transform duration-200 peer-checked:translate-x-5 peer-checked:bg-espresso" />
              </span>
            </label>
          </Step>

          {/* 6 · Observações */}
          <Step n={6} title="Observações" optional>
            <textarea
              aria-label="Observações"
              value={f.notes}
              onChange={(e) => set("notes", e.target.value)}
              rows={3}
              placeholder="Ex.: moer na hora, entregar depois das 18h, pagou metade…"
              className={`${inputCls} resize-y leading-relaxed`}
            />
          </Step>
        </form>

        {/* Rodapé fixo: total + ações */}
        <footer className="border-t border-white/[0.08] bg-[rgba(18,11,7,0.96)] px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:px-6">
          {error && (
            <div className="mb-3">
              <Notice tone="error">{error}</Notice>
            </div>
          )}
          <div className="flex items-end justify-between gap-4">
            <dl className="space-y-0.5 text-xs text-cream/50">
              <div className="flex gap-2">
                <dt>Produtos</dt>
                <dd className="tabular-nums text-cream/70">{BRL(subtotal)}</dd>
              </div>
              <div className="flex gap-2">
                <dt>Frete</dt>
                <dd className="tabular-nums text-cream/70">
                  {f.ship === PICKUP_KEY
                    ? "Grátis"
                    : f.shipFee.trim()
                      ? BRL(shipCents)
                      : f.ship === DELIVERY_QUOTE_KEY
                        ? "A combinar"
                        : "Grátis"}
                </dd>
              </div>
            </dl>
            <div className="text-right">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/45">
                Total
              </p>
              <p className="text-2xl font-semibold tabular-nums tracking-tight text-gold">
                {BRL(total)}
              </p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={requestClose}
              disabled={pending}
              className="btn-ghost flex-1 rounded-full px-4 py-3 text-sm disabled:opacity-50 sm:flex-none sm:px-6"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="manual-order-form"
              disabled={pending}
              className="btn-gold inline-flex flex-[2] items-center justify-center gap-2 rounded-full px-6 py-3 text-sm disabled:opacity-60 sm:ml-auto sm:flex-none"
            >
              {pending ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                  />
                  Salvando…
                </>
              ) : (
                <>
                  <Icon name="check" className="h-4 w-4" />
                  Salvar pedido
                </>
              )}
            </button>
          </div>
        </footer>

        {/* Confirmação: descartar o que foi digitado */}
        {askDiscard && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="Descartar este pedido?"
              className="glass-strong animate-pop-in w-full max-w-sm rounded-2xl p-6 text-center shadow-2xl"
            >
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-amber/30 bg-amber/10 text-amber-bright">
                <Icon name="alert" className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-cream">
                Descartar este pedido?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-cream/65">
                O que você preencheu ainda <strong>não foi salvo</strong> e será
                perdido.
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setAskDiscard(false)}
                  className="btn-gold flex-1 rounded-full px-4 py-2.5 text-sm"
                >
                  Continuar
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-ghost flex-1 rounded-full px-4 py-2.5 text-sm"
                >
                  Descartar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

/* ---------------------------------------------------------------- */

function Step({
  n,
  title,
  optional = false,
  aside,
  children,
}: {
  n: number;
  title: string;
  optional?: boolean;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-center gap-2.5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/[0.08] text-[11px] font-semibold tabular-nums text-gold">
          {n}
        </span>
        <h3 className="text-sm font-semibold text-cream">
          {title}
          {optional && (
            <span className="ml-1.5 font-normal text-cream/35">(opcional)</span>
          )}
        </h3>
        {aside && <div className="ml-auto">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

/** Escolha única em "pílulas" (quebra linha no celular). */
function Segmented({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`rounded-full border px-3.5 py-2 text-sm transition-colors ${
              active
                ? "border-gold/50 bg-gold/[0.14] font-medium text-gold"
                : "border-white/10 bg-white/[0.03] text-cream/65 hover:border-white/20 hover:text-cream"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function Stepper({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
}) {
  const btn =
    "flex h-10 w-9 items-center justify-center text-cream/60 transition-colors hover:text-gold disabled:opacity-30";
  return (
    <div className="inline-flex items-center rounded-xl border border-white/10 bg-black/25">
      <button
        type="button"
        aria-label="Diminuir"
        disabled={value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        className={btn}
      >
        <Icon name="minus" className="h-4 w-4" />
      </button>
      <input
        aria-label={label}
        value={value || ""}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
          onChange(Number.isFinite(n) ? Math.min(999, n) : 0);
        }}
        onBlur={() => !value && onChange(1)}
        inputMode="numeric"
        className="w-10 bg-transparent text-center text-sm tabular-nums text-cream outline-none"
      />
      <button
        type="button"
        aria-label="Aumentar"
        onClick={() => onChange(Math.min(999, value + 1))}
        className={btn}
      >
        <Icon name="plus" className="h-4 w-4" />
      </button>
    </div>
  );
}

function ShipCard({
  active,
  onClick,
  icon,
  title,
  note,
  price,
}: {
  active: boolean;
  onClick: () => void;
  icon: IconName;
  title: string;
  note: string;
  price: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors sm:flex-col sm:gap-2 ${
        active
          ? "border-gold/50 bg-gold/[0.09]"
          : "border-white/[0.08] bg-white/[0.025] hover:border-white/20"
      }`}
    >
      <Icon
        name={icon}
        className={`mt-0.5 h-4 w-4 sm:mt-0 ${active ? "text-gold" : "text-cream/45"}`}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium leading-snug text-cream">
          {title}
        </span>
        <span className="block text-xs text-cream/45">{note}</span>
      </span>
      <span
        className={`text-xs font-semibold tabular-nums ${active ? "text-gold" : "text-cream/60"}`}
      >
        {price}
      </span>
    </button>
  );
}

function AddrInput({
  label,
  value,
  onChange,
  span = "",
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  span?: string;
  inputMode?: "numeric";
}) {
  const id = `mo-addr-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div className={span}>
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode={inputMode}
        autoComplete="off"
        className={inputCls}
      />
    </div>
  );
}

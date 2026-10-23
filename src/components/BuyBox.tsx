"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/types";
import { useCart } from "@/store/cart";
import { MercadoLivreButton } from "./MercadoLivreButton";

/**
 * Ações de compra da página do produto: quantidade, adicionar ao carrinho,
 * comprar agora (vai direto ao checkout), Mercado Livre e dúvida no WhatsApp.
 */
export function BuyBox({
  product,
  mlUrl,
  whatsappHref,
}: {
  product: Product;
  mlUrl: string;
  whatsappHref: string;
}) {
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const stock = product.stock ?? 999;
  const soldOut = stock <= 0;
  const max = Math.max(1, Math.min(stock, 99));

  return (
    <div className="space-y-3">
      {!soldOut && (
        <div className="flex items-center justify-between gap-4">
          <span className="text-[13px] uppercase tracking-[0.12em] text-cream/55">Quantidade</span>
          <div className="glass-soft flex items-center rounded-full">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              aria-label="Diminuir quantidade"
              className="h-11 w-11 text-lg text-gold disabled:opacity-30"
            >
              −
            </button>
            <span className="w-8 text-center font-display text-xl text-cream [font-variant-numeric:lining-nums_tabular-nums]" aria-live="polite">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(max, q + 1))}
              disabled={qty >= max}
              aria-label="Aumentar quantidade"
              className="h-11 w-11 text-lg text-gold disabled:opacity-30"
            >
              +
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={soldOut}
        onClick={() => {
          add(product, qty);
          router.push("/checkout");
          setOpen(false);
        }}
        className="btn-gold w-full rounded-full px-6 py-4 text-sm uppercase tracking-[0.08em] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {soldOut ? "Esgotado" : "Comprar agora"}
      </button>
      {!soldOut && (
        <button
          type="button"
          onClick={() => {
            add(product, qty);
            setAdded(true);
            window.setTimeout(() => setAdded(false), 1600);
          }}
          className="btn-ghost w-full rounded-full px-6 py-4 text-sm uppercase tracking-[0.08em]"
          aria-live="polite"
        >
          {added ? "Adicionado ao carrinho ✓" : "Adicionar ao carrinho"}
        </button>
      )}
      {mlUrl && <MercadoLivreButton href={mlUrl} label="Comprar no Mercado Livre" className="w-full" />}
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="block pt-1 text-center text-[14px] text-cream/60 underline-offset-4 hover:text-gold hover:underline"
      >
        Ficou com dúvida? Fale com o Diego no WhatsApp
      </a>
    </div>
  );
}

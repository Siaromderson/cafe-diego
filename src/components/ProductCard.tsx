"use client";

import { useState } from "react";
import Link from "next/link";
import { externalUrl, tierLabel, type Product } from "@/lib/types";
import { useCart } from "@/store/cart";
import { parseProductDescription, productHref } from "@/lib/product-content";
import { SensoryMeters } from "./SensoryMeters";
import { MercadoLivreButton } from "./MercadoLivreButton";
import { Price } from "./Price";

export function ProductCard({ product }: { product: Product }) {
  const add = useCart((s) => s.add);
  const [added, setAdded] = useState(false);
  const isCafe = product.category !== "itens";
  const info = parseProductDescription(product.description);
  const mlUrl = externalUrl(product.mercadolivre_url) || externalUrl(info.mlUrl);
  const href = productHref(product.slug);

  const onAdd = () => {
    add(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <article className="glass frame group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] p-4 transition-[transform,border-color] duration-500 hover:-translate-y-1 hover:border-gold/25 sm:p-5">
      <Link
        href={href}
        aria-label={`Ver detalhes de ${product.name}`}
        className="relative block aspect-[5/4] w-full overflow-hidden rounded-[1.25rem] bg-black/30"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image_url}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        {isCafe && (
          <span className="glass-soft absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream">
            {product.type === "grao" ? "Em grãos" : "Moído"}
          </span>
        )}
        <span className="glass-soft absolute bottom-3 right-3 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/85 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          Ver detalhes
        </span>
      </Link>

      <div className="flex flex-1 flex-col px-1 pt-5">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">
            {[isCafe ? product.line : "", `${product.weight_g}g`]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {isCafe && (
            <span className="shrink-0 rounded-full border border-gold/35 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-gold">
              {tierLabel(product.tier)}
            </span>
          )}
        </div>
        <h3 className="font-display mt-2 text-[1.7rem] font-semibold leading-tight text-cream">
          <Link href={href} className="hover:text-gold">
            {product.name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-cream/65 [overflow-wrap:anywhere]">
          {info.summary}
        </p>

        {isCafe && (
          <div className="mt-5 border-t border-white/8 pt-5">
            <SensoryMeters product={product} />
          </div>
        )}

        <div className="@container mt-auto pt-6">
          <div className="flex items-baseline justify-between">
            <span className="text-xs uppercase tracking-[0.12em] text-cream/45">
              a partir de
            </span>
            <Price cents={product.price_cents} />
          </div>
          <div className={`mt-4 grid gap-2 ${mlUrl ? "@sm:grid-cols-2" : ""}`}>
            <button
              type="button"
              onClick={onAdd}
              className="btn-gold rounded-full px-5 py-3.5 text-sm uppercase tracking-[0.08em]"
              aria-live="polite"
            >
              {added ? "Adicionado ✓" : "Adicionar"}
            </button>
            {mlUrl && <MercadoLivreButton href={mlUrl} />}
          </div>
        </div>
      </div>
    </article>
  );
}

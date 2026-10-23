import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { BuyBox } from "@/components/BuyBox";
import { Price } from "@/components/Price";
import { SensoryMeters } from "@/components/SensoryMeters";
import { CoffeePyramid } from "@/components/CoffeePyramid";
import { Ornament } from "@/components/Ornament";
import { getProducts } from "@/lib/products-repo";
import { getContent, whatsappLink } from "@/lib/content";
import { getShippingConfig } from "@/lib/shipping";
import { QUOTE_LABEL } from "@/lib/shipping-city";
import { parseProductDescription } from "@/lib/product-content";
import { BRL, externalUrl, productImages, tierLabel, type Product } from "@/lib/types";

// Preço, estoque e textos vêm do painel: sempre renderiza com o dado atual.
export const dynamic = "force-dynamic";

const safeDecode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

async function findProduct(slug: string): Promise<{ product: Product | undefined; all: Product[] }> {
  const all = await getProducts();
  const wanted = safeDecode(slug).normalize("NFC");
  const product = all.find((p) => p.slug.normalize("NFC") === wanted || p.slug === slug);
  return { product, all };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await findProduct(slug);
  if (!product) return { title: "Produto não encontrado — Café do Feirante MS" };
  const { summary } = parseProductDescription(product.description);
  return {
    title: `${product.name} ${product.weight_g ? `${product.weight_g}g` : ""} — Café do Feirante MS`.replace(/\s+/g, " "),
    description: summary || "Café do Feirante MS — 100% Arábica, Campo Grande - MS.",
    openGraph: { images: [product.image_url], type: "website" },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ product, all }, content, shipping] = await Promise.all([
    findProduct(slug),
    getContent(),
    getShippingConfig(),
  ]);
  if (!product) notFound();

  const isCafe = product.category !== "itens";
  const info = parseProductDescription(product.description);
  const mlUrl = externalUrl(product.mercadolivre_url) || externalUrl(info.mlUrl);
  const stock = product.stock ?? 999;
  const images = productImages(product);
  const typeLabel = isCafe ? (product.type === "grao" ? "Em grãos" : "Moído") : "";
  const cgFree = shipping.cgDeliveryCents <= 0;
  const outFreight =
    shipping.outDeliveryCents == null ? QUOTE_LABEL.toLowerCase() : BRL(shipping.outDeliveryCents);
  const question = `Olá! Tenho uma dúvida sobre o ${product.name}${product.weight_g ? ` ${product.weight_g}g` : ""}.`;
  const whatsappHref = `${whatsappLink(content.whatsapp)}?text=${encodeURIComponent(question)}`;

  // Ficha técnica: o que veio da descrição + dados do cadastro.
  const specs = [
    ...(isCafe ? [{ label: "Tipo", value: typeLabel }] : []),
    ...(isCafe && product.line ? [{ label: "Torra / linha", value: product.line.trim() }] : []),
    ...(product.weight_g ? [{ label: "Peso", value: `${product.weight_g}g` }] : []),
    ...(isCafe ? [{ label: "Classificação", value: tierLabel(product.tier) }] : []),
    ...info.specs,
  ];

  const related = [
    ...all.filter((p) => p.id !== product.id && p.category === product.category),
    ...all.filter((p) => p.id !== product.id && p.category !== product.category),
  ].slice(0, 3);

  return (
    <main className="relative">
      <Navbar />
      <CartDrawer />

      <div className="mx-auto max-w-6xl px-6 pb-24 pt-28 sm:pt-32">
        {/* trilha */}
        <nav aria-label="Você está em" className="mb-8 flex flex-wrap items-center gap-2 text-[13px] text-cream/50">
          <Link href="/" className="hover:text-gold">Início</Link>
          <span aria-hidden="true">/</span>
          <Link href="/#produtos" className="hover:text-gold">{isCafe ? "Cafés" : "Acessórios"}</Link>
          <span aria-hidden="true">/</span>
          <span className="text-cream/80">{product.name}</span>
        </nav>

        <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <ProductGallery images={images} alt={product.name} />

          {/* caixa de compra */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <div className="glass frame rounded-[1.75rem] p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                {typeLabel && (
                  <span className="glass-soft rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream">
                    {typeLabel}
                  </span>
                )}
                {isCafe && (
                  <span className="rounded-full border border-gold/40 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-gold">
                    {tierLabel(product.tier)}
                  </span>
                )}
              </div>
              <h1 className="font-display mt-4 text-4xl font-semibold leading-[1.05] text-cream sm:text-[2.75rem]">
                {product.name}
              </h1>
              <p className="eyebrow mt-3">
                {[isCafe ? product.line?.trim() : "", product.weight_g ? `${product.weight_g}g` : ""]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {info.summary && (
                <p className="mt-4 text-[15px] leading-relaxed text-cream/65">{info.summary}</p>
              )}

              <div className="mt-6 border-t border-white/10 pt-6">
                <Price cents={product.price_cents} />
                <p className="mt-2 text-[13px] text-cream/50">Pix, débito ou crédito no checkout</p>
              </div>

              <ul className="mt-5 space-y-2 border-t border-white/10 pt-5 text-[14px] text-cream/75">
                <li>
                  <span className="font-semibold text-gold">
                    {cgFree ? "Frete grátis" : `Entrega por ${BRL(shipping.cgDeliveryCents)}`}
                  </span>{" "}
                  em Campo Grande · em até 24h
                </li>
                <li>Fora de Campo Grande: frete {outFreight}</li>
                <li>Retirada no local sem custo</li>
                <li className={stock <= 0 ? "text-wine-bright" : stock <= 5 ? "text-amber" : "text-cream/75"}>
                  {stock <= 0
                    ? "Esgotado no momento"
                    : stock <= 5
                      ? `Últimas ${stock} ${stock === 1 ? "unidade" : "unidades"}`
                      : "Em estoque"}
                </li>
              </ul>

              <div className="mt-6">
                <BuyBox product={product} mlUrl={mlUrl} whatsappHref={whatsappHref} />
              </div>
            </div>
          </div>
        </div>

        {/* detalhes */}
        <div className="mt-20 grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <section>
            {info.blocks.length > 0 && (
              <>
                <p className="eyebrow">Sobre o produto</p>
                <Ornament className="mt-3" />
                <div className="mt-6 max-w-[64ch] space-y-4 text-[16px] leading-[1.75] text-cream/75 [overflow-wrap:anywhere]">
                  {info.blocks.map((b, i) =>
                    b.type === "heading" ? (
                      <h3 key={i} className="font-display pt-3 text-2xl text-cream">
                        {b.text}
                      </h3>
                    ) : b.type === "list" ? (
                      <ul key={i} className="space-y-2 border-l border-gold/30 pl-5">
                        {b.items.map((it, j) => (
                          <li key={j}>{it}</li>
                        ))}
                      </ul>
                    ) : (
                      <p key={i}>{b.text}</p>
                    )
                  )}
                </div>
              </>
            )}

            {specs.length > 0 && (
              <div className={info.blocks.length > 0 ? "mt-14" : ""}>
                <p className="eyebrow">Ficha técnica</p>
                <Ornament className="mt-3" />
                <dl className="glass mt-6 divide-y divide-white/8 overflow-hidden rounded-3xl">
                  {specs.map((s) => (
                    <div key={s.label} className="grid gap-1 px-6 py-4 sm:grid-cols-[200px_1fr] sm:gap-6">
                      <dt className="text-[13px] font-semibold uppercase tracking-[0.1em] text-cream/50">{s.label}</dt>
                      <dd className="text-[15px] text-cream [overflow-wrap:anywhere]">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </section>

          {isCafe && (
            <aside className="space-y-8">
              <div className="glass frame rounded-3xl p-6 sm:p-7">
                <SensoryMeters product={product} large />
              </div>
              <div className="glass frame rounded-3xl p-6 sm:p-7">
                <CoffeePyramid tier={product.tier} />
              </div>
              <Link
                href="/#moagem"
                className="glass frame group block overflow-hidden rounded-3xl"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/fotos/moagem.jpg" alt="" className="h-40 w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105" />
                <div className="p-6">
                  <p className="eyebrow">Guia de moagem</p>
                  <p className="font-display mt-1 text-2xl text-cream group-hover:text-gold">
                    Qual moagem usar no seu preparo? →
                  </p>
                </div>
              </Link>
            </aside>
          )}
        </div>

        {related.length > 0 && (
          <section className="mt-24">
            <p className="eyebrow">Você também pode gostar</p>
            <Ornament className="mt-3" />
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <div key={p.id} className="min-w-0">
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <Footer content={content} />
    </main>
  );
}

import "./sites-incriveis.css";
import "./home.css";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { RoastStory } from "@/components/RoastStory";
import { ProductCard } from "@/components/ProductCard";
import { GrindGuide } from "@/components/GrindGuide";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { SitesIncriveis } from "@/components/SitesIncriveis";
import { MercadoLivreButton } from "@/components/MercadoLivreButton";
import { Ornament } from "@/components/Ornament";
import Link from "next/link";
import { excerpt } from "@/lib/product-content";
import { getProducts } from "@/lib/products-repo";
import { getContent, whatsappLink } from "@/lib/content";
import { getShippingConfig } from "@/lib/shipping";
import { QUOTE_LABEL } from "@/lib/shipping-city";
import { BRL, externalUrl } from "@/lib/types";

// A loja mostra dados editáveis no admin (produtos, pirâmide, textos). Sem isto,
// o Next pré-renderiza a home estática no build e as edições não aparecem.
export const dynamic = "force-dynamic";

/*
 * Jornada (ver BRIEF.md): abertura → vitrine (loja primeiro) → PICO "do grão
 * à xícara" → história (resumo) → moagem → entrega → fechamento. Efeitos declarados com data-fx-* (motor
 * Sites Incríveis, carregado por <SitesIncriveis />).
 */
export default async function Home() {
  const [products, content, shipping] = await Promise.all([
    getProducts(),
    getContent(),
    getShippingConfig(),
  ]);
  // Frete de fora de Campo Grande: "A combinar" ou o valor definido no painel.
  const outFreightLabel =
    shipping.outDeliveryCents == null
      ? QUOTE_LABEL.toLowerCase()
      : BRL(shipping.outDeliveryCents);
  // Frete dentro de Campo Grande: grátis (0) ou o valor definido no painel.
  const cgFree = shipping.cgDeliveryCents <= 0;

  const mlStore = externalUrl(content.mercadolivreStore);
  const anyOnMl = Boolean(mlStore) || products.some((p) => externalUrl(p.mercadolivre_url));
  // "24h" da caixa do topo vira o número que conta na seção de entrega.
  const eta = content.heroStat3Top.trim().match(/^(\d+)\s*(.*)$/);

  const steps = [
    { t: content.entregaStep1Title, d: content.entregaStep1Desc },
    { t: content.entregaStep2Title, d: content.entregaStep2Desc },
    { t: content.entregaStep3Title, d: content.entregaStep3Desc },
  ];

  return (
    <main className="relative">
      <SitesIncriveis />
      <Navbar />
      <CartDrawer />

      {/* 1 · Abertura */}
      <Hero content={content} />

      {/* 2 · Vitrine — logo depois da abertura: é uma loja */}
      <section
        id="produtos"
        data-fx-fundo="#140c07"
        className="mx-auto max-w-6xl scroll-mt-24 px-6 pb-24 pt-10 sm:pb-32 sm:pt-16"
      >
        <header className="mb-12 flex flex-col gap-5 sm:mb-16 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Nossa seleção</p>
            <Ornament className="mt-3" />
            <h2 className="font-display mt-2 text-4xl font-semibold leading-[1.05] text-cream sm:text-[3.5rem]">
              Escolha o seu <span className="italic text-gold">café</span>
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-cream/60">
            {anyOnMl
              ? "Peça aqui com entrega em Campo Grande — ou compre pelo Mercado Livre, se preferir."
              : "Peça aqui com entrega em Campo Grande ou retire no local, sem custo."}
          </p>
        </header>
        {[
          { key: "cafe", title: "Cafés", list: products.filter((p) => p.category !== "itens") },
          { key: "itens", title: "Para preparar e presentear", list: products.filter((p) => p.category === "itens") },
        ]
          .filter((g) => g.list.length > 0)
          .map((g, gi) => (
            <div key={g.key} className={gi > 0 ? "mt-20" : ""}>
              {gi > 0 && (
                <h3 className="font-display mb-8 flex items-center gap-4 text-3xl text-cream">
                  {g.title}
                  <span className="h-px flex-1 bg-gradient-to-r from-gold/30 to-transparent" />
                </h3>
              )}
              <div
                className={`grid gap-6 sm:grid-cols-2 ${g.list.length >= 3 ? "lg:grid-cols-3" : ""}`}
              >
                {g.list.map((p, i) => (
                  <div
                    key={p.id}
                    data-fx="subir"
                    data-fx-atraso={String((i % 3) * 140)}
                    className="min-w-0"
                  >
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>
            </div>
          ))}
      </section>

      {/* 3 · Pico — do grão à xícara */}
      <RoastStory />

      {/* 3b · A história — resumo; o texto completo fica em /historia */}
      <section
        id="legado"
        data-fx-fundo="#0d0805"
        className="mx-auto max-w-6xl scroll-mt-24 px-6 py-24 sm:py-32"
      >
        <div className="grid items-center gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <div className="glass frame overflow-hidden rounded-[2rem] p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                data-fx-paralaxe="0.06"
                src="/produtos/vermelho-real.jpg"
                alt="Pacote do Café do Feirante MS 100% Arábica em grãos"
                loading="lazy"
                className="aspect-[4/5] w-full rounded-[1.5rem] object-cover"
              />
            </div>
          </div>
          <div>
            <p className="eyebrow">{content.historiaKicker}</p>
            <Ornament className="mt-3" />
            <h2 className="font-display mt-2 text-4xl font-semibold leading-[1.08] text-cream text-balance sm:text-5xl">
              {content.historiaTitle}
            </h2>
            <p className="mt-8 max-w-[58ch] text-[18px] leading-[1.75] text-cream/75 first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-[4.2rem] first-letter:leading-[0.8] first-letter:text-gold">
              {excerpt(content.historiaP1, 260)}
            </p>
            <Link
              href="/historia"
              className="btn-ghost mt-8 inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm uppercase tracking-[0.08em]"
            >
              Ler a história completa <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 4 · Moagem */}
      <GrindGuide />

      {/* 5 · Entrega */}
      <section
        id="entrega"
        data-fx-fundo="#140c07"
        className="mx-auto max-w-6xl scroll-mt-24 px-6 py-24 sm:py-32"
      >
        <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <p className="eyebrow">{content.entregaKicker}</p>
            <Ornament className="mt-3" />
            <h2 className="font-display mt-2 text-4xl font-semibold leading-[1.05] text-cream sm:text-[3.5rem]">
              {content.entregaTitleTop}{" "}
              <span className="italic text-gold">{content.entregaTitleHighlight}</span>
            </h2>

            {eta && (
              <div className="mt-10">
                <p className="text-xs uppercase tracking-[0.12em] text-cream/50">Em até</p>
                <p className="font-display tabular mt-1 text-[5.5rem] font-semibold leading-[0.85] text-gold">
                  <span data-fx="contar" data-fx-fim={eta[1]} data-fx-duracao="1400">
                    {eta[1]}
                  </span>
                  <span className="text-[3rem]">{eta[2]}</span>
                </p>
                <p className="mt-2 text-xs uppercase tracking-[0.12em] text-cream/50">
                  {content.heroStat3Bottom}
                </p>
              </div>
            )}

            <div className="glass mt-10 rounded-3xl p-6">
              <p className="text-lg font-medium text-cream">
                <span className="text-gold">
                  {cgFree
                    ? "Frete grátis em Campo Grande"
                    : `Entrega em Campo Grande por ${BRL(shipping.cgDeliveryCents)}`}
                </span>
              </p>
              <p className="mt-2 text-[15px] leading-relaxed text-cream/65">
                Fora de Campo Grande, o frete fica{" "}
                <strong className="font-semibold text-cream">{outFreightLabel}</strong>.
                Retirada no local é sempre sem custo.
              </p>
            </div>
          </div>

          <ol className="space-y-4">
            {steps.map((s, i) => (
              <li
                key={i}
                data-fx="direita"
                data-fx-atraso={String(i * 140)}
                className="glass frame flex gap-6 rounded-3xl p-7 sm:p-8"
              >
                <span className="font-display tabular text-4xl font-semibold leading-none text-gold/45">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-display text-2xl text-cream sm:text-[1.75rem]">{s.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-cream/65">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 6 · Fechamento */}
      <section
        data-fx-fundo="#1d0b08"
        className="relative overflow-hidden px-6 py-32 text-center sm:py-44"
      >
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[820px] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-wine/25 blur-3xl" />
        <div className="relative mx-auto max-w-4xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/marca/xicara.png"
            alt=""
            aria-hidden="true"
            className="mx-auto mb-8 w-28 drop-shadow-[0_14px_30px_rgba(0,0,0,0.6)] sm:w-32"
          />
          <p className="eyebrow">Café do Feirante MS</p>
          <Ornament className="mt-4 justify-center" />
          <h2 className="font-display mt-4 text-5xl font-semibold italic leading-[1.02] text-cream text-balance sm:text-7xl">
            {content.historiaP2}
          </h2>
          <a
            href="#produtos"
            className="btn-gold mt-12 inline-block rounded-full px-10 py-4 text-sm uppercase tracking-[0.08em]"
          >
            {content.heroCtaPrimary}
          </a>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 text-[15px] text-cream/60 sm:flex-row sm:gap-6">
            <a
              href={whatsappLink(content.whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-4 hover:text-gold hover:underline"
            >
              Tirar dúvidas no WhatsApp
            </a>
            {mlStore && (
              <MercadoLivreButton
                href={mlStore}
                label="Nossa loja no Mercado Livre"
                className="px-4 py-2.5 text-xs"
              />
            )}
          </div>
        </div>
      </section>

      <Footer content={content} />
    </main>
  );
}

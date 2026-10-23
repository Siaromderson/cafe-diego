import "../sites-incriveis.css";
import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Ornament } from "@/components/Ornament";
import { SitesIncriveis } from "@/components/SitesIncriveis";
import { getContent } from "@/lib/content";

// O texto é editado no painel (Conteúdo → A História).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "A história — Café do Feirante MS",
  description: "Como nasceu o Café do Feirante MS: do legado da feira à sua xícara.",
};

// Fotos que entram entre os parágrafos, na ordem.
const PHOTOS = [
  { src: "/fotos/selecao.jpg", alt: "Mãos segurando grãos de café cru" },
  { src: "/fotos/torra.jpg", alt: "Grãos recém-torrados saindo do torrador" },
  { src: "/produtos/vermelho-real.jpg", alt: "Pacote do Café do Feirante MS 100% Arábica em grãos" },
];

export default async function HistoriaPage() {
  const content = await getContent();
  const paragraphs = content.historiaP1
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <main className="relative">
      <SitesIncriveis />
      <Navbar />
      <CartDrawer />

      {/* capa */}
      <header className="relative isolate overflow-hidden px-6 pb-20 pt-36 sm:pb-28 sm:pt-44">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/fotos/xicara.jpg" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#140c07]/60 via-[#140c07]/70 to-[#140c07]" />
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow">{content.historiaKicker}</p>
          <Ornament className="mt-4 justify-center" />
          <h1 data-fx="palavras" className="font-display mt-4 text-5xl font-semibold leading-[1.05] text-cream text-balance sm:text-6xl">
            {content.historiaTitle}
          </h1>
        </div>
      </header>

      <article className="mx-auto max-w-3xl px-6 pb-10">
        {paragraphs.map((p, i) => (
          <div key={i}>
            <p
              data-fx="subir"
              className={`text-[18px] leading-[1.85] text-cream/80 sm:text-[19px] ${
                i === 0
                  ? "first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-[5rem] first-letter:leading-[0.8] first-letter:text-gold"
                  : "mt-7"
              }`}
            >
              {p}
            </p>
            {PHOTOS[i] && i < paragraphs.length - 1 && (
              <figure data-fx="crescer" className="glass frame my-14 overflow-hidden rounded-[2rem] p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTOS[i].src} alt={PHOTOS[i].alt} loading="lazy" className="aspect-[16/10] w-full rounded-[1.5rem] object-cover" />
              </figure>
            )}
          </div>
        ))}

        {content.historiaP2 && (
          <blockquote className="my-20 border-l-2 border-gold/60 pl-6 sm:pl-10">
            <p className="font-display text-4xl italic leading-[1.15] text-cream sm:text-5xl">
              {content.historiaP2}
            </p>
            <footer className="mt-4 text-[13px] uppercase tracking-[0.14em] text-cream/50">
              {content.footerCredit}
            </footer>
          </blockquote>
        )}

        <div className="glass frame mb-24 flex flex-col items-center gap-5 rounded-[2rem] px-6 py-10 text-center sm:px-10">
          <p className="font-display text-3xl text-cream">Prove o café dessa história</p>
          <Link
            href="/#produtos"
            className="btn-gold rounded-full px-9 py-4 text-sm uppercase tracking-[0.08em]"
          >
            {content.heroCtaPrimary}
          </Link>
        </div>
      </article>

      <Footer content={content} />
    </main>
  );
}

"use client";

import {
  instagramLink,
  whatsappDisplay,
  type SiteContent,
} from "@/lib/content-data";
import { summarizeAtSentence } from "@/lib/text-summary";

/** Tamanhos proporcionais à miniatura (não os do site real). */
const T_SIZE: Record<string, string> = {
  md: "text-lg",
  lg: "text-xl",
  xl: "text-2xl",
};
const T_WEIGHT: Record<string, string> = {
  normal: "font-normal",
  semibold: "font-semibold",
  bold: "font-bold",
};
const S_SIZE: Record<string, string> = {
  sm: "text-[9px]",
  md: "text-[10px]",
  lg: "text-[11px]",
};

const eyebrow = "text-[8px] font-semibold uppercase tracking-[0.3em] text-gold/80";

/**
 * Miniatura ao vivo do site, refletindo o conteúdo em edição no painel.
 * Segue a ordem da página inicial: abertura → produtos → resumo de
 * "O Legado" (com botão para a página da história) → entrega → fechamento
 * → rodapé. Componente puramente visual (sem estado).
 */
export function SitePreview({ content }: { content: SiteContent }) {
  const titleSize = T_SIZE[content.heroTitleSize] ?? T_SIZE.lg;
  const titleWeight = T_WEIGHT[content.heroTitleWeight] ?? T_WEIGHT.semibold;
  const subSize = S_SIZE[content.heroSubtitleSize] ?? S_SIZE.md;

  const stats = [
    `${content.heroStat1Top} ${content.heroStat1Bottom}`,
    `${content.heroStat2Top} ${content.heroStat2Bottom}`,
    `${content.heroStat3Top} ${content.heroStat3Bottom}`,
  ]
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/12 bg-black/40 shadow-[0_14px_40px_rgba(0,0,0,0.55)] backdrop-blur-sm">
      {/* barra do "navegador" */}
      <div className="flex w-full items-center gap-1.5 border-b border-white/10 bg-white/5 px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-wine-bright/80" />
        <span className="h-2 w-2 rounded-full bg-amber/70" />
        <span className="h-2 w-2 rounded-full bg-gold/60" />
        <span className="ml-2 text-[10px] uppercase tracking-widest text-cream/40">
          Prévia da loja
        </span>
      </div>

      {/* página em miniatura */}
      <div className="max-h-[62vh] overflow-y-auto bg-[#140c07] text-center lg:max-h-[calc(100vh-11rem)]">
        {/* 1 · Abertura */}
        <section className="relative isolate overflow-hidden px-4 pb-6 pt-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/fotos/abertura.jpg"
            alt=""
            className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60"
          />
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_50%_40%,rgba(20,12,7,0.35),rgba(20,12,7,0.8)_70%,#140c07)]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/xicara.png" alt="" className="mx-auto w-12" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/marca/letreiro.png"
            alt="Café do Feirante MS"
            className="mx-auto -mt-0.5 w-32"
          />
          <p className="mt-2 text-[7px] font-semibold uppercase tracking-[0.32em] text-cream/75">
            {content.heroBadge}
          </p>
          <h1
            className={`font-display mt-2 leading-tight tracking-tight text-cream ${titleSize} ${titleWeight}`}
          >
            <span className="block">{content.heroTitleTop}</span>
            <span className="block italic text-gold">
              {content.heroTitleHighlight}
            </span>
          </h1>
          <p className={`mx-auto mt-2 max-w-[34ch] text-cream/70 ${subSize}`}>
            {content.heroSubtitle}
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="btn-gold rounded-full px-3 py-1 text-[8px] uppercase tracking-wide">
              {content.heroCtaPrimary}
            </span>
            <span className="btn-ghost rounded-full px-3 py-1 text-[8px] uppercase tracking-wide">
              {content.heroCtaSecondary}
            </span>
          </div>
          {/* Destaques: uma linha fina embaixo dos botões */}
          <p className="mt-4 text-[7px] font-semibold uppercase tracking-[0.2em] text-cream/50">
            {stats.join("  ·  ")}
          </p>
        </section>

        {/* 2 · Produtos (logo depois da abertura) */}
        <section className="px-4 py-5 text-left">
          <p className={eyebrow}>Nossa seleção</p>
          <h2 className="font-display mt-1 text-sm text-cream">
            Escolha o seu <span className="italic text-gold">café</span>
          </h2>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {["/produtos/vermelho.jpg", "/produtos/dourado.jpg"].map((src) => (
              <div
                key={src}
                className="overflow-hidden rounded-lg border border-white/10 bg-white/5"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="aspect-square w-full object-cover opacity-90" />
                <div className="space-y-1 p-1.5">
                  <span className="block h-1.5 w-4/5 rounded bg-cream/25" />
                  <span className="block h-1.5 w-1/3 rounded bg-gold/50" />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-center text-[8px] text-cream/35">
            Seus produtos aparecem aqui (edite em Produtos)
          </p>
        </section>

        {/* 3 · O Legado — só o resumo, com botão para a página completa */}
        <section className="px-4 py-5 text-left">
          <div className="glass rounded-xl p-3">
            <p className={eyebrow}>{content.historiaKicker}</p>
            <h2 className="font-display mt-1 text-sm text-cream">
              {content.historiaTitle}
            </h2>
            <p className="mt-1 text-[10px] leading-relaxed text-cream/65">
              {summarizeAtSentence(content.historiaP1)}
            </p>
            <span className="btn-ghost mt-2 inline-block rounded-full px-3 py-1 text-[8px] uppercase tracking-wide">
              Ler a história completa
            </span>
          </div>
        </section>

        {/* 4 · Entrega */}
        <section className="px-4 py-5 text-left">
          <p className={`${eyebrow} text-center`}>{content.entregaKicker}</p>
          <h2 className="font-display mt-1 text-center text-sm text-cream">
            {content.entregaTitleTop}{" "}
            <span className="italic text-gold">
              {content.entregaTitleHighlight}
            </span>
          </h2>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {[
              { t: content.entregaStep1Title, d: content.entregaStep1Desc },
              { t: content.entregaStep2Title, d: content.entregaStep2Desc },
              { t: content.entregaStep3Title, d: content.entregaStep3Desc },
            ].map((s, i) => (
              <div
                key={i}
                className="rounded-lg border border-white/10 bg-white/5 p-1.5"
              >
                <div className="font-display text-[10px] font-semibold text-gold/45">
                  0{i + 1}
                </div>
                <p className="text-[8px] font-medium text-cream">{s.t}</p>
                <p className="mt-0.5 line-clamp-3 text-[7px] text-cream/60">
                  {s.d}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 5 · Fechamento */}
        <section className="bg-[radial-gradient(60%_60%_at_50%_50%,rgba(120,30,30,0.25),transparent)] px-4 py-6">
          <h2 className="font-display text-base font-semibold italic leading-tight text-cream">
            {content.historiaP2}
          </h2>
          <span className="btn-gold mt-3 inline-block rounded-full px-3 py-1 text-[8px] uppercase tracking-wide">
            {content.heroCtaPrimary}
          </span>
        </section>

        {/* 6 · Rodapé */}
        <footer className="border-t border-white/10 px-4 py-4 text-left">
          <p className="text-[10px] text-cream/60">{content.footerTagline}</p>
          <p className="mt-1 text-[9px] text-cream/50">
            {content.footerDelivery}
          </p>
          <ul className="mt-2 space-y-0.5 text-[10px] text-cream/70">
            <li className="text-gold/90">
              WhatsApp · {whatsappDisplay(content.whatsapp)}
            </li>
            <li className="truncate">
              {content.contactInstagram}
              <span className="text-cream/35">
                {" "}
                ·{" "}
                {instagramLink(content.contactInstagram).replace(
                  "https://",
                  ""
                )}
              </span>
            </li>
            <li className="text-cream/60">{content.contactAddress}</li>
            {content.mercadolivreStore && (
              <li className="truncate text-cream/60">
                Mercado Livre ·{" "}
                <span className="text-cream/40">
                  {content.mercadolivreStore.replace(/^https?:\/\//, "")}
                </span>
              </li>
            )}
          </ul>
          <p className="mt-2 text-[9px] text-cream/40">
            © Café do Feirante MS · {content.footerCredit}
          </p>
        </footer>
      </div>
    </div>
  );
}

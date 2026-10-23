import { Ornament } from "./Ornament";
import { GrindSwipe } from "./GrindSwipe";

type Method = {
  key: string;
  name: string;
  sub?: string;
  grind: string;
  photo: string; // foto macro do pó nessa granulometria
};

// Da moagem mais grossa (1) à mais fina (5).
const METHODS: Method[] = [
  { key: "prensa", name: "Prensa Francesa", grind: "Grossa", photo: "/fotos/grind-1.jpg" },
  { key: "papel", name: "Coador de papel", sub: "V60 / Chemex", grind: "Média", photo: "/fotos/grind-2.jpg" },
  { key: "coador", name: "Coador / Melitta", grind: "Média-fina", photo: "/fotos/grind-3.jpg" },
  { key: "moka", name: "Moka / Italiana", grind: "Fina", photo: "/fotos/grind-4.jpg" },
  { key: "espresso", name: "Espresso", grind: "Extrafina", photo: "/fotos/grind-5.jpg" },
];

function GrindHeader() {
  return (
    <header className="mx-auto flex max-w-6xl flex-col gap-5 px-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="eyebrow">Guia de moagem</p>
        <Ornament className="mt-3" />
        <h2 className="font-display mt-2 text-4xl font-semibold leading-[1.05] text-cream sm:text-[3.5rem]">
          Moagem <span className="italic text-gold">ideal</span> por método
        </h2>
      </div>
      <p className="max-w-sm text-[15px] leading-relaxed text-cream/60">
        A granulometria certa faz toda a diferença na extração. Da moagem
        mais grossa à mais fina, segundo o seu preparo.
      </p>
    </header>
  );
}

function GrindScale({ className = "" }: { className?: string }) {
  return (
    <div className={`mx-auto flex max-w-6xl items-center gap-4 px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-cream/40 ${className}`}>
      <span>Grossa</span>
      <span className="h-px flex-1 bg-gradient-to-r from-cream/10 via-gold/40 to-cream/10" />
      <span>Extrafina</span>
    </div>
  );
}

function GrindCard({ m, i, className = "" }: { m: Method; i: number; className?: string }) {
  return (
    <article className={`glass frame group flex flex-col overflow-hidden rounded-3xl p-3 ${className}`}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={m.photo}
          alt={`Café moído na granulometria ${m.grind.toLowerCase()}`}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
        />
        <span className="glass-soft absolute right-3 top-3 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream">
          {m.grind}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-3 px-3 pb-3 pt-5">
        <div>
          <h3 className="font-display text-2xl text-cream">{m.name}</h3>
          <p className="mt-1 min-h-5 text-[12px] uppercase tracking-[0.12em] text-cream/45">
            {m.sub ?? "\u00a0"}
          </p>
        </div>
        <span className="font-display text-3xl italic text-gold/40 [font-variant-numeric:lining-nums]">
          {i + 1}
        </span>
      </div>
    </article>
  );
}

/**
 * Guia de moagem. Desktop: trilho horizontal levado pela rolagem vertical (a
 * direção do trilho É a escala, da moagem mais grossa à mais fina). Celular e
 * tablet: carrossel de arrastar com dica, contador e barra de progresso —
 * no toque, arrastar para o lado é o gesto natural.
 */
export function GrindGuide() {
  return (
    <div id="moagem" className="scroll-mt-24">
      {/* celular / tablet */}
      <section data-fx-fundo="#140c07" className="py-20 lg:hidden">
        <GrindHeader />
        <GrindScale className="mt-8" />
        <div className="mt-8">
          <GrindSwipe>
            {METHODS.map((m, i) => (
              <GrindCard key={m.key} m={m} i={i} />
            ))}
          </GrindSwipe>
        </div>
      </section>

      {/* desktop */}
      <section
        data-fx-fixa
        data-fx-altura="2.6"
        data-fx-fundo="#140c07"
        className="relative hidden h-[260vh] lg:block"
      >
        <div className="fx-palco">
          <div className="w-full min-w-0">
            <GrindHeader />
            <GrindScale className="mt-8" />
            <div
              data-fx="trilho"
              className="grind-rail mt-8 w-full min-w-0 gap-5 px-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))]"
            >
              {METHODS.map((m, i) => (
                <GrindCard key={m.key} m={m} i={i} className="w-[320px] shrink-0" />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

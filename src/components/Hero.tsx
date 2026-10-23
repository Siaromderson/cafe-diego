import {
  CONTENT_DEFAULTS,
  HERO_TITLE_SIZE,
  HERO_TITLE_WEIGHT,
  HERO_SUBTITLE_SIZE,
  type SiteContent,
} from "@/lib/content";

/**
 * Abertura no estilo "Brilho do Sol": a logo recriada em camadas reais
 * (public/marca, geradas por scripts/make-marca.mjs) ocupa a tela — a xícara
 * com vapor subindo e um halo quente que pulsa, o letreiro logo abaixo — sobre
 * a foto da mesa com grãos torrados. Depois, a promessa e as ações.
 */
export function Hero({ content = CONTENT_DEFAULTS }: { content?: SiteContent }) {
  const titleSize = HERO_TITLE_SIZE[content.heroTitleSize] ?? HERO_TITLE_SIZE.lg;
  const titleWeight =
    HERO_TITLE_WEIGHT[content.heroTitleWeight] ?? HERO_TITLE_WEIGHT.semibold;
  const subtitleSize =
    HERO_SUBTITLE_SIZE[content.heroSubtitleSize] ?? HERO_SUBTITLE_SIZE.md;
  const stats = [
    `${content.heroStat1Top} ${content.heroStat1Bottom}`,
    `${content.heroStat2Top} ${content.heroStat2Bottom}`,
    `${content.heroStat3Top} ${content.heroStat3Bottom}`,
  ];

  return (
    <section
      data-fx-fundo="#140c07"
      className="hero-abertura relative isolate flex min-h-[86svh] items-center overflow-hidden px-6 pb-16 pt-24 text-center sm:pt-28"
    >
      {/* foto da mesa com grãos — leve deriva com o ponteiro */}
      <div className="pointer-events-none absolute inset-[-4%] -z-10" data-fx-mouse="-14">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/fotos/abertura.jpg"
          alt=""
          className="hero-foto h-full w-full object-cover opacity-90"
        />
      </div>
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_50%_42%,rgba(20,12,7,0.35),rgba(20,12,7,0.7)_70%,#140c07)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-[#140c07]" />

      <div className="relative mx-auto w-full max-w-4xl">
        <div data-fx-mouse="8">
          {/* símbolo: xícara com vapor e halo */}
          <div
            data-fx="surgir"
            data-fx-duracao="1400"
            className="hero-simbolo relative mx-auto w-[clamp(130px,12vw,180px)]"
            aria-hidden="true"
          >
            <span className="hero-halo" />
            <span className="hero-vapor hero-vapor--1" />
            <span className="hero-vapor hero-vapor--2" />
            <span className="hero-vapor hero-vapor--3" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/xicara.png" alt="" className="relative w-full drop-shadow-[0_18px_40px_rgba(0,0,0,0.6)]" />
          </div>

          {/* letreiro da logo */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            data-fx="surgir"
            data-fx-atraso="450"
            data-fx-duracao="1300"
            src="/marca/letreiro.png"
            alt="Café do Feirante MS"
            className="mx-auto -mt-2 w-[clamp(250px,30vw,420px)] drop-shadow-[0_10px_30px_rgba(0,0,0,0.65)]"
          />
          <p
            data-fx="surgir"
            data-fx-atraso="700"
            className="mt-5 pl-[0.42em] text-[11px] font-semibold uppercase tracking-[0.42em] text-cream/75 sm:text-[13px]"
          >
            {content.heroBadge}
          </p>
        </div>

        <h1
          className={`font-display mx-auto mt-6 max-w-3xl ${titleSize} ${titleWeight} leading-[1.04] tracking-tight text-cream`}
        >
          <span data-fx="palavras" data-fx-atraso="900" className="block">
            {content.heroTitleTop}
          </span>
          <span data-fx="subir" data-fx-atraso="1150" className="block italic text-gold">
            {content.heroTitleHighlight}
          </span>
        </h1>

        <p
          data-fx="surgir"
          data-fx-atraso="1300"
          className={`mx-auto mt-4 max-w-xl leading-relaxed text-cream/70 ${subtitleSize}`}
        >
          {content.heroSubtitle}
        </p>

        <div
          data-fx="subir"
          data-fx-atraso="1450"
          className="mt-7 flex flex-col justify-center gap-3 sm:flex-row"
        >
          <a
            href="#produtos"
            className="btn-gold rounded-full px-9 py-4 text-sm uppercase tracking-[0.08em]"
          >
            {content.heroCtaPrimary}
          </a>
          <a
            href="#entrega"
            className="btn-ghost rounded-full px-9 py-4 text-sm uppercase tracking-[0.08em]"
          >
            {content.heroCtaSecondary}
          </a>
        </div>

        <p
          data-fx="surgir"
          data-fx-atraso="1600"
          className="mt-10 text-[11px] font-semibold uppercase tracking-[0.24em] text-cream/50 sm:text-xs"
        >
          {stats.join("  ·  ")}
        </p>
      </div>
    </section>
  );
}

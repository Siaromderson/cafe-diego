import { Ornament } from "./Ornament";

const SCALE = ["Cru", "Clara", "Média", "Escura"];

/**
 * O pico da home — "Do grão à xícara". Cena fixa de 5 telas: enquanto a
 * pessoa rola, as 4 etapas se revezam com uma foto real cada (seleção, torra,
 * moagem, xícara). Assinatura: a régua de torra se enche com a rolagem e TRAVA
 * na torra média, a da casa (CSS puro, lendo o --progresso do motor).
 * A história completa (Conteúdo → A História) fica na seção logo depois.
 */
export function RoastStory() {
  const steps = [
    {
      name: "Seleção",
      sub: "grão a laser",
      text: "Selecionado grão a grão, com seleção a laser. Só entra o que é 100% Arábica.",
      photo: "/fotos/selecao.jpg",
      alt: "Mãos segurando grãos de café cru, verdes, sobre uma saca de juta",
    },
    {
      name: "Torra",
      sub: "média artesanal",
      text: "Torrado com cuidado artesanal até o ponto médio, o que respeita o grão: encorpado, aromático e com doçura natural.",
      photo: "/fotos/torra.jpg",
      alt: "Grãos recém-torrados saindo do torrador para a bandeja de resfriamento",
    },
    {
      name: "Moagem",
      sub: "do grão expresso",
      text: "Em grãos, para você moer na hora. Ou já moído, na medida certa para o café do dia a dia.",
      photo: "/fotos/moagem.jpg",
      alt: "Café moído caindo do moedor numa tigela",
    },
    {
      name: "Origem",
      sub: "Oeste Paulista",
      text: "Do Oeste Paulista para as feiras de Campo Grande — e de lá para a sua xícara, fresquinho.",
      photo: "/fotos/xicara.jpg",
      alt: "Xícara vermelha com café fumegante",
    },
  ];

  return (
    <section
      id="historia"
      data-fx-fixa
      data-fx-altura="5"
      data-fx-etapas="4"
      data-fx-fundo="#0d0805"
      data-etapa="1"
      className="roast-scene relative h-[500vh]"
    >
      <div className="fx-palco">
        <div className="mx-auto grid h-full w-full max-w-6xl grid-rows-[minmax(0,0.9fr)_auto] items-center gap-4 px-6 pb-8 pt-24 lg:grid-cols-[1fr_1fr] lg:grid-rows-1 lg:gap-16 lg:pb-0 lg:pt-20">
          <div className="roast-fotos relative h-full min-h-0 w-full">
            <div className="glass frame relative mx-auto h-full max-h-[min(70dvh,640px)] w-full max-w-[520px] overflow-hidden rounded-[2rem] p-2.5">
              <div className="relative grid h-full overflow-hidden rounded-[1.5rem]">
                {steps.map((s, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={s.name}
                    src={s.photo}
                    alt={s.alt}
                    loading={i === 0 ? "eager" : "lazy"}
                    className="roast-foto h-full w-full object-cover [grid-area:1/1]"
                  />
                ))}
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                {/* régua de torra: enche com a rolagem e trava na média */}
                <div className="absolute inset-x-5 bottom-5 sm:inset-x-7 sm:bottom-7">
                  <div className="relative h-[3px] overflow-hidden rounded-full bg-cream/20">
                    <div className="roast-fill absolute inset-0 origin-left rounded-full bg-gold" />
                  </div>
                  <div className="mt-2.5 flex justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-cream/55 sm:text-[11px]">
                    {SCALE.map((l, i) => (
                      <span key={l} className={i === 2 ? "roast-medium" : undefined}>
                        {l}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:pl-4">
            <p className="eyebrow">O processo</p>
            <Ornament className="mt-3" />
            <h2 className="font-display mt-2 text-[2rem] font-semibold leading-[1.05] text-cream sm:text-5xl lg:text-[3.5rem]">
              Do grão à <span className="italic text-gold">xícara</span>
            </h2>

            <div className="roast-steps mt-6 grid lg:mt-10">
              {steps.map((s, i) => (
                <article key={s.name} className="fx-etapa [grid-area:1/1]">
                  <p className="flex items-baseline gap-3">
                    <span className="tabular text-sm font-semibold text-gold">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="font-display text-2xl text-cream sm:text-3xl">
                      {s.name}
                    </span>
                    <span className="text-[13px] uppercase tracking-[0.14em] text-cream/45">
                      {s.sub}
                    </span>
                  </p>
                  <p className="mt-3 max-w-[34rem] whitespace-pre-line text-[15px] leading-relaxed text-cream/70 sm:text-lg">
                    {s.text}
                  </p>
                </article>
              ))}
            </div>

            <ol className="roast-index mt-6 flex gap-2 lg:mt-10" aria-hidden="true">
              {steps.map((s) => (
                <li key={s.name} className="flex-1">
                  <span className="block h-0.5 rounded-full bg-cream/12" />
                  <span className="mt-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-cream/35">
                    {s.name}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

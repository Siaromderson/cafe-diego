"use client";

import type { ViewsChartMeta } from "@/lib/views-chart";
import { Icon } from "./icons";
import { labelVisibility, tipAlign } from "./SalesChart";

/** Fração da altura usada pelo pico (deixa respiro no topo). */
const HEADROOM = 0.9;

/**
 * Gráfico de linha de visitas ao site.
 * A linha/área é um SVG esticado (escala livre); pontos, eixos e balões são
 * HTML por cima — assim o texto fica legível em qualquer largura.
 * Segue o filtro de data do painel (hora para hoje/ontem, dia para os demais).
 */
export function ViewsChart({ meta }: { meta: ViewsChartMeta }) {
  const { points, total, granularity, subtitle } = meta;
  const n = points.length;
  const max = Math.max(1, ...points.map((d) => d.views));

  const coords = points.map((p, i) => ({
    ...p,
    x: n <= 1 ? 50 : (i / (n - 1)) * 100,
    y: 100 - (p.views / max) * HEADROOM * 100,
  }));

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`)
    .join(" ");
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} 100 L ${coords[0].x.toFixed(2)} 100 Z`
      : "";

  return (
    <div className="glass min-w-0 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/55">
            <Icon name="chart" className="h-4 w-4 text-gold" />
            Visitas ao site
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-cream">
            {total.toLocaleString("pt-BR")}
          </p>
        </div>
        <div className="text-right text-xs text-cream/50">
          <p>{subtitle}</p>
          <p className="mt-0.5">
            {granularity === "hour" ? "por hora" : "por dia"} · horário de
            Cuiabá
          </p>
        </div>
      </div>

      {/* Área do gráfico */}
      <div
        className="relative mt-6 h-44 ml-10 sm:h-48"
        role="img"
        aria-label={`Gráfico de visitas: ${total} no período`}
      >
        {/* grade */}
        {[1, 0.5, 0].map((t) => (
          <div
            key={t}
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-white/[0.07]"
            style={{ bottom: `${t * HEADROOM * 100}%` }}
          >
            <span className="absolute right-full top-0 mr-2 -translate-y-1/2 whitespace-nowrap text-[10px] tabular-nums text-cream/40">
              {Math.round(max * t).toLocaleString("pt-BR")}
            </span>
          </div>
        ))}

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="views-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {areaPath && <path d={areaPath} fill="url(#views-area)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="var(--gold)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {/* pontos + áreas de hover */}
        {coords.map((c, i) => (
          <div
            key={`${c.label}-${i}`}
            className="group absolute inset-y-0 -translate-x-1/2"
            style={{ left: `${c.x}%`, width: `${100 / Math.max(n, 1)}%` }}
          >
            {/* guia vertical */}
            <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-gold/25 opacity-0 transition-opacity group-hover:opacity-100" />
            <span
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform group-hover:scale-150 ${
                c.views > 0
                  ? "h-2 w-2 border border-espresso bg-gold"
                  : "h-1.5 w-1.5 bg-cream/20"
              }`}
              style={{ top: `${c.y}%` }}
            />
            <div
              className={`pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-white/10 bg-[rgba(18,11,7,0.92)] px-2.5 py-1.5 text-[11px] hidden shadow-xl group-hover:block ${tipAlign(i, n)}`}
              style={{ bottom: `calc(${100 - c.y}% + 10px)` }}
            >
              <p className="text-cream/55">{c.label}</p>
              <p className="font-semibold tabular-nums text-gold">
                {c.views.toLocaleString("pt-BR")} visita
                {c.views === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* eixo X */}
      <div className="relative mt-2 h-4 ml-10">
        {coords.map((c, i) => (
          <span
            key={`${c.label}-${i}`}
            className={`absolute top-0 whitespace-nowrap text-[10px] tabular-nums text-cream/45 ${
              i === 0
                ? ""
                : i === n - 1
                  ? "-translate-x-full"
                  : "-translate-x-1/2"
            } ${labelVisibility(i, n)}`}
            style={{ left: `${c.x}%` }}
          >
            {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}

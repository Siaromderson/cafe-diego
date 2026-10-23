"use client";

import { useState } from "react";

/**
 * Galeria da página do produto: foto principal com zoom ao passar o mouse
 * (lupa que segue o ponteiro) e miniaturas. Setas do teclado trocam a foto.
 */
export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const go = (dir: number) => setActive((i) => (i + dir + images.length) % images.length);

  return (
    <div className="flex min-w-0 flex-col-reverse gap-3 sm:flex-row">
      {images.length > 1 && (
        <div className="flex min-w-0 gap-2 overflow-x-auto pb-1 sm:max-h-[560px] sm:flex-col sm:overflow-y-auto sm:pb-0">
          {images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              aria-label={`Foto ${i + 1} de ${images.length}`}
              aria-current={i === active}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border transition sm:h-20 sm:w-20 ${
                i === active ? "border-gold" : "border-white/10 opacity-60 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <div
        className="glass frame relative min-w-0 flex-1 overflow-hidden rounded-[1.75rem] p-2.5"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
      >
        <div
          className="relative aspect-square cursor-zoom-in overflow-hidden rounded-[1.35rem] bg-black/30"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          onMouseLeave={() => setZoom(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={images[active]}
            src={images[active]}
            alt={alt}
            className="h-full w-full object-cover transition-transform duration-200 ease-out [animation:fade-in_0.35s_ease_both]"
            style={
              zoom
                ? { transform: "scale(1.9)", transformOrigin: `${zoom.x}% ${zoom.y}%` }
                : undefined
            }
          />
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Foto anterior"
                className="glass-soft absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-xl text-cream hover:text-gold"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Próxima foto"
                className="glass-soft absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-xl text-cream hover:text-gold"
              >
                ›
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

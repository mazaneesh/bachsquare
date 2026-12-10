import { useEffect, useRef } from "react";
import { hero } from "../content/site.ts";
import { heroFormats, heroSizes, heroSrcSet, heroPath } from "../lib/hero.ts";
import Button from "./Button.tsx";

const base = import.meta.env.BASE_URL;
const mime = { avif: "image/avif", webp: "image/webp", jpg: "image/jpeg" } as const;

function useAuroraControl(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) el.setAttribute("data-static", "");
    const io = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      if (entry.isIntersecting) el.removeAttribute("data-offscreen");
      else el.setAttribute("data-offscreen", "");
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  useAuroraControl(ref);
  const jpg = "jpg" as const;

  return (
    <section id="top" ref={ref} className="hero">
      <div className="aurora" aria-hidden="true">
        <div className="aurora-layer aurora-paper" />
        <div className="aurora-layer aurora-rose" />
        <div className="aurora-layer aurora-brass" />
        <div className="aurora-grain" />
      </div>
      <div className="page-container grid items-center gap-5 pb-12 pt-4 md:grid-cols-12 md:gap-12 md:pb-20 md:pt-12">
        <div className="mx-auto w-52 min-[400px]:w-60 md:col-span-5 md:w-full md:max-w-110">
          <picture>
            {heroFormats
              .filter((f) => f !== jpg)
              .map((f) => (
                <source key={f} type={mime[f]} srcSet={heroSrcSet(base, f)} sizes={heroSizes} />
              ))}
            <img
              className="hero-mark"
              src={`${base}${heroPath(720, jpg)}`}
              srcSet={heroSrcSet(base, jpg)}
              sizes={heroSizes}
              width={960}
              height={1200}
              alt={hero.markAlt}
              fetchPriority="high"
              decoding="async"
            />
          </picture>
        </div>
        <div className="md:col-span-7">
          <h1 className="rise text-display" style={{ "--i": 0 } as React.CSSProperties}>
            {hero.headline}
          </h1>
          <p className="rise mt-4 max-w-xl text-lead text-ink-soft md:mt-6" style={{ "--i": 1 } as React.CSSProperties}>
            {hero.subhead}
          </p>
          <div
            className="rise mt-6 flex flex-col gap-3 min-[480px]:flex-row md:mt-8"
            style={{ "--i": 2 } as React.CSSProperties}
          >
            <Button action={hero.primary} />
            <Button action={hero.secondary} variant="secondary" />
          </div>
          <p className="rise mt-4 text-small text-ink-soft" style={{ "--i": 3 } as React.CSSProperties}>
            {hero.note}
          </p>
        </div>
      </div>
    </section>
  );
}

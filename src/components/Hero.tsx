import { useEffect, useRef } from "react";
import { hero } from "../content/site.ts";
import { heroFormats, heroSizes, heroSrcSet, heroPath } from "../lib/hero.ts";
import Button from "./Button.tsx";

const base = import.meta.env.BASE_URL;
const mime = { avif: "image/avif", webp: "image/webp", jpg: "image/jpeg" } as const;

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

/**
 * Starts the strings background after load, when the browser is idle, so it never competes with
 * the portrait for the first paint. The engine is its own chunk.
 */
function useStrings(hostRef: React.RefObject<HTMLElement | null>, canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const w = window as IdleWindow;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!conn?.saveData;
    let cancelled = false;
    let stop: (() => void) | undefined;
    let idleId = 0;
    let timer = 0;

    const start = () => {
      void import("../lib/strings.ts").then((m) => {
        if (!cancelled) stop = m.startStrings(canvas, host, { still });
      });
    };
    const whenIdle = () => {
      if (w.requestIdleCallback) idleId = w.requestIdleCallback(start, { timeout: 2500 });
      else timer = window.setTimeout(start, 300);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", whenIdle);
      if (idleId) w.cancelIdleCallback?.(idleId);
      clearTimeout(timer);
      stop?.();
    };
  }, [hostRef, canvasRef]);
}

/** A pen loop around one word: slightly irregular, open-ended, overlapping where it started. */
function Ring() {
  return (
    <svg className="hook-ring" viewBox="0 0 220 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path
        pathLength={1}
        d="M184 22 C150 5 74 4 33 24 C6 38 3 78 39 98 C78 118 170 115 204 86 C224 66 214 31 170 17 C138 7 96 9 70 18"
      />
    </svg>
  );
}

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useStrings(ref, canvasRef);
  const jpg = "jpg" as const;

  const at = hero.headline.lastIndexOf(hero.circled);
  const before = at >= 0 ? hero.headline.slice(0, at) : hero.headline;
  const after = at >= 0 ? hero.headline.slice(at + hero.circled.length) : "";

  return (
    <section id="top" ref={ref} tabIndex={-1} className="hero">
      <canvas ref={canvasRef} className="strings" aria-hidden="true" />
      <div className="page-container hero-grid">
        <div className="hero-figure">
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
        <div className="hero-copy">
          {/* The ringed word is an inline-block, which splits the accessible name ("hear ."), so
              assistive tech gets the sentence as one string and the styled copy is hidden from it. */}
          <h1 className="hero-hook">
            <span className="sr-only">{hero.headline}</span>
            <span aria-hidden="true">
              {before}
              {at >= 0 && (
                <span className="hook-word">
                  {hero.circled}
                  <Ring />
                </span>
              )}
              {after}
              <sup className="hook-mark">{hero.footnoteMarker}</sup>
            </span>
          </h1>
          <p className="rise hero-subhead" style={{ "--i": 1 } as React.CSSProperties}>
            {hero.subhead}
          </p>
          <div className="rise hero-actions" style={{ "--i": 2 } as React.CSSProperties}>
            <Button action={hero.primary} />
            <Button action={hero.secondary} variant="secondary" />
          </div>
          <p className="rise hero-note text-small" style={{ "--i": 3 } as React.CSSProperties}>
            {hero.note}
          </p>
          <p className="rise hero-footnote text-small" style={{ "--i": 4 } as React.CSSProperties}>
            {hero.footnote}
          </p>
        </div>
      </div>
    </section>
  );
}

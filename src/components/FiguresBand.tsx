import { useEffect, useRef } from "react";
import { figures } from "../content/figures.ts";

/**
 * Four large figures under the hero. The final values are what React renders, so they are in the
 * page for screen readers, search and no-JS. On first view, a visual copy counts up to them. The
 * copy is aria-hidden and the count changes text inside a fixed line, so nothing else moves.
 * Skipped under reduced motion and when the band is already on screen at load.
 */
function useCountUp(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = [...root.querySelectorAll<HTMLElement>("[data-count]")];
    const r = root.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) return;
    const parse = (s: string) => {
      const m = /^(\D*)([\d,]+)(.*)$/.exec(s);
      return m ? { pre: m[1] ?? "", n: Number((m[2] ?? "0").replace(/,/g, "")), post: m[3] ?? "" } : null;
    };
    const items = els.map((el) => ({ el, final: el.textContent ?? "", p: parse(el.textContent ?? "") }));
    // Off screen now, so start the visual copy at zero. Nothing around it moves when the text changes.
    for (const it of items) if (it.p) it.el.textContent = `${it.p.pre}0${it.p.post}`;
    let frame = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / 1100);
          const e = 1 - Math.pow(1 - t, 3);
          for (const it of items) {
            if (!it.p) continue;
            it.el.textContent = t >= 1 ? it.final : `${it.p.pre}${Math.round(it.p.n * e).toLocaleString("en-US")}${it.p.post}`;
          }
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      // Start once the band's top passes three quarters of the way down the screen. A ratio
      // threshold could never fire on a screen shorter than the band, leaving the copy at zero.
      { rootMargin: "0px 0px -25% 0px" },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      for (const it of items) it.el.textContent = it.final;
    };
  }, [ref]);
}

export default function FiguresBand() {
  const ref = useRef<HTMLUListElement>(null);
  useCountUp(ref);
  return (
    <section aria-labelledby="figures-heading" className="figures-band">
      <div className="page-container">
        <h2 id="figures-heading" className="sr-only">
          {figures.heading}
        </h2>
        <ul ref={ref} role="list" className="figures">
          {figures.figures.map((f) => (
            <li key={f.label} className="figure reveal">
              <p className="figure-value tabular">
                <span className="sr-only">{f.value}</span>
                <span aria-hidden="true" data-count="">
                  {f.value}
                </span>
              </p>
              <p className="figure-label text-small">{f.label}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

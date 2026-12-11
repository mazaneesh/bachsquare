import { Fragment } from "react";
import { thesis } from "../content/thesis.ts";
import { pillarImages } from "../content/pillar-images.ts";
import { roman } from "../lib/roman.ts";
import { writingUi } from "../content/writing-ui.ts";
import TextCta from "./TextCta.tsx";

const base = import.meta.env.BASE_URL;

/* The long silence: the stretch after this year is drawn longer, dashed, with rests and its length. */
const SILENT_FROM = "1750";
const SILENT_WEIGHT = 2.6; // one ordinary step is 1
/* Where the timeline runs on the statement's scroll timeline, in percent of its contain range. */
const RANGE_START = 12;
const RANGE_END = 90;

/** A quarter rest, in the engraving style of the hero staves. */
function Rest() {
  return (
    <svg viewBox="0 0 10 22" className="tl-rest" aria-hidden="true" focusable="false">
      <path d="M2.6 0.4 L7.9 6.8 C6.1 8.6 5.6 10.7 7.9 13.6 L8.4 14.2 C6.4 13.4 4.2 13.6 4.6 16.2 C4.8 17.6 5.6 18.8 6.6 19.8 C3.3 18.4 1.3 15.6 3.2 13.6 C3.9 12.9 5.2 12.7 6.1 13 L1.6 7.6 C3.4 5.8 3.9 3.8 2.6 0.4 Z" />
    </svg>
  );
}

function Timeline() {
  const events = thesis.timeline;
  // Cumulative position of each event along the line, with the silent stretch weighted longer.
  const weights = events.map((e, i) => (i === events.length - 1 ? 0 : e.year === SILENT_FROM ? SILENT_WEIGHT : 1));
  const total = weights.reduce((a: number, b) => a + b, 0) || 1;
  let cum = 0;
  const marks = weights.map((w) => {
    const at = RANGE_START + (cum / total) * (RANGE_END - RANGE_START);
    cum += w;
    return { at, to: RANGE_START + (cum / total) * (RANGE_END - RANGE_START) };
  });
  const silentIndex = events.findIndex((e) => e.year === SILENT_FROM);
  const next = events[silentIndex + 1];
  const gapYears = silentIndex >= 0 && next ? Number(next.year) - Number(SILENT_FROM) : 0;

  return (
    <div className="tl-col">
      <div className="tl-sticky">
        <h3 className="tl-heading">{thesis.timelineHeading}</h3>
        <ol className="tl" role="list">
          {events.map((e, i) => {
            const m = marks[i] ?? { at: 0, to: 0 };
            const silent = i === silentIndex && gapYears > 0;
            const revival = i === silentIndex + 1 && silentIndex >= 0;
            return (
              <li
                key={e.year}
                className={`tl-item${silent ? " tl-silent" : ""}${revival ? " tl-revival" : ""}${i === events.length - 1 ? " tl-last" : ""}`}
                style={{ "--at": m.at, "--to": m.to } as React.CSSProperties}
              >
                <span className="tl-dot" aria-hidden="true" />
                {i < events.length - 1 && (
                  <span className="tl-seg" aria-hidden="true">
                    <span className="tl-seg-lit" />
                  </span>
                )}
                <span className="tl-year tabular">{e.year}</span>
                <span className="tl-text">
                  <span className="tl-event">{e.event}</span>
                  <span className="tl-stage">{e.stage}</span>
                </span>
                {silent && (
                  <span className="tl-gap" aria-hidden="true">
                    <span className="tl-gap-years tabular">{gapYears} years</span>
                    <span className="tl-rests">
                      <Rest />
                      <Rest />
                      <Rest />
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/* Rendered image width, mirrored from .pillar-card in site.css: the text and image columns are
   7 to 5 from 768px, the card has 40px padding to 1023px and 48px from 1024px. Below 768px the image
   runs the full card width. */
const pillarSizes =
  "(min-width: 1200px) 400px, (min-width: 1024px) calc(41.67vw - 100px), (min-width: 768px) calc(37.5vw - 75px), (min-width: 400px) 90vw, calc(100vw - 40px)";

function PillarFigure({ k }: { k: keyof typeof pillarImages }) {
  const img = pillarImages[k];
  if (!img) return null;
  const set = (ext: string) => img.widths.map((w) => `${base}pillars/${k}-${w}.${ext} ${w}w`).join(", ");
  const fallback = img.widths[0] ?? 640;
  return (
    <figure className="pillar-figure">
      <picture>
        <source type="image/avif" srcSet={set("avif")} sizes={pillarSizes} />
        <source type="image/webp" srcSet={set("webp")} sizes={pillarSizes} />
        <img
          src={`${base}pillars/${k}-${fallback}.jpg`}
          srcSet={set("jpg")}
          sizes={pillarSizes}
          width={img.width}
          height={img.height}
          alt={img.alt}
          loading="lazy"
          decoding="async"
          className="pillar-img"
        />
      </picture>
      <figcaption className="pillar-credit">{img.credit}</figcaption>
    </figure>
  );
}

/**
 * The one dark act. The statement sits in a sticky stage inside a tall track, and each word
 * brightens as the track scrolls (CSS scroll timeline, no listeners). Beside it on wide screens, and
 * after it on narrow ones, the timeline draws itself down to the revival. Then four sticky pillar
 * cards stack over each other. Without scroll timelines, or under reduced motion, all of it is
 * plain, fully drawn flow.
 */
export default function Thesis() {
  const words = thesis.statement.split(" ");
  const n = thesis.pillars.length;
  return (
    <section id="thesis" aria-labelledby="thesis-heading" tabIndex={-1} className="thesis">
      <div className="thesis-act">
        <div className="page-container thesis-grid">
          <div className="thesis-track">
            <div className="thesis-stage">
              <h2 id="thesis-heading" className="thesis-eyebrow">
                {thesis.eyebrow}
              </h2>
              {/* One string for screen readers. The per-word spans are visual only, so VoiceOver does
                  not step through the statement word by word. */}
              <p className="thesis-statement" style={{ "--words": words.length } as React.CSSProperties}>
                <span className="sr-only">{thesis.statement}</span>
                <span aria-hidden="true">
                  {words.map((word, i) => (
                    <Fragment key={i}>
                      <span className="word" style={{ "--w": i } as React.CSSProperties}>
                        {word}
                      </span>{" "}
                    </Fragment>
                  ))}
                </span>
              </p>
            </div>
          </div>
          <Timeline />
        </div>
        <div className="page-container thesis-more">
          <TextCta action={writingUi.thesisMore} className="text-cta-dark" />
        </div>
      </div>

      <div className="page-container pillars-wrap">
        <p className="reveal pillars-intro">{thesis.pillarsIntro}</p>
        <ol role="list" className="pillars" style={{ "--n": n } as React.CSSProperties}>
          {thesis.pillars.map((p, i) => (
            <li key={p.title} className="pillar" style={{ "--i": i } as React.CSSProperties}>
              <article className="surface-card pillar-card" aria-labelledby={`pillar-${i}`}>
                <PillarFigure k={p.key} />
                <div className="pillar-text">
                  <span className="pillar-numeral" aria-hidden="true">
                    {roman(i + 1)}
                  </span>
                  <p className="-mb-2 text-small text-ink-soft">{p.eyebrow}</p>
                  <h3 id={`pillar-${i}`} className="pillar-title">
                    {p.title}
                  </h3>
                  <p className="pillar-body">{p.body}</p>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

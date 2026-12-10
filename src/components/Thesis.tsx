import { Fragment } from "react";
import { thesis } from "../content/thesis.ts";
import { roman } from "../lib/roman.ts";

/**
 * The one dark act. The statement sits in a sticky stage inside a tall track, and each word
 * brightens as the track scrolls (CSS scroll timeline, no listeners). Then four sticky pillar cards
 * stack over each other. Without scroll timelines, or under reduced motion, both are plain flow.
 */
export default function Thesis() {
  const words = thesis.statement.split(" ");
  const n = thesis.pillars.length;
  return (
    <section id="thesis" aria-labelledby="thesis-heading" tabIndex={-1} className="thesis">
      <div className="thesis-act">
        <div className="thesis-track">
          <div className="thesis-stage page-container">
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
      </div>

      <div className="page-container pillars-wrap">
        <p className="reveal pillars-intro">{thesis.pillarsIntro}</p>
        <ol role="list" className="pillars" style={{ "--n": n } as React.CSSProperties}>
          {thesis.pillars.map((p, i) => (
            <li key={p.title} className="pillar" style={{ "--i": i } as React.CSSProperties}>
              <article className="surface-card pillar-card" data-glow="" aria-labelledby={`pillar-${i}`}>
                <span className="pillar-numeral" aria-hidden="true">
                  {roman(i + 1)}
                </span>
                <div className="pillar-text">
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

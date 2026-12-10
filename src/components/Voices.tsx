import { quotes } from "../content/quotes.ts";
import { voices } from "../content/voices.ts";

/** Curly quotes for the inner quotations, which the sources give with straight marks. */
const curly = (s: string) => s.replace(/'([^']+)'/g, "\u2018$1\u2019");

export default function Voices() {
  return (
    <section id="voices" aria-labelledby="voices-heading" tabIndex={-1} className="section">
      <div className="page-container">
        <h2 id="voices-heading" className="reveal text-section">
          {voices.heading}
        </h2>
        <ul role="list" className="voices" style={{ "--count": quotes.length } as React.CSSProperties}>
          {quotes.map((q) => (
            <li key={q.author + q.source} className="reveal">
              <figure className="surface-card voice" data-glow="">
                <span className="voice-mark" aria-hidden="true">
                  “
                </span>
                <blockquote className="voice-text">
                  <p>{curly(q.text)}</p>
                </blockquote>
                <figcaption className="voice-by">
                  <span className="voice-author">{q.author}</span>
                  <span className="voice-source text-small">{q.source}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

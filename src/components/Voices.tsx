import { quotes } from "../content/quotes.ts";
import { voices } from "../content/voices.ts";

/** Curly quotes for the inner quotations, which the sources give with straight marks. */
const curly = (s: string) => s.replace(/'([^']+)'/g, "‘$1’");

/**
 * Each remark as a set quotation: curly double marks around the text, the opening mark hung in the
 * margin so the words keep the left edge, and the speaker under it after a dash.
 */
export default function Voices() {
  return (
    <section id="voices" aria-labelledby="voices-heading" tabIndex={-1} className="section">
      <div className="page-container">
        <h2 id="voices-heading" className="reveal text-section">
          {voices.heading}
        </h2>
        <ul role="list" className="voices" style={{ "--count": quotes.length } as React.CSSProperties}>
          {quotes.map((q) => (
            <li key={q.author + q.text.slice(0, 24)} className="reveal">
              <figure className="surface-card voice">
                <blockquote className="voice-text">
                  <p>
                    <span className="quote-open">{"“"}</span>
                    {curly(q.text)}
                    {"”"}
                  </p>
                </blockquote>
                <figcaption className="voice-by">
                  <span className="quote-attribution"><span className="quote-dash" aria-hidden="true">—</span><span>{q.author}</span></span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

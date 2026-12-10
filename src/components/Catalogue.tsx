import { NavLink } from "react-router";
import { catalogue } from "../content/catalogue.ts";

/**
 * Prior work, set as a list of very large titles. On devices that hover, each line shows its note
 * on hover or keyboard focus, and the other lines step back. On touch the notes are always shown.
 * The note is in the DOM either way, and its space is always reserved, so nothing shifts.
 */
export default function Catalogue() {
  return (
    <section id="catalogue" aria-labelledby="catalogue-heading" tabIndex={-1} className="section">
      <div className="page-container">
        <h2 id="catalogue-heading" className="reveal text-section">
          {catalogue.heading}
        </h2>
        <p className="reveal mt-6 max-w-[40ch] text-lead text-ink-soft">{catalogue.intro}</p>
        <ol role="list" className="works">
          {catalogue.works.map((w) => (
            <li key={w.title} className="work reveal" tabIndex={0}>
              <span className="work-title">{w.title}</span>
              <span className="work-meta tabular">
                <span>{w.bwv}</span>
                <span>{w.year}</span>
              </span>
              <span className="work-note">{w.note}</span>
            </li>
          ))}
        </ol>
        <p className="reveal mt-10 md:mt-12">
          <NavLink to={catalogue.more.to} className="text-cta">
            {catalogue.more.label}
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="text-cta-arrow">
              <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </NavLink>
        </p>
      </div>
    </section>
  );
}

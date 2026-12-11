import { figures } from "../content/figures.ts";

export default function FiguresBand() {
  return (
    <section aria-labelledby="figures-heading" className="figures-band">
      <div className="page-container">
        <h2 id="figures-heading" className="sr-only">
          {figures.heading}
        </h2>
        <ul role="list" className="figures">
          {figures.figures.map((f) => (
            <li key={f.label} className="figure reveal">
              <p className="figure-value tabular">{f.value}</p>
              <p className="figure-label text-small">{f.label}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

import { about } from "../content/site.ts";

export default function About() {
  return (
    <section id="name" aria-labelledby="name-heading" tabIndex={-1} className="section">
      <div className="page-container text-center">
        <h2 id="name-heading" className="reveal text-section">
          {about.heading}
        </h2>
        <p className="reveal mx-auto mt-6 max-w-[34ch] text-lead text-ink-soft">{about.body}</p>
      </div>
    </section>
  );
}

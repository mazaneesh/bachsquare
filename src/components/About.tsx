import { about } from "../content/site.ts";

export default function About() {
  return (
    <section id="name" aria-labelledby="name-heading" tabIndex={-1} className="section">
      <div className="page-container text-center">
        <h2 id="name-heading" className="text-h2">
          {about.heading}
        </h2>
        <p className="mx-auto mt-6">{about.body}</p>
      </div>
    </section>
  );
}

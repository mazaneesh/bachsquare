import { thesis } from "../content/thesis.ts";

export default function Thesis() {
  const [first, ...rest] = thesis.pillars;
  return (
    <section id="thesis" aria-labelledby="thesis-heading" tabIndex={-1} className="section">
      <div className="page-container">
        <h2 id="thesis-heading" className="text-h2">
          {thesis.heading}
        </h2>
        <div className="mt-12 grid gap-x-16 gap-y-12 md:mt-16 md:grid-cols-2 md:gap-y-16">
          {first && (
            <article>
              <h3 className="text-h3-lead">{first.title}</h3>
              <p className="mt-3">{first.body}</p>
            </article>
          )}
          {rest.map((p) => (
            <article key={p.title}>
              <h3 className="text-h3">{p.title}</h3>
              <p className="mt-3">{p.body}</p>
            </article>
          ))}
        </div>
        <hr className="my-12 border-0 border-t border-rule md:my-16" />
        <article>
          <h3 className="text-h3">{thesis.coda.title}</h3>
          <p className="mt-3">{thesis.coda.body}</p>
        </article>
      </div>
    </section>
  );
}

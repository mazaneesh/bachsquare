import { processContent } from "../content/process.ts";

export default function Process() {
  return (
    <section id="process" aria-labelledby="process-heading" tabIndex={-1} className="section">
      <div className="page-container">
        <h2 id="process-heading" className="text-h2">
          {processContent.heading}
        </h2>
        <ol role="list" className="mt-12 grid gap-8 md:mt-16 md:grid-cols-2 lg:grid-cols-4">
          {processContent.steps.map((step, i) => (
            <li key={step.title} className="border-t border-rule pt-6">
              <span aria-hidden="true" className="tabular block font-display text-h2 text-ink-soft">
                {i + 1}
              </span>
              <h3 className="mt-3 text-h3">{step.title}</h3>
              <p className="mt-2 text-ink-soft">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

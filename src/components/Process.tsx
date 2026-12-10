import { processContent } from "../content/process.ts";

export default function Process() {
  return (
    <section id="process" aria-labelledby="process-heading" tabIndex={-1} className="section">
      <div className="page-container">
        <h2 id="process-heading" className="reveal text-section">
          {processContent.heading}
        </h2>
        <ol role="list" className="mt-10 grid gap-5 md:mt-16 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {processContent.steps.map((step, i) => (
            <li key={step.title} className="reveal surface-card step-card" data-glow="">
              <span aria-hidden="true" className="step-number tabular">
                {i + 1}
              </span>
              <h3 className="mt-10 text-h3">{step.title}</h3>
              <p className="mt-2 text-ink-soft">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

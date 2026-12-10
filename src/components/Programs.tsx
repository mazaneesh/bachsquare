import { programs } from "../content/programs.ts";
import type { Program } from "../content/types";
import Button from "./Button.tsx";

function Card({ program, primary }: { program: Program; primary: boolean }) {
  const headingId = `program-${program.id}`;
  return (
    <article
      aria-labelledby={headingId}
      className="flex flex-col rounded-card border border-rule bg-paper-deep p-6 md:p-8"
    >
      <p aria-hidden="true" className="font-display text-greek text-ink">
        {program.greek}
      </p>
      <h3 id={headingId} className="mt-4 text-h3">
        {program.name}
      </h3>
      <p className="mt-3">{program.body}</p>

      <table className="benefits mt-8 hidden md:table">
        <caption className="sr-only">{program.name}</caption>
        <thead>
          <tr>
            <th scope="col">{program.benefitsHeading.benefit}</th>
            <th scope="col">{program.benefitsHeading.terms}</th>
          </tr>
        </thead>
        <tbody>
          {program.benefits.map((row) => (
            <tr key={row.benefit}>
              <th scope="row">{row.benefit}</th>
              <td>{row.terms}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="benefit-list mt-8 md:hidden">
        {program.benefits.map((row) => (
          <div key={row.benefit}>
            <dt>{row.benefit}</dt>
            <dd className="text-ink-soft">{row.terms}</dd>
          </div>
        ))}
      </dl>
      {program.finePrint && <p className="mt-4 text-small text-ink-soft">{program.finePrint}</p>}

      <div className="mt-auto pt-8">
        <p className="border-t border-rule pt-6 text-ui">
          <span className="block text-small text-ink-soft">{program.eligibilityLabel}</span>
          {program.eligibility}
        </p>
        <Button
          action={program.cta}
          variant={primary ? "primary" : "secondary"}
          className="mt-6 w-full md:w-auto"
        />
      </div>
    </article>
  );
}

export default function Programs() {
  return (
    <section id="programs" aria-labelledby="programs-heading" className="section">
      <div className="page-container">
        <h2 id="programs-heading" className="text-h2">
          {programs.heading}
        </h2>
        <div className="mt-12 grid gap-6 md:mt-16 lg:grid-cols-2 lg:gap-8">
          {programs.programs.map((p, i) => (
            <Card key={p.id} program={p} primary={i === 0} />
          ))}
        </div>
      </div>
    </section>
  );
}

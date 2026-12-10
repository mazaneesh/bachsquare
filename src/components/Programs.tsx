import { programs } from "../content/programs.ts";
import type { Program } from "../content/types";
import Button from "./Button.tsx";
import Figures from "./Figures.tsx";

function Card({ program, primary }: { program: Program; primary: boolean }) {
  const headingId = `program-${program.id}`;
  return (
    <article
      aria-labelledby={headingId}
      className="grid grid-cols-1 content-start rounded-card border border-rule bg-paper-deep p-6 md:p-8 lg:row-span-7 lg:grid-rows-subgrid"
    >
      <p aria-hidden="true" className="font-display text-greek text-ink">
        {program.greek}
      </p>
      <h3 id={headingId} className="mt-4 text-h3">
        {program.name}
      </h3>
      <p className="mt-3">{program.body}</p>

      <div className="mt-8">
        <table className="benefits hidden md:table">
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
                <td>
                  <Figures text={row.terms} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="benefit-list md:hidden">
          {program.benefits.map((row) => (
            <div key={row.benefit}>
              <dt>{row.benefit}</dt>
              <dd className="text-ink-soft">
                <Figures text={row.terms} />
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div>{program.finePrint && <p className="mt-4 text-small text-ink-soft">{program.finePrint}</p>}</div>

      <div className="mt-8 border-t border-rule pt-6">
        <p>
          <span className="block text-small text-ink-soft">{program.eligibilityLabel}</span>
          {program.eligibility}
        </p>
      </div>

      <div className="pt-6">
        <Button action={program.cta} variant={primary ? "primary" : "secondary"} className="w-full md:w-auto" />
      </div>
    </article>
  );
}

export default function Programs() {
  return (
    <section id="programs" aria-labelledby="programs-heading" tabIndex={-1} className="section">
      <div className="page-container">
        <h2 id="programs-heading" className="text-h2">
          {programs.heading}
        </h2>
        <div className="mt-12 grid gap-6 md:mt-16 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-0">
          {programs.programs.map((p, i) => (
            <Card key={p.id} program={p} primary={i === 0} />
          ))}
        </div>
      </div>
    </section>
  );
}

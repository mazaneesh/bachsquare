import { portfolio } from "../content/portfolio.ts";
import Button from "../components/Button.tsx";

export default function Portfolio() {
  return (
    <section
      aria-labelledby="portfolio-heading"
      className="flex flex-1 items-center py-16 md:py-24"
      style={{ minHeight: "calc(100dvh - var(--nav-height))" }}
    >
      <div className="page-container text-center">
        <h1 id="portfolio-heading" className="text-display">
          {portfolio.heading}
        </h1>
        <p className="mx-auto mt-6 text-lead text-ink-soft">{portfolio.body}</p>
        <Button action={portfolio.cta} className="mt-8" />
      </div>
    </section>
  );
}

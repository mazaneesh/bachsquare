import { questions } from "../content/questions.ts";
import Figures from "./Figures.tsx";

/** Native details and summary, so the keyboard, screen readers and find-in-page all work as built. */
export default function Questions() {
  return (
    <section id="questions" aria-labelledby="questions-heading" tabIndex={-1} className="section">
      <div className="page-container questions-grid">
        <div className="questions-head">
          <h2 id="questions-heading" className="reveal text-section">
            {questions.heading}
          </h2>
          <p className="reveal mt-6 max-w-[28ch] text-lead text-ink-soft">{questions.intro}</p>
        </div>
        <div className="faq reveal">
          {questions.items.map((q) => (
            <details key={q.question} className="faq-item">
              <summary className="faq-q">
                <span>{q.question}</span>
                <span className="faq-icon" aria-hidden="true" />
              </summary>
              <div className="faq-a">
                <p>
                  <Figures text={q.answer} />
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

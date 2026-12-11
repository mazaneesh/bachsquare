import { summaries, writingIndex } from "virtual:writing-summaries";
import { writingUi } from "../content/writing-ui.ts";
import PostGrid from "./writing/PostGrid.tsx";
import TextCta from "./TextCta.tsx";

/** The essay and the two latest notes, from the summaries only, so no post body is in the home bundle. */
export default function WritingTeaser() {
  const essay = summaries.find((p) => p.kind === "essay");
  const notes = summaries
    .filter((p) => p.kind === "note")
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, essay ? 2 : 3);
  const shown = essay ? [essay, ...notes] : notes;
  if (shown.length === 0) return null;
  return (
    <section id="writing" aria-labelledby="writing-heading" tabIndex={-1} className="section">
      <div className="page-container">
        <div className="writing-teaser-head">
          <h2 id="writing-heading" className="reveal text-section">
            {writingIndex.heading}
          </h2>
          <p className="reveal writing-teaser-intro">{writingIndex.intro}</p>
        </div>
        <PostGrid posts={shown} />
        <p className="reveal mt-10 md:mt-12">
          <TextCta action={writingUi.all} />
        </p>
      </div>
    </section>
  );
}

import { summaries, writingIndex } from "virtual:writing-summaries";
import { writingUi } from "../content/writing-ui.ts";
import { cardSizes, featureSizes, pageTitle } from "../lib/writing.ts";
import { useDocumentMeta } from "../lib/useDocumentMeta.ts";
import PostCard from "../components/writing/PostCard.tsx";

export default function WritingIndex() {
  useDocumentMeta(pageTitle(writingIndex.heading), writingIndex.intro);
  const essay = summaries.find((p) => p.kind === "essay");
  const notes = summaries.filter((p) => p.kind === "note").sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="writing-page">
      <header className="page-container writing-head">
        <h1 className="writing-title">{writingIndex.heading}</h1>
        <p className="writing-intro">{writingIndex.intro}</p>
      </header>

      {essay && (
        <div className="page-container">
          <PostCard
            post={essay}
            heading="h2"
            className="post-card-feature"
            image={{ ratio: "3x2", sizes: featureSizes, priority: true }}
          />
        </div>
      )}

      {notes.length > 0 && (
        <section aria-labelledby="notes-heading" className="page-container writing-notes">
          <h2 id="notes-heading" className="writing-subhead">
            {writingUi.notesHeading}
          </h2>
          <ul role="list" className="post-grid-2">
            {notes.map((post) => (
              <li key={post.slug} className="reveal">
                <PostCard post={post} image={{ ratio: "3x2", sizes: cardSizes }} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

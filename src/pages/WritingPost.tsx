import { useParams } from "react-router";
import { art } from "../content/art.ts";
import { posts, writingIndex, type Block, type Post } from "../content/writing.ts";
import { writingUi } from "../content/writing-ui.ts";
import { coverSizes, figureSizes, pageTitle } from "../lib/writing.ts";
import { useDocumentMeta } from "../lib/useDocumentMeta.ts";
import ArtImage from "../components/writing/ArtImage.tsx";
import Byline from "../components/writing/Byline.tsx";
import PostGrid from "../components/writing/PostGrid.tsx";
import TextCta from "../components/TextCta.tsx";

/** Quote blocks carry no outer quotation marks in the content, so they are added here. */
const quoted = (s: string) => `“${s}”`;

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "p":
      return <p>{block.text}</p>;
    case "h2":
      return <h2>{block.text}</h2>;
    case "pullquote":
      // The pull quote repeats a sentence from the text, so assistive tech skips it.
      return (
        <aside className="pullquote" aria-hidden="true">
          <p>{block.text}</p>
        </aside>
      );
    case "quote":
      return (
        <figure className="blockquote">
          <blockquote>
            <p>{quoted(block.text)}</p>
          </blockquote>
          <figcaption>{block.cite}</figcaption>
        </figure>
      );
    case "figure":
      return (
        <figure className="post-figure">
          <ArtImage
            k={block.art}
            ratio="4x5"
            at={{ media: "(min-width: 768px)", ratio: "3x2" }}
            sizes={figureSizes}
            alt={art[block.art].alt}
          />
          <figcaption>
            <span className="post-figure-caption">{block.caption}</span>
            <span className="post-figure-credit">{art[block.art].source}</span>
          </figcaption>
        </figure>
      );
  }
}

/** The essay first, then the newest notes, leaving out the post being read. */
function more(current: Post) {
  const others = posts.filter((p) => p.slug !== current.slug);
  const essay = others.filter((p) => p.kind === "essay");
  const notes = others.filter((p) => p.kind === "note").sort((a, b) => b.date.localeCompare(a.date));
  return [...essay, ...notes].slice(0, 3).map(({ body: _body, ...summary }) => summary);
}

function NotFound() {
  return (
    <div className="writing-page">
      <section aria-labelledby="missing-heading" className="page-container writing-head writing-missing">
        <h1 id="missing-heading" className="writing-title writing-title-small">
          {writingUi.notFound.heading}
        </h1>
        <p className="writing-intro">{writingUi.notFound.body}</p>
        <p className="mt-8">
          <TextCta action={writingUi.all} />
        </p>
      </section>
    </div>
  );
}

export default function WritingPost() {
  const { slug } = useParams();
  const post = posts.find((p) => p.slug === slug);
  useDocumentMeta(
    pageTitle(post ? post.title : writingUi.notFound.heading),
    post ? post.dek : writingIndex.intro,
  );
  if (!post) return <NotFound />;
  const cover = art[post.cover];

  return (
    <div className="writing-page">
      <article className="post" aria-labelledby="post-title">
        <div className="reading-progress" aria-hidden="true" />
        <header className="page-container post-head">
          <div className="post-head-text">
            <p className="post-kind text-small">{writingUi.kinds[post.kind]}</p>
            <h1 id="post-title" className="post-title">
              {post.title}
            </h1>
            <p className="post-dek">{post.dek}</p>
            <Byline authors={post.authors} date={post.date} minutes={post.readingMinutes} size="post" eager />
          </div>
          <figure className="post-cover">
            <ArtImage k={post.cover} ratio="3x2" sizes={coverSizes} alt={cover.alt} priority />
            <figcaption className="post-figure-credit">{cover.credit}</figcaption>
          </figure>
        </header>

        <div className="page-container">
          <div className="prose">
            {post.body.map((block, i) => (
              <BlockView key={i} block={block} />
            ))}
          </div>
        </div>
      </article>

      <section aria-labelledby="more-heading" className="page-container post-more">
        <h2 id="more-heading" className="writing-subhead">
          {writingUi.moreHeading}
        </h2>
        <PostGrid posts={more(post)} />
        <p className="mt-10 md:mt-12">
          <TextCta action={writingUi.all} />
        </p>
      </section>
    </div>
  );
}

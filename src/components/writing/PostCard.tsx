import { NavLink } from "react-router";
import { writingUi } from "../../content/writing-ui.ts";
import { postPath, type PostSummary, type Ratio } from "../../lib/writing.ts";
import ArtImage from "./ArtImage.tsx";
import Byline from "./Byline.tsx";

type Props = {
  post: PostSummary;
  heading?: "h2" | "h3";
  image: { ratio: Ratio; sizes: string; at?: { media: string; ratio: Ratio }; priority?: boolean };
  className?: string;
};

/**
 * A post as a card: ink plate cover, kind, title, dek and byline. The title is the one focusable
 * element, and its hit area is stretched over the whole card, so the card opens the post and a
 * screen reader hears the title once.
 */
export default function PostCard({ post, heading: Heading = "h3", image, className = "" }: Props) {
  const id = `card-${post.slug}`;
  return (
    <article className={`surface-card post-card ${className}`} data-glow="" aria-labelledby={id}>
      <div className="post-card-cover">
        <ArtImage k={post.cover} {...image} />
      </div>
      <div className="post-card-body">
        <p className="post-kind text-small">{writingUi.kinds[post.kind]}</p>
        <Heading id={id} className="post-card-title">
          <NavLink to={postPath(post.slug)} className="post-card-target">
            {post.title}
          </NavLink>
        </Heading>
        <p className="post-card-dek">{post.dek}</p>
        <div className="post-card-by">
          <Byline authors={post.authors} date={post.date} minutes={post.readingMinutes} />
        </div>
      </div>
    </article>
  );
}

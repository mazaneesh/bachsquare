import { teaserSizes, type PostSummary } from "../../lib/writing.ts";
import PostCard from "./PostCard.tsx";

/**
 * Three cards: one column on phones, the first card across two columns from 768px, and three equal
 * columns from 1024px, where the covers turn to the 4x5 crop.
 */
export default function PostGrid({ posts }: { posts: PostSummary[] }) {
  return (
    <ul role="list" className="post-grid-3">
      {posts.map((post, i) => (
        <li key={post.slug} className="reveal">
          <PostCard
            post={post}
            image={{
              ratio: "3x2",
              at: { media: "(min-width: 1024px)", ratio: "4x5" },
              sizes: i === 0 ? teaserSizes.lead : teaserSizes.rest,
            }}
          />
        </li>
      ))}
    </ul>
  );
}

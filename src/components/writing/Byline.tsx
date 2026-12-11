import avatars from "../../content/team-avatars.json";
import { team } from "../../content/team.ts";
import { authorNames, formatDate, readingTime } from "../../lib/writing.ts";

const base = import.meta.env.BASE_URL;

type Avatar = { srcset: { webp: string; jpg: string }; src: string };
const avatarMap = avatars as unknown as Record<string, Avatar | undefined>;
const prefix = (srcset: string) =>
  srcset
    .split(",")
    .map((s) => `${base}${s.trim()}`)
    .join(", ");

type Props = {
  authors: readonly string[];
  date: string;
  minutes: number;
  size?: "card" | "post";
  /** Above the fold on a post, so the portraits load with the page. */
  eager?: boolean;
};

/** Partner portraits as small round crops (scripts/prepare-avatars.mjs), then the names, the date and the reading time. */
export default function Byline({ authors, date, minutes, size = "card", eager = false }: Props) {
  const px = size === "post" ? 44 : 32;
  const faces = authors
    .map((name) => team.members.find((m) => m.name === name)?.slug)
    .map((slug) => (slug ? avatarMap[slug] : undefined))
    .filter((p): p is Avatar => !!p);
  return (
    <div className={`byline byline-${size}`}>
      {faces.length > 0 && (
        <span className="byline-faces" aria-hidden="true">
          {faces.map((p) => (
            <picture key={p.src}>
              <source type="image/webp" srcSet={prefix(p.srcset.webp)} sizes={`${px}px`} />
              <img
                src={`${base}${p.src}`}
                srcSet={prefix(p.srcset.jpg)}
                sizes={`${px}px`}
                width={px}
                height={px}
                alt=""
                loading={eager ? "eager" : "lazy"}
                decoding="async"
                className="byline-face"
              />
            </picture>
          ))}
        </span>
      )}
      <span className="byline-text">
        <span className="byline-names">{authorNames(authors)}</span>
        <span className="byline-meta tabular">
          <span className="inline-block">
            <time dateTime={date}>{formatDate(date)}</time>,
          </span>{" "}
          <span className="inline-block">{readingTime(minutes)}</span>
        </span>
      </span>
    </div>
  );
}

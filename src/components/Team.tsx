import { team } from "../content/team.ts";
import photos from "../content/team-photos.json";

const base = import.meta.env.BASE_URL;

type Photo = {
  srcset: { webp: string; jpg: string };
  src: string;
  width: number;
  height: number;
};
const photoMap = photos as unknown as Record<string, Photo | undefined>;

const prefix = (srcset: string) =>
  srcset
    .split(",")
    .map((s) => `${base}${s.trim()}`)
    .join(", ");

const portraitAlt = (name: string) => team.portraitAlt.replace("{name}", name);

const titleCase = (slug: string) =>
  slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

function Silhouette() {
  return (
    <svg
      viewBox="0 0 120 160"
      aria-hidden="true"
      className="h-full w-full text-ink-soft"
      fill="currentColor"
    >
      <circle cx="60" cy="68" r="17" opacity="0.3" />
      <path d="M26 160c0-24 14-40 34-40s34 16 34 40z" opacity="0.3" />
    </svg>
  );
}

/* Rendered card width, mirrored from the grid below: the page container minus its gutters
   (clamp(20px, 5vw, 48px) each side, max 1200px), split in two columns with a 24px gap from 768px. */
const portraitSizes =
  "(min-width: 1200px) 540px, (min-width: 960px) calc(50vw - 60px), (min-width: 768px) calc(45vw - 12px), (min-width: 400px) 90vw, calc(100vw - 40px)";
const groupSizes = "(min-width: 1200px) 1104px, (min-width: 960px) calc(100vw - 96px), (min-width: 400px) 90vw, calc(100vw - 40px)";

function Portrait({ slug, name }: { slug: string; name: string }) {
  const photo = photoMap[slug];
  return (
    <div className="portrait aspect-[4/5] w-full overflow-hidden bg-paper-deep">
      {photo ? (
        <picture>
          <source
            type="image/webp"
            srcSet={prefix(photo.srcset.webp)}
            sizes={portraitSizes}
          />
          <img
            src={`${base}${photo.src}`}
            srcSet={prefix(photo.srcset.jpg)}
            sizes={portraitSizes}
            width={photo.width}
            height={photo.height}
            alt={portraitAlt(name)}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top"
          />
        </picture>
      ) : (
        <Silhouette />
      )}
    </div>
  );
}

function LinkedInIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="h-5 w-5"
      fill="currentColor"
    >
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11.5H3V9.75Zm6.5 0h3.83v1.57h.05c.53-1 1.84-2.07 3.78-2.07 4.04 0 4.79 2.66 4.79 6.12v5.88h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75v5.29h-4V9.75Z" />
    </svg>
  );
}

type CardMember = {
  slug: string;
  name: string;
  role: string;
  bachTitle: string;
  bio?: string;
  funFact?: string;
  profileUrl?: string;
  profileLabel?: string;
};

function Card({ m }: { m: CardMember }) {
  const headingId = `team-${m.slug}`;
  return (
    <article
      aria-labelledby={headingId}
      data-glow=""
      className="reveal surface-card flex flex-col overflow-hidden"
    >
      <Portrait slug={m.slug} name={m.name} />
      <div className="flex flex-1 flex-col p-6 md:p-8">
        <h3 id={headingId} className="font-display text-h3">
          {m.name}
        </h3>
        <p className="mt-1">{m.role}</p>
        <p className="font-display italic text-ink-soft">{m.bachTitle}</p>
        {m.bio && <p className="mt-5">{m.bio}</p>}
        {m.funFact && (
          <p className="mt-4">
            <span className="block text-small text-ink-soft">
              {team.funFactLabel}
            </span>
            {m.funFact}
          </p>
        )}
        {m.profileUrl && (
          <div className="mt-auto pt-6">
            <a
              href={m.profileUrl}
              aria-label={`${m.name} on LinkedIn`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-soft ring-1 ring-rule transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <LinkedInIcon />
            </a>
          </div>
        )}
      </div>
    </article>
  );
}

export default function Team() {
  const group = photoMap["group"];
  const known = new Set([...team.members.map((m) => m.slug), "group"]);
  const extras: CardMember[] = Object.keys(photoMap)
    .filter((s) => !known.has(s))
    .map((slug) => ({ slug, name: titleCase(slug), ...team.extraDefaults }));

  return (
    <section
      id="team"
      aria-labelledby="team-heading"
      tabIndex={-1}
      className="section"
    >
      <div className="page-container">
        <h2 id="team-heading" className="reveal text-section">
          {team.heading}
        </h2>
        {group && (
          <picture>
            <source
              type="image/webp"
              srcSet={prefix(group.srcset.webp)}
              sizes={groupSizes}
            />
            <img
              src={`${base}${group.src}`}
              srcSet={prefix(group.srcset.jpg)}
              sizes={groupSizes}
              width={group.width}
              height={group.height}
              alt={team.groupPhotoAlt}
              loading="lazy"
              decoding="async"
              className="mt-10 h-auto w-full rounded-[24px] md:mt-16"
            />
          </picture>
        )}
        <div className="mt-10 grid items-stretch gap-5 md:mt-16 md:grid-cols-2 md:gap-6">
          {team.members.map((m) => (
            <Card key={m.slug} m={m} />
          ))}
          {extras.map((m) => (
            <Card key={m.slug} m={m} />
          ))}
        </div>
      </div>
    </section>
  );
}

import { team } from "../content/team.ts";
import photos from "../content/team-photos.json";

const base = import.meta.env.BASE_URL;

type Photo = { srcset: { webp: string; jpg: string }; src: string; width: number; height: number };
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
    <svg viewBox="0 0 120 160" aria-hidden="true" className="h-full w-full text-ink-soft" fill="currentColor">
      <circle cx="60" cy="68" r="17" opacity="0.3" />
      <path d="M26 160c0-24 14-40 34-40s34 16 34 40z" opacity="0.3" />
    </svg>
  );
}

function Portrait({ slug, name }: { slug: string; name: string }) {
  const photo = photoMap[slug];
  return (
    <div className="portrait aspect-3/4 w-28 shrink-0 overflow-hidden rounded-card bg-paper-deep md:w-40">
      {photo ? (
        <picture>
          <source type="image/webp" srcSet={prefix(photo.srcset.webp)} sizes="(min-width: 768px) 160px, 112px" />
          <img
            src={`${base}${photo.src}`}
            srcSet={prefix(photo.srcset.jpg)}
            sizes="(min-width: 768px) 160px, 112px"
            width={photo.width}
            height={photo.height}
            alt={portraitAlt(name)}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </picture>
      ) : (
        <Silhouette />
      )}
    </div>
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
  return (
    <article>
      <div className="flex items-end gap-5 md:gap-6">
        <Portrait slug={m.slug} name={m.name} />
        <div className="min-w-0 pb-1">
          <h3 className="text-h3">{m.name}</h3>
          <p className="mt-1">{m.role}</p>
          <p className="font-display italic text-ink-soft">{m.bachTitle}</p>
        </div>
      </div>
      {m.bio && <p className="mt-6">{m.bio}</p>}
      {m.funFact && (
        <p className="mt-4">
          <span className="block text-small text-ink-soft">{team.funFactLabel}</span>
          {m.funFact}
        </p>
      )}
      {m.profileUrl && (
        <a
          href={m.profileUrl}
          className="mt-2 inline-flex min-h-11 items-center text-ui text-accent underline underline-offset-4"
        >
          {m.profileLabel ?? m.profileUrl}
        </a>
      )}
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
    <section id="team" aria-labelledby="team-heading" tabIndex={-1} className="section">
      <div className="page-container">
        <h2 id="team-heading" className="text-h2">
          {team.heading}
        </h2>
        {group && (
          <picture>
            <source type="image/webp" srcSet={prefix(group.srcset.webp)} sizes="(min-width: 1200px) 1200px, 100vw" />
            <img
              src={`${base}${group.src}`}
              srcSet={prefix(group.srcset.jpg)}
              sizes="(min-width: 1200px) 1200px, 100vw"
              width={group.width}
              height={group.height}
              alt={team.groupPhotoAlt}
              loading="lazy"
              decoding="async"
              className="mt-12 h-auto w-full rounded-card md:mt-16"
            />
          </picture>
        )}
        <div className="mt-12 grid gap-12 md:mt-16 md:grid-cols-2 md:gap-16">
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

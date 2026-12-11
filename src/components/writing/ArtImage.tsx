import { useEffect, useRef, useState } from "react";
import { art } from "../../content/art.ts";
import type { ArtKey } from "../../content/writing.ts";
import { artPath, artSrcSet, crop, pickWidth, type ArtFormat, type Ratio } from "../../lib/writing.ts";

const base = import.meta.env.BASE_URL;
const formats: readonly [ArtFormat, string][] = [
  ["avif", "image/avif"],
  ["webp", "image/webp"],
  ["jpg", "image/jpeg"],
];

type Props = {
  k: ArtKey;
  ratio: Ratio;
  /** Rendered widths. Keep in step with the layout in site.css (see src/lib/writing.ts). */
  sizes: string;
  alt?: string;
  /** A different crop where a media query matches, for example 4x5 on wide screens. */
  at?: { media: string; ratio: Ratio };
  /** The largest element on first paint: fetched eagerly at high priority. */
  priority?: boolean;
  className?: string;
};

/**
 * Below the fold, the picture is not rendered until it comes within 600px of the viewport. Native
 * lazy loading starts every cover on a page at once (its distance threshold is over 1000px), and on
 * a phone those requests share the line with the first screen's code and cover.
 */
function useNear(eager: boolean) {
  const ref = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(eager);
  useEffect(() => {
    if (ready) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setReady(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          setReady(true);
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ready]);
  return { ref, ready };
}

/**
 * An ink plate image from src/content/art.ts, in AVIF, WebP and JPEG at every width the crop has.
 * The alt text defaults to empty, for cards whose title already names the post.
 */
export default function ArtImage({ k, ratio, sizes, alt = "", at, priority = false, className = "" }: Props) {
  const near = useNear(priority);
  const c = crop(k, ratio);
  const alternate = at ? crop(k, at.ratio) : null;
  if (!near.ready) {
    // Same box as the image (the .art-img rules set its ratio), so nothing moves when it arrives.
    return (
      <span
        ref={near.ref}
        className={`art-img art-pending ${className}`}
        data-tone={art[k].tone}
        {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
      />
    );
  }
  return (
    <picture>
      {at &&
        alternate &&
        formats.map(([format, type]) => (
          <source
            key={`at-${format}`}
            media={at.media}
            type={type}
            srcSet={artSrcSet(base, k, at.ratio, format)}
            sizes={sizes}
            width={alternate.width}
            height={alternate.height}
          />
        ))}
      {formats.slice(0, 2).map(([format, type]) => (
        <source key={format} type={type} srcSet={artSrcSet(base, k, ratio, format)} sizes={sizes} />
      ))}
      <img
        src={`${base}${artPath(k, ratio, pickWidth(k, ratio, 800), "jpg")}`}
        srcSet={artSrcSet(base, k, ratio, "jpg")}
        sizes={sizes}
        width={c.width}
        height={c.height}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "auto" : "async"}
        fetchPriority={priority ? "high" : undefined}
        data-tone={art[k].tone}
        className={`art-img ${className}`}
      />
    </picture>
  );
}

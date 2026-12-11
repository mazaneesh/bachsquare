/* Shared by the Writing components and by the bsv-writing plugin in vite.config.ts. */
import { art, type ArtCrop } from "../content/art.ts";
import type { ArtKey, Post } from "../content/writing.ts";
import { writingUi } from "../content/writing-ui.ts";
import meta from "../content/meta.json";

export type Ratio = "3x2" | "4x5";
export type ArtFormat = "avif" | "webp" | "jpg";
export type PostSummary = Omit<Post, "body">;

export const artPath = (key: ArtKey, ratio: Ratio, width: number, format: ArtFormat): string =>
  `art/${key}-${ratio}-${width}.${format}`;

export const crop = (key: ArtKey, ratio: Ratio): ArtCrop => art[key].crops[ratio];

/** srcset for one crop and format. Pass the base URL (import.meta.env.BASE_URL, or "" for site-relative paths). */
export const artSrcSet = (base: string, key: ArtKey, ratio: Ratio, format: ArtFormat): string =>
  crop(key, ratio)
    .widths.map((w) => `${base}${artPath(key, ratio, w, format)} ${w}w`)
    .join(", ");

/** The smallest width at or above the target, else the largest. */
export const pickWidth = (key: ArtKey, ratio: Ratio, target: number): number => {
  const ws = [...crop(key, ratio).widths].sort((a, b) => a - b);
  return ws.find((w) => w >= target) ?? ws[ws.length - 1] ?? crop(key, ratio).width;
};

/*
 * Rendered image widths, mirrored from the Writing rules in site.css. The page container is
 * min(100vw, 1200px) minus a gutter of clamp(20px, 5vw, 48px) on each side, so its content box is
 * 100vw - 40px below 400px, 90vw to 960px, 100vw - 96px to 1200px, and 1104px above.
 */

/** The cover across the top of a post: the full content box. */
export const coverSizes =
  "(min-width: 1200px) 1104px, (min-width: 960px) calc(100vw - 96px), (min-width: 400px) 90vw, calc(100vw - 40px)";

/** Figures in a post: the wide column, at most 960px. */
export const figureSizes =
  "(min-width: 1056px) 960px, (min-width: 960px) calc(100vw - 96px), (min-width: 400px) 90vw, calc(100vw - 40px)";

/** The essay card on /writing: 7 of 12 columns with a 0 gap from 1024px, full width below. */
export const featureSizes =
  "(min-width: 1200px) 644px, (min-width: 1024px) calc(58.333vw - 56px), (min-width: 960px) calc(100vw - 96px), (min-width: 400px) 90vw, calc(100vw - 40px)";

/** Cards in a two column grid from 768px (24px gap). */
export const cardSizes =
  "(min-width: 1200px) 540px, (min-width: 960px) calc(50vw - 60px), (min-width: 768px) calc(45vw - 12px), (min-width: 400px) 90vw, calc(100vw - 40px)";

/**
 * Cards in a three column grid from 1024px (24px gap). Between 768 and 1023px the first card spans
 * both columns with its cover on the left half.
 */
export const teaserSizes = {
  lead: "(min-width: 1200px) 352px, (min-width: 1024px) calc(33.333vw - 48px), (min-width: 960px) calc(50vw - 48px), (min-width: 768px) 45vw, (min-width: 400px) 90vw, calc(100vw - 40px)",
  rest: "(min-width: 1200px) 352px, (min-width: 1024px) calc(33.333vw - 48px), (min-width: 960px) calc(50vw - 60px), (min-width: 768px) calc(45vw - 12px), (min-width: 400px) 90vw, calc(100vw - 40px)",
};

/** 14 September 2026, from 2026-09-14. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d ?? ""} ${writingUi.months[(m ?? 1) - 1] ?? ""} ${y ?? ""}`;
}

export const readingTime = (minutes: number): string => writingUi.minutes.replace("{n}", String(minutes));

export const authorNames = (authors: readonly string[]): string => authors.join(writingUi.authorsJoin);

export const pageTitle = (title: string): string => `${title}, ${meta.siteName}`;

export const postPath = (slug: string): string => `/writing/${slug}`;

/* Shared by the head plugin in vite.config.ts and the Hero component. */
export const heroWidths = [480, 720, 960] as const;
export const heroSizes = "(min-width: 768px) 440px, 240px";
export type HeroFormat = "avif" | "webp" | "jpg";
export const heroFormats: readonly HeroFormat[] = ["avif", "webp", "jpg"];

export const heroPath = (width: number, format: HeroFormat): string => `bach/bach-hero-${width}.${format}`;

/** srcset string for one format. Pass the base URL (for example import.meta.env.BASE_URL). */
export const heroSrcSet = (base: string, format: HeroFormat): string =>
  heroWidths.map((w) => `${base}${heroPath(w, format)} ${w}w`).join(", ");

export const heroFiles: readonly string[] = heroFormats.flatMap((f) => heroWidths.map((w) => heroPath(w, f)));

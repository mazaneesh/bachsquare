/* The Writing summaries: every post without its body, so the home teaser and the Writing index do
   not load the full text. Generated from src/content/writing.ts by the bsv-writing plugin in vite.config.ts. */
declare module "virtual:writing-summaries" {
  export const writingIndex: { heading: string; intro: string };
  export const summaries: Omit<import("./content/writing.ts").Post, "body">[];
}

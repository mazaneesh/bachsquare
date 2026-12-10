import type { CatalogueContent } from "./types";

export const catalogue: CatalogueContent = {
  heading: "Prior work by the namesake",
  intro: "Six entries from the catalogue. Each one outlived its first market.",
  works: [
    { title: "Brandenburg Concertos", bwv: "BWV 1046 to 1051", year: "1721", note: "Six catalogue numbers in one round." },
    {
      title: "The Well-Tempered Clavier, Book I",
      bwv: "BWV 846 to 869",
      year: "1722",
      note: "Full coverage, all twenty-four keys.",
    },
    { title: "St Matthew Passion", bwv: "BWV 244", year: "1727", note: "Held 102 years. Marked up in 1829." },
    { title: "Goldberg Variations", bwv: "BWV 988", year: "1741", note: "One aria, thirty follow-ons." },
    { title: "Mass in B minor", bwv: "BWV 232", year: "1749", note: "Assembled from earlier work. A late-stage roll-up." },
    { title: "The Art of Fugue", bwv: "BWV 1080", year: "Unfinished, 1750", note: "Unfinished at exit." },
  ],
  more: { label: "See the current portfolio", to: "/portfolio" },
};

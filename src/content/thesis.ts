import type { ThesisContent } from "./types";

export const thesis: ThesisContent = {
  eyebrow: "Our investment thesis",
  statement:
    "Great work is often heard late. Bach Square invests early in founding teams and holds until the market catches up.",
  pillarsIntro: "The thesis rests on four pillars.",
  pillars: [
    {
      key: "rediscovered",
      eyebrow: "Rediscovered in 1829",
      title: "No fund clock",
      body: "For most of eighty years after Bach's death his large works went unperformed. Then Mendelssohn conducted the St Matthew Passion in Berlin and the catalogue came back. Venture funds are built to return capital inside ten years. Bach Square has no fund clock. We underwrite to the revival.",
    },
    {
      key: "counterpoint",
      eyebrow: "Counterpoint",
      title: "Founding teams only",
      body: "A fugue has no lead voice. Each line enters on its own and the piece holds because the lines are independent. We back teams of two or more founders who can hold a disagreement and keep playing. We have never funded a soloist.",
    },
    {
      key: "unfashionable",
      eyebrow: "The Art of Fugue",
      title: "Categories the market calls finished",
      body: "By the 1740s the fugue was out of style and Bach kept writing them. The Art of Fugue was unfinished when he died. We fund categories the market has filed as finished, boring, or solved. Every deck containing the word platform is still reviewed, slowly.",
    },
    {
      key: "lubeck",
      eyebrow: "Arnstadt to Lübeck, 1705",
      title: "Diligence in person",
      body: "In 1705 Bach walked from Arnstadt to Lübeck, about 250 miles, to hear Buxtehude play. He had four weeks of leave and stayed about three months. Diligence at Bach Square is done in person. If the work is worth hearing, a partner will come to where you are.",
    },
  ],
  timelineHeading: "Track record",
  timeline: [
    { year: "1685", event: "Born in Eisenach", stage: "Founding" },
    { year: "1705", event: "Walks to Lübeck", stage: "Diligence" },
    { year: "1727", event: "St Matthew Passion first performed", stage: "Launch" },
    { year: "1750", event: "Dies in Leipzig", stage: "Exit" },
    { year: "1829", event: "Mendelssohn conducts the Passion in Berlin", stage: "Revival" },
    { year: "1850", event: "Bach-Gesellschaft founded", stage: "Coverage begins" },
    { year: "1950", event: "Schmieder publishes the BWV catalogue", stage: "Catalogue number assigned" },
  ],
};

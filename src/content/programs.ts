import type { ProgramsContent } from "./types";

const benefitsHeading = { benefit: "Benefit", terms: "Terms" };

export const programs: ProgramsContent = {
  heading: "Programs",
  programs: [
    {
      id: "pbz",
      greek: "ΦΒΖ",
      name: "Phi Beta Zeta",
      body: "Phi Beta Zeta is the Bach Square fellowship for founding teams. Fellows receive a peanut butter and jelly sandwich and a seed check. The fellowship admits teams, never individuals.",
      benefitsHeading,
      benefits: [
        {
          benefit: "Sandwich",
          terms:
            "One peanut butter and jelly sandwich, served at the first partner meeting. Crusts at the discretion of the fellow.",
        },
        { benefit: "Seed check", terms: "$1,685 on a post-money SAFE with a $1,128,000 cap." },
        { benefit: "Partners", terms: "Direct access to both general partners." },
        {
          benefit: "Catalogue number",
          terms: "Every fellow company receives a BSV catalogue number on admission.",
        },
        { benefit: "Term", terms: "Twelve months, renewable at the partners' discretion." },
      ],
      finePrint:
        "The figures are Bach's birth year and the number of entries in the Bach-Werke-Verzeichnis. They are not negotiated.",
      eligibilityLabel: "Eligibility",
      eligibility: "Two or more founders. Pre-seed or seed. Any geography.",
      cta: { label: "Apply to Phi Beta Zeta", to: "/apply" },
    },
    {
      id: "blt",
      greek: "ΒΛΤ",
      name: "Beta Lambda Tau",
      body: "Beta Lambda Tau is the Bach Square scout program. Scouts introduce founding teams we have not met. Each introduction that reaches a partner meeting earns a sandwich. Each introduction that joins Phi Beta Zeta earns a finder's note.",
      benefitsHeading,
      benefits: [
        {
          benefit: "Sandwich",
          terms:
            "One bacon, lettuce and tomato sandwich for each introduction that reaches a partner meeting.",
        },
        { benefit: "Finder's note", terms: "Quarter notes are standard. Eighth notes for pre-seed." },
        {
          benefit: "Standing",
          terms:
            "Scouts are listed in the firm's chorus and may use the title Scout, Bach Square Ventures.",
        },
      ],
      eligibilityLabel: "Eligibility",
      eligibility: "Anyone who knows a founding team we have not met.",
      cta: { label: "Join Beta Lambda Tau", to: "/scouts" },
    },
  ],
};

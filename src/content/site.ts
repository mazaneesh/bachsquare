import type { AboutContent, FooterContent, HeroContent, NavContent, UiContent } from "./types";

export const nav: NavContent = {
  ariaLabel: "Bach Square Ventures",
  homeLabel: "Bach Square Ventures home",
  wordmark: "Bach",
  wordmarkSup: "2",
  items: [
    { label: "Thesis", to: "/#thesis" },
    { label: "Programs", to: "/#programs" },
    { label: "Team", to: "/#team" },
    { label: "Writing", to: "/writing" },
    { label: "Portfolio", to: "/portfolio" },
  ],
  apply: { label: "Apply", to: "/apply" },
  menu: "Menu",
  close: "Close",
};

export const hero: HeroContent = {
  headline: "We back the founders the market has not learned to hear.",
  circled: "hear",
  footnoteMarker: "1",
  footnote:
    "1. Bach died in 1750. For most of the next eighty years his large works went unperformed. Mendelssohn revived the St Matthew Passion in 1829.",
  subhead: "One seed check, one sandwich, and no fund clock.",
  primary: { label: "Apply to φβζ", to: "/apply" },
  secondary: { label: "Join βλτ", to: "/scouts" },
  note: "φβζ for founding teams. βλτ for scouts.",
  markAlt: "Portrait of Johann Sebastian Bach wearing black glasses",
  portraitButton: "Hear from Bach",
  staffCredit: "The staves behind this page carry the opening of the Prelude from Cello Suite No. 1, BWV 1007.",
};

export const about: AboutContent = {
  heading: "Bach, squared",
  body: "The name works two ways. Bach squared is the Bach story run a second time, on purpose. His music waited 79 years for its audience, and we back founders early and wait with them. A square is also where a town gathers to listen. We built the firm to be that square for founders the market has not learned to hear.",
};

export const footer: FooterContent = {
  noInbox:
    "Bach Square does not maintain a general inbox. Applications are reviewed through the forms on this site.",
  withEmail: "Correspondence to {email}.",
  legal:
    "Bach Square Ventures is a satirical project. Nothing on this site is an offer of securities, investment advice, or a sandwich.",
  copyright: "© 2026 Bach Square Ventures",
  navLabel: "Site",
  profilesLabel: "General partners",
};

export const ui: UiContent = {
  skipToContent: "Skip to content",
  required: "required",
  selectPlaceholder: "Choose one",
  counter: "{n} of {max}",
  quizIncorrect: "Incorrect. Noted.",
  errors: {
    required: "This field is required.",
    email: "Enter an email address.",
    url: "Enter a full web address.",
    number: "Enter a whole number.",
    tooLong: "This field takes {max} characters at most.",
    teamNames: "Phi Beta Jeta admits teams of two or more.",
  },
};

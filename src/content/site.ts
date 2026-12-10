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
    { label: "Portfolio", to: "/portfolio" },
  ],
  apply: { label: "Apply", to: "/apply" },
  menu: "Menu",
  close: "Close",
};

export const hero: HeroContent = {
  headline: "Bach died in 1750. The revival came in 1829.",
  subhead:
    "Bach Square Ventures backs founding teams whose work the market has not learned to hear. One seed check, one sandwich, and no fund clock.",
  primary: { label: "Apply to Phi Beta Zeta", to: "/apply" },
  secondary: { label: "Join Beta Lambda Tau", to: "/scouts" },
  note: "ΦΒΖ for founding teams. ΒΛΤ for scouts.",
  markAlt: "Portrait of Johann Sebastian Bach wearing black glasses",
};

export const about: AboutContent = {
  heading: "Bach, squared",
  body: "The name describes an operation. One Bach produced 1,128 catalogued works and the Well-Tempered Clavier. Bach Square is two general partners and a sandwich budget.",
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
    teamNames: "Phi Beta Zeta admits teams of two or more.",
  },
};

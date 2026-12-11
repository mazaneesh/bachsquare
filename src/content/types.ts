// Content contract. Components import every visible string from src/content.
// Shapes follow SPEC.md. Additions beyond SPEC are marked "added".

export type Action = { label: string; to: string };

export type BenefitRow = { benefit: string; terms: string };

/** v3. Ties each pillar to its image in src/content/pillar-images.ts. */
export type PillarKey = "rediscovered" | "counterpoint" | "unfashionable" | "lubeck";

export type Pillar = { key: PillarKey; eyebrow: string; title: string; body: string };

/** v3. One row of the thesis timeline. stage is the short investor label shown under the event. */
export type TimelineEvent = { year: string; event: string; stage: string };

export type Program = {
  id: "pbz" | "blt";
  greek: string;
  name: string;
  body: string;
  benefitsHeading: { benefit: string; terms: string };
  benefits: BenefitRow[];
  finePrint?: string;
  eligibilityLabel: string;
  eligibility: string;
  cta: Action;
};

/** The drawing on a step's plate (Process.tsx), one per step. */
export type StepArt = "form" | "walk" | "sandwich" | "catalogue";
export type Step = { title: string; body: string; art: StepArt };

export type Member = {
  slug: string;
  name: string;
  role: string;
  bachTitle: string;
  bio?: string;
  funFact?: string;
  profileUrl?: string;
  profileLabel?: string;
};

export type FieldType = "text" | "email" | "url" | "number" | "textarea" | "select";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required: boolean;
  options?: string[];
  maxLength?: number;
  counter?: boolean;
  help?: string;
  autoComplete?: string;
  inputMode?: "text" | "email" | "url" | "numeric";
  enterKeyHint?: "next" | "done";
  rule?: "teamNames";
  correct?: string;
  min?: number; // added, number fields only
};

export type FieldGroup = { heading: string; fields: Field[] };

export type FormContent = {
  heading: string;
  intro: string;
  groups: FieldGroup[];
  submit: string;
  sheet: { heading: string; body: string; button: Action };
};

export type NavContent = {
  ariaLabel: string;
  homeLabel: string;
  wordmark: string; // added, "Bach" before the superscript
  wordmarkSup: string; // added, "2"
  items: Action[];
  apply: Action;
  menu: string;
  close: string;
};

export type HeroContent = {
  headline: string;
  circled: string; // added v2, the word in the headline the drawn ellipse goes around
  footnoteMarker: string; // added v2, the superscript after the headline
  footnote: string; // added v2, YC-style footnote under the buttons
  subhead: string;
  primary: Action;
  secondary: Action;
  note: string;
  markAlt: string;
  portraitButton: string; // added v3, accessible name of the portrait button that opens the speech bubble
};

export type AboutContent = { heading: string; body: string };

export type FooterContent = {
  withEmail: string;
  copyright: string;
  navLabel: string; // added, the footer nav's name and the label over its page links
  programsLabel: string; // added, the label over the footer's two program links
};

export type UiContent = {
  skipToContent: string;
  required: string;
  selectPlaceholder: string;
  counter: string;
  quizIncorrect: string;
  errors: {
    required: string;
    email: string;
    url: string;
    number: string;
    tooLong: string;
    teamNames: string;
  };
};

export type ThesisContent = {
  eyebrow: string; // v2, the section heading
  statement: string; // v2, the dark act
  pillarsIntro: string; // v2, lead-in to the pillars
  pillars: [Pillar, Pillar, Pillar, Pillar];
  timelineHeading: string; // v3, the heading of the timeline column in the dark act
  timeline: TimelineEvent[]; // v3
};

export type ProgramsContent = { heading: string; programs: Program[] };

export type ProcessContent = {
  heading: string;
  steps: [Step, Step, Step, Step];
  /** Drawn on the catalogue card of step 4 (aria-hidden): the typed number and the stamp. */
  catalogue: { number: string; stamp: string };
};

export type TeamContent = {
  heading: string;
  members: Member[];
  funFactLabel: string;
  extraDefaults: { role: string; bachTitle: string };
  groupPhotoAlt: string;
  portraitAlt: string;
};

export type PortfolioContent = { heading: string; body: string; cta: Action };

/* v3 sections */

export type Figure = { value: string; label: string };
export type FiguresContent = { heading: string; figures: Figure[] };

export type VoicesContent = { heading: string };

export type Question = { question: string; answer: string };
export type QuestionsContent = { heading: string; intro: string; items: Question[] };

/* v4 Writing */

export type WritingUiContent = {
  kinds: { essay: string; note: string }; // the label above a post title
  authorsJoin: string; // joins two author names
  minutes: string; // template, {n} is the reading time in minutes
  months: string[]; // January to December, for dates like 14 September 2026
  notesHeading: string; // the heading over the notes grid on /writing
  moreHeading: string; // the heading over the cards at the end of a post
  all: Action; // back to /writing, from a post and from the home teaser
  thesisMore: Action; // from the thesis act on the home page to the essay
  notFound: { heading: string; body: string }; // an unknown /writing/{slug}
};

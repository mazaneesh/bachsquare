import type { WritingUiContent } from "./types";

// Interface strings for the Writing pages, the home teaser and the thesis act. The posts are in writing.ts.
export const writingUi: WritingUiContent = {
  kinds: { essay: "Essay", note: "Note" },
  authorsJoin: " and ",
  minutes: "{n} min read",
  months: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  notesHeading: "Notes",
  moreHeading: "More writing",
  all: { label: "All writing", to: "/writing" },
  thesisMore: { label: "Read the thesis in full", to: "/writing/underwriting-to-the-revival" },
  notFound: {
    heading: "Not in the catalogue",
    body: "Nothing has been published at this address. The partners' essay and notes are listed on the Writing page.",
  },
};

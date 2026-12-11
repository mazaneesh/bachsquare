import type { ProcessContent } from "./types";

export const processContent: ProcessContent = {
  heading: "How admission works",
  steps: [
    { title: "Apply.", body: "The form takes about twelve minutes.", art: "form" },
    { title: "A partner walks to you.", body: "Distance is not a factor.", art: "walk" },
    { title: "Partner meeting.", body: "The sandwich is served at this meeting.", art: "sandwich" },
    { title: "Catalogue number assigned.", body: "The fellowship begins.", art: "catalogue" },
  ],
  catalogue: { number: "BSV 1", stamp: "φβζ" },
};

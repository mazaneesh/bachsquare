// Ink plate images for Writing (DESIGN v4). One treatment for every image.
// Files are at public/art/{key}-{ratio}-{w}.{avif,webp,jpg}, ratio "3x2" or "4x5".
// width and height are the largest file of each crop. Sources and licences are in public/art/attribution.txt.

export type ArtCrop = { widths: number[]; width: number; height: number };
/**
 * credit is the full line for places with no caption (cards and covers). source is the provenance
 * and licence only, shown after a figure's own caption so the two do not repeat each other.
 */
export type Art = {
  key: string;
  subject: string;
  alt: string;
  credit: string;
  source: string;
  tone: "dark" | "light";
  crops: { "3x2": ArtCrop; "4x5": ArtCrop };
};

export const art: Record<"socrates" | "plato" | "aristotle" | "seneca" | "marcus-aurelius" | "vivekananda" | "shankara" | "veracini", Art> = {
  socrates: {
    key: "socrates",
    subject: "Socrates",
    alt: "Ancient marble head of Socrates with a broad flat nose, open mouth and a thick curling beard, lit from above on a dark ground.",
    credit: "Head of Socrates, Roman marble. Ephesus Museum, Selçuk. Photo by Yalgin.",
    source: "Ephesus Museum, Selçuk. Photo by Yalgin.",
    tone: "dark",
    crops: {
      "3x2": { widths: [640, 1280, 1920], width: 1920, height: 1280 },
      "4x5": { widths: [640, 1280, 1920], width: 1920, height: 2400 },
    },
  },
  plato: {
    key: "plato",
    subject: "Plato",
    alt: "Ancient marble head of Plato with a long wavy beard and a furrowed brow, lit from the left on a dark ground.",
    credit: "Head of Plato, Roman copy after Silanion. Glyptothek, Munich. Photo by Bibi Saint-Pol.",
    source: "Glyptothek, Munich. Photo by Bibi Saint-Pol.",
    tone: "dark",
    crops: {
      "3x2": { widths: [640, 1280, 1920], width: 1920, height: 1280 },
      "4x5": { widths: [640, 1280, 1920], width: 1920, height: 2400 },
    },
  },
  aristotle: {
    key: "aristotle",
    subject: "Aristotle",
    alt: "Ancient marble bust of Aristotle with short curling hair and a close beard, draped in a stone mantle, on a dark ground.",
    credit: "Bust of Aristotle, Roman copy after Lysippos, with a modern alabaster mantle. Palazzo Altemps, Rome. Photo by Jastrow.",
    source: "Palazzo Altemps, Rome. Photo by Jastrow.",
    tone: "dark",
    crops: {
      "3x2": { widths: [640, 1280, 1920], width: 1920, height: 1280 },
      "4x5": { widths: [640, 1280], width: 1280, height: 1600 },
    },
  },
  seneca: {
    key: "seneca",
    subject: "Pseudo-Seneca",
    alt: "Ancient marble head of a gaunt old man with unkempt hair and a sparse beard, the portrait long called Seneca, on a dark ground.",
    credit: "The Pseudo-Seneca, a Roman copy of a Hellenistic portrait long thought to show Seneca. British Museum. Photo by Marie-Lan Nguyen.",
    source: "British Museum. Photo by Marie-Lan Nguyen.",
    tone: "dark",
    crops: {
      "3x2": { widths: [640, 1280, 1920], width: 1920, height: 1280 },
      "4x5": { widths: [640, 1280, 1920], width: 1920, height: 2400 },
    },
  },
  "marcus-aurelius": {
    key: "marcus-aurelius",
    subject: "Marcus Aurelius",
    alt: "Ancient marble bust of Marcus Aurelius with thick curled hair and beard, wearing a cloak pinned at the shoulder, on a dark ground.",
    credit: "Bust of Marcus Aurelius, Roman, about 161 to 169. Louvre, MR 561. Photo by PierreSelim.",
    source: "Louvre, MR 561. Photo by PierreSelim.",
    tone: "dark",
    crops: {
      "3x2": { widths: [640, 1280, 1920], width: 1920, height: 1280 },
      "4x5": { widths: [640, 1280, 1920], width: 1920, height: 2400 },
    },
  },
  vivekananda: {
    key: "vivekananda",
    subject: "Swami Vivekananda",
    alt: "Photograph of Swami Vivekananda in a turban and a long robe, arms folded, looking to one side, on a dark ground.",
    credit: "Swami Vivekananda, Chicago, September 1893. Photo by Thomas Harrison, from a later tinted print.",
    source: "Photo by Thomas Harrison, from a later tinted print.",
    tone: "dark",
    crops: {
      "3x2": { widths: [640, 1280, 1920], width: 1920, height: 1280 },
      "4x5": { widths: [640, 1253], width: 1253, height: 1566 },
    },
  },
  shankara: {
    key: "shankara",
    subject: "Adi Shankara",
    alt: "Painting of Adi Shankara seated cross-legged beside a lotus pond, one hand raised as he teaches four disciples seated around him.",
    credit: "Raja Ravi Varma, Adi Shankara with disciples, oleograph, about 1904.",
    source: "Oleograph by Raja Ravi Varma, about 1904.",
    tone: "dark",
    crops: {
      "3x2": { widths: [640, 1280, 1920], width: 1920, height: 1280 },
      "4x5": { widths: [640, 1280], width: 1280, height: 1600 },
    },
  },
  veracini: {
    key: "veracini",
    subject: "Francesco Maria Veracini",
    alt: "Engraved portrait of Francesco Maria Veracini in a long curled wig, playing the violin, in a dim room with a column behind him.",
    credit: "Francesco Maria Veracini, engraving by J. June after Franz Ferdinand Richter, 1744.",
    source: "Engraving by J. June after Franz Ferdinand Richter, 1744.",
    tone: "dark",
    crops: {
      "3x2": { widths: [640], width: 640, height: 426 },
      "4x5": { widths: [640], width: 640, height: 800 },
    },
  },
};

// Treated public domain images for the four thesis pillars.
// Files are at public/pillars/{key}-{w}.{avif,webp,jpg}. Sources and licences are in public/pillars/attribution.txt.

export type PillarImage = { alt: string; credit: string; widths: number[]; width: number; height: number };

export const pillarImages: Record<"rediscovered" | "counterpoint" | "unfashionable" | "lubeck", PillarImage> = {
  rediscovered: {
    alt: "Oil portrait of Felix Mendelssohn in a dark coat and white collar, head and shoulders, painted by Eduard Magnus in 1846.",
    credit: "Eduard Magnus, Felix Mendelssohn Bartholdy, 1846. Public domain.",
    widths: [640, 1280],
    width: 1280,
    height: 960,
  },
  counterpoint: {
    alt: "The first page of Bach's handwritten Fugue in A-flat major from Book II of the Well-Tempered Clavier, with the subject entering alone in the top staff.",
    credit: "J. S. Bach, Fugue in A-flat major, BWV 886, autograph, 1743 to 1746. Public domain.",
    widths: [640, 1280],
    width: 1280,
    height: 960,
  },
  unfashionable: {
    alt: "The last page of Bach's manuscript of the final fugue of the Art of Fugue. The music stops partway along the staff. A note by his son Carl Philipp Emanuel records that the composer died over this fugue. The staves below are empty.",
    credit: "J. S. Bach, The Art of Fugue, last page of the unfinished fugue, about 1749. Public domain.",
    widths: [640, 828],
    width: 828,
    height: 621,
  },
  lubeck: {
    alt: "Seventeenth-century copper engraving of Lübeck, with the church spires above the city walls and a coach and riders on the road in front.",
    credit: "Matthäus Merian, view of Lübeck, Topographia Saxoniae Inferioris, 1653. Public domain.",
    widths: [640, 1280],
    width: 1280,
    height: 960,
  },
};

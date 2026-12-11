// Source: Mutopia Project, Suite 1 for Cello Solo, BWV 1007, LilyPond source by the Mutopia typesetter,
// placed in the public domain, after the Schirmer edition of 1916.
// https://www.mutopiaproject.org/ftp/BachJS/BWV1007/bwv1007/bwv1007-lys.zip (file bwv1007_prelude.ly)
// The prelude in the .ly file is entered an octave high and bwv1007.ly transposes it down an octave, so the
// pitches below are the resolved written pitches in bass clef. Bars 1 to 8, sixteen sixteenth notes per bar.
// Scientific pitch names, middle C is C4.
//
// The coda is Bach's own close of the same Prelude, verbatim from the same file: bar 41, the dominant
// seventh over the open D string (D3 under C4 and F#4), then bar 42, the final chord, a whole-note
// triple stop on G (G2 B3 G4) under a fermata, followed in the source by the final double bar.

/** A bar of sixteenth notes, as pitch names in order. */
export type Run = string[];
/** A bar holding one written chord: its pitches from the lowest, struck together and held for the bar. */
export type Chord = { chord: string[]; fermata: boolean };
export type Bar = Run | Chord;

export const isChord = (bar: Bar): bar is Chord => !Array.isArray(bar);

export const score = {
  title: "Cello Suite No. 1 in G major, BWV 1007, Prelude",
  clef: "bass" as const,
  beatsPerGroup: 4,
  bars: [
    ["G2", "D3", "B3", "A3", "B3", "D3", "B3", "D3", "G2", "D3", "B3", "A3", "B3", "D3", "B3", "D3"],
    ["G2", "E3", "C4", "B3", "C4", "E3", "C4", "E3", "G2", "E3", "C4", "B3", "C4", "E3", "C4", "E3"],
    ["G2", "F#3", "C4", "B3", "C4", "F#3", "C4", "F#3", "G2", "F#3", "C4", "B3", "C4", "F#3", "C4", "F#3"],
    ["G2", "G3", "B3", "A3", "B3", "G3", "B3", "G3", "G2", "G3", "B3", "A3", "B3", "G3", "B3", "F#3"],
    ["G2", "E3", "B3", "A3", "B3", "G3", "F#3", "G3", "E3", "G3", "F#3", "G3", "B2", "D3", "C#3", "B2"],
    ["C#3", "G3", "A3", "G3", "A3", "G3", "A3", "G3", "C#3", "G3", "A3", "G3", "A3", "G3", "A3", "G3"],
    ["F#3", "A3", "D4", "C#4", "D4", "A3", "G3", "A3", "F#3", "A3", "G3", "A3", "D3", "F#3", "E3", "D3"],
    ["E2", "B2", "G3", "F#3", "G3", "B2", "G3", "B2", "E2", "B2", "G3", "F#3", "G3", "B2", "G3", "B2"],
  ] as Run[],
  /** Played after bar 8, across the cut. first: the source bar number of the coda's first bar. */
  coda: {
    first: 41,
    bars: [
      ["F#4", "C4", "D3", "C4", "F#4", "C4", "F#4", "C4", "F#4", "C4", "D3", "C4", "F#4", "C4", "F#4", "C4"],
      { chord: ["G2", "B3", "G4"], fermata: true },
    ] as Bar[],
  },
};

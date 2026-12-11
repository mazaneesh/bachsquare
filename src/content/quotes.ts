// Remarks shown as quotes. The text carries no outer quotation marks, and components add them.
// Only the text and the speaker's name are rendered. Each source, and whether a remark is
// attributed rather than documented, stays in the comment above it and in qa/factcheck.md.

export type Quote = { text: string; author: string };

// Voices section, remarks about Bach. Each is verbatim from the published English translation named above it.
export const quotes: Quote[] = [
  // Attributed. Reported by the organist Carl Gottlieb Freudenberg after a visit to Beethoven in Baden.
  // English translation from Kerst and Krehbiel, Beethoven, the Man and the Artist, as Revealed in His Own Words, 1905.
  {
    text: "His name ought not to be Bach (brook), but Ocean, because of his infinite and inexhaustible wealth of tonal combinations and harmonies.",
    author: "Ludwig van Beethoven",
  },
  // Musikalische Haus- und Lebensregeln, 1850. English translation by Henry Hugo Pierson, Advice to Young Musicians, 1860.
  {
    text: "Frequently play the fugues of good masters, above all, those by J. Seb. Bach. Let his 'Well-tempered Harpsichord' be your daily bread.",
    author: "Robert Schumann",
  },
  // Letter to Clara Schumann, Pörtschach, June 1877, on Bach's Chaconne for solo violin. English translation
  // from Letters of Clara Schumann and Johannes Brahms, edited by Berthold Litzmann, 1927.
  {
    text: "The Chaconne is in my opinion one of the most wonderful and most incomprehensible pieces of music. Using the technique adapted to a small instrument the man writes a whole world of the deepest thoughts and most powerful feelings.",
    author: "Johannes Brahms",
  },
];

// Hero portrait speech bubble, remarks by Bach, in order: the first press shows the first one.
// No attribution is visible. author is the hidden screen reader label.
export const bachQuotes: Quote[] = [
  // Satirical. Invented by the firm, not a historical quote. It plays on Bach's documented disputes
  // with the Leipzig town council over pay and conditions, for example his letter to Georg Erdmann
  // of 28 October 1730. See qa/factcheck.md.
  {
    text: "I have reviewed the terms. One sandwich and no fund clock is more than the Leipzig council ever offered me.",
    author: "Johann Sebastian Bach",
  },
  // Reported by Johann Nikolaus Forkel, On Johann Sebastian Bach's Life, Art and Work, 1802, as Bach's answer
  // when asked the secret of his mastery. English translation by Charles Sanford Terry, 1920.
  {
    text: "I was made to work; if you are equally industrious you will be equally successful.",
    author: "Johann Sebastian Bach",
  },
  // Precepts and Principles for Playing the Thorough-Bass, 1738, a copy of Bach's teaching text, which draws on
  // Friedrich Erhardt Niedt's Musicalische Handleitung of 1700. English translation by Clara Bell and
  // J. A. Fuller Maitland, in Philipp Spitta, Johann Sebastian Bach, volume 3, 1899 edition.
  {
    text: "The ultimate end and aim of thorough-bass should only be the glory of God and the recreation of the mind.",
    author: "Johann Sebastian Bach",
  },
  // Attributed. An anecdote of Bach's reply to praise of his organ playing, recorded by Johann Friedrich Köhler,
  // Historia Scholarum Lipsiensium, 1776. English translation by Clara Bell and J. A. Fuller Maitland, in
  // Philipp Spitta, Johann Sebastian Bach, volume 3, 1899 edition.
  {
    text: "There is nothing very wonderful about it; you have only to hit the right notes at the right moment and the instrument does the rest.",
    author: "Johann Sebastian Bach",
  },
];

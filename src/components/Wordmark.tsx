import { nav } from "../content/site.ts";

/** The wordmark text with the accent superscript. Decorative parts are hidden from assistive tech by the parent label. */
export default function Wordmark() {
  return (
    <span className="wordmark-text">
      {nav.wordmark}
      <sup>{nav.wordmarkSup}</sup>
    </span>
  );
}

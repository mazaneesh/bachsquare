import { nav } from "../content/site.ts";

/** The wordmark. The visible text is hidden from assistive tech, and a screen reader only span carries the home label. */
export default function Wordmark() {
  return (
    <>
      <span aria-hidden="true" className="wordmark-text">
        {nav.wordmark}
        <sup>{nav.wordmarkSup}</sup>
      </span>
      <span className="sr-only">{nav.homeLabel}</span>
    </>
  );
}

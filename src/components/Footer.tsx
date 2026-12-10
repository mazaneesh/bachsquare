import { site } from "../../site.config.ts";

/* Placeholder. The components agent replaces this file. */
export default function Footer() {
  return (
    <footer className="border-t border-rule px-5 py-12 text-small text-ink-soft">
      <div className="mx-auto max-w-page">{site.name}</div>
    </footer>
  );
}

import { NavLink } from "react-router";
import { site } from "../../site.config.ts";

/* Placeholder. The components agent replaces this file. */
export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-rule bg-paper/95 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-page items-center px-5">
        <NavLink to="/" className="font-display text-h3">
          {site.name}
        </NavLink>
      </div>
    </header>
  );
}

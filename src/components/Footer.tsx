import { NavLink } from "react-router";
import { site } from "../../site.config.ts";
import { footer, hero, nav } from "../content/site.ts";
import { team } from "../content/team.ts";
import Wordmark from "./Wordmark.tsx";
import { currentFor, useNavLocation } from "../lib/current.ts";

const base = import.meta.env.BASE_URL;

function Correspondence() {
  if (!site.contactEmail) return <p className="text-small text-ink-soft">{footer.noInbox}</p>;
  const [before = "", after = ""] = footer.withEmail.split("{email}");
  return (
    <p className="text-small text-ink-soft">
      {before}
      <a href={`mailto:${site.contactEmail}`} className="text-accent underline underline-offset-4">
        {site.contactEmail}
      </a>
      {after}
    </p>
  );
}

export default function Footer() {
  const { pathname, hash } = useNavLocation();
  const profiles = team.members.filter((m) => m.profileUrl && m.profileLabel);
  return (
    <footer className="border-t border-rule pb-[calc(40px+env(safe-area-inset-bottom))] pt-12 md:pt-16">
      <div className="page-container">
        <div className="grid gap-10 md:grid-cols-3 md:gap-8">
          <div>
            <NavLink to="/" className="wordmark">
              <img src={`${base}bach/mark.svg`} alt="" width={28} height={28} className="size-7" />
              <Wordmark />
            </NavLink>
            <p className="mt-1 text-small text-ink-soft">{site.city}</p>
          </div>
          <nav aria-label={footer.navLabel}>
            <ul>
              {nav.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    aria-current={currentFor(item.to, pathname, hash)}
                    className="inline-flex min-h-11 min-w-11 items-center text-ui text-ink"
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <ul aria-label={footer.profilesLabel} className="min-w-0">
            {profiles.map((m) => (
              <li key={m.slug} className="min-w-0">
                {/* A profile URL has no break opportunities. At large text sizes it must wrap anywhere, or it widens the page. */}
                <a
                  href={m.profileUrl}
                  className="inline-flex min-h-11 min-w-11 max-w-full items-center text-ui text-accent underline underline-offset-4 [overflow-wrap:anywhere]"
                >
                  {m.profileLabel}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-rule pt-8">
          <Correspondence />
          <p className="text-small text-ink-soft">{footer.legal}</p>
          {/* The credits line. The staff credit names the piece on the hero's background staves. */}
          <p className="text-small text-ink-soft">{hero.staffCredit}</p>
          <p className="text-small text-ink-soft">{footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}

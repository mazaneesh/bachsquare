import { NavLink } from "react-router";
import { site } from "../../site.config.ts";
import { footer, hero, nav } from "../content/site.ts";
import { ButtonLabel } from "./Button.tsx";
import Wordmark from "./Wordmark.tsx";
import { currentFor, useNavLocation } from "../lib/current.ts";

const base = import.meta.env.BASE_URL;

/** The correspondence line, shown only once site.config.ts sets a contact email. */
function Correspondence() {
  if (!site.contactEmail) return null;
  const [before = "", after = ""] = footer.withEmail.split("{email}");
  return (
    <p className="mt-3 text-small text-ink-soft">
      {before}
      <a href={`mailto:${site.contactEmail}`} className="text-accent underline underline-offset-4">
        {site.contactEmail}
      </a>
      {after}
    </p>
  );
}

const entry = "inline-flex min-h-11 min-w-11 items-center text-ui text-ink hover:text-accent";

/**
 * The close of every page, on paper (the thesis act stays the page's one dark block). On the
 * 12-column grid from 768px: the lockup and the subhead over columns 1 to 5, the page links and the
 * program links in two columns over 7 to 12. Phones stack the lockup, then the two columns,
 * then the bottom row. A hairline, then the copyright and the city.
 */
export default function Footer() {
  const { pathname, hash } = useNavLocation();
  const programs = [hero.primary, hero.secondary];
  return (
    <footer className="border-t border-rule pb-[calc(32px+env(safe-area-inset-bottom))] pt-14 md:pt-20">
      <div className="page-container">
        <div className="grid grid-cols-2 gap-x-(--grid-gap) gap-y-10 md:grid-cols-12">
          <div className="col-span-2 md:col-span-5">
            <NavLink to="/" className="wordmark">
              <img src={`${base}bach/mark.svg`} alt="" width={28} height={28} className="size-7" />
              <Wordmark />
            </NavLink>
            <p className="mt-3 max-w-[30ch] text-small text-balance text-ink-soft">{hero.subhead}</p>
            <Correspondence />
          </div>
          <nav aria-label={footer.navLabel} className="col-span-2 grid grid-cols-2 gap-x-(--grid-gap) md:col-span-6 md:col-start-7">
            <div className="min-w-0">
              <p id="footer-site" className="text-small text-ink-soft">
                {footer.navLabel}
              </p>
              <ul aria-labelledby="footer-site" className="mt-2">
                {nav.items.map((item) => (
                  <li key={item.to}>
                    <NavLink to={item.to} aria-current={currentFor(item.to, pathname, hash)} className={entry}>
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
            <div className="min-w-0">
              <p id="footer-programs" className="text-small text-ink-soft">
                {footer.programsLabel}
              </p>
              <ul aria-labelledby="footer-programs" className="mt-2">
                {programs.map((p) => (
                  <li key={p.to}>
                    <NavLink to={p.to} aria-current={currentFor(p.to, pathname, hash)} className={entry}>
                      <ButtonLabel text={p.label} />
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>
        <div className="mt-12 flex flex-col gap-1 border-t border-rule pt-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 md:mt-16">
          <p className="text-small text-ink-soft">{footer.copyright}</p>
          <p className="text-small text-ink-soft">{site.city}</p>
        </div>
      </div>
    </footer>
  );
}

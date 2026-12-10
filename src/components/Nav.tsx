import { useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router";
import { nav } from "../content/site.ts";
import Button from "./Button.tsx";
import Wordmark from "./Wordmark.tsx";
import { currentFor } from "../lib/current.ts";
import LazySheet, { preloadSheet } from "./LazySheet.tsx";

const base = import.meta.env.BASE_URL;
const sheetId = "nav-sheet";
const titleId = "nav-sheet-title";

export default function Nav() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();

  const choose = (to: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    setOpen(false);
    navigate(to);
  };

  return (
    <header className="nav-material fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)]">
      <nav
        aria-label={nav.ariaLabel}
        className="page-container flex h-(--nav-height) items-center justify-between"
      >
        <NavLink to="/" className="wordmark">
          <img src={`${base}bach/mark.svg`} alt="" width={28} height={28} className="size-7" />
          <Wordmark />
        </NavLink>

        <div className="hidden items-center gap-1 md:flex">
          {nav.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="nav-item"
              aria-current={currentFor(item.to, pathname, hash)}
            >
              {item.label}
            </NavLink>
          ))}
          <Button action={nav.apply} size="nav" className="ml-3" />
        </div>

        <button
          ref={menuRef}
          type="button"
          className="nav-item -mr-3 md:hidden"
          aria-expanded={open}
          aria-controls={open ? sheetId : undefined}
          aria-haspopup="dialog"
          onPointerEnter={preloadSheet}
          onFocus={preloadSheet}
          onTouchStart={preloadSheet}
          onClick={() => setOpen((v) => !v)}
        >
          {nav.menu}
        </button>
      </nav>

      <LazySheet
        open={open}
        onClose={() => setOpen(false)}
        presentation="bottom"
        labelledBy={titleId}
        returnFocusRef={menuRef}
      >
        <div id={sheetId}>
          <div className="flex items-center justify-between">
            <h2 id={titleId} className="font-sans text-ui font-medium text-ink-soft">
              {nav.menu}
            </h2>
            <button type="button" className="nav-item -mr-3" onClick={() => setOpen(false)}>
              {nav.close}
            </button>
          </div>
          <ul className="mt-2 border-t border-rule">
            {[...nav.items].map((item) => (
              <li key={item.to} className="border-b border-rule">
                <NavLink
                  to={item.to}
                  onClick={choose(item.to)}
                  aria-current={currentFor(item.to, pathname, hash)}
                  className="flex min-h-12 items-center font-display text-h3 text-ink"
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <Button action={nav.apply} className="mt-6 w-full" onClick={choose(nav.apply.to)} />
        </div>
      </LazySheet>
    </header>
  );
}

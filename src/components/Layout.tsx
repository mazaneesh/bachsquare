import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router";
import Nav from "./Nav.tsx";
import Footer from "./Footer.tsx";
import { ui } from "../content/site.ts";
import { animateScrollTo, prefersReducedMotion } from "../lib/motion.ts";
import { installGlow } from "../lib/glow.ts";

/**
 * After navigation, scroll to the hash target (instant under reduced motion) or to the top. The
 * first render of a prerendered page without a hash leaves the scroll alone, so the browser's own
 * restoration on reload and back keeps its place.
 */
export function ScrollToHash() {
  const { pathname, hash, key } = useLocation();
  const first = useRef(true);

  useEffect(() => {
    const initial = first.current;
    first.current = false;
    const reduced = prefersReducedMotion();
    if (!hash) {
      if (!initial) window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    const id = decodeURIComponent(hash.slice(1));
    let frame = 0;
    let tries = 0;
    const seek = () => {
      const el = document.getElementById(id);
      if (el) {
        const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-height")) || 64;
        const top = el.getBoundingClientRect().top + window.scrollY - nav;
        void animateScrollTo(top, reduced).then(() => {
          // Move focus to the section so keyboard users continue from there, not from the trigger.
          if (el.isConnected) el.focus({ preventScroll: true });
        });
      } else if (tries++ < 30) {
        frame = requestAnimationFrame(seek);
      }
    };
    frame = requestAnimationFrame(seek);
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, key]);

  return null;
}

export default function Layout({ children }: { children: ReactNode }) {
  useEffect(() => installGlow(), []);
  return (
    <>
      <a className="skip-to-content" href="#main">
        {ui.skipToContent}
      </a>
      <ScrollToHash />
      <Nav />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer />
    </>
  );
}

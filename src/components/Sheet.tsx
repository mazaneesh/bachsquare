import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, LazyMotion, animate, domMax, m, useMotionValue, usePresence, useTransform } from "motion/react";
import type { PanInfo } from "motion/react";
import { dialog, projectedOffset, reducedFade, sheet } from "../lib/motion.ts";
import { useReducedMotion } from "../lib/useReducedMotion.ts";

export type SheetProps = {
  open: boolean;
  onClose: () => void;
  presentation: "bottom" | "adaptive";
  labelledBy: string;
  children: ReactNode;
  initialFocusRef?: RefObject<HTMLElement | null>;
  returnFocusRef?: RefObject<HTMLElement | null>;
};

const BELOW_EDGE = 40;
const OFFSCREEN = 10000;
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useIsWide(enabled: boolean): boolean {
  const query = "(min-width: 768px)";
  const [wide, setWide] = useState(() => enabled && window.matchMedia(query).matches);
  useEffect(() => {
    if (!enabled) {
      setWide(false);
      return;
    }
    const mq = window.matchMedia(query);
    const onChange = () => setWide(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [enabled]);
  return wide;
}

type PanelProps = Omit<SheetProps, "open" | "presentation"> & { wide: boolean };

function Panel({ onClose, labelledBy, children, initialFocusRef, returnFocusRef, wide }: PanelProps) {
  const [isPresent, safeToRemove] = usePresence();
  const reduced = useReducedMotion();
  const mode: "sheet" | "dialog" | "fade" = reduced ? "fade" : wide ? "dialog" : "sheet";
  const panelRef = useRef<HTMLDivElement>(null);
  const heightRef = useRef(0);
  const entered = useRef(false);
  const opener = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const releaseVelocity = useRef<number | null>(null);

  const y = useMotionValue(wide ? 0 : OFFSCREEN);
  const progress = useMotionValue(0);
  const scrimOpacity = useTransform(() => {
    if (mode === "sheet") {
      const h = heightRef.current || 1;
      return Math.min(1, Math.max(0, 1 - y.get() / h));
    }
    return progress.get();
  });
  const panelOpacity = useTransform(() => (mode === "sheet" ? 1 : progress.get()));
  const panelScale = useTransform(() => (mode === "dialog" ? 0.96 + 0.04 * progress.get() : 1));

  /* Present and dismiss. The same motion value is animated from wherever it is, so toggling mid flight reverses. */
  useLayoutEffect(() => {
    const el = panelRef.current;
    if (el) heightRef.current = el.offsetHeight;
    const travel = heightRef.current + BELOW_EDGE;
    const first = !entered.current;
    entered.current = true;

    if (mode === "sheet") {
      /* First open: y starts parked at OFFSCREEN. set() would record that 10000 to travel step as
         velocity (hundreds of thousands of px/s) and launch the sheet off the top of the screen.
         jump() moves it without velocity, so the first present starts from rest like every later one. */
      if (first) y.jump(travel);
      progress.set(1);
      const velocity = first ? 0 : (releaseVelocity.current ?? y.getVelocity());
      releaseVelocity.current = null;
      const controls = animate(y, isPresent ? 0 : travel, {
        ...sheet,
        velocity,
        onComplete: () => {
          if (!isPresent) safeToRemove?.();
        },
      });
      return () => controls.stop();
    }

    y.set(0);
    const controls = animate(progress, isPresent ? 1 : 0, {
      ...(mode === "dialog" ? dialog : reducedFade),
      velocity: mode === "dialog" ? progress.getVelocity() : 0,
      onComplete: () => {
        if (!isPresent) safeToRemove?.();
      },
    });
    return () => controls.stop();
  }, [isPresent, mode, y, progress, safeToRemove]);

  /* Focus, inert background, scroll lock, Escape. Active only while present. */
  useEffect(() => {
    if (!isPresent) return;
    opener.current = (returnFocusRef?.current ?? (document.activeElement as HTMLElement | null)) || null;

    const root = document.getElementById("root");
    root?.setAttribute("inert", "");

    const body = document.body;
    const html = document.documentElement;
    const barWidth = window.innerWidth - html.clientWidth;
    const prevOverflow = html.style.overflow;
    const prevPadding = body.style.paddingRight;
    html.style.overflow = "hidden";
    if (barWidth > 0) {
      const current = parseFloat(getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${current + barWidth}px`;
    }

    const target =
      initialFocusRef?.current ??
      panelRef.current?.querySelector<HTMLElement>(FOCUSABLE) ??
      panelRef.current;
    target?.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      root?.removeAttribute("inert");
      html.style.overflow = prevOverflow;
      body.style.paddingRight = prevPadding;
      const back = returnFocusRef?.current ?? opener.current;
      if (back && document.contains(back)) back.focus({ preventScroll: true });
    };
  }, [isPresent]); // eslint-disable-line react-hooks/exhaustive-deps

  const trapTab = useCallback((event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const nodes = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (nodes.length === 0) {
      event.preventDefault();
      panelRef.current?.focus();
      return;
    }
    const first = nodes[0]!;
    const last = nodes[nodes.length - 1]!;
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }, []);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const height = heightRef.current;
    const projected = projectedOffset(y.get(), info.velocity.y);
    if (projected > height * 0.4) {
      releaseVelocity.current = info.velocity.y;
      onClose();
    } else if (mode === "fade") {
      y.set(0);
    } else {
      animate(y, 0, { ...sheet, velocity: info.velocity.y });
    }
  };

  const isBottom = !wide;

  return (
    <>
      <m.div
        aria-hidden="true"
        onClick={onClose}
        style={{
          opacity: scrimOpacity,
          background: "rgba(22, 19, 16, 0.32)",
          pointerEvents: isPresent ? "auto" : "none",
        }}
        className="fixed inset-0 z-60"
      />
      <div
        className={
          isBottom
            ? "pointer-events-none fixed inset-0 z-60 flex items-end justify-center"
            : "pointer-events-none fixed inset-0 z-60 flex items-center justify-center p-5"
        }
      >
        <m.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          tabIndex={-1}
          onKeyDown={trapTab}
          drag={isBottom ? "y" : false}
          dragConstraints={{ top: 0, bottom: OFFSCREEN }}
          dragElastic={{ top: 0.2, bottom: 0 }}
          dragMomentum={false}
          onDragEnd={onDragEnd}
          style={{
            y: isBottom ? y : 0,
            opacity: panelOpacity,
            scale: panelScale,
            marginBottom: isBottom ? -BELOW_EDGE : 0,
            paddingBottom: isBottom ? BELOW_EDGE : 0,
          }}
          className={
            isBottom
              ? "sheet-surface pointer-events-auto relative w-full max-w-[640px] rounded-t-sheet outline-none"
              : "sheet-surface sheet-surface-dialog pointer-events-auto relative w-full max-w-[520px] rounded-dialog outline-none"
          }
        >
          {isBottom && (
            <span
              aria-hidden="true"
              className="sheet-grabber absolute left-1/2 top-2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-rule"
            />
          )}
          <div
            className="max-h-[calc(100dvh-48px)] overflow-y-auto overscroll-contain px-6 pt-8"
            style={{ paddingBottom: isBottom ? "calc(24px + env(safe-area-inset-bottom))" : 24 }}
          >
            {children}
          </div>
        </m.div>
      </div>
    </>
  );
}

export default function Sheet({ open, presentation, ...rest }: SheetProps) {
  const wide = useIsWide(presentation === "adaptive");
  if (typeof document === "undefined") return null;
  return createPortal(
    <LazyMotion features={domMax} strict>
      <AnimatePresence>{open && <Panel key="sheet" wide={wide} {...rest} />}</AnimatePresence>
    </LazyMotion>,
    document.body,
  );
}

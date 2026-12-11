import type { Transition } from "motion/react";

/* Critically damped springs. stiffness = (2 pi / response)^2, damping = 4 pi zeta / response, mass 1. */
export const sheet: Transition = { type: "spring", stiffness: 322, damping: 36, mass: 1 };
export const dialog: Transition = { type: "spring", stiffness: 439, damping: 42, mass: 1 };
export const scrollField: Transition = { type: "spring", stiffness: 158, damping: 25, mass: 1 };

export const ease = [0.22, 1, 0.36, 1] as const;

/** Reduced motion equivalent for sheets and dialogs: opacity only, 150ms linear. */
export const reducedFade: Transition = { duration: 0.15, ease: "linear" };

/** UIScrollView.DecelerationRate.normal: the share of velocity kept each millisecond. */
export const decelerationRate = 0.998;

/**
 * Where a drag would end if it kept going, from release offset and velocity (px per second).
 * Sum of the geometric decay (Designing Fluid Interfaces, WWDC 2018): v / 1000 x d / (1 - d),
 * which is velocity x 0.499 s at the normal rate.
 */
export function projectedOffset(offset: number, velocity: number, rate: number = decelerationRate): number {
  return offset + ((velocity / 1000) * rate) / (1 - rate);
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

let cancelScroll: (() => void) | null = null;

/**
 * Scroll the window to y with a critically damped spring, response 0.5s. Instant when reduced is true.
 * A wheel, touch or key press from the user cancels it. The promise resolves when the scroll ends or is cancelled. No dependencies, so it costs no bundle.
 */
export function animateScrollTo(y: number, reduced: boolean = prefersReducedMotion()): Promise<void> {
  cancelScroll?.();
  const target = Math.max(0, Math.round(y));
  if (reduced) {
    window.scrollTo({ top: target, behavior: "auto" });
    return Promise.resolve();
  }
  let done: () => void = () => {};
  const finished = new Promise<void>((resolve) => {
    done = resolve;
  });
  const x0 = window.scrollY;
  const w = (2 * Math.PI) / 0.5;
  const a = x0 - target;
  const b = w * a; // initial velocity is zero
  const start = performance.now();
  let frame = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("keydown", stop);
    if (cancelScroll === stop) cancelScroll = null;
    done();
  };
  cancelScroll = stop;
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("keydown", stop);

  const tick = (now: number) => {
    const t = (now - start) / 1000;
    const x = target + (a + b * t) * Math.exp(-w * t);
    if (Math.abs(x - target) < 0.5 || t > 2) {
      window.scrollTo(0, target);
      stop();
      return;
    }
    window.scrollTo(0, x);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return finished;
}

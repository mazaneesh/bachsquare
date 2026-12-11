import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void): () => void {
  const mq = window.matchMedia(query);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const current = () => window.matchMedia(query).matches;
// The prerendered HTML assumes no preference, and hydration starts from the same value.
const prerendered = () => false;

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, current, prerendered);
}

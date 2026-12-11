import { useSyncExternalStore } from "react";
import { useLocation } from "react-router";

/**
 * The aria-current value for a nav item. Hash items get "location" only when the URL hash matches.
 * NavLink drops the attribute when the item's route is not active, and uses this value otherwise.
 */
export function currentFor(to: string, pathname: string, hash: string): "location" | "false" | undefined {
  const at = to.indexOf("#");
  if (at < 0) return undefined;
  return pathname === to.slice(0, at) && hash === to.slice(at) ? "location" : "false";
}

const never = () => () => {};

/**
 * useLocation for nav items. The prerendered HTML cannot know the URL hash, so the hash is empty
 * while the page hydrates and is filled in by the render that follows, which keeps aria-current on
 * hash items identical to the prerendered markup during hydration.
 */
export function useNavLocation(): { pathname: string; hash: string } {
  const { pathname, hash } = useLocation();
  const hydrated = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return { pathname, hash: hydrated ? hash : "" };
}

/**
 * The aria-current value for a nav item. Hash items get "location" only when the URL hash matches.
 * NavLink drops the attribute when the item's route is not active, and uses this value otherwise.
 */
export function currentFor(to: string, pathname: string, hash: string): "location" | "false" | undefined {
  const at = to.indexOf("#");
  if (at < 0) return undefined;
  return pathname === to.slice(0, at) && hash === to.slice(at) ? "location" : "false";
}

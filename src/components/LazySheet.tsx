import { lazy, Suspense, useEffect, useState } from "react";
import type { SheetProps } from "./Sheet.tsx";

const load = () => import("./Sheet.tsx");

/** React.lazy Sheet. Render it inside Suspense, or use LazySheet below. */
export const SheetLazy = lazy(load);

/** Start fetching the Sheet chunk. Call on pointerenter, focus or touchstart of a trigger, and on first form input focus. */
export function preloadSheet(): void {
  void load();
}

/** Drop in replacement for Sheet. Nothing is fetched until open is true for the first time. */
export default function LazySheet(props: SheetProps) {
  const [wanted, setWanted] = useState(props.open);
  useEffect(() => {
    if (props.open) setWanted(true);
  }, [props.open]);
  if (!wanted) return null;
  return (
    <Suspense fallback={null}>
      <SheetLazy {...props} />
    </Suspense>
  );
}

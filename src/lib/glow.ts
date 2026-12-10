/**
 * Pointer-follow highlight for any element with a data-glow attribute (see .surface-card in site.css).
 * One passive listener on the document, installed only on devices with a fine hovering pointer.
 * It writes --glow-x and --glow-y on the card under the pointer and sets data-glow-on while it is there.
 */
export function installGlow(): () => void {
  if (typeof window === "undefined" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    return () => {};
  }
  let current: HTMLElement | null = null;
  let frame = 0;
  let x = 0;
  let y = 0;

  const paint = () => {
    frame = 0;
    if (!current) return;
    const r = current.getBoundingClientRect();
    current.style.setProperty("--glow-x", `${Math.round(x - r.left)}px`);
    current.style.setProperty("--glow-y", `${Math.round(y - r.top)}px`);
    current.setAttribute("data-glow-on", "");
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    const target = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-glow]") : null;
    if (current && current !== target) current.removeAttribute("data-glow-on");
    current = target;
    if (!current) return;
    x = e.clientX;
    y = e.clientY;
    if (!frame) frame = requestAnimationFrame(paint);
  };
  const onLeave = () => {
    current?.removeAttribute("data-glow-on");
    current = null;
  };

  document.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onLeave);
  };
}

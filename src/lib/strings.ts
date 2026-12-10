/*
 * The hero background: three staves of five plucked strings on a canvas.
 * Loaded as its own chunk and started when the browser is idle (see Hero.tsx).
 *
 * Each string is a damped 1D wave on POINTS samples with fixed ends, stepped at a fixed 120 Hz.
 * A pointer or touch that crosses a string plucks it there. The pluck raises a narrow bump over a
 * few steps (fast attack), then lets go, so two half-height pulses travel to the ends, reflect and
 * die away. Near the pluck the line warms toward the accent and cools as the energy decays.
 */

const POINTS = 64;
const STEP = 1 / 120; // seconds per simulation step
const COURANT2 = 0.55; // (c dt / dx)^2, under 1 for stability. A pulse crosses the string in about 0.7 s.
const DAMPING = 0.0105; // velocity loss per step, about a 1.3 s ring
const SMOOTHING = 0.035; // extra loss on sharp bends, so high partials die first as on a real string
const ATTACK_STEPS = 4; // about 33 ms from touch to full pluck
const PLUCK_WIDTH = 26; // css px, the standard deviation of the pluck bump
const HEAT_DECAY = 0.968; // per step, how fast the accent tint cools
const SLEEP_EPSILON = 0.04; // px, below this everywhere the strings are at rest

const INK = [22, 19, 16] as const;
const ACCENT = [122, 46, 43] as const;
const BASE_ALPHA = 0.14;
const HOT_ALPHA = 0.62;

type Wave = {
  y: number; // rest position in css px
  u: Float32Array; // displacement now
  p: Float32Array; // displacement one step ago
  heat: Float32Array; // 0 to 1, drives the tint
  cooldown: number; // steps before this string can be plucked again by the same sweep
};

type Pluck = { wave: Wave; at: number; amp: number; left: number; delay: number };

export type StringsOptions = {
  /** Draw one static frame and attach no input listeners (reduced motion, save data). */
  still: boolean;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function startStrings(canvas: HTMLCanvasElement, host: HTMLElement, { still }: StringsOptions): () => void {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return () => {};

  const waves: Wave[] = [];
  for (let i = 0; i < 15; i++) {
    waves.push({
      y: 0,
      u: new Float32Array(POINTS),
      p: new Float32Array(POINTS),
      heat: new Float32Array(POINTS),
      cooldown: 0,
    });
  }
  const scratch = new Float32Array(POINTS);
  const queue: Pluck[] = [];

  let width = 0;
  let height = 0;
  let gap = 12; // distance between lines of a staff
  let dpr = 1;
  let sigma = 2; // pluck width in samples, from PLUCK_WIDTH and the sample spacing
  let onscreen = true;
  let visible = document.visibilityState === "visible";
  let running = false;
  let frame = 0;
  let last = 0;
  let carry = 0;
  let lastInput = 0;

  /* Layout: staves at fixed fractions of the hero height, line gap from the viewport width. */
  function layout() {
    const rect = host.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gap = Math.round(clamp(width * 0.011, 9, 15));
    sigma = clamp(PLUCK_WIDTH / (width / (POINTS - 1)), 1.3, 4.5);
    const wide = width >= 768;
    const centres = wide ? [0.2, 0.52, 0.84] : [0.16, 0.5, 0.86];
    waves.forEach((w, i) => {
      const staff = Math.floor(i / 5);
      const line = i % 5;
      w.y = Math.round(height * (centres[staff] ?? 0.5) + (line - 2) * gap) + 0.5;
    });
  }

  /* Simulation */
  function addBump(w: Wave, at: number, amount: number) {
    const lo = Math.max(1, Math.floor(at - sigma * 4));
    const hi = Math.min(POINTS - 2, Math.ceil(at + sigma * 4));
    for (let i = lo; i <= hi; i++) {
      const d = (i - at) / sigma;
      const g = amount * Math.exp(-0.5 * d * d);
      // Raise displacement now and one step ago by the same amount: shape without added velocity.
      w.u[i] = (w.u[i] ?? 0) + g;
      w.p[i] = (w.p[i] ?? 0) + g;
    }
  }

  function step() {
    for (let k = queue.length - 1; k >= 0; k--) {
      const q = queue[k];
      if (!q) continue;
      if (q.delay > 0) {
        q.delay--;
        continue;
      }
      addBump(q.wave, q.at, q.amp / ATTACK_STEPS);
      if (--q.left <= 0) queue.splice(k, 1);
    }
    for (const w of waves) {
      const { u, p, heat } = w;
      if (w.cooldown > 0) w.cooldown--;
      for (let i = 1; i < POINTS - 1; i++) {
        const ui = u[i] ?? 0;
        const pi = p[i] ?? 0;
        const lap = (u[i - 1] ?? 0) - 2 * ui + (u[i + 1] ?? 0);
        const lapPrev = (p[i - 1] ?? 0) - 2 * pi + (p[i + 1] ?? 0);
        scratch[i] = ui + (ui - pi) * (1 - DAMPING) + COURANT2 * lap + SMOOTHING * (lap - lapPrev);
      }
      for (let i = 1; i < POINTS - 1; i++) {
        p[i] = u[i] ?? 0;
        const next = scratch[i] ?? 0;
        u[i] = next;
        const e = Math.min(1, Math.abs(next) / (gap * 0.5));
        const h = (heat[i] ?? 0) * HEAT_DECAY;
        heat[i] = e > h ? e : h;
      }
    }
  }

  function energetic(): boolean {
    if (queue.length) return true;
    for (const w of waves) {
      for (let i = 1; i < POINTS - 1; i++) {
        if (Math.abs(w.u[i] ?? 0) > SLEEP_EPSILON || Math.abs((w.u[i] ?? 0) - (w.p[i] ?? 0)) > SLEEP_EPSILON * 0.5) return true;
        if ((w.heat[i] ?? 0) > 0.01) return true;
      }
    }
    return false;
  }

  function settleAll() {
    for (const w of waves) {
      w.u.fill(0);
      w.p.fill(0);
      w.heat.fill(0);
    }
  }

  /* Drawing */
  const colour = (t: number) => {
    const r = Math.round(INK[0] + (ACCENT[0] - INK[0]) * t);
    const g = Math.round(INK[1] + (ACCENT[1] - INK[1]) * t);
    const b = Math.round(INK[2] + (ACCENT[2] - INK[2]) * t);
    const a = BASE_ALPHA + (HOT_ALPHA - BASE_ALPHA) * t;
    return `rgba(${r},${g},${b},${a.toFixed(3)})`;
  };
  const restColour = colour(0);

  function draw() {
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.clearRect(0, 0, width, height);
    const dx = width / (POINTS - 1);
    for (const w of waves) {
      let hottest = 0;
      for (let i = 0; i < POINTS; i++) hottest = Math.max(hottest, w.heat[i] ?? 0);
      ctx!.beginPath();
      ctx!.moveTo(0, w.y);
      // Quadratic curves through the midpoints keep the line smooth between samples.
      for (let i = 1; i < POINTS - 1; i++) {
        const x = i * dx;
        const y = w.y + (w.u[i] ?? 0);
        const nx = (i + 1) * dx;
        const ny = w.y + (w.u[i + 1] ?? 0);
        ctx!.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
      }
      ctx!.lineTo(width, w.y);
      if (hottest > 0.01) {
        const grad = ctx!.createLinearGradient(0, 0, width, 0);
        for (let i = 0; i < POINTS; i += 2) grad.addColorStop(i / (POINTS - 1), colour(w.heat[i] ?? 0));
        grad.addColorStop(1, colour(w.heat[POINTS - 1] ?? 0));
        ctx!.strokeStyle = grad;
        ctx!.lineWidth = 1 + 0.4 * hottest;
      } else {
        ctx!.strokeStyle = restColour;
        ctx!.lineWidth = 1;
      }
      ctx!.stroke();
    }
  }

  /* Loop: runs only while on screen, the tab is visible and there is energy to show. */
  function tick(now: number) {
    frame = 0;
    if (!onscreen || !visible) {
      running = false;
      return;
    }
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    carry += elapsed;
    let n = 0;
    while (carry >= STEP && n < 6) {
      step();
      carry -= STEP;
      n++;
    }
    if (n === 6) carry = 0;
    draw();
    if (energetic()) {
      frame = requestAnimationFrame(tick);
    } else {
      settleAll();
      draw();
      running = false;
    }
  }

  function wake() {
    if (running || still || !onscreen || !visible) return;
    running = true;
    last = performance.now();
    carry = 0;
    frame = requestAnimationFrame(tick);
  }

  function pluck(w: Wave, x: number, amp: number, delay = 0) {
    // Nothing steps the queue while the hero is off screen or the tab is hidden, so drop the pluck
    // rather than let a long drag pile up bumps that would all land at once on return.
    if (width <= 0 || !onscreen || !visible) return;
    const at = clamp((x / width) * (POINTS - 1), 2, POINTS - 3);
    queue.push({ wave: w, at, amp, left: ATTACK_STEPS, delay });
    wake();
  }

  layout();
  draw();
  canvas.setAttribute("data-ready", "");

  const ro = new ResizeObserver(() => {
    const rect = host.getBoundingClientRect();
    if (Math.abs(rect.width - width) < 0.5 && Math.abs(rect.height - height) < 0.5) return;
    layout();
    draw();
  });
  ro.observe(host);

  // A DPR change with no CSS size change (a window moved to another display) needs a new backing store.
  let dprQuery: MediaQueryList | null = null;
  const onDpr = () => {
    layout();
    draw();
    watchDpr();
  };
  function watchDpr() {
    dprQuery?.removeEventListener("change", onDpr);
    dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    dprQuery.addEventListener("change", onDpr);
  }
  watchDpr();

  if (still) {
    return () => {
      ro.disconnect();
      dprQuery?.removeEventListener("change", onDpr);
    };
  }

  /* Input. Listeners sit on window so the content above the canvas keeps every event. */
  const maxAmp = () => Math.min(gap * 1.4, 18);

  // Crossing test between two points in canvas space. Plucks every string the segment crosses,
  // later crossings slightly later, so a fast sweep strums instead of striking all at once.
  function sweep(x0: number, y0: number, x1: number, y1: number, ms: number) {
    const dy = y1 - y0;
    if (dy === 0) return;
    const speed = Math.abs(dy) / Math.max(8, ms); // px per ms
    const strength = 1 - Math.exp(-speed / 0.7);
    const amp = Math.max(2, maxAmp() * strength) * Math.sign(dy);
    for (const w of waves) {
      if (w.cooldown > 0) continue;
      const a = y0 - w.y;
      const b = y1 - w.y;
      if ((a < 0 && b >= 0) || (a > 0 && b <= 0)) {
        const t = a / (a - b);
        const x = x0 + (x1 - x0) * t;
        if (x < 0 || x > width) continue;
        w.cooldown = 10;
        // The first move after a pause can span seconds. Cap the strum spread so a crossing never
        // waits (and keeps the loop running) for longer than a fast sweep would.
        pluck(w, x, amp, Math.round((t * Math.min(ms, 120)) / (STEP * 1000)));
      }
    }
  }

  const toLocal = (cx: number, cy: number) => {
    const r = canvas.getBoundingClientRect();
    return { x: cx - r.left, y: cy - r.top, inside: cy >= r.top && cy <= r.bottom };
  };

  let mouse: { x: number; y: number; t: number } | null = null;
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (!onscreen) {
      mouse = null;
      return;
    }
    const { x, y, inside } = toLocal(e.clientX, e.clientY);
    lastInput = e.timeStamp;
    if (mouse && (inside || (mouse.y >= 0 && mouse.y <= height))) sweep(mouse.x, mouse.y, x, y, e.timeStamp - mouse.t);
    mouse = { x, y, t: e.timeStamp };
  };
  const onPointerOut = (e: PointerEvent) => {
    if (!e.relatedTarget) mouse = null;
  };

  // Touch: a tap plucks the nearest string, a drag strums whatever it crosses, and a sideways
  // drag along a staff keeps exciting the line under the finger.
  const touches = new Map<number, { x: number; y: number; t: number; slide: number }>();
  const nearest = (y: number) => {
    let best: Wave | null = null;
    let d = Infinity;
    for (const w of waves) {
      const dd = Math.abs(y - w.y);
      if (dd < d) {
        d = dd;
        best = w;
      }
    }
    return { w: best, d };
  };
  const onTouchStart = (e: TouchEvent) => {
    if (!onscreen) return;
    for (const t of Array.from(e.changedTouches)) {
      const { x, y, inside } = toLocal(t.clientX, t.clientY);
      if (!inside) continue;
      lastInput = e.timeStamp;
      touches.set(t.identifier, { x, y, t: e.timeStamp, slide: 0 });
      const { w, d } = nearest(y);
      const reach = Math.max(14, gap * 1.2);
      if (w && d < reach) pluck(w, x, maxAmp() * 0.7 * (1 - d / (reach * 1.5)) * (y >= w.y ? 1 : -1));
    }
  };
  const onTouchMove = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      const prev = touches.get(t.identifier);
      if (!prev) continue;
      const { x, y } = toLocal(t.clientX, t.clientY);
      const ms = e.timeStamp - prev.t;
      lastInput = e.timeStamp;
      sweep(prev.x, prev.y, x, y, ms);
      const dx = x - prev.x;
      if (Math.abs(dx) > 3) {
        const { w, d } = nearest(y);
        if (w && d < gap * 0.6 && e.timeStamp - prev.slide > 45) {
          const amp = Math.min(maxAmp() * 0.55, Math.abs(dx) * 0.35 + 1.5) * (y >= w.y ? 1 : -1);
          pluck(w, x, amp);
          prev.slide = e.timeStamp;
        }
      }
      prev.x = x;
      prev.y = y;
      prev.t = e.timeStamp;
    }
  };
  const onTouchEnd = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) touches.delete(t.identifier);
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerout", onPointerOut, { passive: true });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: true });
  window.addEventListener("touchend", onTouchEnd, { passive: true });
  window.addEventListener("touchcancel", onTouchEnd, { passive: true });

  /* A faint sympathetic pluck now and then, so the staff is alive before anyone touches it. */
  let ambient = 0;
  const scheduleAmbient = () => {
    ambient = window.setTimeout(
      () => {
        if (onscreen && visible && performance.now() - lastInput > 2500) {
          const w = waves[Math.floor(Math.random() * waves.length)];
          if (w) pluck(w, width * (0.15 + Math.random() * 0.7), (1.2 + Math.random() * 1.1) * (Math.random() < 0.5 ? -1 : 1));
        }
        scheduleAmbient();
      },
      2800 + Math.random() * 2600,
    );
  };
  scheduleAmbient();

  const io = new IntersectionObserver(([entry]) => {
    onscreen = !!entry?.isIntersecting;
    if (onscreen) wake();
  });
  io.observe(host);
  const onVisibility = () => {
    visible = document.visibilityState === "visible";
    if (visible) wake();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(ambient);
    ro.disconnect();
    dprQuery?.removeEventListener("change", onDpr);
    io.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerout", onPointerOut);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("touchcancel", onTouchEnd);
  };
}

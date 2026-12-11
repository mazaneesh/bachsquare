import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { hero } from "../content/site.ts";
import { bachQuotes } from "../content/quotes.ts";
import { heroFormats, heroSizes, heroSrcSet, heroPath } from "../lib/hero.ts";
import Button from "./Button.tsx";

const base = import.meta.env.BASE_URL;
const mime = { avif: "image/avif", webp: "image/webp", jpg: "image/jpeg" } as const;

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

/**
 * Starts the strings background (the score behind the hero and the figures) after load, when the browser is idle, so it never competes with
 * the portrait for the first paint. The engine is its own chunk.
 */
function useStrings(
  hostRef: React.RefObject<HTMLElement | null>,
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  sound: SoundControl,
) {
  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const w = window as IdleWindow;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!conn?.saveData;
    let cancelled = false;
    let stop: (() => void) | undefined;
    let idleId = 0;
    let timer = 0;

    const start = () => {
      void import("../lib/strings.ts").then((m) => {
        if (cancelled) return;
        const strings = m.startStrings(canvas, host, { still, onNote: sound.note, onChord: sound.chord, onLine: sound.line, clock: sound.now, notesOn: sound.isOn });
        stop = strings.stop;
        sound.staves = strings;
      });
    };
    const whenIdle = () => {
      if (w.requestIdleCallback) idleId = w.requestIdleCallback(start, { timeout: 2500 });
      else timer = window.setTimeout(start, 300);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", whenIdle);
      if (idleId) w.cancelIdleCallback?.(idleId);
      clearTimeout(timer);
      stop?.();
      sound.staves = null;
    };
  }, [hostRef, canvasRef, sound]);
}

/* ------------------------------------------------------------------ */
/* Sound for the staves. Off by default and never remembered. The synth (src/lib/sound.ts) is its
   own chunk, fetched when the toggle is hovered, focused or touched. The AudioContext itself is made
   here, synchronously inside the press that turns sound on, and handed to the synth once its chunk
   is in: iOS Safari starts Web Audio only from inside a user gesture, before any await. */

type SoundModule = typeof import("../lib/sound.ts");
type Line = import("../lib/sound.ts").Line;
type Step = import("../lib/sound.ts").Step;
type SoundControl = {
  note: (hz: number, delay: number) => void;
  /** Plays the final chord, rolled, when a pointer crosses it. */
  chord: (hzs: number[], delay: number) => void;
  /** Plays a staff's notes, or a run from its clef, as music, for the strings engine, which draws the playhead. */
  line: (steps: Step[], from: { staff: number; clef: boolean }) => Line | null;
  now: () => number;
  isOn: () => boolean;
  /** Set by useStrings once the staves are running: plays or stops a run from a clef, and says
      whether a click at a viewport point would play a clef. */
  staves: { playClef: (staff: number) => void; clefAt: (cx: number, cy: number) => boolean } | null;
};
type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };
type SessionNavigator = Navigator & { audioSession?: { type: string } };

const soundLabels = { on: "Sound on", off: "Sound off" } as const;

let soundModule: Promise<SoundModule> | null = null;
const loadSound = () => (soundModule ??= import("../lib/sound.ts"));

type Primed = { ctx: AudioContext; media: HTMLAudioElement | null };
let primed: Primed | null = null;
/** The last note and the line sent to the synth, for the ?audiodebug=1 overlay. */
const played: { hz: number; staff: number; clef: boolean; line: Line | null } = { hz: 0, staff: -1, clef: false, line: null };

/** A looping silent WAV, 50 ms of 8 kHz 8 bit mono, as a data URL. */
function silentWav(): string {
  const n = 400;
  const bytes = new Uint8Array(44 + n).fill(128);
  const v = new DataView(bytes.buffer);
  const tag = (at: number, s: string) => {
    for (let i = 0; i < 4; i++) bytes[at + i] = s.charCodeAt(i);
  };
  tag(0, "RIFF");
  v.setUint32(4, 36 + n, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  tag(36, "data");
  v.setUint32(40, n, true);
  return `data:audio/wav;base64,${btoa(String.fromCharCode(...bytes))}`;
}

/** iOS before Safari 17 has no navigator.audioSession, and mutes Web Audio with the silent switch. */
const olderIos = () =>
  !("audioSession" in navigator) && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

const setSession = (type: string) => {
  const nav = navigator as SessionNavigator;
  try {
    if (nav.audioSession) nav.audioSession.type = type;
  } catch {
    /* not settable in this browser */
  }
};

/**
 * Call synchronously inside a user gesture. Makes the context once (or reuses it), resumes it and
 * plays one silent sample through it, which is what iOS needs to let it run. Asks for the playback
 * audio session, so the notes play like media and the silent switch does not mute them (Safari 17
 * and later). On older iOS it also starts a looping silent media element, which has the same effect
 * there. The element is never added to the page, so it stays out of the accessibility tree.
 */
function primeAudio(): Primed | null {
  setSession("playback");
  if (!primed) {
    const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
    if (!Ctor) return null;
    let ctx: AudioContext;
    try {
      ctx = new Ctor({ latencyHint: "interactive" });
    } catch {
      ctx = new Ctor();
    }
    let media: HTMLAudioElement | null = null;
    if (olderIos()) {
      media = new Audio(silentWav());
      media.loop = true;
      media.muted = false;
      media.volume = 0.01;
      media.setAttribute("playsinline", "");
    }
    primed = { ctx, media };
  }
  const { ctx, media } = primed;
  void ctx.resume().catch(() => {});
  try {
    const blip = ctx.createBufferSource();
    blip.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    blip.connect(ctx.destination);
    blip.start(0);
  } catch {
    /* a closed context */
  }
  void media?.play().catch(() => {});
  return primed;
}

/** Sound off: stop the context and the silent element, and give other apps their audio back. */
function quietAudio() {
  if (!primed) return;
  void primed.ctx.suspend().catch(() => {});
  primed.media?.pause();
  setSession("auto");
}

function useSound() {
  const [on, setOn] = useState(false);
  const onRef = useRef(false);
  const engine = useRef<import("../lib/sound.ts").Sound | null>(null);
  const mod = useRef<SoundModule | null>(null);

  // One object for the life of the hero. The strings engine calls it on every note and line.
  const [control] = useState<SoundControl>(() => ({
    note: (hz, delay) => {
      if (!onRef.current || !engine.current) return;
      engine.current.note(hz, delay);
      played.hz = hz;
    },
    chord: (hzs, delay) => {
      if (!onRef.current || !engine.current) return;
      engine.current.chord(hzs, delay);
      played.hz = hzs[0] ?? 0;
    },
    line: (steps, from) => {
      if (!onRef.current || !engine.current) return null;
      engine.current.stopLines();
      const line = engine.current.line(steps);
      played.staff = from.staff;
      played.clef = from.clef;
      played.line = line;
      return line;
    },
    now: () => engine.current?.now() ?? 0,
    isOn: () => onRef.current,
    staves: null,
  }));

  // Leaving the page stops a line that is playing.
  useEffect(() => () => engine.current?.stopLines(), []);

  // While sound is on, bring audio back after an iOS interruption (a call, Siri, a tab switch): on
  // the return to the tab, and inside the next touch or press, which runs before the staves' own
  // touch listener, so the tap that follows an interruption already sounds.
  useEffect(() => {
    if (!on) return;
    const wake = () => {
      if (primed && (primed.ctx.state !== "running" || primed.media?.paused)) primeAudio();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") wake();
    };
    const opts = { capture: true, passive: true } as const;
    window.addEventListener("touchstart", wake, opts);
    window.addEventListener("pointerdown", wake, opts);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("touchstart", wake, opts);
      window.removeEventListener("pointerdown", wake, opts);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [on]);

  const preload = () => {
    void loadSound().then((m) => {
      mod.current = m;
    });
  };

  const turnOn = (m: SoundModule, ctx: AudioContext) => {
    engine.current ??= m.createSound(ctx);
    onRef.current = true;
    setOn(true);
  };

  const toggle = () => {
    if (onRef.current) {
      onRef.current = false;
      setOn(false);
      engine.current?.stopLines();
      quietAudio();
      return;
    }
    // Inside the press, before anything is awaited.
    const p = primeAudio();
    if (!p) return;
    if (mod.current) turnOn(mod.current, p.ctx);
    else
      void loadSound().then((m) => {
        mod.current = m;
        turnOn(m, p.ctx);
      });
  };

  // Shift and Enter on the toggle, with sound on, plays the whole excerpt (or stops it) for keyboard
  // users, as a click on the first clef does.
  const preview = () => {
    if (!onRef.current || !engine.current) return;
    primeAudio();
    control.staves?.playClef(0);
  };

  return { on, control, toggle, preload, preview };
}

/** With ?audiodebug=1 only: the context state, sample rate, audio session, last note and what is playing, for testing on iOS. */
function playingText(): string {
  if (!played.line || played.line.done()) return "playing none";
  if (!played.clef) return `playing staff ${played.staff + 1}`;
  return played.staff === 0 ? "playing all" : `playing from staff ${played.staff + 1}`;
}

function AudioDebug() {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("audiodebug") !== "1") return;
    const show = () => {
      const c = primed?.ctx;
      const media = primed?.media;
      setText(
        [
          `context ${c?.state ?? "none"}`,
          `sampleRate ${c?.sampleRate ?? "none"}`,
          `audioSession ${(navigator as SessionNavigator).audioSession?.type ?? "unsupported"}`,
          `silent media ${media ? (media.paused ? "paused" : "playing") : "none"}`,
          `last note ${played.hz ? played.hz.toFixed(2) : "none"}`,
          playingText(),
        ].join("\n"),
      );
    };
    show();
    const id = window.setInterval(show, 250);
    return () => clearInterval(id);
  }, []);
  if (text === null) return null;
  return (
    <pre
      aria-hidden="true"
      style={{
        position: "fixed",
        left: 8,
        bottom: 8,
        zIndex: 9999,
        margin: 0,
        padding: "8px 10px",
        borderRadius: 8,
        background: "rgba(22,19,16,0.88)",
        color: "#f4efe6",
        font: "12px/1.4 ui-monospace, Menlo, monospace",
        whiteSpace: "pre",
        pointerEvents: "none",
      }}
    >
      {text}
    </pre>
  );
}

/* ------------------------------------------------------------------ */
/** A speaker drawn on a 20 px grid: the cone, and sound waves when on or a cross when off. */
function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false" className="sound-icon">
      <path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" fill="currentColor" />
      {on ? (
        <path d="M13 7.2a4 4 0 0 1 0 5.6M15.2 5a7 7 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      ) : (
        <path d="M13.2 7.8l4 4.4M17.2 7.8l-4 4.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      )}
    </svg>
  );
}

/** Placed by CSS on the staves: top right beside the portrait on phones, under it from 768px. */
function SoundToggle({ sound }: { sound: ReturnType<typeof useSound> }) {
  return (
    <button
      type="button"
      className="sound-toggle"
      aria-pressed={sound.on}
      onPointerEnter={sound.preload}
      onFocus={sound.preload}
      onTouchStart={sound.preload}
      onClick={sound.toggle}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.shiftKey) {
          e.preventDefault();
          sound.preview();
        }
      }}
    >
      <SpeakerIcon on={sound.on} />
      <span>{sound.on ? soundLabels.on : soundLabels.off}</span>
    </button>
  );
}

/** A pen loop around one word: slightly irregular, open-ended, overlapping where it started. */
function Ring() {
  return (
    <svg className="hook-ring" viewBox="0 0 220 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path
        pathLength={1}
        d="M184 22 C150 5 74 4 33 24 C6 38 3 78 39 98 C78 118 170 115 204 86 C224 66 214 31 170 17 C138 7 96 9 70 18"
      />
    </svg>
  );
}

/** Sets the Greek program letters in the display serif, the rest of the line in the body face. */
function ProgramLine({ text }: { text: string }) {
  // Each sentence is an inline-block, so a narrow screen breaks between them first. At large text
  // sizes a sentence wider than the line wraps inside itself.
  const sentences = text.split(/(?<=\.)\s+/);
  return (
    <>
      {sentences.map((sentence, k) => (
        <Fragment key={k}>
          {k > 0 && " "}
          <span className="hero-note-part">
            {sentence.split(/([\u0370-\u03ff]+)/u).map((part, i) =>
              i % 2 === 1 ? (
                <span key={i} className="hero-greek">
                  {part}
                </span>
              ) : (
                part
              ),
            )}
          </span>
        </Fragment>
      ))}
    </>
  );
}

/**
 * The portrait is a button. Each press shows the next remark from Bach in a glass speech bubble,
 * the quotation alone (his name is read to screen readers only).
 * The bubble is absolutely placed, so it never moves layout, and it is a polite live region, so
 * the remark is announced while focus stays on the button. Escape or a press outside closes it.
 */
function useBubble() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const figureRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node | null;
      if (t && (buttonRef.current?.contains(t) || bubbleRef.current?.contains(t))) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // From 768px the bubble is placed by measurement, so it never covers Bach's eyes or the headline.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const fig = figureRef.current;
      const btn = buttonRef.current;
      const bub = bubbleRef.current;
      if (fig && btn && bub) placeBubble(fig, btn, bub);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open, index]);

  const next = () => {
    setIndex((i) => (i + 1) % Math.max(1, bachQuotes.length));
    setOpen(true);
  };
  return { open, index, next, figureRef, buttonRef, bubbleRef };
}

/**
 * Wide screens. The first choice is above Bach's head, between the nav and the portrait, with the
 * tail pointing down at the face. When that space is too short for the remark, the bubble sits
 * below the face, over the coat. Either way it stays inside the portrait column and clear of the
 * copy column. Phones keep the CSS placement under the face. Layout values (offsetTop and so on)
 * are used for the portrait, so its press and hover transforms do not skew the result.
 */
function placeBubble(fig: HTMLElement, btn: HTMLElement, bub: HTMLElement) {
  const s = bub.style;
  if (!window.matchMedia("(min-width: 768px)").matches) {
    delete bub.dataset.place;
    s.removeProperty("width");
    s.removeProperty("--bub-x");
    s.removeProperty("--bub-y");
    s.removeProperty("--tail-x");
    return;
  }
  const copy = fig.parentElement?.querySelector<HTMLElement>(".hero-copy");
  const f = fig.getBoundingClientRect();
  // The floating nav capsule is fixed, so the room above the head is measured from its lower edge.
  const nav = document.querySelector(".nav-capsule");
  const navBottom = nav ? nav.getBoundingClientRect().bottom : 0;
  const img = { left: f.left + btn.offsetLeft, top: f.top + btn.offsetTop, width: btn.offsetWidth, height: btn.offsetHeight };
  const tail = 12;
  const minX = Math.max(12, img.left - 24);
  const maxX = (copy ? copy.getBoundingClientRect().left : window.innerWidth) - 16;
  const width = Math.max(200, Math.min(380, maxX - minX));
  s.width = `${width}px`;
  const height = bub.offsetHeight;
  const faceX = img.left + img.width * 0.55;
  const x = Math.min(Math.max(faceX - width / 2, minX), maxX - width);
  // The portrait has about 4 percent of plain paper above the wig. When the room is short, the
  // bubble may also cover the crown of the wig, down to 14 percent. The eyes sit at about 31 to 36.
  const room = (dip: number) => img.top + img.height * dip - tail - height;
  const fits = (top: number) => top >= navBottom + 8;
  const above = fits(room(0.04)) || fits(room(0.14));
  // Below the face it starts under the chin, and rises toward the mouth if the screen is short.
  const below = Math.max(img.top + img.height * 0.52 + tail, Math.min(img.top + img.height * 0.6 + tail, window.innerHeight - 12 - height));
  const y = above ? Math.max(room(0.04), navBottom + 8) : below;
  bub.dataset.place = above ? "above" : "below";
  s.setProperty("--bub-x", `${Math.round(x - f.left)}px`);
  s.setProperty("--bub-y", `${Math.round(y - f.top)}px`);
  s.setProperty("--tail-x", `${Math.round(Math.min(Math.max(faceX - x - 9, 20), width - 38))}px`);
}

/**
 * The hero and, after it, the section passed as children (the figures band, Home.tsx). Both sit in
 * one score area: the strings canvas runs behind the two, staves 1 to 3 behind the hero and staff 4
 * behind the figures, while each stays its own section.
 */
export default function Hero({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sound = useSound();
  useStrings(ref, canvasRef, sound.control);
  const jpg = "jpg" as const;
  const bubble = useBubble();
  const bubbleId = useId();
  const portraitId = useId();
  const quote = bubble.index >= 0 ? bachQuotes[bubble.index] : undefined;

  const at = hero.headline.lastIndexOf(hero.circled);
  const before = at >= 0 ? hero.headline.slice(0, at) : hero.headline;
  const after = at >= 0 ? hero.headline.slice(at + hero.circled.length) : "";

  return (
    <div ref={ref} className="score">
      <canvas ref={canvasRef} className="strings" aria-hidden="true" />
      <section id="top" tabIndex={-1} className="hero">
        <div className="page-container hero-grid">
          <div ref={bubble.figureRef} className="hero-figure">
            {/* The button's name replaces the image alt, so the portrait is described separately. */}
            <span id={portraitId} hidden>
              {hero.markAlt}
            </span>
            <button
              ref={bubble.buttonRef}
              type="button"
              className="hero-portrait"
              aria-label={hero.portraitButton}
              aria-describedby={portraitId}
              aria-expanded={bubble.open}
              aria-controls={bubbleId}
              onClick={(e) => {
                // A press on a clef that shows through the portrait plays the score instead (strings.ts).
                if (e.detail > 0 && sound.control.staves?.clefAt(e.clientX, e.clientY)) return;
                bubble.next();
              }}
            >
              <picture>
                {heroFormats
                  .filter((f) => f !== jpg)
                  .map((f) => (
                    <source key={f} type={mime[f]} srcSet={heroSrcSet(base, f)} sizes={heroSizes} />
                  ))}
                <img
                  className="hero-mark"
                  src={`${base}${heroPath(720, jpg)}`}
                  srcSet={heroSrcSet(base, jpg)}
                  sizes={heroSizes}
                  width={960}
                  height={1200}
                  alt={hero.markAlt}
                  fetchPriority="high"
                  decoding="async"
                />
              </picture>
            </button>
            <div
              ref={bubble.bubbleRef}
              id={bubbleId}
              role="status"
              aria-live="polite"
              className="bach-bubble"
              data-open={bubble.open ? "" : undefined}
            >
              {quote && (
                // Only the remark, in curly marks with the opening one hung in the margin. The speaker is
                // the portrait itself, so his name is for screen readers only.
                <p key={bubble.index} className="bach-quote">
                  <span className="quote-open">{"\u201C"}</span>
                  {quote.text}
                  {"\u201D"}
                  <span className="sr-only"> {quote.author}</span>
                </p>
              )}
            </div>
          </div>
          <div className="hero-copy">
            {/* The ringed word is an inline-block, which splits the accessible name ("hear ."), so
                assistive tech gets the sentence as one string and the styled copy is hidden from it. */}
            <h1 className="hero-hook">
              <span className="sr-only">{hero.headline}</span>
              <span aria-hidden="true">
                {before}
                {at >= 0 && (
                  <span className="hook-word">
                    {hero.circled}
                    <Ring />
                  </span>
                )}
                {after}
                <sup className="hook-mark">{hero.footnoteMarker}</sup>
              </span>
            </h1>
            <p className="rise hero-subhead" style={{ "--i": 1 } as React.CSSProperties}>
              {hero.subhead}
            </p>
            <div className="rise hero-actions" style={{ "--i": 2 } as React.CSSProperties}>
              <Button action={hero.primary} />
              <Button action={hero.secondary} variant="secondary" />
            </div>
            <p className="rise hero-note" style={{ "--i": 3 } as React.CSSProperties}>
              <ProgramLine text={hero.note} />
            </p>
            <div className="rise hero-footnote text-small" style={{ "--i": 4 } as React.CSSProperties}>
              <p>{hero.footnote}</p>
            </div>
          </div>
          <SoundToggle sound={sound} />
          <AudioDebug />
        </div>
      </section>
      {children}
    </div>
  );
}

/*
 * The staves' voice: a small Web Audio synth, loaded only when the visitor first turns sound on
 * (Hero.tsx). No audio files and no libraries.
 *
 * Each note is one oscillator with a warm, cello-like harmonic spectrum (a sawtooth with its upper
 * partials rolled off faster), through a low-pass filter that closes after the attack, so a note
 * starts bright and settles dark, as a plucked or briefly bowed string does. Fast attack, then an
 * exponential decay of 0.7 to 1.2 s (low notes ring longer).
 *
 * Two ways to play. note: one note at once, for a pointer or finger crossing a notehead. line: a
 * staff's notes in order, as music, one sixteenth apart on the AudioContext clock (never timers), so
 * the tempo is steady; a line's notes are a touch softer, start a little rounder and ring LEGATO
 * times longer, so they run into each other as a cello's do. A line may be one staff or, from a
 * clef, the whole excerpt (128 notes, about 27 s); every note of it is scheduled at once, up front.
 * A line can be stopped: notes not yet begun are cancelled, so none of a long run sounds after the
 * stop, and the ones sounding fade out over a few tens of milliseconds.
 *
 * At most eight voices sound at any moment; when a ninth begins, the oldest one sounding then is
 * released early. Only notes sounding at that moment count, never the later notes of a line. A master gain of 0.25 feeds a gentle compressor, so a fast sweep never clips.
 *
 * The AudioContext is made by Hero.tsx inside the press that turns sound on (iOS Safari leaves a
 * context made after an await suspended for good) and handed in here.
 */

const MAX_VOICES = 8;
const MASTER = 0.25;
const PEAK = 0.55; // envelope peak of one note
const ATTACK = 0.008;
const KNEE = 0.12; // the fast first decay ends here, at SETTLE of the peak
const SETTLE = 0.45;
const FLOOR = 0.0005;
const LINE_PEAK = 0.85; // a line's notes, relative to a single note, as several overlap
const LINE_ATTACK = 0.014;
const LEGATO = 1.25; // a line's notes ring this much longer
const LEAD = 0.06; // seconds from the press to a line's first onset
const FADE = 0.03; // time constant of the fade when a line is stopped

/** Crotchet = 72, four sixteenths to the beat: about 208 ms a note. */
export const SIXTEENTH = 60 / 72 / 4;

const SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Equal temperament from a scientific pitch name, A4 = 440 Hz (G2 = 98.00 Hz). */
export function hzOf(name: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name.trim());
  if (!m) return 0;
  const alter = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  const midi = 12 * (Number(m[3]) + 1) + (SEMITONE[m[1] ?? "C"] ?? 0) + alter;
  return 440 * 2 ** ((midi - 69) / 12);
}

/** A line being played: its first onset on the audio clock, its step and length, and a stop. */
export type Line = {
  t0: number;
  step: number;
  count: number;
  stop: () => void;
  /** True once the line was stopped or its last note has begun and faded. */
  done: () => boolean;
};

export type Sound = {
  /** Plays one note of the given pitch, after an optional delay in seconds. */
  note: (hz: number, delay?: number) => void;
  /** Plays the pitches in order, step seconds apart, from a moment after now. Null if nothing to play. */
  line: (hzs: readonly number[], step?: number) => Line | null;
  /** Stops every line playing. */
  stopLines: () => void;
  /** The audio clock, as heard: the context time of the sample now leaving the speaker. */
  now: () => number;
  resume: () => Promise<void>;
  suspend: () => Promise<void>;
};

type Voice = {
  osc: OscillatorNode;
  lp: BiquadFilterNode;
  env: GainNode;
  start: number;
  end: number;
  peak: number;
  attack: number;
  dur: number;
};

const durOf = (hz: number) => Math.min(1.2, Math.max(0.7, 1.35 - hz / 700));

/** A voice's envelope value at context time t, as scheduled in voice(). */
function level(v: Voice, t: number): number {
  const s = t - v.start;
  if (s <= 0) return 0;
  if (s < v.attack) return (v.peak * s) / v.attack;
  if (s < KNEE) return v.peak * SETTLE ** ((s - v.attack) / (KNEE - v.attack));
  if (s < v.dur) return v.peak * SETTLE * (FLOOR / (v.peak * SETTLE)) ** ((s - KNEE) / (v.dur - KNEE));
  return 0;
}

/** Must be given a context made inside a user gesture (Hero.tsx), or the browser keeps it suspended. */
export function createSound(ctx: AudioContext): Sound {
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 12;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.25;
  const master = ctx.createGain();
  master.gain.value = MASTER;
  master.connect(comp);
  comp.connect(ctx.destination);

  // Harmonic amplitudes: sawtooth-like 1/n, with an extra roll-off above the sixth partial.
  const N = 24;
  const real = new Float32Array(N);
  const imag = new Float32Array(N);
  for (let n = 1; n < N; n++) imag[n] = (1 / n) * (n > 6 ? Math.exp(-(n - 6) / 5) : 1) * (n === 2 ? 0.8 : 1);
  const wave = ctx.createPeriodicWave(real, imag);

  const voices: Voice[] = [];

  const drop = (v: Voice) => {
    const k = voices.indexOf(v);
    if (k >= 0) voices.splice(k, 1);
  };
  const unplug = (v: Voice) => {
    v.osc.disconnect();
    v.lp.disconnect();
    v.env.disconnect();
    drop(v);
  };

  /** Fades a voice out from time at, from the level its envelope has then. */
  function release(v: Voice, at: number, tau = 0.015) {
    const g = v.env.gain;
    g.cancelScheduledValues(at);
    g.setValueAtTime(Math.max(FLOOR, level(v, at)), at);
    g.setTargetAtTime(0, at, tau);
    try {
      v.osc.stop(at + tau * 8);
    } catch {
      /* already stopped */
    }
    v.end = at + tau * 8;
  }

  /** Cancels a voice that has not begun: it never sounds. */
  function cancel(v: Voice) {
    try {
      v.osc.stop(0);
    } catch {
      /* already stopped */
    }
    unplug(v);
  }

  function ensureRunning() {
    // iOS moves a context to "interrupted" or "suspended" after a call, Siri or a tab switch. Ask
    // for it back; what is scheduled now sounds as soon as it runs again.
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
  }

  function voice(hz: number, t: number, gain: number, attack: number, stretch: number): Voice {
    for (let i = voices.length - 1; i >= 0; i--) if ((voices[i]?.end ?? 0) <= ctx.currentTime) voices.splice(i, 1);
    // The voices sounding at t, oldest first. Notes scheduled later than t do not count.
    const busy = voices.filter((v) => v.start <= t && v.end > t).sort((a, b) => a.start - b.start);
    for (let i = 0; i <= busy.length - MAX_VOICES; i++) {
      const old = busy[i];
      if (old) release(old, t);
    }

    const dur = durOf(hz) * stretch;
    const peak = PEAK * gain;

    const osc = ctx.createOscillator();
    osc.setPeriodicWave(wave);
    osc.frequency.value = hz;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 0.6;
    lp.frequency.setValueAtTime(Math.min(hz * 9, 5200), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(hz * 2.4, 320), t + 0.4);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(peak, t + attack);
    env.gain.exponentialRampToValueAtTime(peak * SETTLE, t + KNEE);
    env.gain.exponentialRampToValueAtTime(FLOOR, t + dur);

    osc.connect(lp);
    lp.connect(env);
    env.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
    const v: Voice = { osc, lp, env, start: t, end: t + dur + 0.05, peak, attack, dur };
    voices.push(v);
    osc.onended = () => unplug(v);
    return v;
  }

  function note(hz: number, delay = 0) {
    if (ctx.state === "closed" || !(hz > 0)) return;
    ensureRunning();
    voice(hz, ctx.currentTime + Math.max(0, delay), 1, ATTACK, 1);
  }

  const lines = new Set<{ stop: () => void }>();

  function line(hzs: readonly number[], step = SIXTEENTH): Line | null {
    if (ctx.state === "closed") return null;
    const pitches = hzs.filter((hz) => hz > 0);
    if (!pitches.length) return null;
    ensureRunning();
    const t0 = ctx.currentTime + LEAD;
    const own = pitches.map((hz, i) => voice(hz, t0 + i * step, LINE_PEAK, LINE_ATTACK, LEGATO));
    const last = own[own.length - 1];
    let stopped = false;
    const handle = {
      stop: () => {
        if (stopped) return;
        stopped = true;
        lines.delete(handle);
        const now = ctx.currentTime;
        for (const v of own) {
          if (v.end <= now) continue;
          if (v.start > now) cancel(v);
          else release(v, now, FADE);
        }
      },
    };
    lines.add(handle);
    return {
      t0,
      step,
      count: pitches.length,
      stop: handle.stop,
      done: () => stopped || !last || ctx.currentTime >= last.end,
    };
  }

  return {
    note,
    line,
    stopLines: () => [...lines].forEach((l) => l.stop()),
    now: () => ctx.currentTime - (ctx.outputLatency || 0),
    resume: () => ctx.resume(),
    suspend: () => ctx.suspend(),
  };
}

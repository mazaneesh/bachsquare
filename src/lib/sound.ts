/*
 * The staves' voice: a small Web Audio synth, loaded only when the visitor first turns sound on
 * (Hero.tsx). No audio files and no libraries.
 *
 * Each note is one oscillator with a warm, cello-like harmonic spectrum (a sawtooth with its upper
 * partials rolled off faster), through a low-pass filter that closes after the attack, so a note
 * starts bright and settles dark, as a plucked or briefly bowed string does. Fast attack, then an
 * exponential decay of 0.7 to 1.2 s (low notes ring longer).
 *
 * The staves play a beamed group of four at a time, as a lightly rolled chord: the distinct pitches
 * of the group, low to high, ROLL seconds apart, so it is heard as one harmony and not as a flam.
 * The bass voice is a little stronger than the upper ones. Every voice of a chord is scaled so the
 * summed envelopes never rise above the peak of one single note, so a chord is never louder than a
 * note was and meets the compressor no harder. At most eight voices sound at once, enough for two
 * overlapping chords; the oldest is released early when a ninth starts. A master gain of 0.25
 * feeds a gentle compressor, so a fast sweep across a bar never clips.
 *
 * The AudioContext is made by Hero.tsx inside the press that turns sound on (iOS Safari leaves a
 * context made after an await suspended for good) and handed in here.
 */
import { score } from "../content/score.ts";

const MAX_VOICES = 8;
const MASTER = 0.25;
const PEAK = 0.55; // envelope peak of one single note
const ROLL = 0.03; // seconds between the onsets of a chord, low to high
const BASS = 1; // relative weight of the lowest voice of a chord
const UPPER = 0.8; // and of the voices above it
const ATTACK = 0.008;
const KNEE = 0.12; // the fast first decay ends here, at SETTLE of the peak
const SETTLE = 0.45;

const SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Equal temperament from a scientific pitch name, A4 = 440 Hz (G2 = 98.00 Hz). */
export function hzOf(name: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name.trim());
  if (!m) return 0;
  const alter = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  const midi = 12 * (Number(m[3]) + 1) + (SEMITONE[m[1] ?? "C"] ?? 0) + alter;
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Bar 1 in its beamed groups, for the keyboard preview (Shift and Enter on the sound toggle). */
export const firstBarGroups: number[][] = [];
{
  const bar = (score.bars[0] ?? []).map(hzOf);
  for (let i = 0; i < bar.length; i += score.beatsPerGroup) firstBarGroups.push(bar.slice(i, i + score.beatsPerGroup));
}

export type Sound = {
  /** Plays the distinct pitches given as a rolled chord, low to high, after an optional delay in seconds. */
  chord: (hzs: readonly number[], delay?: number) => void;
  resume: () => Promise<void>;
  suspend: () => Promise<void>;
};

type Voice = { osc: OscillatorNode; env: GainNode; end: number };

const durOf = (hz: number) => Math.min(1.2, Math.max(0.7, 1.35 - hz / 700));

/** One note's envelope at time t after its onset, relative to its peak (the curve play schedules). */
function envelope(t: number, dur: number): number {
  if (t <= 0) return 0;
  if (t < ATTACK) return t / ATTACK;
  if (t < KNEE) return SETTLE ** ((t - ATTACK) / (KNEE - ATTACK));
  if (t < dur) return SETTLE * (0.0005 / (PEAK * SETTLE)) ** ((t - KNEE) / (dur - KNEE));
  return 0;
}

/** The gain for each voice of a chord, so the summed envelopes peak no higher than one note. */
function voicing(hzs: readonly number[]): number[] {
  const w = hzs.map((_, i) => (i === 0 ? BASS : UPPER));
  let top = 0;
  const span = ROLL * (hzs.length - 1) + KNEE;
  for (let t = 0; t <= span; t += 0.001) {
    let sum = 0;
    hzs.forEach((hz, i) => (sum += (w[i] ?? 0) * envelope(t - i * ROLL, durOf(hz))));
    top = Math.max(top, sum);
  }
  const k = top > 1 ? 1 / top : 1;
  return w.map((x) => x * k);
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

  function release(v: Voice, at: number) {
    v.env.gain.cancelScheduledValues(at);
    v.env.gain.setTargetAtTime(0, at, 0.015);
    try {
      v.osc.stop(at + 0.1);
    } catch {
      /* already stopped */
    }
    v.end = at + 0.1;
  }

  function play(hz: number, t: number, gain: number) {
    for (let i = voices.length - 1; i >= 0; i--) if ((voices[i]?.end ?? 0) <= ctx.currentTime) voices.splice(i, 1);
    while (voices.length >= MAX_VOICES) {
      const oldest = voices.shift();
      if (oldest) release(oldest, t);
    }

    const dur = durOf(hz);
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
    env.gain.linearRampToValueAtTime(peak, t + ATTACK);
    env.gain.exponentialRampToValueAtTime(peak * SETTLE, t + KNEE);
    env.gain.exponentialRampToValueAtTime(0.0005, t + dur);

    osc.connect(lp);
    lp.connect(env);
    env.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
    const v: Voice = { osc, env, end: t + dur + 0.05 };
    voices.push(v);
    osc.onended = () => {
      osc.disconnect();
      lp.disconnect();
      env.disconnect();
      const k = voices.indexOf(v);
      if (k >= 0) voices.splice(k, 1);
    };
  }

  function chord(hzs: readonly number[], delay = 0) {
    if (ctx.state === "closed") return;
    // iOS moves a context to "interrupted" or "suspended" after a call, Siri or a tab switch. Ask
    // for it back; what is scheduled now sounds as soon as it runs again.
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
    // A unison in the group (B3 D3 B3 D3) sounds once: two copies of one pitch only comb-filter.
    const distinct = new Map<number, number>();
    for (const hz of hzs) if (hz > 0) distinct.set(Math.round(hz * 100), hz);
    const notes = [...distinct.values()].sort((a, b) => a - b);
    if (!notes.length) return;
    const gains = voicing(notes);
    const t = ctx.currentTime + Math.max(0, delay);
    notes.forEach((hz, i) => play(hz, t + i * ROLL, gains[i] ?? 0));
  }

  return {
    chord,
    resume: () => ctx.resume(),
    suspend: () => ctx.suspend(),
  };
}

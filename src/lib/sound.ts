/*
 * The staves' voice: a small Web Audio synth, loaded only when the visitor first turns sound on
 * (Hero.tsx). No audio files and no libraries.
 *
 * Each note is one oscillator with a warm, cello-like harmonic spectrum (a sawtooth with its upper
 * partials rolled off faster), through a low-pass filter that closes after the attack, so a note
 * starts bright and settles dark, as a plucked or briefly bowed string does. Fast attack, then an
 * exponential decay of 0.7 to 1.2 s (low notes ring longer). At most six notes sound at once; the
 * oldest is released early when a seventh starts. A master gain of 0.25 feeds a gentle compressor,
 * so a fast sweep across a bar never clips.
 */
import { score } from "../content/score.ts";

const MAX_VOICES = 6;
const MASTER = 0.25;

const SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Equal temperament from a scientific pitch name, A4 = 440 Hz (G2 = 98.00 Hz). */
export function hzOf(name: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name.trim());
  if (!m) return 0;
  const alter = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  const midi = 12 * (Number(m[3]) + 1) + (SEMITONE[m[1] ?? "C"] ?? 0) + alter;
  return 440 * 2 ** ((midi - 69) / 12);
}

/** The pitches of bar 1, for the keyboard preview (Shift and Enter on the sound toggle). */
export const firstBar = (score.bars[0] ?? []).map(hzOf);

export type Sound = {
  /** Plays one note of the given pitch, after an optional delay in seconds. */
  play: (hz: number, delay?: number, velocity?: number) => void;
  resume: () => Promise<void>;
  suspend: () => Promise<void>;
};

type Voice = { osc: OscillatorNode; env: GainNode; end: number };

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

/** Must be called from a user gesture (the sound toggle), or the browser keeps the context suspended. */
export function createSound(): Sound | null {
  const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
  if (!Ctor) return null;
  const ctx = new Ctor({ latencyHint: "interactive" });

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

  function play(hz: number, delay = 0, velocity = 1) {
    if (!(hz > 0) || ctx.state !== "running") return;
    const t = ctx.currentTime + Math.max(0, delay);
    for (let i = voices.length - 1; i >= 0; i--) if ((voices[i]?.end ?? 0) <= ctx.currentTime) voices.splice(i, 1);
    while (voices.length >= MAX_VOICES) {
      const oldest = voices.shift();
      if (oldest) release(oldest, t);
    }

    const dur = Math.min(1.2, Math.max(0.7, 1.35 - hz / 700));
    const peak = 0.55 * Math.min(1, Math.max(0.2, velocity));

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
    env.gain.linearRampToValueAtTime(peak, t + 0.008);
    env.gain.exponentialRampToValueAtTime(peak * 0.45, t + 0.12);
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

  return {
    play,
    resume: () => ctx.resume(),
    suspend: () => ctx.suspend(),
  };
}

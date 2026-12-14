"use client";

// Loud in-app alarm, synthesized with Web Audio (no sound file needed).
// Browsers only allow sound after the user has tapped/clicked the page once, so
// unlockAudio() is wired to the first interaction and playAlarm() is best-effort after that.

const KEY = "fc-sound"; // "off" = muted; anything else = on

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

export function soundOn() {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
}

// Call once on mount: the first tap/key anywhere unlocks audio for the rest of the visit.
export function unlockAudio() {
  const unlock = () => {
    const c = audio();
    if (!c) return;
    if (c.state === "suspended") c.resume().catch(() => {});
    // A silent blip is what iOS needs to really unlock.
    const o = c.createOscillator();
    const g = c.createGain();
    g.gain.value = 0;
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + 0.01);
    if (c.state === "running") {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    }
  };
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("keydown", unlock, true);
  return () => {
    window.removeEventListener("pointerdown", unlock, true);
    window.removeEventListener("keydown", unlock, true);
  };
}

let lastPlayed = 0;

// ~3 s alarm: three bursts of a bright two-tone beep, pushed through a compressor so it's as loud as possible without clipping.
export async function playAlarm({ force = false } = {}) {
  if (!force && !soundOn()) return false;
  if (Date.now() - lastPlayed < 4000) return true; // don't overlap with itself
  const c = audio();
  if (!c) return false;
  if (c.state === "suspended") await c.resume().catch(() => {});
  if (c.state !== "running") return false;
  lastPlayed = Date.now();

  const out = c.createDynamicsCompressor();
  out.threshold.value = -10;
  out.ratio.value = 12;
  const master = c.createGain();
  master.gain.value = 1;
  out.connect(master).connect(c.destination);

  const beep = (start: number, freq: number, length: number) => {
    for (const [type, gain] of [
      ["square", 0.5],
      ["sawtooth", 0.25],
    ] as const) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(gain, start + 0.01);
      g.gain.setValueAtTime(gain, start + length - 0.03);
      g.gain.linearRampToValueAtTime(0, start + length);
      o.connect(g).connect(out);
      o.start(start);
      o.stop(start + length + 0.02);
    }
  };

  const t = c.currentTime + 0.05;
  for (let burst = 0; burst < 3; burst++) {
    const b = t + burst * 1;
    beep(b, 988, 0.14);
    beep(b + 0.17, 1319, 0.14);
    beep(b + 0.34, 988, 0.14);
    beep(b + 0.51, 1319, 0.24);
  }
  return true;
}

"use client";

// Loud in-app alarm, synthesized with Web Audio (no sound file needed).
// Browsers only allow sound after the user has tapped/clicked the page once, so
// unlockAudio() is wired to the first interaction and playAlarm() is best-effort after that.

const KEY = "fc-sound"; // "off" = muted; anything else = on
const VIBRATE_KEY = "fc-vibrate"; // same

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

function pref(key: string) {
  try {
    return localStorage.getItem(key) !== "off";
  } catch {
    return true;
  }
}
function setPref(key: string, on: boolean) {
  try {
    localStorage.setItem(key, on ? "on" : "off");
  } catch {}
}

export const soundOn = () => pref(KEY);
export const setSoundOn = (on: boolean) => setPref(KEY, on);
export const vibrateOn = () => pref(VIBRATE_KEY);
export const setVibrateOn = (on: boolean) => setPref(VIBRATE_KEY, on);

// --- Vibration -------------------------------------------------------------------------------
// Works on Android phones. iPhones don't let web pages vibrate at all: there the reminder
// notification itself buzzes (per the phone's Sounds & Haptics settings).

export function isIPhone() {
  return typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
}

export function canVibrate() {
  // Desktop Chrome has navigator.vibrate too, but no motor: only offer it on touch phones/tablets.
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function" && matchMedia("(pointer: coarse)").matches && !isIPhone();
}

// buzz-buzz-BUZZZ, twice, in time with the chime.
const PATTERN = [450, 120, 450, 120, 900, 700, 450, 120, 450, 120, 900];
let lastBuzz = 0;

export function buzz({ force = false } = {}) {
  if (!canVibrate() || (!force && !vibrateOn())) return false;
  if (document.visibilityState !== "visible") return false; // phones ignore it from a background tab
  if (!force && Date.now() - lastBuzz < 4000) return true; // don't restart mid-pattern
  lastBuzz = Date.now();
  try {
    return navigator.vibrate(PATTERN); // false = blocked (the page hasn't been tapped yet)
  } catch {
    return false;
  }
}

// Everything a due card does to get your attention: vibrate + chime (each per its own switch).
export function alertUser() {
  buzz();
  return playAlarm();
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
  // Creating the AudioContext is slow (it starts the audio engine). Do it while the page is idle,
  // so the first tap only has to resume it, instead of stalling whatever was tapped.
  // (It starts suspended: browsers still need the tap to let it play.)
  const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 1200));
  const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
  const prewarm = idle(() => audio());
  return () => {
    cancelIdle(prewarm);
    window.removeEventListener("pointerdown", unlock, true);
    window.removeEventListener("keydown", unlock, true);
  };
}

let lastPlayed = 0;

// ~3.5 s chime: a rising bell arpeggio (E major), played twice, with a soft echo.
// Each note is a few sine "partials" like a real bell: bright strike, then a natural fade.
// A compressor lifts the overall loudness without distortion.
export async function playAlarm({ force = false } = {}) {
  if (!force && !soundOn()) return false;
  if (Date.now() - lastPlayed < 4000) return true; // don't overlap with itself
  const c = audio();
  if (!c) return false;
  if (c.state === "suspended") await c.resume().catch(() => {});
  if (c.state !== "running") return false;
  lastPlayed = Date.now();

  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 6;
  comp.ratio.value = 8;
  comp.attack.value = 0.003;
  comp.release.value = 0.2;
  const master = c.createGain();
  master.gain.value = 1.15; // as loud as it goes without distorting (peak ≈ -0.4 dBFS)
  comp.connect(master).connect(c.destination);

  // Short echo for a fuller, room-like ring.
  const echo = c.createDelay();
  echo.delayTime.value = 0.19;
  const feedback = c.createGain();
  feedback.gain.value = 0.28;
  const tone = c.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 3500;
  echo.connect(tone).connect(feedback).connect(echo);
  tone.connect(comp);

  const bus = c.createGain();
  bus.connect(comp);
  bus.connect(echo);

  // [frequency ratio, loudness, how long it rings]
  const partials = [
    [1, 1, 1.4],
    [2, 0.45, 0.9],
    [3, 0.22, 0.6],
    [4.07, 0.12, 0.35],
    [5.9, 0.06, 0.2],
  ] as const;

  const bell = (start: number, freq: number, level: number) => {
    for (const [ratio, amp, ring] of partials) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.value = freq * ratio;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(amp * level, start + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, start + ring);
      o.connect(g).connect(bus);
      o.start(start);
      o.stop(start + ring + 0.05);
    }
  };

  const notes = [659.25, 830.61, 987.77, 1318.51]; // E5 G#5 B5 E6
  const t = c.currentTime + 0.05;
  for (const [round, offset] of [0, 1.6].entries()) {
    notes.forEach((f, n) => bell(t + offset + n * 0.13, f, n === notes.length - 1 ? 0.75 : 0.6));
    if (round === 1) bell(t + offset + 0.65, 1318.51, 0.7); // final ding
  }
  return true;
}

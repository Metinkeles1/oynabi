import { readStored } from "./storage";

export const SOUND_KEY = "settings:sound";

export type SoundName = "pick" | "drop" | "wrong" | "complete" | "win" | "boing" | "splash" | "slice" | "smash" | "turbo";

type Note = {
  from: number;
  to?: number;
  at?: number;
  length: number;
  volume: number;
  type?: OscillatorType | "noise";
};

/** Sesler dosyadan gelmez, tarayıcıda üretilir: indirme ve kullanım hakkı sorunu yoktur. */
const SOUNDS: Record<SoundName, Note[]> = {
  pick: [{ from: 520, to: 760, length: 0.09, volume: 0.12 }],
  drop: [
    { from: 340, to: 190, length: 0.1, volume: 0.22 },
    { from: 1900, to: 1500, length: 0.035, volume: 0.05, type: "triangle" },
  ],
  wrong: [{ from: 180, to: 130, length: 0.14, volume: 0.14, type: "triangle" }],
  complete: [
    { from: 659, length: 0.16, volume: 0.12 },
    { from: 988, at: 0.09, length: 0.3, volume: 0.12 },
  ],
  boing: [{ from: 210, to: 620, length: 0.16, volume: 0.16, type: "triangle" }],
  splash: [
    { from: 700, to: 2600, length: 0.4, volume: 0.3, type: "noise" },
    { from: 2200, to: 260, at: 0.3, length: 0.9, volume: 0.34, type: "noise" },
  ],
  slice: [{ from: 1800, to: 5200, length: 0.1, volume: 0.26, type: "noise" }, { from: 900, to: 300, length: 0.09, volume: 0.07 }],
  smash: [{ from: 900, to: 160, length: 0.22, volume: 0.5, type: "noise" }, { from: 170, to: 60, length: 0.18, volume: 0.24 }],
  turbo: [{ from: 300, to: 2400, length: 0.6, volume: 0.3, type: "noise" }, { from: 120, to: 420, length: 0.5, volume: 0.06, type: "sawtooth" }],
  win: [523, 659, 784, 1047, 1319].map((from, i) => ({
    from,
    at: i * 0.11,
    length: i === 4 ? 0.7 : 0.25,
    volume: 0.13,
    type: "triangle",
  })),
};

let audio: AudioContext | null = null;
let noise: AudioBuffer | null = null;

/** Su, rüzgâr ve kırılma sesleri için hışırtı; frekans süzgeçle kayar. */
function createNoise(audio: AudioContext, from: number, to: number, start: number, end: number) {
  if (!noise) {
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = audio.createBufferSource();
  source.buffer = noise;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, end);
  source.connect(filter);
  source.start(start);
  source.stop(end);
  return filter;
}

/** Ses varsayılan olarak kapalıdır. */
export const isSoundOn = () => readStored(SOUND_KEY) === true;

export function playSound(name: SoundName, delayMs = 0) {
  if (!isSoundOn()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    for (const { from, to = from, at = 0, length, volume, type = "sine" } of SOUNDS[name]) {
      const start = audio.currentTime + delayMs / 1000 + at;
      const gain = audio.createGain();
      let source: AudioNode;
      if (type === "noise") {
        source = createNoise(audio, from, to, start, start + length);
      } else {
        const oscillator = audio.createOscillator();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(from, start);
        oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
        oscillator.start(start);
        oscillator.stop(start + length);
        source = oscillator;
      }
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      source.connect(gain).connect(audio.destination);
    }
  } catch {
    // Ses açılamazsa oyun sessiz sürer.
  }
}

/** Piyano tuşu: üst sesleri çabuk sönen, uzadıkça kısılan nota. */
export function playNote(midi: number, seconds: number) {
  if (!isSoundOn()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    const start = audio.currentTime;
    const base = 440 * 2 ** ((midi - 69) / 12);
    for (const [times, volume, length] of [[1, 0.26, 1], [2, 0.09, 0.6], [3, 0.045, 0.35], [0.5, 0.07, 1]] as const) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const end = start + Math.max(0.5, seconds * 1.4) * length;
      oscillator.type = times === 1 ? "triangle" : "sine";
      oscillator.frequency.value = base * times;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(end);
    }
  } catch {
    // Ses açılamazsa oyun sessiz sürer.
  }
}

export function vibrate(pattern: number | number[]) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate?.(pattern);
}

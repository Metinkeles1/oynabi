import { readStored } from "./storage";

export const SOUND_KEY = "settings:sound";

export type SoundName = "pick" | "drop" | "wrong" | "complete" | "win";

type Note = {
  from: number;
  to?: number;
  at?: number;
  length: number;
  volume: number;
  type?: OscillatorType;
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
  win: [523, 659, 784, 1047, 1319].map((from, i) => ({
    from,
    at: i * 0.11,
    length: i === 4 ? 0.7 : 0.25,
    volume: 0.13,
    type: "triangle",
  })),
};

let audio: AudioContext | null = null;

/** Ses varsayılan olarak kapalıdır. */
export const isSoundOn = () => readStored(SOUND_KEY) === true;

export function playSound(name: SoundName, delayMs = 0) {
  if (!isSoundOn()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    for (const { from, to = from, at = 0, length, volume, type = "sine" } of SOUNDS[name]) {
      const start = audio.currentTime + delayMs / 1000 + at;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(from, start);
      oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + length);
    }
  } catch {
    // Ses açılamazsa oyun sessiz sürer.
  }
}

export function vibrate(pattern: number | number[]) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate?.(pattern);
}

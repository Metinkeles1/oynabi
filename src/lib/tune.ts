import type { DayKey } from "./day.ts";
import { createRandom, dailySeed } from "./random.ts";

export type Mood = "sakin" | "derin" | "hareketli";

export type TuneNote = {
  /** Sekizlik nota cinsinden başlangıç ve uzunluk. */
  step: number;
  length: number;
  midi: number;
  voice: "lead" | "bass" | "pad" | "spark";
};

export type Tune = { stepSeconds: number; steps: number; notes: TuneNote[] };

const STEPS_PER_BAR = 8;
const BARS = 16;

// Akorlar, dizinin kaçıncı sesinden başladığıyla yazılır (0 = birinci derece).
const MOODS: Record<Mood, { bpm: number; root: number; scale: number[]; a: number[][]; b: number[][] }> = {
  sakin: {
    bpm: 78,
    root: 60,
    scale: [0, 2, 4, 5, 7, 9, 11],
    a: [[0, 5, 3, 4], [0, 2, 3, 4], [0, 3, 5, 4]],
    b: [[3, 4, 2, 5], [5, 3, 0, 4]],
  },
  derin: {
    bpm: 70,
    root: 57,
    scale: [0, 2, 3, 5, 7, 8, 10],
    a: [[0, 5, 2, 6], [0, 3, 5, 6], [0, 6, 5, 6]],
    b: [[3, 6, 2, 5], [5, 6, 3, 0]],
  },
  hareketli: {
    bpm: 104,
    root: 62,
    scale: [0, 2, 4, 5, 7, 9, 11],
    a: [[0, 4, 5, 3], [0, 3, 0, 4], [0, 5, 3, 4]],
    b: [[5, 3, 0, 4], [3, 0, 3, 4]],
  },
};

// Bir ölçüdeki vuruşlar: [başlangıç, uzunluk].
const RHYTHMS: [number, number][][] = [
  [[0, 3], [3, 1], [4, 4]],
  [[0, 2], [2, 2], [4, 4]],
  [[0, 4], [4, 2], [6, 2]],
  [[0, 2], [2, 1], [3, 1], [4, 4]],
  [[0, 3], [3, 3], [6, 2]],
];

/** Günün ezgisi: bölüm gibi, aynı gün herkese aynı müzik gelir. Kalıp AABA, 16 ölçüdür. */
export function composeTune(day: DayKey, mood: Mood): Tune {
  const { bpm, root, scale, a, b } = MOODS[mood];
  const random = createRandom(dailySeed(day, 900 + Object.keys(MOODS).indexOf(mood)));
  const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];
  const pitch = (degree: number) => root + 12 * Math.floor(degree / 7) + scale[((degree % 7) + 7) % 7];

  /** Dört ölçü, bir oktavın içinde: güçlü vuruşta akor sesi, aralarda en çok iki basamaklık adım. */
  function phrase(chords: number[], rest: boolean) {
    const rhythm = [pick(RHYTHMS), pick(RHYTHMS)];
    const melody: Omit<TuneNote, "voice">[] = [];
    let degree = 7 + pick([0, 2, 4]);
    chords.forEach((chord, bar) => {
      const last = bar === chords.length - 1;
      const beats: [number, number][] = last && rest ? [[0, 6]] : rhythm[bar % 2];
      for (const [at, length] of beats) {
        if (at % 4 === 0) {
          const options = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => i + 4).filter((d) => [0, 2, 4].includes((d - chord + 14) % 7));
          const near = options.sort((x, y) => Math.abs(x - degree) - Math.abs(y - degree)).slice(0, 3);
          degree = pick(near);
        } else {
          degree = Math.min(11, Math.max(4, degree + pick([-2, -1, 1, 1, 2])));
        }
        melody.push({ step: bar * STEPS_PER_BAR + at, length, midi: pitch(degree) });
      }
    });
    return melody;
  }

  const chordsA = pick(a);
  const chordsB = pick(b);
  const phraseA = phrase(chordsA, true);
  const phraseB = phrase(chordsB, false);
  const notes: TuneNote[] = [];

  [chordsA, chordsA, chordsB, chordsA].forEach((chords, part) => {
    const offset = part * 4 * STEPS_PER_BAR;
    // İlk bölümde ezgi yoktur: müzik akorlarla yavaşça girer.
    if (part > 0) {
      for (const note of part === 2 ? phraseB : phraseA) notes.push({ ...note, step: note.step + offset, voice: "lead" });
    }
    chords.forEach((chord, bar) => {
      const step = offset + bar * STEPS_PER_BAR;
      notes.push({ step, length: 4, midi: pitch(chord) - 24, voice: "bass" });
      notes.push({ step: step + 4, length: 4, midi: pitch(chord + (mood === "hareketli" ? 4 : 0)) - 24, voice: "bass" });
      for (const third of [0, 2, 4]) notes.push({ step, length: STEPS_PER_BAR, midi: pitch(((chord + third) % 7)) - 12, voice: "pad" });
      const sparks = mood === "hareketli" ? [0, 1, 2, 3, 4, 5, 6, 7] : [1, 3, 5, 7];
      sparks.forEach((at, i) => notes.push({ step: step + at, length: 1, midi: pitch(((chord + [0, 2, 4, 2][i % 4]) % 7)), voice: "spark" }));
    });
  });

  return { stepSeconds: 30 / bpm, steps: BARS * STEPS_PER_BAR, notes: notes.sort((x, y) => x.step - y.step) };
}

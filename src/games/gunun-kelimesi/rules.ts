import { dayNumber, type DayKey } from "../../lib/day.ts";
import { levelOf } from "../../lib/level.ts";
import { createRandom } from "../../lib/random.ts";
import { words } from "./words.ts";

export const LENGTH = 5;
export const TRIES = 6;
export const ALPHABET = "ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ";
export const KEY_ROWS = ["ERTYUIOPĞÜ", "ASDFGHJKLŞİ", "ZCVBNMÖÇ"];

/** correct: yeri de doğru, present: başka yerde var, absent: yok. */
export type Mark = "correct" | "present" | "absent";

export const upper = (text: string) => text.toLocaleUpperCase("tr");

/** Kelimeler karıştırılmış sırayla gelir; liste bitmeden hiçbiri tekrar etmez. */
const order = (() => {
  const random = createRandom(20261225);
  const mixed = words.map(upper);
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
})();

/** Bölümlerin kelimeleri listenin, günün kelimesine en geç sıra gelecek yerinden alınır. */
const LEVEL_WORDS = 440;

export function wordFor(day: DayKey): string {
  const level = levelOf(day);
  return order[(level === null ? dayNumber(day) : LEVEL_WORDS + level) % order.length];
}

export function evaluate(guess: string, answer: string): Mark[] {
  const marks: Mark[] = [...guess].map((letter, i) => (letter === answer[i] ? "correct" : "absent"));
  // Yeri doğru olmayan harfler, kelimede kalan harf sayısı kadar işaretlenir.
  const left = [...answer].filter((_, i) => marks[i] !== "correct");
  [...guess].forEach((letter, i) => {
    const at = marks[i] === "correct" ? -1 : left.indexOf(letter);
    if (at === -1) return;
    marks[i] = "present";
    left.splice(at, 1);
  });
  return marks;
}

/** Klavyede her harfin şimdiye kadarki en iyi bilgisi. */
export function letterMarks(guesses: string[], answer: string): Map<string, Mark> {
  const rank: Mark[] = ["absent", "present", "correct"];
  const best = new Map<string, Mark>();
  for (const guess of guesses) {
    evaluate(guess, answer).forEach((mark, i) => {
      const old = best.get(guess[i]);
      if (!old || rank.indexOf(mark) > rank.indexOf(old)) best.set(guess[i], mark);
    });
  }
  return best;
}

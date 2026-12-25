import type { DayKey } from "./day.ts";

export type Stars = 1 | 2 | 3;
/** Günün oyunlarından toplanan yıldızlar. */
export type Bonus = { total: number; day: DayKey; today: number };

/** Bölüm bölüm yıldızlar; 0 henüz bitmedi demektir. */
export function parseLevels(value: unknown): number[] {
  return Array.isArray(value) ? value.map((stars) => (stars === 1 || stars === 2 || stars === 3 ? stars : 0)) : [];
}

export function parseBonus(value: unknown): Bonus {
  const { total, day, today } = (value ?? {}) as Partial<Bonus>;
  if (!Number.isInteger(total) || total! < 0 || typeof day !== "string") return { total: 0, day: "", today: 0 };
  return { total: total!, day, today: Number.isInteger(today) ? today! : 0 };
}

/** Bölümün en iyi yıldızı kalır. */
export function addLevelStars(levels: number[], level: number, stars: Stars): number[] {
  const next = Array.from({ length: Math.max(levels.length, level) }, (_, i) => levels[i] ?? 0);
  next[level - 1] = Math.max(next[level - 1], stars);
  return next;
}

/** Aynı gün daha iyi sonuç yalnızca aradaki farkı ekler. */
export function addDailyStars(bonus: Bonus, day: DayKey, stars: Stars): Bonus {
  const before = bonus.day === day ? bonus.today : 0;
  const today = Math.max(before, stars);
  return { total: bonus.total + today - before, day, today };
}

export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** Her biten bölüm yalnızca bir sonrakini açar. */
export function openLevels(levels: number[], count: number): number {
  const last = levels.findLastIndex((stars) => stars > 0) + 1;
  return Math.min(count, last + 1);
}

/** Sıradaki bölüm: en son bitirilenden sonraki, hepsi bittiyse yıldızı eksik olan. */
export function nextLevel(levels: number[], count: number): number {
  const last = levels.findLastIndex((stars) => stars > 0) + 1;
  if (last < count) return last + 1;
  const weak = levels.findIndex((stars) => stars < 3);
  return weak === -1 ? 1 : weak + 1;
}

/** Yıldız sınırları. Az olan iyidir: en çok three ise 3, en çok two ise 2, yoksa 1 yıldız. */
export type Goals = {
  three: number;
  two: number;
  /** Sınırı çocuğun okuyacağı kısa cümleye çevirir. */
  text: (limit: number) => string;
};

export const starsFor = (value: number, { three, two }: Goals): Stars => (value <= three ? 3 : value <= two ? 2 : 1);

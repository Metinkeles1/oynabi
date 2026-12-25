import { dayFromNumber, dayNumber, describeDay, type DayKey } from "./day.ts";

const MAX_LEVEL = 1000;

/** Bölümler, günlerle aynı düzenekten geçer: her bölümün 1970'te kalan sabit bir gün anahtarı vardır. */
export const levelKey = (level: number): DayKey => dayFromNumber(level);

/** Anahtar bir bölüme aitse numarası, gerçek bir günse null. */
export function levelOf(key: DayKey): number | null {
  const number = dayNumber(key);
  return number >= 1 && number <= MAX_LEVEL ? number : null;
}

/**
 * Zorluğu seçer. weekly pazardan başlar; steps bölümlere eşit dağıtılır, ilk değer ilk bölümlerindir.
 */
export function difficulty<T>(key: DayKey, weekly: readonly T[], steps: readonly T[], levels = 30): T {
  const level = levelOf(key);
  if (level === null) return weekly[describeDay(key).weekdayIndex];
  return steps[Math.min(steps.length - 1, Math.floor(((level - 1) * steps.length) / levels))];
}

/** Yarım kalan oyunun kaydı: günün oyunu ve bölümler birbirini silmez. */
export const progressKey = (slug: string, key: DayKey) => `${slug}:${levelOf(key) === null ? "progress" : "level"}`;

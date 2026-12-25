import { dayNumber, type DayKey } from "./day.ts";

export type StreakRecord = { count: number; lastDay: DayKey };

/** Seri, son bölüm bugün veya dün bitirildiyse sürer. */
export function currentStreak(record: StreakRecord | null, today: DayKey): number {
  if (!record) return 0;
  const gap = dayNumber(today) - dayNumber(record.lastDay);
  return gap === 0 || gap === 1 ? record.count : 0;
}

/** Bugünün bölümü bitince yeni kaydı verir. Aynı gün ikinci kez sayılmaz. */
export function completeDay(record: StreakRecord | null, today: DayKey): StreakRecord {
  if (record?.lastDay === today) return record;
  return { count: currentStreak(record, today) + 1, lastDay: today };
}

/** Bitirilen günler; takvimde işaretlenir. */
export function parseHistory(value: unknown): DayKey[] {
  return Array.isArray(value) ? value.filter((day) => typeof day === "string") : [];
}

export function addToHistory(history: DayKey[], day: DayKey): DayKey[] {
  return history.includes(day) ? history : [...history, day].slice(-400);
}

/** Bitirilen günlere bakarak bugün veya dün biten kesintisiz gün sayısı. */
export function streakFromDays(days: Iterable<DayKey>, today: DayKey): number {
  const done = new Set([...days].map(dayNumber));
  let day = dayNumber(today);
  if (!done.has(day)) day--;
  let count = 0;
  while (done.has(day - count)) count++;
  return count;
}

export function parseStreak(value: unknown): StreakRecord | null {
  if (typeof value !== "object" || value === null) return null;
  const { count, lastDay } = value as Partial<StreakRecord>;
  if (!Number.isInteger(count) || count! < 1) return null;
  if (typeof lastDay !== "string" || Number.isNaN(dayNumber(lastDay))) return null;
  return { count: count!, lastDay };
}

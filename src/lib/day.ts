/** Türkiye saatine göre gün, "2026-12-31" biçiminde. */
export type DayKey = string;

const DAY_MS = 86_400_000;

const istanbulDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export const MONTHS = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

export const WEEKDAYS = [
  "Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi",
];

export function dayKey(now: Date = new Date()): DayKey {
  const parts = Object.fromEntries(
    istanbulDate.formatToParts(now).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** İki gün arasındaki farkı bulmak için ardışık gün numarası. */
export function dayNumber(key: DayKey): number {
  return Date.parse(`${key}T00:00:00Z`) / DAY_MS;
}

export function dayFromNumber(number: number): DayKey {
  return new Date(number * DAY_MS).toISOString().slice(0, 10);
}

/** Günün içinde olduğu hafta, pazartesiden pazara. */
export function weekOf(key: DayKey): DayKey[] {
  const number = dayNumber(key);
  const sinceMonday = (describeDay(key).weekdayIndex + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => dayFromNumber(number - sinceMonday + i));
}

/** Türkiye saati bütün yıl UTC+3'tür. */
export function msUntilNextDay(now: Date = new Date()): number {
  return (dayNumber(dayKey(now)) + 1) * DAY_MS - 3 * 3_600_000 - now.getTime();
}

export function describeDay(key: DayKey) {
  const date = new Date(`${key}T00:00:00Z`);
  const weekday = date.getUTCDay();
  return {
    day: date.getUTCDate(),
    month: MONTHS[date.getUTCMonth()],
    year: date.getUTCFullYear(),
    weekdayIndex: weekday,
    weekday: WEEKDAYS[weekday],
    isSunday: weekday === 0,
  };
}

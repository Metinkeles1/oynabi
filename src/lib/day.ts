/** Türkiye saatine göre gün, "2026-12-31" biçiminde. */
export type DayKey = string;

const DAY_MS = 86_400_000;

const istanbulDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const MONTHS = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

const WEEKDAYS = [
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

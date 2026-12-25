import assert from "node:assert/strict";
import { dayKey, dayNumber, describeDay } from "../src/lib/day.ts";
import { completeDay, currentStreak, parseStreak } from "../src/lib/streak.ts";

// Gün, Türkiye saatiyle 00:00'da (UTC 21:00) değişir.
assert.equal(dayKey(new Date("2026-12-31T20:59:59Z")), "2026-12-31");
assert.equal(dayKey(new Date("2026-12-31T21:00:00Z")), "2027-01-01");
assert.equal(dayNumber("2027-03-01") - dayNumber("2027-02-28"), 1);

assert.deepEqual(describeDay("2026-12-27"), {
  day: 27, month: "Aralık", year: 2026, weekdayIndex: 0, weekday: "Pazar", isSunday: true,
});
assert.equal(describeDay("2026-12-28").isSunday, false);

const first = completeDay(null, "2026-12-31");
assert.deepEqual(first, { count: 1, lastDay: "2026-12-31" });
assert.deepEqual(completeDay(first, "2026-12-31"), first);
assert.deepEqual(completeDay(first, "2027-01-01"), { count: 2, lastDay: "2027-01-01" });
assert.equal(currentStreak(first, "2027-01-01"), 1);
assert.equal(currentStreak(first, "2027-01-02"), 0);
assert.equal(completeDay(first, "2027-01-02").count, 1);

for (const bad of [null, 5, {}, { count: 0, lastDay: "2026-12-31" }, { count: 2, lastDay: "x" }]) {
  assert.equal(parseStreak(bad), null);
}

console.log("Gün ve seri testleri geçti.");

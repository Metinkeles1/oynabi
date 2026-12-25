import assert from "node:assert/strict";
import { dayKey, dayNumber, describeDay, msUntilNextDay, weekOf } from "../src/lib/day.ts";
import { addToHistory, completeDay, currentStreak, parseHistory, parseStreak, streakFromDays } from "../src/lib/streak.ts";

// Gün, Türkiye saatiyle 00:00'da (UTC 21:00) değişir.
assert.equal(dayKey(new Date("2026-12-31T20:59:59Z")), "2026-12-31");
assert.equal(dayKey(new Date("2026-12-31T21:00:00Z")), "2027-01-01");
assert.equal(dayNumber("2027-03-01") - dayNumber("2027-02-28"), 1);

assert.deepEqual(describeDay("2026-12-27"), {
  day: 27, month: "Aralık", year: 2026, weekdayIndex: 0, weekday: "Pazar", isSunday: true,
});
assert.equal(describeDay("2026-12-28").isSunday, false);

const evening = new Date("2026-12-31T20:59:30Z");
assert.equal(msUntilNextDay(evening), 30_000);
assert.equal(dayKey(new Date(evening.getTime() + msUntilNextDay(evening))), "2027-01-01");
assert.equal(msUntilNextDay(new Date("2026-12-31T21:00:00Z")), 86_400_000);

const week = weekOf("2027-01-01");
assert.equal(week[0], "2026-12-28");
assert.equal(week[6], "2027-01-03");
assert.deepEqual(weekOf("2027-01-03"), week);

assert.deepEqual(addToHistory(["2026-12-30"], "2026-12-31"), ["2026-12-30", "2026-12-31"]);
assert.deepEqual(addToHistory(["2026-12-31"], "2026-12-31"), ["2026-12-31"]);
assert.deepEqual(parseHistory({}), []);

assert.equal(streakFromDays(["2026-12-29", "2026-12-30", "2026-12-31"], "2026-12-31"), 3);
assert.equal(streakFromDays(["2026-12-29", "2026-12-30"], "2026-12-31"), 2, "bugün henüz oynanmadı");
assert.equal(streakFromDays(["2026-12-29"], "2026-12-31"), 0);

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

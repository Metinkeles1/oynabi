import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { STEP, autopilot, createRoad, findCruise } from "../src/games/tepe-yolu/rules.ts";
import { Session } from "../src/games/tepe-yolu/session.ts";

const start = dayNumber("2026-12-25");
let slowest = 0;
let fewest = Infinity;
const cruises: Record<number, number> = {};
for (let i = 0; i < 731; i++) {
  const day = dayFromNumber(start + i);
  const startedAt = performance.now();
  const road = createRoad(day);
  slowest = Math.max(slowest, performance.now() - startedAt);
  if (i % 10 !== 0) continue;
  const cruise = findCruise(road)!;
  cruises[cruise] = (cruises[cruise] ?? 0) + 1;
  const session = new Session(day);
  session.start();
  while (session.status.phase === "driving") session.update(STEP, autopilot(session.car, session.road, cruise));
  assert.equal(session.status.phase, "finished", day);
  fewest = Math.min(fewest, session.status.collected);
}
assert.ok(fewest >= 6, `en az ${fewest} bilye`);

// Durmadan gaz veren oyuncu bir süre sonra ya devrilir ya yolu bitirir; oyun kilitlenmez.
const outcomes: Record<string, number> = {};
for (let i = 0; i < 70; i++) {
  const session = new Session(dayFromNumber(start + i));
  session.start();
  for (let step = 0; step < 90 / STEP && session.status.phase === "driving"; step++) session.update(STEP, { gas: true, brake: false });
  outcomes[session.status.phase] = (outcomes[session.status.phase] ?? 0) + 1;
}
assert.ok(!outcomes.driving);

const idle = new Session("2026-12-28");
idle.start();
for (let step = 0; step < 120 / STEP && idle.status.phase === "driving"; step++) idle.update(STEP, { gas: false, brake: false });
assert.equal(idle.status.phase, "empty", "yakıt bitince durur");
idle.start();
assert.equal(idle.car.fuel, 1);

const resumed = new Session("2026-12-28", { day: "2026-12-28", section: 2, collected: [0, 1, 99, "x"] });
assert.deepEqual([resumed.status.section, resumed.status.collected], [2, 2]);
assert.equal(new Session("2026-12-29", { day: "2026-12-28", section: 2 }).status.section, 0);
console.log(`Tepe Yolu: 731 yol geçildi, bilgisayar en az ${fewest} bilye topladı, en yavaş üretim ${slowest.toFixed(0)} ms.`, cruises, "hep gaz:", outcomes);

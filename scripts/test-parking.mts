import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { createLevel, findSalt, solve } from "../src/games/otoparktan-cik/rules.ts";
import { salts } from "../src/games/otoparktan-cik/salts.ts";
import { Session } from "../src/games/otoparktan-cik/session.ts";

const start = dayNumber("2026-12-25");
const times: number[] = [];
for (let i = 0; i < 731; i++) {
  const day = dayFromNumber(start + i);
  const startedAt = performance.now();
  const level = createLevel(day);
  times.push(performance.now() - startedAt);
  const moves = solve(level.vehicles, level.start)!;
  assert.equal(moves.length, level.fewest, day);
  if (i % 20 !== 0) continue;
  const session = new Session(day);
  for (const { vehicle, to } of moves) {
    assert.ok(!session.status.finished);
    assert.ok(session.move(vehicle, to), day);
  }
  assert.equal(session.result()?.score, level.fewest);
  assert.equal(new Session(day, JSON.parse(JSON.stringify(session.save()))).status.finished, true);
}

assert.ok(salts.length >= 731);
assert.equal(findSalt("2026-12-28"), salts[3], "kayıtlı tohum aramayla aynıdır");

const session = new Session("2026-12-28");
const [first] = solve(session.level.vehicles, session.level.start)!;
assert.ok(!session.move(first.vehicle, session.positions[first.vehicle]), "yerinde durmak hamle değildir");
assert.ok(!session.move(first.vehicle, 9));
assert.ok(session.move(first.vehicle, first.to));
session.undo();
assert.deepEqual(session.positions, session.level.start);
const broken = new Session("2026-12-28", { day: "2026-12-28", moves: [null, { vehicle: 99, to: 1 }] });
assert.equal(broken.status.moves, 0);
times.sort((a, b) => a - b);
console.log(`Otoparktan Çık: 731 bölüm çözüldü, üretim ortanca ${times[365].toFixed(0)} ms, en yavaş ${times[730].toFixed(0)} ms.`);

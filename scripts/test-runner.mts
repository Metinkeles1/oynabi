import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { STEP, createCourse, solve } from "../src/games/engelden-kac/rules.ts";
import { Session } from "../src/games/engelden-kac/session.ts";

/** Oturumu, verilen adımlarda dokunarak oynatır. */
function play(session: Session, taps: number[]) {
  const wanted = new Set(taps);
  session.tap();
  for (let step = 0; session.status.phase === "running"; step++) {
    if (wanted.has(step)) session.tap();
    session.update(STEP);
  }
}

const start = dayNumber("2026-12-25");
let slowest = 0;
let fewest = Infinity;
for (let i = 0; i < 731; i++) {
  const day = dayFromNumber(start + i);
  const startedAt = performance.now();
  const course = createCourse(day);
  slowest = Math.max(slowest, performance.now() - startedAt);
  fewest = Math.min(fewest, course.obstacles.length);
  assert.deepEqual(createCourse(day), course);
  if (i % 10 === 0) {
    const session = new Session(day);
    play(session, solve(course)!);
    assert.equal(session.status.phase, "finished", day);
    assert.equal(session.status.attempt, 1, day);
  }
}

// Hiç dokunmayan oyuncu çarpar ve sonraki denemeye geçer.
const idle = new Session("2026-12-28");
play(idle, []);
assert.equal(idle.status.phase, "crashed");
assert.equal(idle.status.attempt, 2);
assert.equal(idle.result(), null);

// Bayraktan devam ve bozuk kayıt
const resumed = new Session("2026-12-28", { day: "2026-12-28", attempt: 5, section: 2 });
assert.equal(resumed.runner.x, resumed.course.checkpoints[2]);
assert.equal(new Session("2026-12-28", { day: "2026-12-28", attempt: 2, section: 99 }).status.section, 3);
assert.equal(new Session("2026-12-29", { day: "2026-12-28", attempt: 5, section: 2 }).status.attempt, 1);
console.log(`Engelden Kaç: 731 parkur geçildi, en az ${fewest} engel, en yavaş üretim ${slowest.toFixed(0)} ms.`);

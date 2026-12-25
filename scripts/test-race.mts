import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { STEP, autopilot, createTrack, ghostAt } from "../src/games/gunun-pisti/rules.ts";
import { Session } from "../src/games/gunun-pisti/session.ts";

const start = dayNumber("2026-12-25");
let slowest = 0;
let shortest = Infinity;
let longest = 0;
for (let i = 0; i < 731; i++) {
  const day = dayFromNumber(start + i);
  const startedAt = performance.now();
  const track = createTrack(day);
  slowest = Math.max(slowest, performance.now() - startedAt);
  shortest = Math.min(shortest, track.rival.seconds);
  assert.ok(Math.min(...track.bends) < -0.05 && Math.max(...track.bends) > 0.05, `${day} hem sağa hem sola viraj var`);
  longest = Math.max(longest, track.rival.seconds);
  if (i % 60 === 0) assert.deepEqual(createTrack(day), track);
}
assert.ok(shortest > 15 && longest < 45, `rakip turu ${shortest}-${longest} sn`);

const race = (session: Session) => {
  session.start();
  while (session.status.phase === "racing") session.update(STEP, autopilot(session.car, session.track));
};
const session = new Session("2026-12-28");
assert.equal(session.result(), null);
race(session);
assert.equal(session.status.phase, "finished");
assert.ok(session.status.last! < session.status.rival, "tam gaz giden rakibi geçer");
assert.ok(session.result()!.summary.includes("rakibi geçtim"));
const best = session.best!;
assert.ok(ghostAt(best, 1) && !ghostAt(best, best.seconds + 1));

// Kayıt, bozuk kayıt ve en iyi turun korunması
const saved = JSON.parse(JSON.stringify(session.save()));
const again = new Session("2026-12-28", saved);
assert.equal(again.status.phase, "finished");
again.restart();
assert.equal(again.result(), null);
assert.equal(again.status.best, best.seconds);
assert.equal(new Session("2026-12-29", saved).status.best, null);
assert.equal(new Session("2026-12-28", { day: "2026-12-28", best: { seconds: 5, path: ["x"] }, finished: true }).status.phase, "ready");

// Hiç dönmeyen araba yoldan çıkar ve piste geri konur, tur kendiliğinden bitmez.
const straight = new Session("2026-12-28");
let resets = 0;
straight.subscribe(({ type }) => (resets += type === "reset" ? 1 : 0));
straight.start();
for (let i = 0; i < 40 / STEP; i++) straight.update(STEP, 0);
assert.ok(resets > 0);
console.log(`Günün Pisti: 731 pistte tur atıldı, rakip ${shortest.toFixed(1)}-${longest.toFixed(1)} sn, en yavaş üretim ${slowest.toFixed(0)} ms.`);

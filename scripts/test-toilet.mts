import assert from "node:assert/strict";
import { FLUSH_AT, HEARTS, HOLES, RISE } from "../src/games/tuvalet-canavarlari/rules.ts";
import { Session } from "../src/games/tuvalet-canavarlari/session.ts";

const DAY = "2026-12-28";
const FRAME = 1 / 60;

/** Her vuruşu arası `pause` saniye süren, canavarı görünce tepki veren oyuncu */
function play(seed: number, pause: number, limit: number) {
  const session = new Session(DAY, seed);
  const seen = new Map<string, number>();
  session.subscribe((event) => {
    const key = event.type === "spawn" ? event.critter.kind : event.type;
    seen.set(key, (seen.get(key) ?? 0) + 1);
    assert.ok(session.hearts >= 0 && session.hearts <= HEARTS);
  });
  session.start();
  let wait = 0;
  let time = 0;
  for (; time < limit && session.status.phase === "playing"; time += FRAME) {
    session.update(FRAME);
    wait -= FRAME;
    if (wait > 0) continue;
    // Süresi en az kalana vurur, ördeğe dokunmaz.
    const targets = session.holes
      .map((critter, hole) => ({ critter, hole }))
      .filter(({ critter }) => critter && critter.kind !== "duck" && critter.age > RISE)
      .sort((a, b) => a.critter!.stay - a.critter!.age - (b.critter!.stay - b.critter!.age));
    if (session.status.full && targets.length >= 3) session.pullFlush();
    else if (targets.length > 0) session.tap(targets[0].hole);
    else continue;
    wait = targets[0]?.critter!.kind === "boss" ? pause / 2 : pause;
  }
  return { session, seen, time };
}

const slow = Array.from({ length: 30 }, (_, seed) => play(seed, 0.75, 600));
const quick = Array.from({ length: 30 }, (_, seed) => play(seed, 0.36, 600));
const middle = (values: number[]) => Math.round(values.sort((a, b) => a - b)[Math.floor(values.length / 2)]);
const [slowTime, quickTime] = [slow, quick].map((runs) => middle(runs.map(({ time }) => time)));
const [slowScore, quickScore] = [slow, quick].map((runs) => middle(runs.map(({ session }) => session.score)));
assert.ok(slowTime > 25 && slowTime < 150, `yavaş oyuncu ${slowTime} sn oynadı`);
assert.ok(quickTime > slowTime * 1.5, `hızlı oyuncu ${quickTime} sn oynadı`);
const all = new Set(quick.flatMap(({ seen }) => [...seen.keys()]));
for (const key of ["slime", "bucket", "runner", "roll", "duck", "heart", "boss", "room", "flush", "full"]) assert.ok(all.has(key), `${key} çıkmadı`);

const idle = new Session(DAY, 1);
idle.start();
for (let i = 0; i < 60 * 60 && idle.status.phase === "playing"; i++) idle.update(FRAME);
assert.equal(idle.result()?.points, 0);

const session = new Session(DAY, 2);
session.start();
session.holes[0] = { kind: "duck", look: 0, age: 1, stay: 2, hp: 1 };
session.tap(0);
assert.equal(session.hearts, HEARTS - 1);
session.holes = Array.from({ length: HOLES }, (_, i) => ({ kind: i === 0 ? "duck" : "bucket", look: 0, age: 1, stay: 2, hp: 2 }));
session.pullFlush();
assert.equal(session.holes.filter(Boolean).length, HOLES, "sifon dolmadan çekilmez");
session.flush = FLUSH_AT;
session.pullFlush();
assert.deepEqual(session.holes.filter(Boolean).map((critter) => critter!.kind), ["duck"]);
session.restart();
assert.deepEqual([session.score, session.hearts, session.status.phase], [0, HEARTS, "ready"]);
console.log(`Tuvalet Canavarları: yavaş oyuncu ${slowTime} sn ve ${slowScore} puan, hızlı oyuncu ${quickTime} sn ve ${quickScore} puan.`);

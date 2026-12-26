import assert from "node:assert/strict";
import { HEARTS, STAGE_POINTS, TALL, isFruit } from "../src/games/meyve-dilimle/rules.ts";
import { Session } from "../src/games/meyve-dilimle/session.ts";

const DAY = "2026-12-28";
const FRAME = 1 / 60;

/** İki kesiş arası `pause` saniye süren oyuncu; meyveyi tepeye yakınken keser, yolunda soğan varsa bekler. */
function play(seed: number, pause: number, limit: number, wide = 7) {
  const session = new Session(DAY, seed);
  session.wide = wide;
  const seen = new Set<string>();
  session.subscribe((event) => seen.add(event.type));
  session.start();
  let wait = 0;
  let time = 0;
  for (; time < limit && session.status.phase === "playing"; time += FRAME) {
    session.update(FRAME);
    for (const { x, y, r } of session.items) {
      assert.ok(x > -r && x < wide + r, "meyve yandan çıkmaz");
      assert.ok(y < TALL, "meyve üstten çıkmaz");
    }
    wait -= FRAME;
    if (wait > 0) continue;
    const near = (x: number, y: number) => session.items.some((item) => item.kind === "sogan" && Math.hypot(item.x - x, item.y - y) < item.r * 1.5);
    const target = session.items.filter((item) => item.kind !== "sogan" && item.y > 1.5 && item.vy < 4 && !near(item.x, item.y)).sort((a, b) => a.vy - b.vy)[0];
    if (!target) continue;
    session.slice(target.x - 0.3, target.y, target.x + 0.3, target.y);
    wait = pause;
  }
  return { session, seen, time };
}
const middle = (values: number[]) => Math.round(values.sort((a, b) => a - b)[Math.floor(values.length / 2)]);
const slow = Array.from({ length: 30 }, (_, seed) => play(seed, 0.75, 400));
const quick = Array.from({ length: 30 }, (_, seed) => play(seed, 0.16, 400));
const [slowTime, quickTime] = [slow, quick].map((runs) => middle(runs.map(({ time }) => time)));
const [slowScore, quickScore] = [slow, quick].map((runs) => middle(runs.map(({ session }) => session.score)));
assert.ok(slowTime > 25 && slowTime < 160, `yavaş oyuncu ${slowTime} sn oynadı`);
assert.ok(quickTime > slowTime * 1.5, `hızlı oyuncu ${quickTime} sn oynadı`);
const all = new Set(quick.flatMap(({ seen }) => [...seen]));
for (const type of ["toss", "cut", "combo", "freeze", "party", "stage", "miss"]) assert.ok(all.has(type), `${type} olmadı`);
play(3, 0.2, 60, 14);

const put = (session: Session, kind: "elma" | "sogan", x: number, y = 5) =>
  session.items.push({ id: x * 100, kind, x, y, vx: 0, vy: 0, angle: 0, spin: 0, r: 0.7 });
const session = new Session(DAY, 1);
session.start();
for (const x of [1, 3, 5]) put(session, "elma", x);
session.slice(0, 5, 6, 5);
assert.deepEqual([session.score, session.items.length], [3, 0]);
for (let i = 0; i < 30; i++) session.update(FRAME);
assert.equal(session.score, 6, "üçlü kombo üç puan ekler");
put(session, "sogan", 3);
session.slice(0, 5, 6, 5);
assert.equal(session.hearts, HEARTS - 1);
session.score = STAGE_POINTS - 1;
put(session, "elma", 3);
session.slice(0, 5, 6, 5);
assert.deepEqual([session.stage, session.hearts], [1, HEARTS], "yüz puanda can gelir");

const idle = new Session(DAY, 4);
idle.start();
for (let i = 0; i < 60 * 60 && idle.status.phase === "playing"; i++) idle.update(FRAME);
assert.equal(idle.result()?.points, 0);
assert.ok(isFruit("kivi") && !isFruit("sogan"));
console.log(`Meyve Dilimle: yavaş oyuncu ${slowTime} sn ve ${slowScore} puan, hızlı oyuncu ${quickTime} sn ve ${quickScore} puan.`);

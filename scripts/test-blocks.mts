import assert from "node:assert/strict";
import { fits, place, shapes, startState, type State } from "../src/games/blok-yerlestirme/rules.ts";
import { Session } from "../src/games/blok-yerlestirme/session.ts";
import { playBlocks } from "./score-bots.mts";

const single = shapes.findIndex((shape) => shape.cells.length === 1);
const pair = shapes.findIndex((shape) => shape.width === 2 && shape.height === 1);
assert.equal(new Set(shapes.map((shape) => JSON.stringify(shape.cells))).size, shapes.length, "aynı parça iki kez yok");
assert.equal(fits(startState(1).board, shapes[pair], 7), false, "sağ kenardan taşmaz");
assert.equal(fits(startState(1).board, shapes[pair], -1), false);

// Son kare hem satırı hem sütunu tamamlar.
const board = Array.from({ length: 64 }, (_, i) => (i !== 0 && (i < 8 || i % 8 === 0) ? 1 : 0));
const state: State = { board, hand: [single, null, null], round: 0, score: 0, combo: 1 };
const placed = place(1, state, { slot: 0, cell: 0 })!;
assert.equal(placed.lines, 2);
assert.equal(placed.cleared.length, 15);
assert.equal(placed.gained, 1 + 10 * 4 * 2, "iki çizgi ve ikinci seri");
assert.ok(placed.state.board.every((value) => value === 0));
assert.equal(placed.state.round, 1, "el bitince yeni üçlü gelir");
assert.equal(place(1, state, { slot: 1, cell: 0 }), null, "boş yuvadan parça konmaz");
assert.equal(place(1, state, { slot: 0, cell: 1 }), null, "dolu kareye konmaz");

const DAY = "2026-12-28";
const scores: number[] = [];
const counts: number[] = [];
let slowest = 0;
for (let seed = 0; seed < 60; seed++) {
  const session = new Session(DAY, null, seed);
  session.subscribe(() => {});
  const startedAt = performance.now();
  const count = playBlocks(session, 200);
  slowest = Math.max(slowest, (performance.now() - startedAt) / count);
  counts.push(count);
  scores.push(session.status.score);
}
assert.ok(Math.min(...counts) >= 9, "hiçbir oyun ilk üç elde bitmez");

const session = new Session(DAY, null, 3);
playBlocks(session, 4);
const before = session.state;
playBlocks(session, 1);
const copy = new Session("2027-01-05", JSON.parse(JSON.stringify(session.save())));
assert.deepEqual([copy.state, copy.status], [session.state, session.status]);
copy.undo();
assert.deepEqual(copy.state, before);
assert.equal(new Session(DAY, { day: DAY, moves: [[0, 0]] }).status.started, false, "eski kayıt yeni oyun açar");
scores.sort((a, b) => a - b);
counts.sort((a, b) => a - b);
console.log(`Blok Yerleştirme: 60 oyun, parça ${counts[0]}-${counts.at(-1)} (ortanca ${counts[30]}), skor ortanca ${scores[30]}, en yüksek ${scores.at(-1)}, hamle başına en çok ${slowest.toFixed(1)} ms.`);

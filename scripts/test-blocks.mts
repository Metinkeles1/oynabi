import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { createPuzzle, fits, place, shapes, solve, startState, type State } from "../src/games/blok-yerlestirme/rules.ts";
import { Session } from "../src/games/blok-yerlestirme/session.ts";

const puzzle = { seed: 1, goal: 8 };
const single = shapes.findIndex((shape) => shape.cells.length === 1);
const pair = shapes.findIndex((shape) => shape.width === 2 && shape.height === 1);
assert.equal(new Set(shapes.map((shape) => JSON.stringify(shape.cells))).size, shapes.length, "aynı parça iki kez yok");
assert.equal(fits(startState(puzzle).board, shapes[pair], 7), false, "sağ kenardan taşmaz");
assert.equal(fits(startState(puzzle).board, shapes[pair], -1), false);

// Son kare hem satırı hem sütunu tamamlar.
const board = Array.from({ length: 64 }, (_, i) => (i !== 0 && (i < 8 || i % 8 === 0) ? 1 : 0));
const state: State = { board, hand: [single, null, null], round: 0, lines: 0 };
const placed = place(puzzle, state, { slot: 0, cell: 0 })!;
assert.equal(placed.lines, 2);
assert.equal(placed.cleared.length, 15);
assert.ok(placed.state.board.every((value) => value === 0));
assert.equal(placed.state.round, 1, "el bitince yeni üçlü gelir");
assert.equal(place(puzzle, state, { slot: 1, cell: 0 }), null, "boş yuvadan parça konmaz");
assert.equal(place(puzzle, state, { slot: 0, cell: 1 }), null, "dolu kareye konmaz");

const start = dayNumber("2026-12-25");
let slowest = 0;
let most = 0;
for (let i = 0; i < 731; i++) {
  const day = dayFromNumber(start + i);
  const startedAt = performance.now();
  const daily = createPuzzle(day);
  slowest = Math.max(slowest, performance.now() - startedAt);
  const session = new Session(day);
  const solution = solve(daily)!;
  for (const placement of solution) assert.ok(session.place(placement), day);
  assert.ok(session.status.won && session.result(), day);
  most = Math.max(most, solution.length);
  if (i < 7) {
    assert.deepEqual(new Session(day, JSON.parse(JSON.stringify(session.save()))).state, session.state);
    const partial = new Session(day);
    partial.place(solution[0]);
    const after = partial.state;
    partial.place(solution[1]);
    partial.undo();
    assert.deepEqual(partial.state, after);
  }
}
console.log(`Blok Yerleştirme: 731 günün hedefine ulaşıldı, en çok ${most} parça, en yavaş üretim ${slowest.toFixed(0)} ms.`);

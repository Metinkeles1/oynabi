import assert from "node:assert/strict";
import { dayNumber, describeDay } from "../src/lib/day.ts";
import {
  CAPACITY, EMPTY_TUBES, applyMove, colorCount, createPuzzle, getMove, isSolved, isTubeComplete, solve,
  undoMove, usefulMoves,
} from "../src/games/renk-siralama/rules.ts";
import { Session } from "../src/games/renk-siralama/session.ts";

// Hamle kuralları
assert.equal(getMove([[], [1]], 0, 1), null, "boş tüpten hamle olmaz");
assert.equal(getMove([[1], [2]], 0, 1), null, "farklı rengin üstüne konmaz");
assert.equal(getMove([[1], [1]], 0, 0), null, "aynı tüpe konmaz");
assert.equal(getMove([[1, 1, 1, 1], []], 0, 1), null, "biten tüp yerinden oynamaz");
assert.equal(getMove([[1], [2, 2, 2, 1]], 0, 1), null, "dolu tüpe konmaz");
assert.deepEqual(getMove([[2, 1, 1], [1]], 0, 1), { from: 0, to: 1, count: 2 });
assert.deepEqual(getMove([[2, 1, 1], [2, 2, 1]], 0, 1), { from: 0, to: 1, count: 1 }, "yalnızca sığan gider");
const before = [[2, 1, 1], [1]];
const move = getMove(before, 0, 1)!;
assert.deepEqual(applyMove(before, move), [[2], [1, 1, 1]]);
assert.deepEqual(undoMove(applyMove(before, move), move), before);
assert.equal(isSolved([[1, 1, 1, 1], []]), true);
assert.equal(isSolved([[1, 1, 1], [1]]), false);
assert.equal(usefulMoves([[1, 2, 1, 2], [2, 1, 2, 1]]).length, 0);

// Haftalık zorluk: 28 Aralık 2026 Pazartesi
const week = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"];
assert.deepEqual(week.map(colorCount), [5, 5, 6, 6, 7, 7, 8]);

// İki yıllık bölüm
const start = dayNumber("2026-12-25");
const seen = new Set<string>();
const lengths: number[] = [];
let slowest = 0;
for (let i = 0; i < 731; i++) {
  const day = new Date((start + i) * 86_400_000).toISOString().slice(0, 10);
  const startedAt = performance.now();
  const puzzle = createPuzzle(day);
  slowest = Math.max(slowest, performance.now() - startedAt);
  const colors = colorCount(day);

  assert.equal(puzzle.length, colors + EMPTY_TUBES, day);
  assert.equal(puzzle.filter((tube) => tube.length === 0).length, EMPTY_TUBES, day);
  const counts = new Array(colors).fill(0);
  for (const ball of puzzle.flat()) counts[ball]++;
  assert.ok(counts.every((count) => count === CAPACITY), day);
  assert.ok(!puzzle.some(isTubeComplete), day);
  assert.deepEqual(createPuzzle(day), puzzle, `${day} her seferinde aynı olmalı`);

  // Çözüm, oyunun kendi kurallarıyla baştan oynanır.
  const session = new Session(day);
  const solution = solve(puzzle)!;
  for (const { from, to } of solution) assert.ok(session.move(from, to), day);
  assert.ok(session.status.solved, day);
  lengths.push(solution.length);
  seen.add(JSON.stringify(puzzle));
}
assert.equal(seen.size, 731, "her gün farklı bölüm");

// Oturum: kayıt, geri al, baştan başla
const session = new Session("2026-12-31");
const [a, b] = solve(session.initial)!;
session.move(a.from, a.to);
const afterFirst = session.tubes;
session.move(b.from, b.to);
const saved = JSON.parse(JSON.stringify(session.save()));
assert.deepEqual(new Session("2026-12-31", saved).tubes, session.tubes);
assert.equal(new Session("2027-01-01", saved).status.moveCount, 0, "dünkü kayıt yeni güne taşınmaz");
assert.equal(new Session("2026-12-31", { day: "2026-12-31", moves: [[0, 0]] }).status.moveCount, 0);
session.undo();
assert.deepEqual(session.tubes, afterFirst);
session.restart();
assert.deepEqual(session.tubes, session.initial);

assert.equal(describeDay(week[6]).isSunday, true);
console.log(
  `731 bölüm çözüldü. Bulunan çözümler ${Math.min(...lengths)}-${Math.max(...lengths)} hamle, en yavaş üretim ${slowest.toFixed(0)} ms.`,
);

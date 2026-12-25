import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import {
  directions, goalFor, hasMove, slide, spawn, startBoard, type Board, type Direction,
} from "../src/games/sayi-birlestirme/rules.ts";
import { Session } from "../src/games/sayi-birlestirme/session.ts";

const row = (...cells: number[]): Board => [...cells, ...new Array(12).fill(0)];
const slideRow = (cells: number[], direction: Direction) => slide(row(...cells), direction)?.board.slice(0, 4);
assert.deepEqual(slideRow([2, 2, 2, 2], "left"), [4, 4, 0, 0], "aynı hamlede iki kez birleşmez");
assert.deepEqual(slideRow([4, 2, 2, 0], "left"), [4, 4, 0, 0]);
assert.deepEqual(slideRow([2, 2, 2, 0], "right"), [0, 0, 2, 4], "önce gidilen yöndeki çift birleşir");
assert.equal(slide(row(2, 4, 2, 4), "left"), null);
assert.equal(slide(row(2, 0, 0, 0), "down")!.board[12], 2);
assert.equal(hasMove([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]), false);
assert.deepEqual(startBoard("2026-12-28"), startBoard("2026-12-28"));

/** Basit oyuncu: boş kare, köşe ve sıralı dizilişe bakar, iki hamle ileriyi dener. */
const WEIGHTS = [15, 14, 13, 12, 8, 9, 10, 11, 7, 6, 5, 4, 0, 1, 2, 3].map((n) => 1.6 ** n);
const score = (board: Board) =>
  board.reduce((sum, value, i) => sum + value * WEIGHTS[i], 0) * (1 + board.filter((v) => v === 0).length * 0.12);
function best(day: string, turn: number, board: Board, depth: number): [number, Direction | null] {
  let top: [number, Direction | null] = [-1, null];
  for (const direction of directions) {
    const moved = slide(board, direction);
    if (!moved) continue;
    const next = spawn(day, turn, moved.board).board;
    const value = depth === 0 ? score(next) : best(day, turn + 1, next, depth - 1)[0];
    if (value > top[0]) top = [value, direction];
  }
  return top;
}

const start = dayNumber("2026-12-25");
let most = 0;
for (let i = 0; i < 731; i++) {
  const day = dayFromNumber(start + i);
  // Bazı günler daha ileriyi görmek gerekir.
  let won: Session | null = null;
  for (let depth = 2; depth <= 5 && !won; depth++) {
    const attempt = new Session(day);
    while (!attempt.status.won && !attempt.status.lost) {
      attempt.move(best(day, attempt.status.moveCount + 2, attempt.board, depth)[1]!);
    }
    if (attempt.status.won) won = attempt;
  }
  assert.ok(won, `${day}: hedef ${goalFor(day)} bulunamadı`);
  most = Math.max(most, won.status.moveCount);
  if (i < 5) {
    assert.deepEqual(new Session(day, JSON.parse(JSON.stringify(won.save()))).board, won.board);
    assert.equal(new Session(dayFromNumber(start + i + 1), won.save()).status.moveCount, 0);
  }
}

const session = new Session("2026-12-28");
for (const direction of directions) session.move(direction);
const moves = session.status.moveCount;
for (let i = 0; i < 4; i++) session.undo();
assert.equal(session.status.moveCount, moves - 3, "yalnızca üç geri alma");
session.restart();
assert.equal(session.status.undosLeft, 3);
console.log(`Sayı Birleştirme: 731 günün hedefine ulaşıldı, en uzunu ${most} hamle.`);

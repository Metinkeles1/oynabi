import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import {
  directions, goalFor, hasMove, slide, startBoard, type Board, type Direction,
} from "../src/games/sayi-birlestirme/rules.ts";
import { finishMerge } from "./merge-bot.mts";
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

const start = dayNumber("2026-12-25");
let most = 0;
for (let i = 0; i < 731; i++) {
  const day = dayFromNumber(start + i);
  const won = finishMerge(day);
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

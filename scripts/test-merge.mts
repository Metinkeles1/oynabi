import assert from "node:assert/strict";
import { directions, hasMove, largest, slide, startBoard, type Board, type Direction } from "../src/games/sayi-birlestirme/rules.ts";
import { Session } from "../src/games/sayi-birlestirme/session.ts";
import { playMerge } from "./score-bots.mts";

const row = (...cells: number[]): Board => [...cells, ...new Array(12).fill(0)];
const slideRow = (cells: number[], direction: Direction) => slide(row(...cells), direction)?.board.slice(0, 4);
assert.deepEqual(slideRow([2, 2, 2, 2], "left"), [4, 4, 0, 0], "aynı hamlede iki kez birleşmez");
assert.deepEqual(slideRow([4, 2, 2, 0], "left"), [4, 4, 0, 0]);
assert.deepEqual(slideRow([2, 2, 2, 0], "right"), [0, 0, 2, 4], "önce gidilen yöndeki çift birleşir");
assert.equal(slide(row(2, 4, 2, 4), "left"), null);
assert.equal(slide(row(2, 0, 0, 0), "down")!.board[12], 2);
assert.equal(hasMove([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]), false);
assert.deepEqual(startBoard(5), startBoard(5));

const DAY = "2026-12-28";
const paired = { seed: 1, state: { board: row(8, 8, 4, 4), score: 10, turn: 9 } };
const merging = new Session(DAY, paired);
merging.move("left");
assert.equal(merging.status.score, 10 + 16 + 8, "birleşen sayılar kadar puan");

const scores: number[] = [];
const tops: Record<number, number> = {};
for (let seed = 0; seed < 300; seed++) {
  const session = new Session(DAY, null, seed);
  playMerge(session);
  assert.ok(session.status.over && session.result()!.points === session.status.score);
  scores.push(session.status.score);
  const top = largest(session.state.board);
  tops[top] = (tops[top] ?? 0) + 1;
}

const session = new Session(DAY, null, 7);
assert.equal(session.save(), null, "başlamamış oyun kaydedilmez");
for (let i = 0; i < 12; i++) session.move(directions[i % 4]);
const copy = new Session("2027-01-05", JSON.parse(JSON.stringify(session.save())));
assert.deepEqual([copy.state, copy.status], [session.state, session.status], "yarım oyun ertesi gün sürer");
for (let i = 0; i < 5; i++) session.undo();
assert.equal(session.status.undosLeft, 0, "yalnızca üç geri alma");
assert.equal(session.canUndo, false);
session.restart();
assert.deepEqual([session.status.score, session.status.undosLeft], [0, 3]);
for (const broken of ["x", { day: DAY, moves: "012" }, { seed: 1, state: { board: [3], score: 1, turn: 1 } }]) {
  assert.equal(new Session(DAY, broken).status.started, false, "bozuk veya eski kayıt yeni oyun açar");
}
scores.sort((a, b) => a - b);
console.log(`Sayı Birleştirme: 300 oyun bitti, skor ${scores[0]}-${scores.at(-1)}, ortanca ${scores[150]}, en büyük sayılar`, tops);

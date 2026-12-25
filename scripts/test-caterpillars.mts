import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { levelKey } from "../src/lib/level.ts";
import { createGarden, findBlocker, findFree, type Garden } from "../src/games/tirtil-kacisi/rules.ts";
import { HINT_LIMIT, Session } from "../src/games/tirtil-kacisi/session.ts";

// Üstteki tırtıl sağa bakar, yolunu dikey duran kapatır.
const small: Garden = {
  width: 4,
  height: 3,
  caterpillars: [{ cells: [1, 0], direction: 0 }, { cells: [3, 7], direction: 3 }],
};
assert.deepEqual(findBlocker(small, new Set(), 0), { index: 1, steps: 1 });
assert.equal(findBlocker(small, new Set(), 1), null);
assert.equal(findBlocker(small, new Set([1]), 0), null);

function check(key: string) {
  const startedAt = performance.now();
  const garden = createGarden(key);
  const time = performance.now() - startedAt;
  const { width, height, caterpillars } = garden;
  const used = caterpillars.flatMap(({ cells }) => cells);
  assert.equal(new Set(used).size, used.length, `${key}: tırtıllar üst üste`);
  for (const { cells, direction } of caterpillars) {
    assert.ok(cells.length >= 2);
    cells.slice(1).forEach((cell, i) => {
      const dx = Math.abs((cell % width) - (cells[i] % width));
      const dy = Math.abs(Math.floor(cell / width) - Math.floor(cells[i] / width));
      assert.equal(dx + dy, 1, `${key}: kopuk tırtıl`);
    });
    assert.equal(cells[0] - cells[1], [1, width, -1, -width][direction], `${key}: baş ters yöne bakıyor`);
  }
  // Çıkabilenler hangi sırayla çıkarsa çıksın bahçe boşalmalı.
  const free = findFree(garden, new Set()).length;
  for (const last of [false, true]) {
    const gone = new Set<number>();
    while (gone.size < caterpillars.length) {
      const next = findFree(garden, gone).at(last ? -1 : 0);
      assert.ok(next !== undefined, `${key}: bahçe kilitlendi`);
      gone.add(next);
    }
  }
  assert.ok(free < caterpillars.length, `${key}: hiçbir tırtılın önü kapalı değil`);
  return { time, count: caterpillars.length, free, filled: used.length / (width * height) };
}

const start = dayNumber("2026-12-25");
const days = Array.from({ length: 731 }, (_, i) => check(dayFromNumber(start + i)));
const levels = Array.from({ length: 30 }, (_, i) => check(levelKey(i + 1)));
const all = [...days, ...levels];

const session = new Session("2026-12-28");
const blocked = session.garden.caterpillars.findIndex((_, i) => findBlocker(session.garden, session.gone, i));
session.tap(blocked);
assert.equal(session.status.bumps, 1);
assert.equal(session.gone.size, 0);
for (let i = 0; i <= HINT_LIMIT; i++) session.hint();
assert.equal(session.status.hintsLeft, 0);
session.tap(findFree(session.garden, session.gone)[0]);
const copy = new Session("2026-12-28", JSON.parse(JSON.stringify(session.save())));
assert.deepEqual(copy.status, session.status);
assert.equal(new Session("2026-12-29", session.save()).gone.size, 0, "dünkü kayıt bugüne taşınmaz");
assert.equal(new Session("2026-12-28", { day: "2026-12-28", gone: [blocked, 999, "x"], bumps: "y" }).gone.size, 0);
session.restart();
assert.equal(session.status.started, false);

console.log("Bölümler (tırtıl/başta çıkabilen):", levels.map(({ count, free }) => `${count}/${free}`).join(" "));
console.log(
  `Tırtıl Kaçışı: 731 gün ve 30 bölüm boşaldı, en az %${(Math.min(...all.map((g) => g.filled)) * 100).toFixed(0)} dolu, günlerde başta ortalama ${(days.reduce((t, g) => t + g.free, 0) / days.length).toFixed(1)} çıkış, en yavaş üretim ${Math.max(...all.map((g) => g.time)).toFixed(0)} ms.`,
);

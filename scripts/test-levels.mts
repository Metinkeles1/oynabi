// Her oyunun bütün bölümleri açılır, bitirilir ve yıldız verir.
import assert from "node:assert/strict";
import { finishMerge } from "./merge-bot.mts";
import { dayKey } from "../src/lib/day.ts";
import { levelKey, levelOf, progressKey } from "../src/lib/level.ts";
import {
  addDailyStars, addLevelStars, nextLevel, openLevels, parseBonus, parseLevels, starsFor, sum,
} from "../src/lib/stars.ts";
import type { GameResult } from "../src/lib/session.ts";
import { VERSUS_LEVELS, VersusSession, levelFor, type VersusRules } from "../src/lib/versus.ts";
import { solve as solveBlocks } from "../src/games/blok-yerlestirme/rules.ts";
import { Session as Blocks } from "../src/games/blok-yerlestirme/session.ts";
import { rules as mill } from "../src/games/dokuz-tas/rules.ts";
import { STEP as RUN_STEP, solve as solveRun } from "../src/games/engelden-kac/rules.ts";
import { Session as Runner } from "../src/games/engelden-kac/session.ts";
import { Session as Words } from "../src/games/gunun-kelimesi/session.ts";
import { STEP as RACE_STEP, autopilot as raceBot } from "../src/games/gunun-pisti/rules.ts";
import { Session as Race } from "../src/games/gunun-pisti/session.ts";
import { rules as mangala } from "../src/games/mangala/rules.ts";
import { solve as solvePark } from "../src/games/otoparktan-cik/rules.ts";
import { Session as Park } from "../src/games/otoparktan-cik/session.ts";
import { solve as solveTubes } from "../src/games/renk-siralama/rules.ts";
import { Session as Tubes } from "../src/games/renk-siralama/session.ts";
import { findFree } from "../src/games/tirtil-kacisi/rules.ts";
import { Session as Caterpillars } from "../src/games/tirtil-kacisi/session.ts";
import { STEP as HILL_STEP, autopilot as hillBot, findCruise } from "../src/games/tepe-yolu/rules.ts";
import { Session as Hills } from "../src/games/tepe-yolu/session.ts";

assert.equal(levelOf(dayKey()), null, "gerçek gün bölüm sayılmaz");
assert.equal(levelOf(levelKey(1)), 1);
assert.equal(levelOf(levelKey(30)), 30);
assert.notEqual(progressKey("a", levelKey(3)), progressKey("a", dayKey()));
assert.equal(nextLevel([], 30), 1);
assert.equal(openLevels([], 30), 1);
assert.deepEqual(addLevelStars([3], 3, 2), [3, 0, 2]);
assert.deepEqual(addLevelStars([3], 1, 1), [3], "kötü sonuç yıldızı azaltmaz");
assert.equal(nextLevel([3, 0, 2], 30), 4);
assert.equal(nextLevel([3, 2, 3], 3), 2);
assert.equal(openLevels([1], 30), 2, "bir bölüm bir bölüm açar");
assert.equal(openLevels([3, 0, 2], 5), 4);
assert.equal(openLevels([3, 3, 3], 3), 3);
assert.deepEqual(parseLevels([1, "x", 9, 3]), [1, 0, 0, 3]);
const once = addDailyStars(parseBonus("bozuk"), "2026-12-28", 2);
assert.equal(addDailyStars(once, "2026-12-28", 3).total, 3);
assert.equal(addDailyStars(once, "2026-12-28", 1).total, 2);
assert.equal(addDailyStars(once, "2026-12-29", 1).total, 3);
assert.deepEqual([5, 7, 8].map((value) => starsFor(value, { three: 5, two: 7, text: String })), [3, 2, 1]);

function winVersus<S, M>(rules: VersusRules<S, M>, key: string) {
  // Rakip kadar güçlü oynayan oyuncu, birkaç denemede kazanabilmelidir.
  for (let attempt = 0; attempt < 12; attempt++) {
    const session = new VersusSession(rules, key);
    let seed = attempt * 97 + 5;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 400 && session.status.winner === null; i++) {
      if (session.status.computerTurn) session.playComputer();
      else session.play(rules.choose(session.state, Math.min(4, levelFor(key) + 1) as 4, random));
    }
    const result = session.result();
    if (result) return result;
  }
  return null;
}

const games: Record<string, (key: string) => GameResult | null> = {
  "renk-siralama": (key) => {
    const session = new Tubes(key);
    for (const { from, to } of solveTubes(session.initial)!) session.move(from, to);
    return session.result();
  },
  "blok-yerlestirme": (key) => {
    const session = new Blocks(key);
    for (const placement of solveBlocks(session.puzzle)!) session.place(placement);
    return session.result();
  },
  "engelden-kac": (key) => {
    const session = new Runner(key);
    const taps = new Set(solveRun(session.course)!);
    session.tap();
    for (let step = 0; session.status.phase === "running"; step++) {
      if (taps.has(step)) session.tap();
      session.update(RUN_STEP);
    }
    return session.result();
  },
  "gunun-kelimesi": (key) => {
    const session = new Words(key);
    for (const letter of session.answer) session.type(letter);
    session.submit();
    return session.result();
  },
  "gunun-pisti": (key) => {
    const session = new Race(key);
    session.start();
    while (session.status.phase === "racing") session.update(RACE_STEP, raceBot(session.car, session.track));
    return session.result();
  },
  "otoparktan-cik": (key) => {
    const session = new Park(key);
    for (const { vehicle, to } of solvePark(session.level.vehicles, session.level.start)!) session.move(vehicle, to);
    return session.result();
  },
  "tepe-yolu": (key) => {
    const session = new Hills(key);
    const cruise = findCruise(session.road)!;
    session.start();
    while (session.status.phase === "driving") session.update(HILL_STEP, hillBot(session.car, session.road, cruise));
    return session.result();
  },
  "tirtil-kacisi": (key) => {
    const session = new Caterpillars(key);
    while (!session.status.won) session.tap(findFree(session.garden, session.gone)[0]);
    return session.result();
  },
  "sayi-birlestirme": (key) => finishMerge(key)?.result() ?? null,
  mangala: (key) => winVersus(mangala, key),
  "dokuz-tas": (key) => winVersus(mill, key),
};

for (const [slug, finish] of Object.entries(games)) {
  const count = slug === "mangala" || slug === "dokuz-tas" ? VERSUS_LEVELS : 30;
  const stars: number[] = [];
  let slowest = 0;
  for (let level = 1; level <= count; level++) {
    const startedAt = performance.now();
    const result = finish(levelKey(level));
    slowest = Math.max(slowest, performance.now() - startedAt);
    assert.ok(result, `${slug} ${level}. bölüm bitirilemedi`);
    stars.push(result.stars);
  }
  console.log(`${slug}: ${count} bölüm bitti, bilgisayarın yıldızları ${stars.join("")} (toplam ${sum(stars)}), en yavaş ${slowest.toFixed(0)} ms.`);
}

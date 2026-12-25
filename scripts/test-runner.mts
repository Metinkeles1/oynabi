import assert from "node:assert/strict";
import { STEP, createChunk } from "../src/games/engelden-kac/rules.ts";
import { Session } from "../src/games/engelden-kac/session.ts";
import { playRunner } from "./score-bots.mts";

const DAY = "2026-12-28";
let slowest = 0;
let chunks = 0;
for (let seed = 0; seed < 60; seed++) {
  for (let index = 0, from = 0; index < 25; index++, chunks++) {
    const startedAt = performance.now();
    const chunk = createChunk(seed, index, from);
    slowest = Math.max(slowest, performance.now() - startedAt);
    if (index === 5) assert.deepEqual(createChunk(seed, index, from), chunk);
    assert.ok(chunk.obstacles.length >= 2);
    from = chunk.to;
  }
}

// Parçalar art arda da geçilebilir olmalı.
const scores: number[] = [];
const seen = new Set<string>();
for (let seed = 100; seed < 125; seed++) {
  const session = new Session(DAY, seed);
  session.subscribe(({ type }) => seen.add(type));
  playRunner(session, 900);
  assert.equal(session.status.phase, "running", `${seed}: ${session.runner.x.toFixed(0)} metrede çarptı`);
  scores.push(session.score);
}
for (const type of ["jump", "land", "coin", "close"]) assert.ok(seen.has(type), `${type} olmadı`);

// Hiç dokunmayan oyuncu ilk engelde çarpar; kalkan bir çarpmayı karşılar.
const idle = (shield: boolean) => {
  const session = new Session(DAY, 1);
  session.shield = shield;
  let smashed = 0;
  session.subscribe(({ type }) => (smashed += type === "smash" ? 1 : 0));
  session.tap();
  while (session.status.phase === "running") session.update(STEP);
  return { session, smashed };
};
const powered = new Session(DAY, 2);
powered.powers = [{ kind: "magnet", x: 2, y: 0.5 }, { kind: "shield", x: 4, y: 0.5 }];
playRunner(powered, 6);
assert.ok(powered.magnet > 0 && powered.shield, "güçler alınır");

const plain = idle(false);
const saved = idle(true);
assert.deepEqual([plain.smashed, saved.smashed], [0, 1]);
assert.ok(saved.session.runner.x > plain.session.runner.x);
assert.equal(plain.session.result()!.points, plain.session.score);
plain.session.restart();
assert.deepEqual([plain.session.score, plain.session.result(), plain.session.status.phase], [0, null, "ready"]);
console.log(`Engelden Kaç: ${chunks} yol parçası geçildi, 900 metrede skor ${Math.min(...scores)}-${Math.max(...scores)}, en yavaş parça ${slowest.toFixed(0)} ms.`);

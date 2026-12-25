import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { composeTune, type Mood } from "../src/lib/tune.ts";

const DAYS = 731;
const start = dayNumber("2026-12-25");
const scales: Record<Mood, [number, number[]]> = {
  sakin: [60, [0, 2, 4, 5, 7, 9, 11]],
  derin: [57, [0, 2, 3, 5, 7, 8, 10]],
  hareketli: [62, [0, 2, 4, 5, 7, 9, 11]],
};

for (const mood of Object.keys(scales) as Mood[]) {
  const [root, scale] = scales[mood];
  let repeats = 0;
  let previous = "";
  for (let i = 0; i < DAYS; i++) {
    const day = dayFromNumber(start + i);
    const tune = composeTune(day, mood);
    assert.deepEqual(tune, composeTune(day, mood), "aynı gün aynı müzik");
    assert.equal(tune.notes[0].step, 0);
    for (const [n, note] of tune.notes.entries()) {
      assert.ok(scale.includes((((note.midi - root) % 12) + 12) % 12), `${day} dizi dışı ses`);
      assert.ok(note.midi >= 30 && note.midi <= 88, `${day} duyulmayan ses ${note.midi}`);
      assert.ok(note.step + note.length <= tune.steps, "nota döngüyü aşmaz");
      if (n > 0) assert.ok(note.step >= tune.notes[n - 1].step, "notalar sıralı");
    }
    const lead = tune.notes.filter((note) => note.voice === "lead");
    for (let n = 1; n < lead.length; n++) assert.ok(Math.abs(lead[n].midi - lead[n - 1].midi) <= 12, `${day} ezgi bir oktavdan fazla atlamaz`);
    const melody = lead.map((note) => `${note.step}:${note.midi}`).join();
    if (melody === previous) repeats += 1;
    previous = melody;
  }
  assert.equal(repeats, 0, "art arda iki gün aynı ezgi gelmez");
}
console.log(`Müzik: ${DAYS} günün üç ezgisi de uyumlu, art arda gün tekrarı yok.`);

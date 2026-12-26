import assert from "node:assert/strict";
import { createRandom } from "../src/lib/random.ts";
import { HEARTS, LANES, isLong, layTiles, type Tile } from "../src/games/ritim-tuslari/rules.ts";
import { Session } from "../src/games/ritim-tuslari/session.ts";
import { parseNotes, songs } from "../src/games/ritim-tuslari/songs.ts";

const DAY = "2026-12-28";
const FRAME = 1 / 60;

for (const song of songs) {
  const notes = parseNotes(song.notes);
  assert.ok(notes.length >= 30, `${song.name} çok kısa`);
  for (const { midi } of notes) assert.ok(midi >= 52 && midi <= 88, `${song.name} duyulmayan ses ${midi}`);
  for (let seed = 0; seed < 50; seed++) {
    const { tiles, end } = layTiles(song, 0, createRandom(seed));
    const used = new Set(tiles.map(({ lane }) => lane));
    assert.equal(used.size, LANES, `${song.name} dört sütunu da kullanır`);
    tiles.forEach((tile, i) => {
      assert.ok(tile.lane >= 0 && tile.lane < LANES);
      if (i === 0) return;
      assert.notEqual(tile.lane, tiles[i - 1].lane, "art arda aynı sütun");
      assert.ok(tile.start >= tiles[i - 1].start + tiles[i - 1].rows, "tuşlar üst üste binmez");
    });
    assert.ok(end > tiles.at(-1)!.start + tiles.at(-1)!.rows);
  }
}

/** Tuş çizgiye gelince basar; uzun tuşu sonuna kadar tutar. */
function play(index: number, seconds: number, offset = 0) {
  const session = new Session(DAY, index);
  session.choose(songs[index]);
  for (let time = 0; time < seconds && session.status.phase === "playing"; time += FRAME) {
    session.update(FRAME);
    const { next } = session;
    if (next && next.start + 0.35 - offset <= session.position) session.press(next.lane);
  }
  return session;
}
const scores = songs.map((_, i) => {
  const session = play(i, 120);
  assert.equal(session.hearts, HEARTS, `${songs[i].name} hatasız çalınabilir`);
  assert.ok(session.round >= 1, `${songs[i].name} ikinci tura geçer`);
  return session.score;
});
assert.ok(play(0, 60).score > play(0, 60, 1.5).score, "tam zamanında basmak daha çok puan");

const idle = new Session(DAY, 1);
idle.choose(songs[0]);
for (let i = 0; i < 60 * 30 && idle.status.phase === "playing"; i++) idle.update(FRAME);
assert.equal(idle.result()?.points, 0, "hiç dokunmayan oyuncu kaybeder");

const session = new Session(DAY, 5);
session.choose(songs[0]);
assert.equal(session.press(0), null);
assert.equal(session.hearts, HEARTS, "tuş görünmeden dokunmak ceza değildir");
while (session.next!.start - session.position > 1) session.update(FRAME);
const wrong = (session.next!.lane + 1) % LANES;
session.press(wrong);
session.press(wrong);
assert.equal(session.hearts, HEARTS - 1, "art arda titreyen dokunuş tek can götürür");

// Uzun tuş erken bırakılınca kalan puan gelmez.
const hold = (rows: number) => {
  const held = new Session(DAY, 9);
  held.choose(songs.find(({ id }) => id === "cingirak")!);
  let long: Tile | null = null;
  while (!long) {
    held.update(FRAME);
    if (held.next!.start <= held.position) long = held.press(held.next!.lane);
  }
  assert.ok(isLong(long));
  const before = held.score;
  const from = held.position;
  while (held.position - from < rows) held.update(FRAME);
  held.release(long);
  return held.score - before;
};
assert.ok(hold(4) > hold(1.2));
console.log(`Ritim Tuşları: ${songs.length} ezgi çalındı, iki dakikada hatasız skorlar ${scores.join(" ")}.`);

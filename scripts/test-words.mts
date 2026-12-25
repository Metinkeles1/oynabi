import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { ALPHABET, KEY_ROWS, evaluate, letterMarks, upper, wordFor } from "../src/games/gunun-kelimesi/rules.ts";
import { Session } from "../src/games/gunun-kelimesi/session.ts";
import { words } from "../src/games/gunun-kelimesi/words.ts";

assert.equal(ALPHABET.length, 29);
assert.deepEqual([...KEY_ROWS.join("")].sort(), [...ALPHABET].sort(), "klavyede her harf bir kez var");
assert.equal(new Set(words).size, words.length, "aynı kelime iki kez yok");
for (const word of words) assert.ok(word.length === 5 && [...upper(word)].every((l) => ALPHABET.includes(l)), word);
assert.equal(upper("ılişi"), "ILİŞİ");

const short = (guess: string, answer: string) => evaluate(guess, answer).map((mark) => mark[0]).join("");
assert.equal(short("KALEM", "KALEM"), "ccccc");
assert.equal(short("LAMBA", "KALEM"), "pcpaa", "ikinci A işaretlenmez");
assert.equal(evaluate("AAAAA", "KANAT").filter((mark) => mark !== "absent").length, 2);
assert.equal(letterMarks(["LAMBA", "KALEM"], "KALEM").get("L"), "correct");

const start = dayNumber("2026-12-25");
const seen = new Set(words.map((_, i) => wordFor(dayFromNumber(start + i))));
assert.equal(seen.size, words.length, "liste bitmeden kelime tekrar etmez");

const session = new Session("2026-12-28");
session.submit();
assert.equal(session.status.guessCount, 0, "eksik kelime sayılmaz");
for (const letter of session.answer + "A") session.type(letter);
assert.equal(session.status.typed, session.answer);
session.submit();
assert.ok(session.status.won);
assert.equal(session.result()!.score, "1/6");
assert.equal(new Session("2026-12-28", JSON.parse(JSON.stringify(session.save()))).status.won, true);

const loser = new Session("2026-12-28");
for (let i = 0; i < 7; i++) {
  for (const letter of "JJJJJ") loser.type(letter);
  loser.submit();
}
assert.ok(loser.status.lost && loser.result() === null);
assert.equal(new Session("2026-12-28", { day: "2026-12-28", guesses: ["abc", 5] }).status.guessCount, 0);
console.log(`Günün Kelimesi: ${words.length} kelime uygun, ${words.length} gün tekrar yok.`);

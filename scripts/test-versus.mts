import assert from "node:assert/strict";
import { createRandom } from "../src/lib/random.ts";
import { VersusSession, type Level, type VersusRules } from "../src/lib/versus.ts";
import * as mangala from "../src/games/mangala/rules.ts";
import * as nine from "../src/games/dokuz-tas/rules.ts";

// Mangala kuralları
const pits = (changes: Record<number, number>) => Array.from({ length: 14 }, (_, i) => changes[i] ?? 0);
const at = (changes: Record<number, number>, turn: 0 | 1 = 0): mangala.State => ({ pits: pits(changes), turn, over: false });
const opening = mangala.sow(mangala.start(), 2)!;
assert.deepEqual(opening.path, [2, 3, 4, 5], "ilk taş alındığı kuyuya bırakılır");
assert.equal(opening.state.turn, 1);
assert.deepEqual(mangala.sow(mangala.start(), 3)!.path, [3, 4, 5, 6]);
assert.equal(mangala.sow(mangala.start(), 3)!.state.turn, 0, "son taş hazinedeyse bir daha oynanır");
assert.equal(mangala.sow(mangala.start(), 8), null, "rakibin kuyusu oynanmaz");
assert.deepEqual(mangala.sow(at({ 0: 1, 1: 2, 8: 1 }), 0)!.path, [1], "tek taş yandaki kuyuya geçer");
const even = mangala.sow(at({ 0: 1, 5: 3, 7: 3, 9: 1 }), 5)!;
assert.deepEqual(even.captured, [7], "çift yapılan rakip kuyusu alınır");
assert.equal(even.state.pits[6], 5);
const empty = mangala.sow(at({ 0: 1, 4: 2, 11: 3, 9: 2 }), 0)!;
assert.deepEqual(empty.captured, [1, 11], "boş kuyuya düşen taş karşısını alır");
assert.equal(empty.state.pits[6], 4);
assert.deepEqual(mangala.sow(at({ 0: 1, 4: 2, 9: 2 }), 0)!.captured, [], "karşısı boşsa alınmaz");
assert.ok(!mangala.sow(at({ 5: 10, 0: 1, 7: 1 }), 5)!.path.includes(13), "rakip hazinesi atlanır");
const last = mangala.sow(at({ 5: 1, 6: 20, 13: 22, 8: 5 }), 5)!.state;
assert.ok(last.over);
assert.equal(last.pits[6], 26, "önce bitiren kalan taşları alır");
assert.equal(mangala.winner(last), 0);

// Dokuz Taş kuralları
assert.equal(nine.mills.length, 16);
assert.equal(nine.neighbors.flat().length, 64, "32 çizgi");
nine.neighbors.forEach((near, point) => near.forEach((other) => assert.ok(nine.neighbors[other].includes(point))));
const board = (red: number[], blue: number[]) =>
  Array.from({ length: 24 }, (_, i) => (red.includes(i) ? 1 : blue.includes(i) ? 2 : 0));
const placing: nine.State = { board: board([0, 1], [8, 9, 10, 20]), inHand: [5, 5], turn: 0, quiet: 0 };
assert.deepEqual(
  nine.legalMoves(placing).filter((move) => move.to === 2).map((move) => move.capture),
  [20],
  "üçlüdeki taş korunur",
);
assert.equal(nine.play(placing, { from: -1, to: 2, capture: -1 }), null, "üçlü olunca taş almak gerekir");
const flying: nine.State = { board: board([0, 4, 12], [1, 7, 20, 22]), inHand: [0, 0], turn: 0, quiet: 0 };
assert.ok(nine.legalMoves(flying).some((move) => move.from === 0 && move.to === 17), "üç taşla uçulur");
const blocked: nine.State = { board: board([0, 2, 4, 6], [1, 3, 5, 7]), inHand: [0, 0], turn: 0, quiet: 0 };
assert.equal(nine.winner(blocked), 1, "kıpırdayamayan kaybeder");
assert.equal(nine.winner({ ...flying, board: board([0, 4], [1, 7, 20]) }), 1);
assert.equal(nine.winner({ ...flying, quiet: 50 }), "draw");

/** İki seviyeyi karşılaştırır; 0, rastgele oynayandır. */
function match<State, Move>(
  rules: VersusRules<State, Move>, legal: (state: State) => Move[], levels: [Level | 0, Level | 0], games: number,
) {
  const wins = [0, 0];
  let slowest = 0;
  for (let game = 0; game < games; game++) {
    const random = createRandom(game + 1);
    const first = game % 2;
    let state = rules.start();
    let plies = 0;
    while (rules.winner(state) === null) {
      assert.ok(plies++ < 400, "oyun bitmiyor");
      const player = (rules.turn(state) + first) % 2;
      const level = levels[player];
      const options = legal(state);
      const startedAt = performance.now();
      const move = level === 0 ? options[Math.floor(random() * options.length)] : rules.choose(state, level, random);
      slowest = Math.max(slowest, performance.now() - startedAt);
      const next = rules.play(state, move);
      assert.ok(next, "bilgisayar kurala uymayan hamle yaptı");
      state = next;
    }
    const winner = rules.winner(state);
    if (winner !== null && winner !== "draw") wins[(winner + first) % 2]++;
  }
  return { wins, slowest };
}

function check<State, Move>(name: string, rules: VersusRules<State, Move>, legal: (state: State) => Move[], games: number) {
  const easy = match(rules, legal, [1, 0], games * 3);
  const strong = match(rules, legal, [4, 1], games);
  assert.ok(easy.wins[0] > easy.wins[1] * 2, `${name}: kolay seviye rastgeleyi yenmeli ${easy.wins}`);
  assert.ok(strong.wins[0] > strong.wins[1] * 2, `${name}: çok zor seviye kolayı yenmeli ${strong.wins}`);

  // Oturum: kayıt, bilgisayar sırası, iki kişilik oyun
  const session = new VersusSession(rules, "2026-12-28");
  session.play(legal(session.state)[0]);
  assert.equal(session.status.computerTurn, true);
  assert.equal(session.play(legal(session.state)[0]), false, "bilgisayarın yerine oynanamaz");
  session.playComputer();
  assert.deepEqual(new VersusSession(rules, "2026-12-28", JSON.parse(JSON.stringify(session.save()))).state, session.state);
  session.restart("friend");
  session.play(legal(session.state)[0]);
  assert.equal(session.status.computerTurn, false);
  console.log(`${name}: kolay-rastgele ${easy.wins.join("-")}, çok zor-kolay ${strong.wins.join("-")}, en yavaş hamle ${strong.slowest.toFixed(0)} ms.`);
}

const only = process.argv[2];
if (only !== "dokuz-tas") check("Mangala", mangala.rules, mangala.legalMoves, 20);
if (only !== "mangala") check("Dokuz Taş", nine.rules, nine.legalMoves, 10);

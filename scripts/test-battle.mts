// Çöp Adam Krallığı: kurallar, geliştirmeler ve oturum. Bölümlerin bitirilebildiğini test-levels.mts denetler.
import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { levelKey } from "../src/lib/level.ts";
import {
  KINDS, LEVELS, UNLOCKS, UPGRADES, UPGRADE_COSTS, goalsFor, noUpgrades, parseUpgrades, spent, spentOn, stageFor,
} from "../src/games/cop-adam-kralligi/levels.ts";
import { Battle, CROWD, QUEUE, STATS, STEP, unlockedAt } from "../src/games/cop-adam-kralligi/rules.ts";
import { Session } from "../src/games/cop-adam-kralligi/session.ts";
import { buyEvenly, playChild, playSmart, playSolo } from "./battle-bot.mts";

const run = (battle: Battle, seconds: number) => {
  for (let i = 0; i < seconds / STEP; i++) battle.step();
};

// Asker alma
const first = new Battle(levelKey(1), 1);
assert.equal(first.train("archer"), false, "kilitli asker alınmaz");
assert.equal(first.train("sword"), true);
assert.equal(first.gems, 130 - STATS.sword.cost);
assert.equal(first.train("sword"), true);
assert.equal(first.train("sword"), false, "kristal yetmez");
run(first, STATS.sword.train * 2 + 0.2);
assert.equal(first.count(0, "sword"), 2);
const rich = new Battle(levelKey(1), LEVELS);
rich.gems = 1e6;
for (let i = 0; i < 20; i++) rich.train("miner");
assert.equal(rich.queue.length, QUEUE);
for (let i = 0; i < 40; i++) {
  run(rich, 4);
  KINDS.forEach((kind) => rich.train(kind));
}
assert.ok(rich.count(0) + rich.queue.length <= CROWD, "ordu sınırı aşılmaz");
assert.ok(rich.count(0, "miner") <= 6);

// Madenci kristal taşır, kazma geliştirmesi geliri artırır.
const income = (mine: number) => {
  const battle = new Battle(levelKey(1), 1, { ...noUpgrades(), mine });
  run(battle, 25);
  return battle.gems;
};
assert.ok(income(0) > 130 + 3 * 25, "madenci kristal getirir");
assert.ok(income(5) > income(0) * 1.2);

// Büyüler
const magic = new Battle(levelKey(4), 9);
assert.equal(magic.cast("rain"), false, "büyü dolmadan yapılmaz");
run(magic, 9);
assert.ok(magic.units.some(({ side }) => side === 1));
assert.equal(magic.cast("rain"), true);
assert.equal(magic.cast("rain"), false);
magic.hero!.hp = 10;
assert.equal(magic.cast("heal"), true);
assert.ok(magic.hero!.hp > 100);

// Komutan yenilince dinlenip döner.
magic.hero!.hp = 0;
magic.step();
assert.equal(magic.hero, null);
run(magic, 12.2);
assert.ok(magic.hero);

// Hiçbir şey yapmayan kaybeder, aynı bölüm her seferinde aynıdır.
const idle = new Battle(levelKey(20), 20);
run(idle, 400);
assert.equal(idle.winner, 1);
const twins = [1, 2].map(() => {
  const battle = new Battle(levelKey(33), 33, buyEvenly(64));
  playSmart(battle);
  return [battle.time, battle.castles[0].hp];
});
assert.deepEqual(twins[0], twins[1]);

// Komutan tek başına hiçbir kaleyi yıkamaz.
for (let level = 1; level <= LEVELS; level++) {
  if (stageFor(levelKey(level)).mode === "defend") continue;
  const battle = new Battle(levelKey(level), level, buyEvenly((level - 1) * 3));
  playSolo(battle);
  assert.notEqual(battle.winner, 0, `${level}. bölümü komutan tek başına kazandı`);
}

// Yakın dövüşçü aynı hizada olmayan rakibe vuramaz, önce yanına yürür.
const line = new Battle(levelKey(1), 1);
const enemy = line.units.find(({ side }) => side === 1)!;
const { hero } = line;
Object.assign(hero!, { x: 20, y: 0.5 });
Object.assign(enemy, { x: 20.8, y: 5.5, post: 5.5, charging: true });
line.heroGoal = { x: 20, y: 0.5 };
const health = [hero!.hp, enemy.hp];
run(line, 0.5);
assert.deepEqual([hero!.hp, enemy.hp], health, "farklı hizadakiler birbirine vurmaz");
run(line, 1.8);
assert.ok(enemy.hp < health[1], "aynı hizaya gelince dövüşürler");
assert.ok(enemy.hp > 0 && Math.abs(hero!.y - enemy.y) < 0.8);

// Bölümler
for (let level = 1; level <= LEVELS; level++) {
  const { mode, world } = stageFor(levelKey(level));
  assert.equal(mode, level % 10 === 0 ? "boss" : level % 5 === 0 ? "defend" : "siege");
  assert.equal(world, Math.floor((level - 1) / 10));
  const { three, two } = goalsFor(levelKey(level));
  assert.ok(three < two);
}
assert.equal(new Set(Array.from({ length: LEVELS }, (_, i) => unlockedAt(i + 1)).flat()).size, Object.values(UNLOCKS).filter((level) => level > 1).length);

// Geliştirmeler
assert.equal(UPGRADES.length * spentOn(UPGRADE_COSTS.length), LEVELS * 3, "bütün yıldızlar bütün geliştirmelere yeter");
assert.deepEqual(parseUpgrades({ attack: 1, mine: "x", castle: -1, spell: 9 }, 10), { ...noUpgrades(), attack: 1 });
assert.deepEqual(parseUpgrades({ attack: 5 }, 10), noUpgrades(), "yıldızı yetmeyen kayıt silinir");
assert.deepEqual(parseUpgrades("bozuk", 10), noUpgrades());
assert.ok(spent(buyEvenly(50)) <= 50);

// Oturum
let upgrades = noUpgrades();
const session = new Session(levelKey(1), () => ({ reach: 1, upgrades }));
session.train("sword");
session.update(1);
assert.equal(session.battle.time, 0, "başlamadan savaş ilerlemez");
upgrades = { ...upgrades, chest: 2 };
session.refresh();
assert.equal(session.battle.gems, 200, "geliştirme başlamamış savaşa yansır");
session.start();
session.update(0.1);
assert.equal(session.status.phase, "battle");
session.togglePause();
const { time } = session.battle;
session.update(0.1);
assert.equal(session.battle.time, time);
session.togglePause();
upgrades = noUpgrades();
session.refresh();
assert.ok(session.battle.time > 0, "süren savaş bozulmaz");
playSmart(session.battle);
session.update(0.1);
assert.equal(session.status.phase, "won");
assert.equal(session.result()!.stars, 3);
session.restart();
assert.equal(session.result(), null);

// Günün savaşı geliştirmesiz kazanılabilmelidir. İki yılın her günü denenir.
const start = dayNumber("2026-12-25");
let [slowest, stars3, childWins] = [0, 0, 0];
for (let i = 0; i < 731; i++) {
  const day = dayFromNumber(start + i);
  const daily = new Session(day, () => ({ reach: 1, upgrades: buyEvenly(180) }));
  assert.equal(spent(daily.battle.upgrades), 0, "günün savaşında geliştirme yoktur");
  daily.start();
  playSmart(daily.battle);
  daily.update(0);
  assert.ok(daily.result(), `${day}: günün savaşı kazanılamadı`);
  slowest = Math.max(slowest, daily.battle.time);
  if (daily.result()!.stars === 3) stars3++;
}
// Rastgele asker basan çocuk ilk 25 bölümü geçebilmelidir.
for (let level = 1; level <= 25; level++) {
  const battle = new Battle(levelKey(level), level, buyEvenly((level - 1) * 2));
  playChild(battle, level * 31);
  if (battle.winner === 0) childWins++;
}
assert.ok(childWins >= 23, `acemi oyuncu yalnızca ${childWins} bölüm geçti`);
console.log(`Çöp Adam Krallığı: 731 günlük savaş kazanıldı (${stars3} gün üç yıldız, en uzunu ${Math.round(slowest)} sn), acemi oyuncu ilk 25 bölümün ${childWins} tanesini geçti.`);

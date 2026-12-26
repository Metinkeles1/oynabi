import { UPGRADES, UPGRADE_COSTS, noUpgrades, spent, type Kind, type Upgrades } from "../src/games/cop-adam-kralligi/levels.ts";
import { FIELD, type Battle } from "../src/games/cop-adam-kralligi/rules.ts";

/** Yıldızları geliştirmelere eşit dağıtır. */
export function buyEvenly(stars: number): Upgrades {
  const upgrades = noUpgrades();
  for (let level = 0; level < UPGRADE_COSTS.length; level++) {
    for (const { id } of UPGRADES) if (spent(upgrades) + UPGRADE_COSTS[level] <= stars && upgrades[id] === level) upgrades[id]++;
  }
  return upgrades;
}

const MIX: Kind[] = ["sword", "shield", "archer", "sword", "archer", "rocketeer", "bear", "archer"];

/** Orta karar oyuncu: üç dört madenci kurar, karışık ordu toplar, kalabalıklaşınca saldırır. */
export function playSmart(battle: Battle, tick = 15) {
  let next = 0;
  let frame = 0;
  while (battle.winner === null && battle.time < 600) {
    if (frame++ % tick === 0) {
      const miners = battle.count(0, "miner") + battle.queue.filter((kind) => kind === "miner").length;
      const army = battle.count(0) - battle.count(0, "miner");
      const wanted: Kind = miners < 2 || (army >= 3 && miners < 4) ? "miner" : MIX[next % MIX.length];
      if (!battle.unlocked.has(wanted)) next++;
      else if (battle.train(wanted) && wanted !== "miner") next++;
      const enemies = battle.units.filter(({ side }) => side === 1);
      if (enemies.length >= 3) battle.cast("rain");
      if (battle.units.filter(({ side, hp, maxHp }) => side === 0 && hp < maxHp * 0.6).length >= 3) battle.cast("heal");
      if (army >= Math.min(12, enemies.length + 4)) battle.stance = "attack";
      else if (army < 4 || army < enemies.length * 0.6) battle.stance = "hold";
    }
    battle.step();
    battle.effects.length = 0;
  }
}

/** Yalnızca kılıçlı basıp hep saldıran acemi. */
export function playNaive(battle: Battle) {
  battle.stance = "attack";
  while (battle.winner === null && battle.time < 600) {
    if (Math.round(battle.time * 30) % 30 === 0) battle.train("sword");
    battle.step();
    battle.effects.length = 0;
  }
}

/** Küçük bir çocuk gibi: iki saniyede bir rastgele asker basar, erkenden saldırır, büyüyü unutur. */
export function playChild(battle: Battle, seed = 7) {
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const kinds = [...battle.unlocked].filter((name): name is Kind => name !== "rain" && name !== "heal");
  while (battle.winner === null && battle.time < 600) {
    if (Math.round(battle.time * 30) % 60 === 0) {
      battle.train(kinds[Math.floor(random() * kinds.length)]);
      const army = battle.count(0) - battle.count(0, "miner");
      if (army >= 5) battle.stance = "attack";
      if (army < 2) battle.stance = "hold";
    }
    battle.step();
    battle.effects.length = 0;
  }
}

/** Hiç asker almaz; komutanı tek başına düşman kalesine yollar. */
export function playSolo(battle: Battle) {
  while (battle.winner === null && battle.time < 600) {
    battle.heroGoal = { x: FIELD - 2, y: 3 };
    battle.step();
    battle.effects.length = 0;
  }
}

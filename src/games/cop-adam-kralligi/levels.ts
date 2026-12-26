import { describeDay, type DayKey } from "../../lib/day.ts";
import { levelOf } from "../../lib/level.ts";
import type { Goals } from "../../lib/stars.ts";

export const LEVELS = 60;
export type Kind = "miner" | "sword" | "archer" | "shield" | "rocketeer" | "bear";
export type Spell = "rain" | "heal";
export type Mode = "siege" | "defend" | "boss";

export const KINDS: Kind[] = ["miner", "sword", "archer", "shield", "rocketeer", "bear"];
/** Oyuncunun birliklerinin ve büyülerinin açıldığı bölüm */
export const UNLOCKS: Record<Kind | Spell, number> = { miner: 1, sword: 1, archer: 3, rain: 4, shield: 6, heal: 9, rocketeer: 12, bear: 20 };
const ENEMY_UNLOCKS: Record<Kind, number> = { miner: Infinity, sword: 1, archer: 4, shield: 8, rocketeer: 15, bear: 23 };

export const NAMES: Record<Kind | Spell, string> = {
  miner: "Madenci", sword: "Kılıçlı", archer: "Okçu", shield: "Kalkanlı", rocketeer: "Fişekçi", bear: "Zırhlı Ayı", rain: "Ok yağmuru", heal: "Şifa",
};

/** Kalıcı geliştirmeler, bu oyunda kazanılan yıldızlarla alınır. Hepsi 180 yıldız eder: her bölümde üç yıldız. */
export const UPGRADES = [
  { id: "attack", name: "Keskin silah", text: "Vuruş gücü" },
  { id: "health", name: "Sağlam zırh", text: "Asker canı" },
  { id: "mine", name: "Hızlı kazma", text: "Kristal geliri" },
  { id: "castle", name: "Kalın duvar", text: "Kale canı ve okları" },
  { id: "spell", name: "Büyü kitabı", text: "Büyüler çabuk dolar" },
  { id: "chest", name: "Dolu sandık", text: "Başlangıç kristali" },
] as const;
export type UpgradeId = (typeof UPGRADES)[number]["id"];
export type Upgrades = Record<UpgradeId, number>;
export const UPGRADE_COSTS = [2, 4, 6, 8, 10];
export const noUpgrades = (): Upgrades => ({ attack: 0, health: 0, mine: 0, castle: 0, spell: 0, chest: 0 });
export const spentOn = (level: number) => UPGRADE_COSTS.slice(0, level).reduce((sum, cost) => sum + cost, 0);
export const spent = (upgrades: Upgrades) => Object.values(upgrades).reduce((sum, level) => sum + spentOn(level), 0);

/** Bozuk veya yıldızı yetmeyen kayıt sıfırlanır. */
export function parseUpgrades(value: unknown, stars: number): Upgrades {
  const upgrades = noUpgrades();
  for (const { id } of UPGRADES) {
    const level = (value as Partial<Upgrades> | null)?.[id];
    if (Number.isInteger(level) && level! >= 0 && level! <= UPGRADE_COSTS.length) upgrades[id] = level!;
  }
  return spent(upgrades) <= stars ? upgrades : noUpgrades();
}

export type Stage = {
  world: number;
  mode: Mode;
  /** Düşmanın can ve vuruş çarpanı */
  strength: number;
  income: number;
  /** Düşmanın başlangıç kristali */
  reserve: number;
  castle: number;
  kinds: Kind[];
  crowd: number;
  /** Kalenin önünde baştan bekleyen askerler */
  guards: number;
  /** Kuledeki okçuların vuruşu */
  tower: number;
  firstWave: number;
  waveGap: number;
  /** Dayanma bölümlerinde gereken süre */
  seconds: number;
};

/** Günün savaşı geliştirme gerektirmeyen bölümler kadar zordur; pazar en zorudur. */
const WEEKLY = [15, 7, 8, 9, 10, 12, 13];
export const stageLevel = (day: DayKey) => levelOf(day) ?? WEEKLY[describeDay(day).weekdayIndex];

export function stageFor(day: DayKey): Stage {
  const own = levelOf(day);
  const level = stageLevel(day);
  const t = (level - 1) / (LEVELS - 1);
  const mode: Mode = own === null ? "siege" : level % 10 === 0 ? "boss" : level % 5 === 0 ? "defend" : "siege";
  const world = own === null ? describeDay(day).day % 6 : Math.floor((level - 1) / 10);
  return {
    world, mode,
    strength: 0.72 + t * 0.8,
    income: (level <= 2 ? 2 : 5 + t * 12) * (mode === "defend" ? 2.6 - t * 2 : mode === "boss" ? 0.92 - t * 0.38 : 1),
    reserve: level <= 2 ? 60 : Math.min(380, 80 + t * 900),
    castle: Math.round(650 + t * 2400),
    kinds: KINDS.filter((kind) => ENEMY_UNLOCKS[kind] <= level),
    crowd: Math.round(6 + t * 14),
    tower: level <= 2 ? 10 : 30,
    guards: level <= 2 ? 1 : Math.min(5, 2 + Math.floor(level / 8)),
    firstWave: (30 - t * 10) * (mode === "defend" ? 0.5 : 1),
    waveGap: (32 - t * 10) * (mode === "defend" ? 0.42 + t * 0.3 : 1),
    seconds: Math.round((80 + t * 40) / 5) * 5,
  };
}

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** Dayanma bölümünde kalenin hasarı, diğerlerinde süre yıldız getirir. */
export function goalsFor(day: DayKey): Goals {
  const { mode } = stageFor(day);
  if (mode === "defend") return { three: 10, two: 50, text: (limit) => `Kale en az %${100 - limit}` };
  const t = (stageLevel(day) - 1) / (LEVELS - 1);
  const three = 5 * Math.round((80 + t * 70 + (mode === "boss" ? 50 + t * 60 : 0) + (levelOf(day) === null ? 45 : 0)) / 5);
  return { three, two: 5 * Math.round((three * 1.6) / 5), text: (limit) => `En çok ${clock(limit)}` };
}

export const upgradesKey = "cop-adam-kralligi:upgrades";

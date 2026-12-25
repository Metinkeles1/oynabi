import type { DayKey } from "../../lib/day.ts";
import { createRandom, dailySeed } from "../../lib/random.ts";
import { KINDS, UNLOCKS, noUpgrades, stageFor, type Kind, type Spell, type Stage, type Upgrades } from "./levels.ts";

/** Savaş tek çizgide geçer: oyuncunun kalesi 0, düşmanınki FIELD noktasındadır. Süreler saniyedir. */
export const STEP = 1 / 30;
export const FIELD = 46;
export const MINE = 8;
export const CROWD = 20;
export const QUEUE = 5;
const MAX_MINERS = 6;
const WALL = 1.6;
const RALLY = 13;
const PASSIVE = 3;
const LOAD = 20;
const DIG_SECONDS = 2;
const TOWER_RANGE = 9.5;
export const HERO_REST = 12;

export type Side = 0 | 1;
export type Stance = "attack" | "hold" | "retreat";
export type Stats = { hp: number; damage: number; every: number; range: number; speed: number; cost: number; train: number; area?: number };

export const STATS: Record<Kind | "hero", Stats> = {
  miner: { hp: 60, damage: 0, every: 1, range: 0, speed: 2.6, cost: 50, train: 3 },
  sword: { hp: 105, damage: 14, every: 0.85, range: 1.3, speed: 3.2, cost: 60, train: 2.4 },
  archer: { hp: 60, damage: 13, every: 1.35, range: 8.5, speed: 2.8, cost: 90, train: 3.2 },
  shield: { hp: 270, damage: 12, every: 1.1, range: 1.3, speed: 2.4, cost: 120, train: 4 },
  mage: { hp: 75, damage: 26, every: 2.2, range: 7.2, speed: 2.4, cost: 180, train: 5.5, area: 2 },
  giant: { hp: 720, damage: 55, every: 1.9, range: 2, speed: 1.6, cost: 320, train: 8, area: 1.8 },
  hero: { hp: 300, damage: 18, every: 0.6, range: 1.5, speed: 4.6, cost: 0, train: 0 },
};
export const SPELLS: Record<Spell, { wait: number }> = { rain: { wait: 32 }, heal: { wait: 40 } };

export type Unit = {
  id: number;
  side: Side;
  kind: Kind | "hero";
  boss: boolean;
  x: number;
  /** Ekrandaki derinliği, 0-1 */
  lane: number;
  hp: number;
  maxHp: number;
  power: number;
  face: 1 | -1;
  /** Bir sonraki vuruşa kalan süre */
  wait: number;
  /** Vuruşun başından beri geçen süre; vurmuyorsa null */
  swing: number | null;
  target: number | "castle" | null;
  /** Yürüdüğü toplam yol; adımlar buna göre çizilir. */
  walked: number;
  moving: boolean;
  digging: number;
  loaded: boolean;
  charging: boolean;
  hurt: number;
};
export type Shot = { kind: "arrow" | "orb" | "rain"; side: Side; from: number; to: number; lane: number; high: number; time: number; length: number; damage: number; area: number; target: number | "castle" | null };
/** Sahnenin çizdiği anlık olaylar; kuralları etkilemez. */
export type Effect =
  | { type: "hit" | "block" | "blast" | "heal"; x: number; lane: number; side: Side }
  | { type: "fall"; unit: Unit }
  | { type: "gold"; x: number; lane: number; amount: number }
  | { type: "wall"; side: Side }
  | { type: "wave" | "boss" | "hero" };

const HIT_AT = 0.28;
export const SWING = 0.5;
const isRanged = (kind: Unit["kind"]) => kind === "archer" || kind === "mage";

export class Battle {
  readonly stage: Stage;
  readonly upgrades: Upgrades;
  readonly unlocked: Set<Kind | Spell>;
  units: Unit[] = [];
  shots: Shot[] = [];
  effects: Effect[] = [];
  queue: Kind[] = [];
  trained = 0;
  gold: number;
  time = 0;
  stance: Stance = "hold";
  castles: [{ hp: number; max: number }, { hp: number; max: number }];
  spells: Record<Spell, number> = { rain: 8, heal: 8 };
  heroRest = 0;
  /** Dokunulan yer; null ise komutan ordunun önünde gider. */
  heroGoal: number | null = null;
  winner: Side | null = null;
  private enemyGold: number;
  private plan: Kind;
  private nextWave: number;
  private bossCame = false;
  private towerWait = [0, 0];
  private nextId = 1;
  private random: () => number;

  /** reach, oyuncunun açtığı en ileri bölümdür; eski bölümde de bütün askerleri kullanılır. */
  constructor(day: DayKey, reach: number, upgrades: Upgrades = noUpgrades()) {
    this.random = createRandom(dailySeed(day, 9000));
    this.stage = stageFor(day);
    this.upgrades = upgrades;
    this.unlocked = new Set((Object.keys(UNLOCKS) as (Kind | Spell)[]).filter((name) => UNLOCKS[name] <= reach));
    this.gold = 130 + upgrades.chest * 35;
    const wall = 900 * (1 + upgrades.castle * 0.2);
    this.castles = [{ hp: wall, max: wall }, { hp: this.stage.castle, max: this.stage.castle }];
    this.enemyGold = this.stage.reserve;
    this.nextWave = this.stage.firstWave;
    this.plan = this.pickEnemy();
    this.spawn(0, "hero").x = RALLY - 2;
    this.spawn(0, "miner");
  }

  get hero() {
    return this.units.find(({ kind }) => kind === "hero") ?? null;
  }

  count(side: Side, kind?: Kind) {
    return this.units.filter((unit) => unit.side === side && unit.kind !== "hero" && (!kind || unit.kind === kind)).length;
  }

  canTrain(kind: Kind) {
    if (this.winner !== null || !this.unlocked.has(kind) || this.gold < STATS[kind].cost || this.queue.length >= QUEUE) return false;
    if (kind === "miner" && this.count(0, "miner") + this.queue.filter((item) => item === "miner").length >= MAX_MINERS) return false;
    return this.count(0) + this.queue.length < CROWD;
  }

  train(kind: Kind) {
    if (!this.canTrain(kind)) return false;
    this.gold -= STATS[kind].cost;
    this.queue.push(kind);
    return true;
  }

  spellWait(spell: Spell) {
    return SPELLS[spell].wait * (1 - this.upgrades.spell * 0.08);
  }

  cast(spell: Spell) {
    if (this.winner !== null || !this.unlocked.has(spell) || this.spells[spell] > 0) return false;
    if (spell === "heal") {
      for (const unit of this.units) {
        if (unit.side !== 0) continue;
        unit.hp = Math.min(unit.maxHp, unit.hp + unit.maxHp * 0.5);
        this.effects.push({ type: "heal", x: unit.x, lane: unit.lane, side: 0 });
      }
    } else {
      const enemies = this.units.filter(({ side }) => side === 1);
      if (enemies.length === 0) return false;
      // Çevresinde en çok düşman olan yere yağar.
      const crowd = (x: number) => enemies.filter((unit) => Math.abs(unit.x - x) < 3).length;
      const middle = enemies.reduce((best, unit) => (crowd(unit.x) > crowd(best.x) ? unit : best)).x;
      for (let i = 0; i < 16; i++) {
        const to = middle + (this.random() - 0.5) * 7;
        this.shots.push({
          kind: "rain", side: 0, from: to - 4, to, lane: this.random(), high: 14, time: -i * 0.06, length: 0.55,
          damage: 26 * (1 + this.upgrades.attack * 0.08) * (1 + this.stage.strength * 0.4), area: 0.9, target: null,
        });
      }
    }
    this.spells[spell] = this.spellWait(spell);
    return true;
  }

  step() {
    if (this.winner !== null) return;
    this.time += STEP;
    this.gold += PASSIVE * (1 + this.upgrades.mine * 0.12) * STEP;
    for (const spell of ["rain", "heal"] as const) this.spells[spell] = Math.max(0, this.spells[spell] - STEP);
    this.trainNext();
    this.playEnemy();
    if (!this.hero) {
      this.heroRest -= STEP;
      if (this.heroRest <= 0) {
        this.spawn(0, "hero");
        this.effects.push({ type: "hero" });
      }
    }
    for (const unit of this.units) if (unit.hp > 0) this.move(unit);
    this.fireTowers();
    this.flyShots();
    for (const unit of this.units) {
      if (unit.hp > 0) continue;
      this.effects.push({ type: "fall", unit });
      if (unit.kind === "hero") this.heroRest = HERO_REST;
    }
    this.units = this.units.filter(({ hp }) => hp > 0);
    if (this.castles[0].hp <= 0) this.winner = 1;
    else if (this.castles[1].hp <= 0 || (this.stage.mode === "defend" && this.time >= this.stage.seconds)) this.winner = 0;
  }

  private spawn(side: Side, kind: Unit["kind"], boss = false): Unit {
    const stats = STATS[kind];
    const { attack, health } = this.upgrades;
    const scale = side === 1 ? this.stage.strength : 1;
    // Komutan bölümler ilerledikçe orduyla birlikte güçlenir.
    const rank = kind === "hero" ? 0.8 + this.stage.strength * 0.4 : 1;
    const hp = stats.hp * scale * rank * (side === 0 ? 1 + health * 0.08 : 1) * (boss ? 2.6 : 1);
    const unit: Unit = {
      id: this.nextId++, side, kind, boss, x: side === 0 ? 0.5 : FIELD - 0.5, lane: this.random(), hp, maxHp: hp,
      power: stats.damage * scale * rank * (side === 0 ? 1 + attack * 0.08 : 1) * (boss ? 1.3 : 1),
      face: side === 0 ? 1 : -1, wait: 0.3, swing: null, target: null, walked: 0, moving: false, digging: 0, loaded: false,
      charging: false, hurt: 0,
    };
    this.units.push(unit);
    return unit;
  }

  private trainNext() {
    if (this.queue.length === 0) return;
    this.trained += STEP;
    if (this.trained < STATS[this.queue[0]].train) return;
    this.trained = 0;
    this.spawn(0, this.queue.shift()!);
  }

  // ---- Düşman ----

  private pickEnemy(): Kind {
    const weights: Partial<Record<Kind, number>> = { sword: 5, archer: 4, shield: 2.5, mage: 1.6, giant: 0.9 };
    const { kinds } = this.stage;
    let left = this.random() * kinds.reduce((sum, kind) => sum + weights[kind]!, 0);
    return kinds.find((kind) => (left -= weights[kind]!) <= 0) ?? kinds[0];
  }

  private playEnemy() {
    const { stage } = this;
    // Uzayan savaşta düşmanın madeni tükenir; oyun kilitlenmez.
    this.enemyGold += stage.income * Math.max(0.1, Math.min(1, 1 - (this.time - 200) / 200)) * STEP;
    if (this.enemyGold >= STATS[this.plan].cost && this.count(1) < stage.crowd) {
      this.enemyGold -= STATS[this.plan].cost;
      this.spawn(1, this.plan);
      this.plan = this.pickEnemy();
    }
    if (stage.mode === "boss" && !this.bossCame && this.time > 50) {
      this.bossCame = true;
      this.spawn(1, "giant", true).charging = true;
      this.effects.push({ type: "boss" });
    }
    if (this.time < this.nextWave) return;
    this.nextWave = this.time + stage.waveGap;
    const waiting = this.units.filter(({ side, charging }) => side === 1 && !charging);
    if (waiting.length === 0) return;
    for (const unit of waiting) unit.charging = true;
    this.effects.push({ type: "wave" });
  }

  // ---- Askerler ----

  private move(unit: Unit) {
    const stats = STATS[unit.kind];
    unit.wait -= STEP;
    unit.hurt = Math.max(0, unit.hurt - STEP);
    unit.moving = false;
    if (unit.swing !== null) {
      const before = unit.swing;
      unit.swing += STEP;
      if (before < HIT_AT && unit.swing >= HIT_AT) this.strike(unit);
      if (unit.swing >= SWING) unit.swing = null;
      return;
    }
    if (unit.kind === "miner") return this.mine(unit);

    const enemyWall = unit.side === 0 ? FIELD - WALL : WALL;
    const foe = this.nearest(unit);
    const gap = foe ? Math.abs(foe.x - unit.x) : Infinity;
    // Yakın dövüşçüler üst üste binmesin diye herkes biraz farklı uzaklıkta durur.
    const range = stats.range - (isRanged(unit.kind) ? unit.lane * 1.5 : 0);
    const wallGap = Math.max(0, (enemyWall - unit.x) * (unit.side === 0 ? 1 : -1));
    if (foe && gap <= range) return this.attack(unit, foe);
    const { goal, chase } = this.orders(unit);
    if (foe && chase(foe, gap)) return this.walk(unit, foe.x);
    if (wallGap <= range && (unit.kind === "hero" || goal === enemyWall)) return this.attack(unit, "castle");
    this.walk(unit, goal);
    if (unit.kind === "hero" && unit.x < 4) unit.hp = Math.min(unit.maxHp, unit.hp + unit.maxHp * 0.08 * STEP);
  }

  /** Askerin gideceği yer ve hangi düşmanın peşine düşeceği. */
  private orders(unit: Unit): { goal: number; chase: (foe: Unit, gap: number) => boolean } {
    if (unit.kind === "hero") {
      const goal = this.heroGoal ?? this.heroPost();
      return { goal, chase: (_, gap) => gap < 3.2 && Math.abs(unit.x - goal) < 4 };
    }
    const depth = isRanged(unit.kind) ? -3 : unit.kind === "shield" ? 1.2 : 0;
    if (unit.side === 1) {
      // Kalesi tehlikedeyse bekleyenler de savunmaya koşar.
      if (unit.charging) return { goal: WALL, chase: (_, gap) => gap < 9 };
      return { goal: FIELD - RALLY + 4 - depth + unit.lane, chase: (foe) => foe.x > FIELD - 20 };
    }
    if (this.stance === "attack") return { goal: FIELD - WALL, chase: (_, gap) => gap < 9 };
    if (this.stance === "retreat") return { goal: 1 + unit.lane * 1.5, chase: () => false };
    return { goal: RALLY + depth + unit.lane, chase: (foe, gap) => gap < 7 && foe.x < RALLY + 8 };
  }

  private heroPost() {
    if (this.stance === "retreat") return 2;
    if (this.stance === "hold") return RALLY + 1;
    const front = this.units.filter(({ side, kind }) => side === 0 && kind !== "miner" && kind !== "hero").map(({ x }) => x);
    return Math.min(FIELD - WALL - 1, Math.max(RALLY, ...front) - 0.6);
  }

  private nearest(unit: Unit): Unit | null {
    let best: Unit | null = null;
    for (const other of this.units) {
      if (other.side === unit.side || other.hp <= 0) continue;
      if (!best || Math.abs(other.x - unit.x) < Math.abs(best.x - unit.x)) best = other;
    }
    return best;
  }

  private walk(unit: Unit, goal: number) {
    const gap = goal - unit.x;
    if (Math.abs(gap) < 0.12) {
      unit.face = unit.side === 0 ? 1 : -1;
      return;
    }
    const step = Math.min(Math.abs(gap), STATS[unit.kind].speed * (unit.loaded ? 0.85 : 1) * STEP);
    unit.face = gap > 0 ? 1 : -1;
    unit.x += unit.face * step;
    unit.walked += step;
    unit.moving = true;
  }

  private mine(unit: Unit) {
    if (unit.digging > 0) {
      unit.digging -= STEP * (1 + this.upgrades.mine * 0.12);
      if (unit.digging <= 0) unit.loaded = true;
      return;
    }
    this.walk(unit, unit.loaded ? 1 : MINE - 0.7 - unit.lane * 0.5);
    if (unit.moving) return;
    if (!unit.loaded) {
      unit.digging = DIG_SECONDS;
      unit.face = 1;
      return;
    }
    const amount = Math.round(LOAD * (1 + this.upgrades.mine * 0.12));
    unit.loaded = false;
    this.gold += amount;
    this.effects.push({ type: "gold", x: unit.x, lane: unit.lane, amount });
  }

  private attack(unit: Unit, target: Unit | "castle") {
    unit.face = target === "castle" ? (unit.side === 0 ? 1 : -1) : target.x >= unit.x ? 1 : -1;
    if (unit.wait > 0) return;
    unit.wait = STATS[unit.kind].every;
    unit.swing = 0;
    unit.target = target === "castle" ? "castle" : target.id;
  }

  private strike(unit: Unit) {
    const { area = 0, range } = STATS[unit.kind];
    const { target } = unit;
    const foe = this.units.find(({ id }) => id === target);
    if (target !== "castle" && !foe) return;
    const to = target === "castle" ? (unit.side === 0 ? FIELD - 0.8 : 0.8) : foe!.x;
    if (isRanged(unit.kind)) {
      const length = 0.25 + Math.abs(to - unit.x) * 0.05;
      this.shots.push({
        kind: unit.kind === "mage" ? "orb" : "arrow", side: unit.side, from: unit.x, to, lane: target === "castle" ? unit.lane : foe!.lane,
        high: unit.kind === "mage" ? 0.6 : 1.2 + Math.abs(to - unit.x) * 0.16, time: 0, length, damage: unit.power, area, target,
      });
      return;
    }
    if (target === "castle") return this.hitWall(unit.side === 0 ? 1 : 0, unit.power);
    if (Math.abs(foe!.x - unit.x) > range + 1) return;
    if (area > 0) return this.blast(unit.side, to, area, unit.power, foe!.lane);
    this.hurt(foe!, unit.power);
  }

  private hurt(unit: Unit, damage: number, shot = false) {
    // Kalkan okların çoğunu durdurur.
    const blocked = shot && unit.kind === "shield";
    unit.hp -= damage * (blocked ? 0.35 : 1);
    unit.hurt = 0.18;
    this.effects.push({ type: blocked ? "block" : "hit", x: unit.x, lane: unit.lane, side: unit.side });
  }

  private blast(side: Side, x: number, area: number, damage: number, lane: number) {
    this.effects.push({ type: "blast", x, lane, side });
    for (const unit of this.units) if (unit.side !== side && Math.abs(unit.x - x) <= area) this.hurt(unit, damage);
  }

  private hitWall(side: Side, damage: number) {
    this.castles[side].hp = Math.max(0, this.castles[side].hp - damage);
    this.effects.push({ type: "wall", side });
  }

  private fireTowers() {
    for (const side of [0, 1] as const) {
      this.towerWait[side] -= STEP;
      if (this.towerWait[side] > 0) continue;
      const from = side === 0 ? 0.5 : FIELD - 0.5;
      const foes = this.units.filter((unit) => unit.side !== side && Math.abs(unit.x - from) < TOWER_RANGE);
      if (foes.length === 0) continue;
      const foe = foes.reduce((best, unit) => (Math.abs(unit.x - from) < Math.abs(best.x - from) ? unit : best));
      this.towerWait[side] = 1.3;
      this.shots.push({
        kind: "arrow", side, from, to: foe.x, lane: foe.lane, high: 3.6, time: 0, length: 0.5,
        damage: side === 0 ? 15 * (1 + this.upgrades.castle * 0.2) * this.stage.strength : 30 * this.stage.strength, area: 0, target: foe.id,
      });
    }
  }

  private flyShots() {
    for (const shot of this.shots) {
      shot.time += STEP;
      if (shot.time < shot.length) continue;
      if (shot.target === "castle") {
        this.hitWall(shot.side === 0 ? 1 : 0, shot.damage);
        continue;
      }
      if (shot.area > 0) {
        if (shot.kind === "orb") this.blast(shot.side, shot.to, shot.area, shot.damage, shot.lane);
        else for (const unit of this.units) if (unit.side !== shot.side && Math.abs(unit.x - shot.to) < shot.area) this.hurt(unit, shot.damage, true);
        continue;
      }
      const foe =
        this.units.find(({ id, hp }) => id === shot.target && hp > 0) ??
        this.units.find((unit) => unit.side !== shot.side && unit.hp > 0 && Math.abs(unit.x - shot.to) < 0.8);
      if (foe && Math.abs(foe.x - shot.to) < 2) this.hurt(foe, shot.damage, true);
    }
    this.shots = this.shots.filter(({ time, length }) => time < length);
  }
}

export const unlockedAt = (level: number) => ([...KINDS, "rain", "heal"] as const).filter((name) => UNLOCKS[name] === level && level > 1);

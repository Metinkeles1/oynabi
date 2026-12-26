import type { DayKey } from "../../lib/day.ts";
import { createRandom, dailySeed } from "../../lib/random.ts";
import { KINDS, UNLOCKS, noUpgrades, stageFor, type Kind, type Spell, type Stage, type Upgrades } from "./levels.ts";

/** Savaş geniş bir alanda geçer. x: oyuncunun kalesi 0, düşmanınki FIELD. y: arka kenar 0, ön kenar DEPTH. Süreler saniyedir. */
export const STEP = 1 / 30;
export const FIELD = 46;
export const DEPTH = 6.5;
/** Kale kapısının derinliği */
export const GATE = 3;
/** Yakın dövüşte rakiple aynı hizada sayılma payı */
const ALIGN = 0.6;
/** Komutan askerlere karşı güçlüdür ama kaleyi ordu yıkar. */
const HERO_WALL = 0.15;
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
  rocketeer: { hp: 75, damage: 26, every: 2.2, range: 7.2, speed: 2.4, cost: 180, train: 5.5, area: 2 },
  bear: { hp: 720, damage: 55, every: 1.9, range: 2, speed: 1.6, cost: 320, train: 8, area: 1.8 },
  hero: { hp: 300, damage: 18, every: 0.6, range: 1.5, speed: 4.6, cost: 0, train: 0 },
};
export const SPELLS: Record<Spell, { wait: number }> = { rain: { wait: 32 }, heal: { wait: 40 } };

export type Unit = {
  id: number;
  side: Side;
  kind: Kind | "hero";
  boss: boolean;
  x: number;
  y: number;
  /** Bir önceki adımdaki yeri; sahne iki adımın arasını doldurur. */
  lastX: number;
  lastY: number;
  /** Alanda yürürken tuttuğu sıra; ordu alana yayılır. */
  post: number;
  hp: number;
  maxHp: number;
  power: number;
  face: 1 | -1;
  /** Bir sonraki vuruşa kalan süre */
  wait: number;
  /** Vuruşun başından beri geçen süre; vurmuyorsa null */
  swing: number | null;
  target: number | "castle" | null;
  moving: boolean;
  digging: number;
  loaded: boolean;
  charging: boolean;
  hurt: number;
};
export type Shot = { kind: "arrow" | "rocket" | "rain"; side: Side; from: number; to: number; fromY: number; toY: number; high: number; time: number; length: number; damage: number; area: number; target: number | "castle" | null };
/** Sahnenin çizdiği anlık olaylar; kuralları etkilemez. */
export type Effect =
  | { type: "hit" | "block" | "blast" | "heal"; x: number; y: number; side: Side }
  | { type: "fall"; unit: Unit }
  | { type: "gems"; x: number; y: number; amount: number }
  | { type: "wall"; side: Side; y: number }
  | { type: "wave" | "boss" | "hero" };

const HIT_AT = 0.28;
export const SWING = 0.5;
const isRanged = (kind: Unit["kind"]) => kind === "archer" || kind === "rocketeer";

type Place = { x: number; y: number };
const distance = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y);
const clampY = (y: number) => Math.max(0, Math.min(DEPTH, y));
/** Bekleyen ordu tek sıra olmaz, birkaç sıraya dağılır. */
const row = ({ id }: Unit) => (id % 3) * 1.3;

export class Battle {
  readonly stage: Stage;
  readonly upgrades: Upgrades;
  readonly unlocked: Set<Kind | Spell>;
  units: Unit[] = [];
  shots: Shot[] = [];
  effects: Effect[] = [];
  queue: Kind[] = [];
  trained = 0;
  gems: number;
  time = 0;
  stance: Stance = "hold";
  castles: [{ hp: number; max: number }, { hp: number; max: number }];
  spells: Record<Spell, number> = { rain: 8, heal: 8 };
  heroRest = 0;
  /** Dokunulan yer; null ise komutan ordunun önünde gider. */
  heroGoal: { x: number; y: number } | null = null;
  winner: Side | null = null;
  private enemyGems: number;
  private plan: Kind;
  private nextWave: number;
  private bossCame = false;
  /** Düşman kalesine askerlerin son vuruşundan beri geçen süre */
  private calmWall = 0;
  private towerWait = [0, 0];
  private nextId = 1;
  private random: () => number;

  /** reach, oyuncunun açtığı en ileri bölümdür; eski bölümde de bütün askerleri kullanılır. */
  constructor(day: DayKey, reach: number, upgrades: Upgrades = noUpgrades()) {
    this.random = createRandom(dailySeed(day, 9000));
    this.stage = stageFor(day);
    this.upgrades = upgrades;
    this.unlocked = new Set((Object.keys(UNLOCKS) as (Kind | Spell)[]).filter((name) => UNLOCKS[name] <= reach));
    this.gems = 130 + upgrades.chest * 35;
    const wall = 900 * (1 + upgrades.castle * 0.2);
    this.castles = [{ hp: wall, max: wall }, { hp: this.stage.castle, max: this.stage.castle }];
    this.enemyGems = this.stage.reserve;
    this.nextWave = this.stage.firstWave;
    this.plan = this.pickEnemy();
    this.spawn(0, "hero").x = RALLY - 2;
    this.spawn(0, "miner");
    for (let i = 0; i < this.stage.guards; i++) {
      const guard = this.spawn(1, i % 3 === 2 && this.stage.kinds.includes("archer") ? "archer" : "sword");
      guard.x = FIELD - 6 + this.random() * 2;
      guard.y = guard.post;
    }
  }

  get hero() {
    return this.units.find(({ kind }) => kind === "hero") ?? null;
  }

  count(side: Side, kind?: Kind) {
    return this.units.filter((unit) => unit.side === side && unit.kind !== "hero" && (!kind || unit.kind === kind)).length;
  }

  canTrain(kind: Kind) {
    if (this.winner !== null || !this.unlocked.has(kind) || this.gems < STATS[kind].cost || this.queue.length >= QUEUE) return false;
    if (kind === "miner" && this.count(0, "miner") + this.queue.filter((item) => item === "miner").length >= MAX_MINERS) return false;
    return this.count(0) + this.queue.length < CROWD;
  }

  train(kind: Kind) {
    if (!this.canTrain(kind)) return false;
    this.gems -= STATS[kind].cost;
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
        this.effects.push({ type: "heal", x: unit.x, y: unit.y, side: 0 });
      }
    } else {
      const enemies = this.units.filter(({ side }) => side === 1);
      if (enemies.length === 0) return false;
      // Çevresinde en çok düşman olan yere yağar.
      const crowd = (at: Unit) => enemies.filter((unit) => distance(unit, at) < 3).length;
      const middle = enemies.reduce((best, unit) => (crowd(unit) > crowd(best) ? unit : best));
      for (let i = 0; i < 26; i++) {
        const to = middle.x + (this.random() - 0.5) * 7;
        const toY = middle.y + (this.random() - 0.5) * 5;
        this.shots.push({
          kind: "rain", side: 0, from: to - 4, to, fromY: toY, toY, high: 14, time: -i * 0.04, length: 0.55,
          damage: 26 * (1 + this.upgrades.attack * 0.08) * (1 + this.stage.strength * 0.4), area: 1.1, target: null,
        });
      }
    }
    this.spells[spell] = this.spellWait(spell);
    return true;
  }

  step() {
    if (this.winner !== null) return;
    this.time += STEP;
    this.gems += PASSIVE * (1 + this.upgrades.mine * 0.12) * STEP;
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
    for (const unit of this.units) {
      unit.lastX = unit.x;
      unit.lastY = unit.y;
    }
    for (const unit of this.units) if (unit.hp > 0) this.move(unit);
    this.spread();
    this.fireTowers();
    this.flyShots();
    // Ordu vurmayı bırakınca düşman duvarını onarır; komutan kaleyi tek başına yıkamaz.
    this.calmWall += STEP;
    const wall = this.castles[1];
    if (this.calmWall > 4 && wall.hp > 0) wall.hp = Math.min(wall.max, wall.hp + wall.max * 0.015 * STEP);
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
    // Altın oranla dağılan sıralar: art arda çıkan askerler birbirinden uzak durur.
    const post = 0.3 + ((this.nextId * 0.618) % 1) * (DEPTH - 0.6);
    const unit: Unit = {
      id: this.nextId++, side, kind, boss, x: side === 0 ? 1.2 : FIELD - 1.2, y: GATE, lastX: side === 0 ? 1.2 : FIELD - 1.2, lastY: GATE, post, hp, maxHp: hp,
      power: stats.damage * scale * rank * (side === 0 ? 1 + attack * 0.08 : 1) * (boss ? 1.3 : 1),
      face: side === 0 ? 1 : -1, wait: 0.3, swing: null, target: null, moving: false, digging: 0, loaded: false,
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
    const weights: Partial<Record<Kind, number>> = { sword: 5, archer: 4, shield: 2.5, rocketeer: 1.6, bear: 0.9 };
    const { kinds } = this.stage;
    let left = this.random() * kinds.reduce((sum, kind) => sum + weights[kind]!, 0);
    return kinds.find((kind) => (left -= weights[kind]!) <= 0) ?? kinds[0];
  }

  private playEnemy() {
    const { stage } = this;
    // Uzayan savaşta düşmanın madeni tükenir; oyun kilitlenmez.
    this.enemyGems += stage.income * Math.max(0.1, Math.min(1, 1 - (this.time - 200) / 200)) * STEP;
    if (this.enemyGems >= STATS[this.plan].cost && this.count(1) < stage.crowd) {
      this.enemyGems -= STATS[this.plan].cost;
      this.spawn(1, this.plan);
      this.plan = this.pickEnemy();
    }
    if (stage.mode === "boss" && !this.bossCame && this.time > 50) {
      this.bossCame = true;
      this.spawn(1, "bear", true).charging = true;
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
    const wasMoving = unit.moving;
    unit.moving = false;
    if (unit.swing !== null) {
      const before = unit.swing;
      unit.swing += STEP;
      if (before < HIT_AT && unit.swing >= HIT_AT) this.strike(unit);
      if (unit.swing >= SWING) unit.swing = null;
      return;
    }
    if (unit.kind === "miner") return this.mine(unit);
    // Duran asker küçük itmelerde yerinden oynamaz; yürü-dur titremesi olmaz.
    const slack = wasMoving ? 0.12 : 0.55;

    const enemyWall = unit.side === 0 ? FIELD - WALL : WALL;
    const foe = this.nearest(unit);
    const gap = foe ? distance(foe, unit) : Infinity;
    // Okçular aynı çizgiye dizilmesin diye herkes biraz farklı uzaklıkta durur.
    const range = stats.range - (isRanged(unit.kind) ? (unit.post / DEPTH) * 1.5 : 0);
    const wallGap = Math.max(0, (enemyWall - unit.x) * (unit.side === 0 ? 1 : -1));
    const reaches = foe && gap <= range && (isRanged(unit.kind) || Math.abs(foe.y - unit.y) <= ALIGN);
    if (foe && reaches) return this.attack(unit, foe);
    const { goal, y = unit.post, chase } = this.orders(unit);
    if (foe && chase(foe, gap)) {
      if (isRanged(unit.kind)) return this.walk(unit, foe.x, foe.y, slack);
      // Rakibin yanına geçer; aynı rakibe koşanlar biraz yukarı ve aşağı yayılır.
      const side = unit.x <= foe.x ? 1 : -1;
      return this.walk(unit, foe.x - side * stats.range * 0.75, foe.y + (unit.post / DEPTH - 0.5) * 1.1, 0.12);
    }
    if (wallGap <= range && (unit.kind === "hero" || goal === enemyWall)) return this.attack(unit, "castle");
    this.walk(unit, goal, y, slack);
    if (unit.kind === "hero" && unit.x < 4) unit.hp = Math.min(unit.maxHp, unit.hp + unit.maxHp * 0.08 * STEP);
  }

  /** Askerin gideceği yer ve hangi düşmanın peşine düşeceği. */
  private orders(unit: Unit): { goal: number; y?: number; chase: (foe: Unit, gap: number) => boolean } {
    if (unit.kind === "hero") {
      const goal = this.heroGoal ?? { x: this.heroPost(), y: DEPTH / 2 };
      return { goal: goal.x, y: goal.y, chase: (_, gap) => gap < 3.2 && distance(unit, goal) < 4 };
    }
    const depth = isRanged(unit.kind) ? -3 : unit.kind === "shield" ? 1.2 : 0;
    if (unit.side === 1) {
      // Kalesi tehlikedeyse bekleyenler de savunmaya koşar.
      if (unit.charging) return { goal: WALL, chase: (_, gap) => gap < 9 };
      return { goal: FIELD - RALLY + 4 - depth + row(unit), chase: (foe) => foe.x > FIELD - 20 };
    }
    if (this.stance === "attack") return { goal: FIELD - WALL, chase: (_, gap) => gap < 9 };
    if (this.stance === "retreat") return { goal: 1.5 + (unit.post / DEPTH) * 1.5, chase: () => false };
    return { goal: RALLY + depth - row(unit), chase: (foe, gap) => gap < 7 && foe.x < RALLY + 8 };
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
      if (!best || distance(other, unit) < distance(best, unit)) best = other;
    }
    return best;
  }

  /** Aynı ordunun askerleri birbirini hafifçe iter, üst üste binmez. */
  private spread() {
    const { units } = this;
    for (let i = 0; i < units.length; i++) {
      const a = units[i];
      if (a.kind === "miner") continue;
      for (let k = i + 1; k < units.length; k++) {
        const b = units[k];
        if (b.side !== a.side || b.kind === "miner") continue;
        const room = a.kind === "bear" || b.kind === "bear" ? 1.6 : 1.15;
        const dx = b.x - a.x;
        const dy = b.y - a.y || (a.id < b.id ? 0.01 : -0.01);
        const gap = Math.hypot(dx, dy);
        if (gap >= room) continue;
        // Vuruşan asker yerini korur, gelen onun yanına kayar.
        const push = ((room - gap) / gap) * 0.09;
        const [holdA, holdB] = [a.swing === null ? 1 : 0.5, b.swing === null ? 1 : 0.5];
        a.x -= dx * push * holdA;
        b.x += dx * push * holdB;
        a.y = clampY(a.y - dy * push * holdA);
        b.y = clampY(b.y + dy * push * holdB);
      }
    }
  }

  private walk(unit: Unit, goal: number, goalY: number, slack = 0.12) {
    const dx = goal - unit.x;
    const dy = clampY(goalY) - unit.y;
    const gap = Math.hypot(dx, dy);
    if (gap < slack) {
      unit.face = unit.side === 0 ? 1 : -1;
      return;
    }
    const step = Math.min(gap, STATS[unit.kind].speed * (unit.loaded ? 0.85 : 1) * STEP);
    if (Math.abs(dx) > 0.15) unit.face = dx > 0 ? 1 : -1;
    unit.x += (dx / gap) * step;
    unit.y += (dy / gap) * step;
    unit.moving = true;
  }

  private mine(unit: Unit) {
    if (unit.digging > 0) {
      unit.digging -= STEP * (1 + this.upgrades.mine * 0.12);
      if (unit.digging <= 0) unit.loaded = true;
      return;
    }
    if (unit.loaded) this.walk(unit, 1.2, GATE);
    else this.walk(unit, MINE - 1.3 - (unit.post / DEPTH) * 0.5, 0.9 + (unit.post / DEPTH) * 1.6);
    if (unit.moving) return;
    if (!unit.loaded) {
      unit.digging = DIG_SECONDS;
      unit.face = 1;
      return;
    }
    const amount = Math.round(LOAD * (1 + this.upgrades.mine * 0.12));
    unit.loaded = false;
    this.gems += amount;
    this.effects.push({ type: "gems", x: unit.x, y: unit.y, amount });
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
        kind: unit.kind === "rocketeer" ? "rocket" : "arrow", side: unit.side, from: unit.x, to, fromY: unit.y, toY: foe?.y ?? unit.y,
        high: unit.kind === "rocketeer" ? 0.6 : 1.2 + Math.abs(to - unit.x) * 0.16, time: 0, length, damage: unit.power, area, target,
      });
      return;
    }
    if (target === "castle") return this.hitWall(unit.side === 0 ? 1 : 0, unit.power * (unit.kind === "hero" ? HERO_WALL : 1), unit.y, unit.kind === "hero");
    if (distance(foe!, unit) > range + 0.6) return;
    if (area > 0) return this.blast(unit.side, to, area, unit.power, foe!.y);
    this.hurt(foe!, unit.power);
  }

  private hurt(unit: Unit, damage: number, shot = false) {
    // Kalkan okların çoğunu durdurur.
    const blocked = shot && unit.kind === "shield";
    unit.hp -= damage * (blocked ? 0.35 : 1);
    unit.hurt = 0.18;
    this.effects.push({ type: blocked ? "block" : "hit", x: unit.x, y: unit.y, side: unit.side });
  }

  private blast(side: Side, x: number, area: number, damage: number, y: number) {
    this.effects.push({ type: "blast", x, y, side });
    for (const unit of this.units) if (unit.side !== side && distance(unit, { x, y }) <= area) this.hurt(unit, damage);
  }

  private hitWall(side: Side, damage: number, y: number, byHero = false) {
    if (side === 1 && !byHero) this.calmWall = 0;
    this.castles[side].hp = Math.max(0, this.castles[side].hp - damage);
    this.effects.push({ type: "wall", side, y });
  }

  private fireTowers() {
    for (const side of [0, 1] as const) {
      this.towerWait[side] -= STEP;
      if (this.towerWait[side] > 0) continue;
      const from = side === 0 ? 0.5 : FIELD - 0.5;
      const tower = { x: from, y: GATE };
      const foes = this.units.filter((unit) => unit.side !== side && distance(unit, tower) < TOWER_RANGE);
      if (foes.length === 0) continue;
      foes.sort((a, b) => distance(a, tower) - distance(b, tower));
      this.towerWait[side] = 1.3;
      // Düşman kulesinde iki okçu vardır; karşılarında tek kişi varsa ikisi de ona atar.
      const targets = side === 0 ? [foes[0]] : [foes[0], foes[1] ?? foes[0]];
      for (const foe of targets) this.shots.push({
        kind: "arrow", side, from, to: foe.x, fromY: GATE, toY: foe.y, high: 3.6, time: 0, length: 0.5,
        damage: side === 0 ? 15 * (1 + this.upgrades.castle * 0.2) * this.stage.strength : this.stage.tower * this.stage.strength, area: 0, target: foe.id,
      });
    }
  }

  private flyShots() {
    for (const shot of this.shots) {
      shot.time += STEP;
      if (shot.time < shot.length) continue;
      if (shot.target === "castle") {
        this.hitWall(shot.side === 0 ? 1 : 0, shot.damage, shot.toY);
        continue;
      }
      const end = { x: shot.to, y: shot.toY };
      if (shot.area > 0) {
        if (shot.kind === "rocket") this.blast(shot.side, shot.to, shot.area, shot.damage, shot.toY);
        else for (const unit of this.units) if (unit.side !== shot.side && distance(unit, end) < shot.area) this.hurt(unit, shot.damage, true);
        continue;
      }
      const foe =
        this.units.find(({ id, hp }) => id === shot.target && hp > 0) ??
        this.units.find((unit) => unit.side !== shot.side && unit.hp > 0 && distance(unit, end) < 0.8);
      if (foe && distance(foe, end) < 2) this.hurt(foe, shot.damage, true);
    }
    this.shots = this.shots.filter(({ time, length }) => time < length);
  }
}

export const unlockedAt = (level: number) => ([...KINDS, "rain", "heal"] as const).filter((name) => UNLOCKS[name] === level && level > 1);

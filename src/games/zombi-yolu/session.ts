import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { formatScore, newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { STEP, advance, startCar, type Car, type Pedals } from "../tepe-yolu/rules.ts";
import {
  CAN_SECONDS, COINS, COSTS, LEVELS, REGION_LENGTH, START_X, extendRoad, keepSpeed, parseGarage, startRoad, touchesThing, tuningOf, turboSeconds,
  type Road, type Thing, type UpgradeId, type Upgrades,
} from "./rules.ts";

const LOOK_AHEAD = 90;
const TURBO_PUSH = 24;
const TURBO_SPEED = 25;

export type Phase = "garage" | "driving" | "over";
export type SessionEvent = { type: "phase" | "turbo" | "region" | "upgrade" } | { type: "touch"; thing: Thing };
export type SessionStatus = { phase: Phase; coins: number; upgrades: Upgrades; run: number };

/** Yolculuk: yakıt bitince veya araba devrilince biter; altınlar ve geliştirmeler kalır. */
export class Session extends DailySession<SessionStatus, SessionEvent> {
  coins: number;
  upgrades: Upgrades;
  road!: Road;
  car!: Car;
  /** Turbonun kalan süresi ve çalışıp çalışmadığı */
  turbo = 0;
  boosting = false;
  /** Bu yolculukta kazanılan altın ve savrulan zombi */
  run = 0;
  smashed = 0;
  end: "fuel" | "flip" = "fuel";
  status: SessionStatus;
  private phase: Phase = "garage";
  private random: () => number;
  private farthest = START_X;
  private leftover = 0;
  private idle = 0;
  private region = 0;

  constructor(day: DayKey, saved: unknown = null, seed = newSeed()) {
    super(day);
    ({ coins: this.coins, upgrades: this.upgrades } = parseGarage(saved));
    this.random = createRandom(seed);
    this.prepare();
    this.status = this.computeStatus();
  }

  private prepare() {
    this.road = startRoad(this.random);
    while (this.road.heights.length < START_X + LOOK_AHEAD) extendRoad(this.road, this.random);
    this.car = startCar(this.road, START_X);
    Object.assign(this, { farthest: START_X, leftover: 0, idle: 0, region: 0, run: 0, smashed: 0, boosting: false });
    this.turbo = turboSeconds(this.upgrades);
  }

  get score() {
    return Math.floor(this.farthest - START_X);
  }

  priceOf(id: UpgradeId): number | null {
    const level = this.upgrades[id];
    return level < LEVELS ? COSTS[level] : null;
  }

  upgrade(id: UpgradeId) {
    const price = this.priceOf(id);
    if (this.phase !== "garage" || price === null || price > this.coins) return;
    this.coins -= price;
    this.upgrades = { ...this.upgrades, [id]: this.upgrades[id] + 1 };
    this.turbo = turboSeconds(this.upgrades);
    this.emit({ type: "upgrade" });
  }

  start() {
    if (this.phase !== "garage") return;
    this.phase = "driving";
    this.emit({ type: "phase" });
  }

  /** Bir kez basılır, turbo bitene kadar yanar. */
  fireTurbo() {
    if (this.phase !== "driving" || this.boosting || this.turbo <= 0) return;
    this.boosting = true;
    this.emit({ type: "turbo" });
  }

  update(seconds: number, pedals: Pedals) {
    if (this.phase !== "driving") return;
    this.leftover += Math.min(seconds, 0.05);
    while (this.leftover >= STEP && this.phase === "driving") {
      this.leftover -= STEP;
      this.step(pedals);
    }
  }

  private step(pedals: Pedals) {
    const { car, road } = this;
    if (this.boosting) {
      this.turbo -= STEP;
      if (car.vx < TURBO_SPEED) {
        car.vx += Math.cos(car.angle) * TURBO_PUSH * STEP;
        car.vy += Math.sin(car.angle) * TURBO_PUSH * STEP;
      }
      if (this.turbo <= 0) Object.assign(this, { turbo: 0, boosting: false });
    }
    const upright = advance(car, road, pedals, tuningOf(this.upgrades));
    this.farthest = Math.max(this.farthest, car.x);
    this.touch();
    while (road.heights.length < car.x + LOOK_AHEAD) extendRoad(road, this.random);
    if (this.region !== Math.floor(this.score / REGION_LENGTH)) {
      this.region = Math.floor(this.score / REGION_LENGTH);
      this.emit({ type: "region" });
    }
    this.idle = car.fuel === 0 && !this.boosting && Math.abs(car.vx) < 0.7 ? this.idle + STEP : 0;
    if (upright && this.idle < 0.4) return;
    this.end = upright ? "fuel" : "flip";
    this.phase = "over";
    // Gidilen yol da altın kazandırır.
    const bonus = Math.floor(this.score / 6);
    this.run += bonus;
    this.coins += bonus;
    this.emit({ type: "phase" });
  }

  private touch() {
    const { car, road } = this;
    for (let i = 0; i < road.things.length; i++) {
      const thing = road.things[i];
      if (thing.x > car.x + 30) break;
      // Zombiler arabaya doğru yürür.
      if (thing.kind === "zombie" || thing.kind === "big") thing.x -= (thing.kind === "big" ? 0.35 : 0.7) * STEP;
      if (thing.x < car.x - 40) {
        road.things.splice(i--, 1);
        continue;
      }
      if (!touchesThing(car, road, thing)) continue;
      road.things.splice(i--, 1);
      if (thing.kind === "can") car.fuel = Math.min(1, car.fuel + CAN_SECONDS / tuningOf(this.upgrades).tankSeconds);
      else if (!this.boosting) car.vx *= keepSpeed(thing.kind, this.upgrades);
      if (thing.kind === "zombie" || thing.kind === "big") this.smashed++;
      this.run += COINS[thing.kind];
      this.coins += COINS[thing.kind];
      this.emit({ type: "touch", thing });
    }
  }

  /** Garaja döner. */
  restart(seed = newSeed()) {
    this.random = createRandom(seed);
    this.phase = "garage";
    this.prepare();
    this.emit({ type: "phase" });
  }

  /** Yolculuk yarım kalırsa toplanan altınlar yine de kalır. */
  save() {
    return { coins: this.coins, upgrades: this.upgrades };
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    if (this.phase !== "over") return null;
    return {
      ...scoreResult(this.score),
      title: this.end === "fuel" ? "Yakıt bitti" : "Araba devrildi",
      scoreLabel: "Metre",
      summary: `${formatScore(this.score)} metre gittim, ${this.smashed} zombi savurdum`,
    };
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase, coins: this.coins, upgrades: this.upgrades, run: this.run };
  }
}

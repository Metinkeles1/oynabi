import type { DayKey } from "../../lib/day.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { newSeed, scoreResult } from "../../lib/score.ts";
import {
  HIT_RADIUS, RADIUS, STEP, advance, createChunk, distanceTo, findHit, jump, startRunner,
  type Coin, type Obstacle, type Power, type Runner,
} from "./rules.ts";

const LOOK_AHEAD = 45;
const COIN_POINTS = 5;
const CLOSE_POINTS = 10;
const CLOSE_CALL = HIT_RADIUS + 0.2;
export const MAGNET_SECONDS = 8;

export type Phase = "ready" | "running" | "crashed";
export type SessionEvent =
  | { type: "phase" | "jump" | "land" | "close" }
  | { type: "coin"; coin: Coin }
  | { type: "power"; power: Power }
  | { type: "smash"; obstacle: Obstacle };
export type SessionStatus = { phase: Phase; coins: number };

/** Sonsuz koşu: yol koştukça üretilir, çarpınca oyun biter. */
export class Session extends DailySession<SessionStatus, SessionEvent> {
  runner: Runner = startRunner(0);
  obstacles: Obstacle[] = [];
  coins: Coin[] = [];
  powers: Power[] = [];
  shield = false;
  /** Mıknatısın kalan süresi */
  magnet = 0;
  status: SessionStatus = { phase: "ready", coins: 0 };
  private seed: number;
  private phase: Phase = "ready";
  private collected = 0;
  private bonus = 0;
  private chunk = 0;
  private built = 0;
  private leftover = 0;
  /** Yanından geçilen engele en çok ne kadar yaklaşıldığı */
  private closest = new Map<Obstacle, number>();

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.seed = seed;
    this.extend();
  }

  get score() {
    return Math.floor(this.runner.x) + this.collected * COIN_POINTS + this.bonus;
  }

  /** Tek kontrol: başlat ve zıpla. */
  tap() {
    if (this.phase === "running") {
      if (jump(this.runner)) this.emit({ type: "jump" });
    } else if (this.phase === "ready") {
      this.phase = "running";
      this.emit({ type: "phase" });
    }
  }

  /** Geçen süreyi sabit adımlara böler; hız ekranın yenileme hızına bağlı değildir. */
  update(seconds: number) {
    if (this.phase !== "running") return;
    this.leftover += Math.min(seconds, 0.05);
    while (this.leftover >= STEP && this.phase === "running") {
      this.leftover -= STEP;
      this.step();
    }
  }

  private step() {
    const { runner } = this;
    const wasInAir = runner.jumps > 0;
    advance(runner);
    if (wasInAir && runner.jumps === 0) this.emit({ type: "land" });

    const hit = findHit(runner, this.obstacles);
    if (hit && !this.shield) {
      this.phase = "crashed";
      this.emit({ type: "phase" });
      return;
    }
    if (hit) {
      this.shield = false;
      this.obstacles = this.obstacles.filter((obstacle) => obstacle !== hit);
      this.emit({ type: "smash", obstacle: hit });
    }
    this.countCloseCalls();
    this.collect();
    this.extend();
  }

  private countCloseCalls() {
    for (const obstacle of this.obstacles) {
      if (obstacle.x > this.runner.x + 1) break;
      const distance = distanceTo(this.runner, obstacle);
      const before = this.closest.get(obstacle) ?? Infinity;
      if (distance < before) this.closest.set(obstacle, distance);
      // Kovanın altından koşmak marifet sayılmaz.
      else if (obstacle.kind !== "hive" && before < CLOSE_CALL && obstacle.x + obstacle.width + 0.5 < this.runner.x) {
        this.closest.set(obstacle, -1);
        if (before < 0) continue;
        this.bonus += CLOSE_POINTS;
        this.emit({ type: "close" });
      }
    }
  }

  private collect() {
    const { runner } = this;
    const centerY = runner.y + RADIUS;
    const reach = (item: Coin) => Math.hypot(item.x - runner.x, item.y - centerY);
    this.magnet = Math.max(0, this.magnet - STEP);
    for (const coin of [...this.coins]) {
      if (coin.x > runner.x + 5) break;
      const distance = reach(coin);
      if (this.magnet > 0 && distance < 4.5) {
        const pull = Math.min(1, (22 * STEP) / distance);
        coin.x += (runner.x - coin.x) * pull;
        coin.y += (centerY - coin.y) * pull;
      }
      if (distance > 0.95) continue;
      this.coins.splice(this.coins.indexOf(coin), 1);
      this.collected++;
      this.emit({ type: "coin", coin });
    }
    const power = this.powers.find((item) => reach(item) < 1.1);
    if (!power) return;
    this.powers.splice(this.powers.indexOf(power), 1);
    if (power.kind === "shield") this.shield = true;
    else this.magnet = MAGNET_SECONDS;
    this.emit({ type: "power", power });
  }

  private extend() {
    while (this.built < this.runner.x + LOOK_AHEAD) {
      const next = createChunk(this.seed, this.chunk++, this.built);
      this.built = next.to;
      const near = ({ x }: { x: number }) => x > this.runner.x - 8;
      this.obstacles = [...this.obstacles.filter(near), ...next.obstacles];
      this.coins = [...this.coins.filter(near), ...next.coins];
      this.powers = [...this.powers.filter(near), ...next.powers];
      for (const obstacle of this.closest.keys()) if (!near(obstacle)) this.closest.delete(obstacle);
    }
  }

  restart(seed = newSeed()) {
    Object.assign(this, {
      seed, runner: startRunner(0), obstacles: [], coins: [], powers: [], shield: false, magnet: 0,
      phase: "ready", collected: 0, bonus: 0, chunk: 0, built: 0, leftover: 0,
    });
    this.closest.clear();
    this.extend();
    this.emit({ type: "phase" });
  }

  /** Refleks oyunu yarım kalmaz; her açılış yeni koşudur. */
  save() {
    return null;
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    return this.phase === "crashed" ? scoreResult(this.score) : null;
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase, coins: this.collected };
  }
}

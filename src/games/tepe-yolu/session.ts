import type { DayKey } from "../../lib/day.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import {
  SECTIONS, STEP, advance, canHeight, createRoad, startCar, touches,
  type Car, type Pedals, type Road,
} from "./rules.ts";

export type Phase = "ready" | "driving" | "crashed" | "empty" | "finished";
export type SessionEvent = { type: "phase" | "marble" | "fuel" | "checkpoint" };
export type SessionStatus = { phase: Phase; section: number; collected: number; total: number };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly road: Road;
  car: Car;
  status: SessionStatus;
  /** Toplanan bilyelerin numaraları. */
  collected = new Set<number>();
  usedCans = new Set<number>();
  private phase: Phase = "ready";
  private section = 0;
  private leftover = 0;

  constructor(day: DayKey, saved: unknown = null) {
    super(day);
    this.road = createRoad(day);
    const old = (saved ?? {}) as { day?: DayKey; section?: number; collected?: unknown; finished?: boolean };
    if (old.day === day && Number.isInteger(old.section)) {
      this.section = Math.min(Math.max(0, old.section!), SECTIONS - 1);
      if (Array.isArray(old.collected)) {
        this.collected = new Set(old.collected.filter((i) => Number.isInteger(i) && this.road.marbles[i]));
      }
      if (old.finished === true) this.phase = "finished";
    }
    this.car = this.phase === "finished" ? startCar(this.road, this.road.length) : this.atCheckpoint();
    this.status = this.computeStatus();
  }

  start() {
    if (this.phase === "driving" || this.phase === "finished") return;
    if (this.phase !== "ready") {
      this.car = this.atCheckpoint();
      this.usedCans.clear();
    }
    this.phase = "driving";
    this.leftover = 0;
    this.emit({ type: "phase" });
  }

  restart() {
    this.section = 0;
    this.collected.clear();
    this.usedCans.clear();
    this.car = this.atCheckpoint();
    this.phase = "ready";
    this.emit({ type: "phase" });
  }

  update(elapsed: number, pedals: Pedals) {
    if (this.phase !== "driving") return;
    this.leftover += Math.min(elapsed, 0.05);
    while (this.leftover >= STEP && this.phase === "driving") {
      this.leftover -= STEP;
      this.step(pedals);
    }
  }

  private step(pedals: Pedals) {
    const { car, road } = this;
    if (!advance(car, road, pedals)) return this.change("crashed");
    if (car.fuel === 0 && Math.abs(car.vx) < 0.3 && car.grounded) return this.change("empty");
    if (car.x >= road.length) return this.change("finished");
    road.marbles.forEach(({ x, y }, i) => {
      if (this.collected.has(i) || !touches(car, x, y)) return;
      this.collected.add(i);
      this.emit({ type: "marble" });
    });
    road.cans.forEach((x, i) => {
      if (this.usedCans.has(i) || !touches(car, x, canHeight(road, x))) return;
      this.usedCans.add(i);
      car.fuel = 1;
      this.emit({ type: "fuel" });
    });
    if (car.x >= (road.checkpoints[this.section + 1] ?? Infinity)) {
      this.section++;
      this.emit({ type: "checkpoint" });
    }
  }

  private change(phase: Phase) {
    this.phase = phase;
    this.emit({ type: "phase" });
  }

  save() {
    return { day: this.day, section: this.section, collected: [...this.collected], finished: this.phase === "finished" };
  }

  get goals(): Goals {
    const { total } = this.status;
    return {
      three: Math.floor(total * 0.2),
      two: Math.floor(total * 0.5),
      text: (missed) => `En az ${total - missed} bilye`,
    };
  }

  result(): GameResult | null {
    if (this.phase !== "finished") return null;
    const { collected, total } = this.status;
    return {
      day: this.day,
      title: collected === total ? "Hepsini topladın!" : "Yol tamam",
      score: `${collected}/${total}`,
      scoreLabel: "Bilye",
      summary: `tepe yolunu ${collected}/${total} bilyeyle bitirdim`,
      stars: starsFor(total - collected, this.goals),
      rank: total - collected,
    };
  }

  private atCheckpoint() {
    return startCar(this.road, this.road.checkpoints[this.section]);
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase, section: this.section, collected: this.collected.size, total: this.road.marbles.length };
  }
}

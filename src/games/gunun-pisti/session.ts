import type { DayKey } from "../../lib/day.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import {
  RECORD_EVERY, STEP, advance, createTrack, formatSeconds, record, startCar,
  type Car, type Run, type Steer, type Track,
} from "./rules.ts";

export type Phase = "ready" | "racing" | "finished";
export type SessionEvent = { type: "phase" | "grass" | "reset" };
export type SessionStatus = { phase: Phase; best: number | null; last: number | null; rival: number };

function parseRun(value: unknown): Run | null {
  const { seconds, path } = (value ?? {}) as Partial<Run>;
  if (typeof seconds !== "number" || !(seconds > 0) || !Array.isArray(path)) return null;
  return path.length % 3 === 0 && path.every(Number.isFinite) ? { seconds, path } : null;
}

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly track: Track;
  car: Car;
  status: SessionStatus;
  best: Run | null = null;
  private last: number | null = null;
  private phase: Phase = "ready";
  private steps = 0;
  private leftover = 0;
  private path: number[] = [];

  constructor(day: DayKey, saved: unknown = null) {
    super(day);
    this.track = createTrack(day);
    this.car = startCar(this.track);
    const old = (saved ?? {}) as { day?: DayKey; best?: unknown; finished?: boolean };
    if (old.day === day) {
      this.best = parseRun(old.best);
      if (this.best && old.finished === true) {
        this.phase = "finished";
        this.last = this.best.seconds;
      }
    }
    this.status = this.computeStatus();
  }

  get seconds() {
    return this.phase === "finished" ? this.last! : this.steps * STEP;
  }

  /** İlk turda günün rakibi, sonra oyuncunun kendi en iyi turu yarışır. */
  get ghost(): Run {
    return this.best ?? this.track.rival;
  }

  start() {
    if (this.phase === "racing") return;
    this.prepare();
    this.phase = "racing";
    this.emit({ type: "phase" });
  }

  restart() {
    this.prepare();
    this.phase = "ready";
    this.emit({ type: "phase" });
  }

  private prepare() {
    this.car = startCar(this.track);
    this.steps = 0;
    this.leftover = 0;
    this.path = [];
  }

  update(elapsed: number, steer: Steer) {
    if (this.phase !== "racing") return;
    this.leftover += Math.min(elapsed, 0.05);
    while (this.leftover >= STEP && this.phase === "racing") {
      this.leftover -= STEP;
      if (this.steps % RECORD_EVERY === 0) this.path.push(...record(this.car));
      const wasOffRoad = this.car.offRoad;
      const reset = advance(this.car, this.track, steer);
      this.steps++;
      if (this.car.at >= this.track.points.length) this.finish();
      else if (reset) this.emit({ type: "reset" });
      else if (this.car.offRoad && !wasOffRoad) this.emit({ type: "grass" });
    }
  }

  private finish() {
    this.last = this.steps * STEP;
    if (!this.best || this.last < this.best.seconds) this.best = { seconds: this.last, path: this.path };
    this.phase = "finished";
    this.emit({ type: "phase" });
  }

  save() {
    return { day: this.day, best: this.best, finished: this.phase === "finished" };
  }

  get goals(): Goals {
    const rival = this.track.rival.seconds;
    return { three: rival, two: rival * 1.35, text: (limit) => `En çok ${formatSeconds(limit)} saniye` };
  }

  result(): GameResult | null {
    if (this.phase !== "finished" || this.last === null) return null;
    const time = formatSeconds(this.last);
    const rival = this.track.rival.seconds;
    const won = this.last < rival;
    return {
      day: this.day,
      title: won ? "Rakibi geçtin" : "Tur tamam",
      score: time,
      scoreLabel: "En iyi tur",
      summary: `günün pistini ${time} saniyede bitirdim${won ? ", rakibi geçtim" : ""}`,
      stars: starsFor(this.last, this.goals),
      rank: this.last,
    };
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase, best: this.best?.seconds ?? null, last: this.last, rival: this.track.rival.seconds };
  }
}

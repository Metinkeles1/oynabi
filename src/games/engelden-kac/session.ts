import type { DayKey } from "../../lib/day.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import { SECTIONS, STEP, advance, createCourse, hits, jump, startRunner, type Course, type Runner } from "./rules.ts";

export type Phase = "ready" | "running" | "crashed" | "finished";
export type SessionEvent = { type: "phase" | "jump" | "land" | "checkpoint" };
export type SessionStatus = { phase: Phase; attempt: number; section: number };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly course: Course;
  runner: Runner;
  status: SessionStatus;
  private phase: Phase = "ready";
  private attempt = 1;
  private section = 0;
  private leftover = 0;

  constructor(day: DayKey, saved: unknown = null) {
    super(day);
    this.course = createCourse(day);
    const old = (saved ?? {}) as { day?: DayKey; attempt?: number; section?: number; finished?: boolean };
    if (old.day === day && Number.isInteger(old.attempt) && Number.isInteger(old.section)) {
      this.attempt = Math.max(1, old.attempt!);
      this.section = Math.min(Math.max(0, old.section!), SECTIONS - 1);
      if (old.finished === true) this.phase = "finished";
    }
    this.runner = this.phase === "finished" ? startRunner(this.course.length) : this.atCheckpoint();
    this.status = this.computeStatus();
  }

  /** Tek kontrol: başlat, zıpla veya çarpınca son bayraktan devam et. */
  tap() {
    if (this.phase === "running") {
      if (jump(this.runner)) this.emit({ type: "jump" });
      return;
    }
    if (this.phase === "finished") return;
    if (this.phase === "crashed") this.runner = this.atCheckpoint();
    this.phase = "running";
    this.leftover = 0;
    this.emit({ type: "phase" });
  }

  /** Geçen süreyi sabit adımlara böler; hız ekranın yenileme hızına bağlı değildir. */
  update(seconds: number) {
    if (this.phase !== "running") return;
    this.leftover += Math.min(seconds, 0.05);
    while (this.leftover >= STEP && this.phase === "running") {
      this.leftover -= STEP;
      const wasInAir = this.runner.jumps > 0;
      advance(this.runner, this.course);
      if (wasInAir && this.runner.jumps === 0) this.emit({ type: "land" });
      if (hits(this.runner, this.course)) {
        this.phase = "crashed";
        this.attempt++;
        this.emit({ type: "phase" });
      } else if (this.runner.x >= this.course.length) {
        this.phase = "finished";
        this.emit({ type: "phase" });
      } else if (this.runner.x >= (this.course.checkpoints[this.section + 1] ?? Infinity)) {
        this.section++;
        this.emit({ type: "checkpoint" });
      }
    }
  }

  restart() {
    this.attempt = 1;
    this.section = 0;
    this.phase = "ready";
    this.runner = this.atCheckpoint();
    this.emit({ type: "phase" });
  }

  save() {
    return { day: this.day, attempt: this.attempt, section: this.section, finished: this.phase === "finished" };
  }

  get goals(): Goals {
    return { three: 1, two: 4, text: (limit) => `En çok ${limit} çarpma` };
  }

  result(): GameResult | null {
    if (this.phase !== "finished") return null;
    const summary =
      this.attempt === 1 ? "parkuru ilk denemede bitirdim" : `parkuru ${this.attempt}. denemede bitirdim`;
    return {
      day: this.day,
      title: "Parkur tamam",
      score: this.attempt,
      scoreLabel: "Deneme",
      summary,
      stars: starsFor(this.attempt - 1, this.goals),
      rank: this.attempt,
    };
  }

  private atCheckpoint() {
    return startRunner(this.course.checkpoints[this.section]);
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase, attempt: this.attempt, section: this.section };
  }
}

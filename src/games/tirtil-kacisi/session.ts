import type { DayKey } from "../../lib/day.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import { createGarden, findBlocker, findFree, type Garden } from "./rules.ts";

export const HINT_LIMIT = 3;

export type SessionEvent =
  | { type: "escape"; index: number }
  | { type: "bump"; index: number; blocker: number; steps: number }
  | { type: "hint"; index: number }
  | { type: "reset" };
export type SessionStatus = { left: number; bumps: number; hintsLeft: number; started: boolean; won: boolean };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly garden: Garden;
  readonly gone = new Set<number>();
  status: SessionStatus;
  private bumps = 0;
  private hintsUsed = 0;

  constructor(day: DayKey, saved: unknown = null) {
    super(day);
    this.garden = createGarden(day);
    const old = (saved ?? {}) as { day?: DayKey; gone?: unknown; bumps?: unknown; hintsUsed?: unknown };
    if (old.day === day && Array.isArray(old.gone)) {
      for (const index of old.gone) {
        if (!this.garden.caterpillars[index] || this.gone.has(index) || findBlocker(this.garden, this.gone, index)) break;
        this.gone.add(index);
      }
      this.bumps = Math.max(0, Math.floor(Number(old.bumps)) || 0);
      this.hintsUsed = Math.min(HINT_LIMIT, Math.max(0, Math.floor(Number(old.hintsUsed)) || 0));
    }
    this.status = this.computeStatus();
  }

  tap(index: number) {
    if (!this.garden.caterpillars[index] || this.gone.has(index)) return;
    const blocker = findBlocker(this.garden, this.gone, index);
    if (blocker) {
      this.bumps++;
      this.emit({ type: "bump", index, blocker: blocker.index, steps: blocker.steps });
    } else {
      this.gone.add(index);
      this.emit({ type: "escape", index });
    }
  }

  hint() {
    if (this.status.won || this.status.hintsLeft === 0) return;
    this.hintsUsed++;
    this.emit({ type: "hint", index: findFree(this.garden, this.gone)[0] });
  }

  restart() {
    this.gone.clear();
    this.bumps = 0;
    this.hintsUsed = 0;
    this.emit({ type: "reset" });
  }

  save() {
    return { day: this.day, gone: [...this.gone], bumps: this.bumps, hintsUsed: this.hintsUsed };
  }

  get goals(): Goals {
    return { three: 1, two: 4, text: (limit) => `En çok ${limit} çarpma` };
  }

  result(): GameResult | null {
    const count = this.garden.caterpillars.length;
    if (this.gone.size < count) return null;
    return {
      day: this.day,
      title: "Hepsi kelebek oldu!",
      score: this.bumps,
      scoreLabel: "Çarpma",
      summary: this.bumps === 0 ? `${count} tırtılı hiç çarpmadan kaçırdım` : `${count} tırtılı ${this.bumps} çarpmayla kaçırdım`,
      stars: starsFor(this.bumps, this.goals),
    };
  }

  protected computeStatus(): SessionStatus {
    const left = this.garden.caterpillars.length - this.gone.size;
    return {
      left,
      bumps: this.bumps,
      hintsLeft: HINT_LIMIT - this.hintsUsed,
      started: this.gone.size + this.bumps + this.hintsUsed > 0,
      won: left === 0,
    };
  }
}

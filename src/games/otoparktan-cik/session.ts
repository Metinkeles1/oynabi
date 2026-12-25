import type { DayKey } from "../../lib/day.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import { GOAL, createLevel, rangeOf, type Level, type Move } from "./rules.ts";

export type SessionEvent = { type: "move" | "reset"; vehicle?: number };
export type SessionStatus = { moves: number; fewest: number; finished: boolean };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly level: Level;
  positions: number[];
  status: SessionStatus;
  private moves: Move[] = [];

  constructor(day: DayKey, saved: unknown = null) {
    super(day);
    this.level = createLevel(day);
    this.positions = [...this.level.start];
    const old = (saved ?? {}) as { day?: DayKey; moves?: unknown };
    if (old.day === day && Array.isArray(old.moves)) {
      for (const move of old.moves as (Partial<Move> | null)[]) if (!this.apply(move?.vehicle, move?.to)) break;
    }
    this.status = this.computeStatus();
  }

  range(vehicle: number) {
    return rangeOf(this.level.vehicles, this.positions, vehicle);
  }

  move(vehicle: number, to: number): boolean {
    if (!this.apply(vehicle, to)) return false;
    this.emit({ type: "move", vehicle });
    return true;
  }

  private apply(vehicle: unknown, to: unknown): boolean {
    if (this.positions[0] === GOAL) return false;
    if (!Number.isInteger(vehicle) || !Number.isInteger(to) || !this.level.vehicles[vehicle as number]) return false;
    const index = vehicle as number;
    const { min, max } = this.range(index);
    const place = to as number;
    if (place < min || place > max || place === this.positions[index]) return false;
    this.positions[index] = place;
    this.moves.push({ vehicle: index, to: place });
    return true;
  }

  undo() {
    if (this.moves.length > 0) this.replay(this.moves.slice(0, -1));
  }

  restart() {
    this.replay([]);
  }

  private replay(moves: Move[]) {
    this.positions = [...this.level.start];
    this.moves = [];
    for (const { vehicle, to } of moves) this.apply(vehicle, to);
    this.emit({ type: "reset" });
  }

  save() {
    return { day: this.day, moves: this.moves };
  }

  get goals(): Goals {
    const { fewest } = this.status;
    return { three: Math.ceil(fewest * 1.25) + 1, two: fewest * 2 + 2, text: (limit) => `En çok ${limit} hamle` };
  }

  result(): GameResult | null {
    if (!this.status.finished) return null;
    const { moves, fewest } = this.status;
    const perfect = moves === fewest;
    return {
      day: this.day,
      title: perfect ? "En kısa yol!" : "Çıktın!",
      score: moves,
      scoreLabel: `Hamle (en az ${fewest})`,
      summary: `otoparktan ${moves} hamlede çıktım${perfect ? ", daha kısası yok" : ` (en az ${fewest})`}`,
      stars: starsFor(moves, this.goals),
    };
  }

  protected computeStatus(): SessionStatus {
    return { moves: this.moves.length, fewest: this.level.fewest, finished: this.positions[0] === GOAL };
  }
}

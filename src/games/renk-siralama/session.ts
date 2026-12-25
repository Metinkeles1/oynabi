import type { DayKey } from "../../lib/day.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor } from "../../lib/stars.ts";
import {
  applyMove, createPuzzle, getMove, isSolved, solve, undoMove, usefulMoves, type Move, type Tubes,
} from "./rules.ts";

export type SessionEvent = { type: "move" | "undo"; move: Move } | { type: "restart" };
export type SessionStatus = { moveCount: number; solved: boolean; stuck: boolean; touched: boolean };
export type SavedProgress = { day: DayKey; moves: [from: number, to: number][] };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly initial: Tubes;
  tubes: Tubes;
  status: SessionStatus;
  private history: Move[] = [];
  private touched = false;

  constructor(day: DayKey, saved: unknown = null) {
    super(day);
    this.initial = createPuzzle(day);
    this.tubes = this.initial;
    this.replay(saved);
    this.status = this.computeStatus();
  }

  move(from: number, to: number): boolean {
    const move = getMove(this.tubes, from, to);
    if (!move) return false;
    this.tubes = applyMove(this.tubes, move);
    this.history.push(move);
    this.touched = true;
    this.emit({ type: "move", move });
    return true;
  }

  undo() {
    if (this.status.solved) return;
    const move = this.history.pop();
    if (!move) return;
    this.tubes = undoMove(this.tubes, move);
    this.emit({ type: "undo", move });
  }

  restart() {
    this.tubes = this.initial;
    this.history = [];
    this.emit({ type: "restart" });
  }

  result(): GameResult | null {
    if (!isSolved(this.tubes)) return null;
    const moves = this.history.length;
    const best = solve(this.initial)!.length;
    return {
      day: this.day,
      score: moves,
      scoreLabel: "Hamle",
      summary: `${moves} hamlede bitirdim`,
      stars: starsFor(moves, best, best * 1.4),
      goal: `En çok ${best} hamlede bitir`,
    };
  }

  save(): SavedProgress {
    return { day: this.day, moves: this.history.map(({ from, to }) => [from, to]) };
  }

  /** Kayıt bozuksa veya başka güne aitse bölüm baştan başlar. */
  private replay(saved: unknown) {
    const { day, moves } = (saved ?? {}) as Partial<SavedProgress>;
    if (day !== this.day || !Array.isArray(moves)) return;
    for (const entry of moves) {
      const move = Array.isArray(entry) ? getMove(this.tubes, entry[0], entry[1]) : null;
      if (!move) {
        this.tubes = this.initial;
        this.history = [];
        return;
      }
      this.tubes = applyMove(this.tubes, move);
      this.history.push(move);
    }
  }

  protected computeStatus(): SessionStatus {
    const solved = isSolved(this.tubes);
    return {
      moveCount: this.history.length,
      solved,
      touched: this.touched,
      stuck: !solved && usefulMoves(this.tubes).length === 0,
    };
  }
}

import type { DayKey } from "../../lib/day.ts";
import {
  applyMove, createPuzzle, getMove, isSolved, undoMove, usefulMoves, type Move, type Tubes,
} from "./rules.ts";

export type SessionEvent = { type: "move" | "undo"; move: Move } | { type: "restart" };
export type SessionStatus = { moveCount: number; solved: boolean; stuck: boolean };
export type SavedProgress = { day: DayKey; moves: [from: number, to: number][] };

/** Bir günün oynanışı. Sahne ve düğmeler aynı oturumu dinler. */
export class Session {
  readonly day: DayKey;
  readonly initial: Tubes;
  tubes: Tubes;
  status: SessionStatus;
  private history: Move[] = [];
  private listeners = new Set<(event: SessionEvent) => void>();

  constructor(day: DayKey, saved: unknown = null) {
    this.day = day;
    this.initial = createPuzzle(day);
    this.tubes = this.initial;
    this.replay(saved);
    this.status = this.computeStatus();
  }

  subscribe = (listener: (event: SessionEvent) => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getStatus = () => this.status;

  move(from: number, to: number): boolean {
    const move = getMove(this.tubes, from, to);
    if (!move) return false;
    this.tubes = applyMove(this.tubes, move);
    this.history.push(move);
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

  private computeStatus(): SessionStatus {
    const solved = isSolved(this.tubes);
    return {
      moveCount: this.history.length,
      solved,
      stuck: !solved && usefulMoves(this.tubes).length === 0,
    };
  }

  private emit(event: SessionEvent) {
    this.status = this.computeStatus();
    for (const listener of this.listeners) listener(event);
  }
}

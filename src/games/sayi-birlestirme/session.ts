import type { DayKey } from "../../lib/day.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import {
  directions, goalFor, hasMove, largest, slide, spawn, startBoard, type Board, type Direction, type Slide,
} from "./rules.ts";

export const UNDO_LIMIT = 3;

export type SessionEvent = { type: "slide"; slides: Slide[]; spawned: number } | { type: "reset" };
export type SessionStatus = { moveCount: number; largest: number; won: boolean; lost: boolean; undosLeft: number };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly goal: number;
  board: Board;
  status: SessionStatus;
  private moves: number[] = [];
  private undosUsed = 0;

  constructor(day: DayKey, saved: unknown = null) {
    super(day);
    this.goal = goalFor(day);
    this.board = startBoard(day);
    const { day: savedDay, moves, undosUsed } = (saved ?? {}) as { day?: DayKey; moves?: string; undosUsed?: number };
    if (savedDay === day && typeof moves === "string") {
      this.replay([...moves].map(Number));
      this.undosUsed = Number(undosUsed) || 0;
    }
    this.status = this.computeStatus();
  }

  move(direction: Direction): boolean {
    if (this.status.won) return false;
    const event = this.apply(directions.indexOf(direction));
    if (event) this.emit(event);
    return event !== null;
  }

  undo() {
    if (this.status.undosLeft === 0 || this.moves.length === 0 || this.status.won) return;
    this.undosUsed++;
    this.replay(this.moves.slice(0, -1));
    this.emit({ type: "reset" });
  }

  restart() {
    this.undosUsed = 0;
    this.replay([]);
    this.emit({ type: "reset" });
  }

  save() {
    return { day: this.day, moves: this.moves.join(""), undosUsed: this.undosUsed };
  }

  get goals(): Goals {
    const best = this.goal * 0.52 + 8;
    return { three: Math.ceil(best * 1.1), two: Math.ceil(best * 1.5), text: (limit) => `En çok ${limit} hamle` };
  }

  result(): GameResult | null {
    if (largest(this.board) < this.goal) return null;
    const moves = this.moves.length;
    return {
      day: this.day,
      title: `${this.goal} tamam`,
      score: moves,
      scoreLabel: "Hamle",
      summary: `${this.goal} sayısına ${moves} hamlede ulaştım`,
      stars: starsFor(moves, this.goals),
    };
  }

  private apply(index: number): Extract<SessionEvent, { type: "slide" }> | null {
    const moved = directions[index] && slide(this.board, directions[index]);
    if (!moved) return null;
    this.moves.push(index);
    const next = spawn(this.day, this.moves.length + 1, moved.board);
    this.board = next.board;
    return { type: "slide", slides: moved.slides, spawned: next.cell };
  }

  private replay(moves: number[]) {
    this.board = startBoard(this.day);
    this.moves = [];
    for (const move of moves) if (!this.apply(move)) break;
  }

  protected computeStatus(): SessionStatus {
    const won = largest(this.board) >= this.goal;
    return {
      moveCount: this.moves.length,
      largest: largest(this.board),
      won,
      lost: !won && !hasMove(this.board),
      undosLeft: UNDO_LIMIT - this.undosUsed,
    };
  }
}

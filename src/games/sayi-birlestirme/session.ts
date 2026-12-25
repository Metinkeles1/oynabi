import { ScoreSession } from "../../lib/score.ts";
import { hasMove, largest, slide, spawn, startBoard, type Direction, type Slide, type State } from "./rules.ts";

export type SessionEvent =
  | { type: "slide"; slides: Slide[]; spawned: number; gained: number; record: boolean }
  | { type: "reset" };

export class Session extends ScoreSession<State, SessionEvent> {
  move(direction: Direction): boolean {
    const { board, score, turn } = this.state;
    const moved = this.status.over ? null : slide(board, direction);
    if (!moved) return false;
    const next = spawn(this.seed, turn + 1, moved.board);
    const gained = moved.slides.reduce((sum, { to, merged }) => (merged ? sum + moved.board[to] : sum), 0);
    // 64'ten sonra her yeni en büyük sayı kutlanır.
    const record = largest(moved.board) > largest(board) && largest(moved.board) >= 64;
    this.commit({ board: next.board, score: score + gained, turn: turn + 1 }, {
      type: "slide", slides: moved.slides, spawned: next.cell, gained, record,
    });
    return true;
  }

  protected begin(seed: number): State {
    return { board: startBoard(seed), score: 0, turn: 1 };
  }

  protected isOver({ board }: State) {
    return !hasMove(board);
  }

  protected isState(value: unknown): value is State {
    const { board, score, turn } = (value ?? {}) as Partial<State>;
    return (
      Array.isArray(board) && board.length === 16 && Number.isInteger(score) && Number.isInteger(turn) &&
      board.every((n) => n === 0 || (Number.isInteger(n) && n >= 2 && Number.isInteger(Math.log2(n))))
    );
  }
}

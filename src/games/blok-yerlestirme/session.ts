import { ScoreSession } from "../../lib/score.ts";
import { HAND, SIZE, place, placements, shapes, startState, type Placed, type Placement, type State } from "./rules.ts";

export type SessionEvent = { type: "place"; placed: Placed } | { type: "reset" };

export class Session extends ScoreSession<State, SessionEvent> {
  place(placement: Placement): boolean {
    const placed = place(this.seed, this.state, placement);
    if (placed) this.commit(placed.state, { type: "place", placed });
    return placed !== null;
  }

  protected begin(seed: number) {
    return startState(seed);
  }

  protected isOver(state: State) {
    return placements(state).length === 0;
  }

  protected isState(value: unknown): value is State {
    const { board, hand, round, score, combo } = (value ?? {}) as Partial<State>;
    return (
      Array.isArray(board) && board.length === SIZE * SIZE && board.every((n) => Number.isInteger(n) && n >= 0 && n <= 8) &&
      Array.isArray(hand) && hand.length === HAND && hand.every((piece) => piece === null || shapes[piece] !== undefined) &&
      [round, score, combo].every(Number.isInteger)
    );
  }
}

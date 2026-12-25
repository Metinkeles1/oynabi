import type { DayKey } from "../../lib/day.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import { createPuzzle, place, placements, startState, type Placed, type Placement, type Puzzle, type State } from "./rules.ts";

export type SessionEvent = { type: "place"; placed: Placed } | { type: "reset" };
export type SessionStatus = { lines: number; pieceCount: number; won: boolean; lost: boolean };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly puzzle: Puzzle;
  state: State;
  status: SessionStatus;
  private moves: Placement[] = [];

  constructor(day: DayKey, saved: unknown = null) {
    super(day);
    this.puzzle = createPuzzle(day);
    this.state = startState(this.puzzle);
    const { day: savedDay, moves } = (saved ?? {}) as { day?: DayKey; moves?: [number, number][] };
    if (savedDay === day && Array.isArray(moves)) {
      this.replay(moves.map((move) => ({ slot: Number(move?.[0]), cell: Number(move?.[1]) })));
    }
    this.status = this.computeStatus();
  }

  place(placement: Placement): boolean {
    if (this.status.won) return false;
    const placed = this.apply(placement);
    if (placed) this.emit({ type: "place", placed });
    return placed !== null;
  }

  undo() {
    if (this.moves.length === 0 || this.status.won) return;
    this.replay(this.moves.slice(0, -1));
    this.emit({ type: "reset" });
  }

  restart() {
    this.replay([]);
    this.emit({ type: "reset" });
  }

  save() {
    return { day: this.day, moves: this.moves.map(({ slot, cell }) => [slot, cell]) };
  }

  get goals(): Goals {
    const { goal } = this.puzzle;
    return { three: goal * 4 + 2, two: goal * 6 + 3, text: (limit) => `En çok ${limit} parça` };
  }

  result(): GameResult | null {
    if (this.state.lines < this.puzzle.goal) return null;
    const pieces = this.moves.length;
    return {
      day: this.day,
      title: "Hedef tamam",
      score: pieces,
      scoreLabel: "Parça",
      summary: `${this.puzzle.goal} çizgiyi ${pieces} parçayla temizledim`,
      stars: starsFor(pieces, this.goals),
    };
  }

  private apply(placement: Placement): Placed | null {
    const placed = place(this.puzzle, this.state, placement);
    if (!placed) return null;
    this.state = placed.state;
    this.moves.push(placement);
    return placed;
  }

  private replay(moves: Placement[]) {
    this.state = startState(this.puzzle);
    this.moves = [];
    for (const move of moves) if (!this.apply(move)) break;
  }

  protected computeStatus(): SessionStatus {
    const won = this.state.lines >= this.puzzle.goal;
    return {
      lines: this.state.lines,
      pieceCount: this.moves.length,
      won,
      lost: !won && placements(this.state).length === 0,
    };
  }
}

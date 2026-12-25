import type { DayKey } from "./day.ts";
import { difficulty } from "./level.ts";
import { createRandom, dailySeed } from "./random.ts";
import { DailySession, type GameResult } from "./session.ts";
import { starsFor, type Goals } from "./stars.ts";

/** 0 başlayan oyuncudur; bilgisayara karşı oyunda hep insandır. */
export type Side = 0 | 1;
export type Mode = "computer" | "friend";
export type Level = 0 | 1 | 2 | 3 | 4;

export type VersusRules<State, Move> = {
  start: () => State;
  play: (state: State, move: Move) => State | null;
  turn: (state: State) => Side;
  winner: (state: State) => Side | "draw" | null;
  choose: (state: State, level: Level, random: () => number) => Move;
  /** Kazanan insan için paylaşım cümlesi ve sayısı. */
  victory: (state: State, moveCount: number) => Pick<GameResult, "score" | "scoreLabel" | "summary"> & { value: number };
  /** victory içindeki value için yıldız sınırları */
  goals: Goals;
};

export type VersusStatus = {
  mode: Mode;
  turn: Side;
  winner: Side | "draw" | null;
  computerTurn: boolean;
  moveCount: number;
};
export type VersusEvent<State, Move> = { type: "move"; move: Move; before: State } | { type: "reset" };

export const levelNames: Record<Level, string> = { 0: "çok kolay", 1: "kolay", 2: "orta", 3: "zor", 4: "çok zor" };

/** Rakip her iki bölümde bir güçlenir. */
export const VERSUS_LEVELS = 12;

export function levelFor(day: DayKey): Level {
  return difficulty<Level>(day, [4, 1, 1, 2, 2, 3, 3], [0, 0, 1, 1, 2, 3], VERSUS_LEVELS);
}

export class VersusSession<State, Move> extends DailySession<VersusStatus, VersusEvent<State, Move>> {
  readonly rules: VersusRules<State, Move>;
  readonly level: Level;
  state: State;
  status: VersusStatus;
  private mode: Mode = "computer";
  private moves: Move[] = [];

  constructor(rules: VersusRules<State, Move>, day: DayKey, saved: unknown = null) {
    super(day);
    this.rules = rules;
    this.level = levelFor(day);
    this.state = rules.start();
    const old = (saved ?? {}) as { day?: DayKey; mode?: Mode; moves?: Move[] };
    if (old.day === day && Array.isArray(old.moves)) {
      if (old.mode === "friend") this.mode = "friend";
      for (const move of old.moves) if (!this.apply(move)) break;
    }
    this.status = this.computeStatus();
  }

  /** İnsanın hamlesi. */
  play(move: Move): boolean {
    return !this.status.computerTurn && this.advance(move);
  }

  /** Sahne, önceki animasyon bitince çağırır. */
  playComputer() {
    if (!this.status.computerTurn) return;
    const random = createRandom(dailySeed(this.day, 5000 + this.moves.length));
    this.advance(this.rules.choose(this.state, this.level, random));
  }

  restart(mode: Mode = this.mode) {
    this.mode = mode;
    this.state = this.rules.start();
    this.moves = [];
    this.emit({ type: "reset" });
  }

  save() {
    return { day: this.day, mode: this.mode, moves: this.moves };
  }

  get goals(): Goals | null {
    return this.mode === "computer" ? this.rules.goals : null;
  }

  /** Günün hedefi, bilgisayarı bir kez yenmektir. */
  result(): GameResult | null {
    if (this.mode !== "computer" || this.rules.winner(this.state) !== 0) return null;
    const { value, ...victory } = this.rules.victory(this.state, this.moves.length);
    return { day: this.day, title: "Kazandın", ...victory, stars: starsFor(value, this.rules.goals) };
  }

  private advance(move: Move): boolean {
    const before = this.state;
    if (!this.apply(move)) return false;
    this.emit({ type: "move", move, before });
    return true;
  }

  private apply(move: Move): boolean {
    if (this.rules.winner(this.state) !== null) return false;
    const next = this.rules.play(this.state, move);
    if (!next) return false;
    this.state = next;
    this.moves.push(move);
    return true;
  }

  protected computeStatus(): VersusStatus {
    const winner = this.rules.winner(this.state);
    const turn = this.rules.turn(this.state);
    return {
      mode: this.mode,
      turn,
      winner,
      computerTurn: this.mode === "computer" && turn === 1 && winner === null,
      moveCount: this.moves.length,
    };
  }
}

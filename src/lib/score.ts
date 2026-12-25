import { dayKey, type DayKey } from "./day.ts";
import { DailySession, type GameResult } from "./session.ts";

export const UNDO_LIMIT = 3;
/** Aşılan her skor hedefi bu kadar yıldız verir. */
export const MILESTONE_STARS = 3;

export type ScoreStatus = { score: number; started: boolean; over: boolean; undosLeft: number };

export const newSeed = () => Math.floor(Math.random() * 4_294_967_296);
export const formatScore = (score: number) => score.toLocaleString("tr-TR");
export const parseBest = (value: unknown) => (Number.isInteger(value) && (value as number) > 0 ? (value as number) : 0);
export const milestoneStars = (best: number, milestones: readonly number[]) =>
  milestones.filter((goal) => goal <= best).length * MILESTONE_STARS;

export function scoreResult(score: number, day: DayKey = dayKey()): GameResult {
  return {
    day,
    title: "Oyun bitti",
    score: formatScore(score),
    scoreLabel: "Skor",
    summary: `${formatScore(score)} puan topladım`,
    points: score,
    // Paylaşımda günün en yüksek skoru kalır.
    rank: -score,
  };
}

/** Hamleli skor oyunları: her oyun yeni tohumla başlar, yer kalmayınca biter. Yarım kalan oyun ertesi gün de sürer. */
export abstract class ScoreSession<State extends { score: number }, Event> extends DailySession<ScoreStatus, Event | { type: "reset" }> {
  state: State;
  seed: number;
  status: ScoreStatus;
  private past: State[] = [];
  private undosUsed = 0;
  private started = false;

  constructor(day: DayKey, saved: unknown = null, seed = newSeed()) {
    super(day);
    this.seed = seed;
    this.state = this.begin(seed);
    const old = (saved ?? {}) as { seed?: unknown; state?: unknown; past?: unknown; undosUsed?: unknown };
    if (Number.isInteger(old.seed) && this.isState(old.state) && !this.isOver(old.state)) {
      this.seed = old.seed as number;
      this.state = old.state;
      this.started = true;
      this.undosUsed = Math.min(UNDO_LIMIT, Math.max(0, Math.floor(Number(old.undosUsed)) || 0));
      if (Array.isArray(old.past) && old.past.every((state) => this.isState(state))) this.past = old.past;
    }
    this.status = this.computeStatus();
  }

  protected abstract begin(seed: number): State;
  protected abstract isOver(state: State): boolean;
  protected abstract isState(value: unknown): value is State;

  protected commit(state: State, event: Event) {
    this.past = [...this.past, this.state].slice(-UNDO_LIMIT);
    this.state = state;
    this.started = true;
    this.emit(event);
  }

  get canUndo() {
    return !this.status.over && this.past.length > 0 && this.undosUsed < UNDO_LIMIT;
  }

  undo() {
    if (!this.canUndo) return;
    this.undosUsed++;
    this.state = this.past.pop()!;
    this.emit({ type: "reset" });
  }

  restart(seed = newSeed()) {
    this.seed = seed;
    this.state = this.begin(seed);
    this.past = [];
    this.undosUsed = 0;
    this.started = false;
    this.emit({ type: "reset" });
  }

  save() {
    return this.started ? { seed: this.seed, state: this.state, past: this.past, undosUsed: this.undosUsed } : null;
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    return this.status.over ? scoreResult(this.state.score) : null;
  }

  protected computeStatus(): ScoreStatus {
    return {
      score: this.state.score,
      started: this.started,
      over: this.isOver(this.state),
      undosLeft: UNDO_LIMIT - this.undosUsed,
    };
  }
}

import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import {
  BELOW, GRADE_POINTS, HEARTS, VIEW_ROWS, gradeOf, isLong, layTiles, roundSpeed,
  type Grade, type Tile,
} from "./rules.ts";
import { songs, type Song } from "./songs.ts";

const LEAD_ROWS = 5;
/** Yanlıştan sonra kısa süre yeni can gitmez. */
const MERCY = 0.7;
const DOUBLE_TAP = 0.13;

export type Phase = "choosing" | "playing" | "over";
export type SessionEvent =
  | { type: "phase" }
  | { type: "round" }
  | { type: "hit"; tile: Tile; grade: Grade; points: number }
  | { type: "hold"; tile: Tile; points: number; full: boolean }
  | { type: "wrong"; lane: number }
  | { type: "miss"; tile: Tile };
export type SessionStatus = { phase: Phase; round: number; combo: number; song: string };

/** Ezgi döner, her turda hızlanır; üç can bitince oyun biter. */
export class Session extends DailySession<SessionStatus, SessionEvent> {
  song: Song = songs[0];
  tiles: Tile[] = [];
  /** Vuruş çizgisindeki satır */
  position = 0;
  score = 0;
  hearts = HEARTS;
  combo = 0;
  round = 0;
  /** Basılı tutulan uzun tuşlar ve tutulan satır sayısı */
  held = new Map<Tile, number>();
  status: SessionStatus = { phase: "choosing", round: 0, combo: 0, song: songs[0].id };
  private phase: Phase = "choosing";
  private random: () => number;
  private roundEnds = 0;
  private mercy = 0;
  private clock = 0;
  private lastTap = { lane: -1, at: -1 };

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.random = createRandom(seed);
  }

  get speed() {
    return roundSpeed(this.song, this.round);
  }

  choose(song: Song) {
    if (this.phase !== "choosing") return;
    Object.assign(this, {
      song, tiles: [], position: -LEAD_ROWS, score: 0, hearts: HEARTS, combo: 0, round: 0,
      mercy: 0, clock: 0, lastTap: { lane: -1, at: -1 }, phase: "playing",
    });
    this.held.clear();
    this.addRound(0);
    this.emit({ type: "phase" });
  }

  private addRound(from: number) {
    const { tiles, end } = layTiles(this.song, from, this.random);
    this.tiles.push(...tiles);
    this.roundEnds = end;
  }

  update(seconds: number) {
    if (this.phase !== "playing") return;
    const step = Math.min(seconds, 0.05);
    this.clock += step;
    this.mercy = Math.max(0, this.mercy - step);
    this.position += step * this.speed;
    for (const [tile, kept] of [...this.held]) {
      const now = Math.min(tile.rows, kept + step * this.speed);
      // Tutulan her satır bir puandır.
      this.score += Math.floor(now) - Math.floor(kept);
      this.held.set(tile, now);
      if (now >= tile.rows) this.finishHold(tile, true);
    }
    for (const tile of this.tiles) {
      if (this.phase !== "playing" || tile.start + 1 > this.position - BELOW + 0.2) break;
      if (tile.state !== "waiting") continue;
      tile.state = "missed";
      this.combo = 0;
      this.hurt();
      this.emit({ type: "miss", tile });
    }
    if (this.hearts <= 0) return this.emit({ type: "phase" });
    this.tiles = this.tiles.filter((tile) => tile.start + tile.rows > this.position - BELOW - 1);
    // Yeni tur, son tuşlar bitmeden yukarıdan görünmeye başlar.
    if (this.position < this.roundEnds - VIEW_ROWS) return;
    this.round++;
    this.addRound(this.roundEnds);
    this.emit({ type: "round" });
  }

  private hurt() {
    if (this.mercy > 0) return;
    this.mercy = MERCY;
    this.hearts--;
    if (this.hearts <= 0) this.phase = "over";
  }

  /** Sıradaki çalınacak tuş */
  get next(): Tile | undefined {
    return this.tiles.find((tile) => tile.state === "waiting");
  }

  /** Dokunulan sütunda sıradaki tuş varsa çalar; uzun tuşta tutulacak tuşu döndürür. */
  press(lane: number): Tile | null {
    if (this.phase !== "playing") return null;
    const { next, lastTap } = this;
    if (!next || next.start - this.position > VIEW_ROWS - BELOW) return null;
    // Titreyen parmak yanlış sayılmaz.
    if (next.lane !== lane && lastTap.lane === lane && this.clock - lastTap.at < DOUBLE_TAP) return null;
    this.lastTap = { lane, at: this.clock };
    if (next.lane !== lane) {
      this.combo = 0;
      this.hurt();
      this.emit({ type: "wrong", lane });
      if (this.hearts <= 0) this.emit({ type: "phase" });
      return null;
    }
    const grade = gradeOf(next, this.position);
    this.combo++;
    const points = GRADE_POINTS[grade] + (this.combo % 25 === 0 ? 10 : 0);
    this.score += points;
    next.state = isLong(next) ? "held" : "done";
    if (isLong(next)) this.held.set(next, 0);
    this.emit({ type: "hit", tile: next, grade, points });
    return isLong(next) ? next : null;
  }

  /** Uzun tuş bırakıldı. */
  release(tile: Tile) {
    if (this.held.has(tile)) this.finishHold(tile, false);
  }

  private finishHold(tile: Tile, full: boolean) {
    this.held.delete(tile);
    tile.state = "done";
    if (full) this.score += 2;
    this.emit({ type: "hold", tile, points: tile.rows + 2, full });
  }

  /** Şarkı seçimine döner. */
  restart(seed = newSeed()) {
    this.random = createRandom(seed);
    Object.assign(this, { phase: "choosing", tiles: [], score: 0, hearts: HEARTS, combo: 0, round: 0 });
    this.held.clear();
    this.emit({ type: "phase" });
  }

  save() {
    return null;
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    return this.phase === "over" ? scoreResult(this.score) : null;
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase, round: this.round, combo: this.combo, song: this.song.id };
  }
}

import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import {
  BOSS_STAY, FLUSH_AT, HEARTS, HOLES, KINDS, RISE, ROOM_SIZE, crowdFor, pickKind, spawnGap, stayFor, timesFor,
  type Critter,
} from "./rules.ts";

export type Phase = "ready" | "playing" | "over";
export type SessionEvent =
  | { type: "phase" }
  | { type: "room" }
  | { type: "full" }
  | { type: "spawn" | "escape" | "leave"; hole: number; critter: Critter }
  | { type: "hit"; hole: number; critter: Critter; points: number; done: boolean }
  | { type: "duck"; hole: number; critter: Critter }
  | { type: "heart"; hole: number; critter: Critter }
  | { type: "miss"; hole: number }
  | { type: "flush"; hits: { hole: number; critter: Critter }[]; points: number };
export type SessionStatus = { phase: Phase; hearts: number; beaten: number; full: boolean };

/** Sonsuz tuvalet nöbeti: üç can bitince oyun biter. */
export class Session extends DailySession<SessionStatus, SessionEvent> {
  holes: (Critter | null)[] = Array(HOLES).fill(null);
  score = 0;
  hearts = HEARTS;
  combo = 0;
  beaten = 0;
  /** Sifonun doluluğu, 0 ile FLUSH_AT arası */
  flush = 0;
  room = 0;
  status: SessionStatus = { phase: "ready", hearts: HEARTS, beaten: 0, full: false };
  private phase: Phase = "ready";
  private random: () => number;
  private wait = 0.4;
  private inRoom = 0;

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.random = createRandom(seed);
  }

  start() {
    if (this.phase !== "ready") return;
    this.phase = "playing";
    this.emit({ type: "phase" });
  }

  get boss() {
    return this.holes.some((critter) => critter?.kind === "boss");
  }

  update(seconds: number) {
    if (this.phase !== "playing") return;
    const step = Math.min(seconds, 0.05);
    for (let hole = 0; hole < HOLES && this.phase === "playing"; hole++) {
      const critter = this.holes[hole];
      if (!critter) continue;
      critter.age += step;
      if (critter.age > critter.stay + RISE) this.leave(hole, critter);
    }
    this.wait -= step;
    if (this.wait > 0 || this.phase !== "playing") return;
    this.wait = spawnGap(this.beaten) * (0.75 + this.random() * 0.5);
    this.spawn();
  }

  private spawn() {
    if (this.boss) return;
    const isBoss = this.inRoom >= ROOM_SIZE;
    const busy = this.holes.filter(Boolean).length;
    // Dev, tuvalet boşalınca ortadan çıkar.
    if (isBoss ? busy > 0 : busy >= crowdFor(this.beaten)) return;
    const free = this.holes.flatMap((critter, hole) => (critter ? [] : [hole]));
    const hole = isBoss ? 4 : free[Math.floor(this.random() * free.length)];
    const kind = isBoss ? "boss" : pickKind(this.random, this.beaten, this.hearts);
    const { hp, stay } = KINDS[kind];
    const critter: Critter = {
      kind,
      look: Math.floor(this.random() * 4),
      age: 0,
      stay: isBoss ? BOSS_STAY : stayFor(this.beaten) * stay,
      hp: isBoss ? hp + this.room * 2 : hp,
    };
    this.holes[hole] = critter;
    this.emit({ type: "spawn", hole, critter });
  }

  private leave(hole: number, critter: Critter) {
    this.holes[hole] = null;
    if (critter.kind === "boss") this.nextRoom();
    if (!KINDS[critter.kind].costs) return this.emit({ type: "leave", hole, critter });
    this.combo = 0;
    this.hurt();
    this.emit({ type: "escape", hole, critter });
    this.finish();
  }

  private hurt() {
    this.hearts--;
    if (this.hearts <= 0) this.phase = "over";
  }

  private finish() {
    if (this.phase === "over") this.emit({ type: "phase" });
  }

  /** Pompayı bir klozete indirir. */
  tap(hole: number) {
    if (this.phase !== "playing") return;
    const critter = this.holes[hole];
    if (!critter) {
      this.combo = 0;
      return this.emit({ type: "miss", hole });
    }
    if (critter.kind === "duck") {
      this.holes[hole] = null;
      this.combo = 0;
      this.hurt();
      this.emit({ type: "duck", hole, critter });
      return this.finish();
    }
    if (critter.kind === "heart") {
      this.holes[hole] = null;
      this.hearts = Math.min(HEARTS, this.hearts + 1);
      return this.emit({ type: "heart", hole, critter });
    }
    critter.hp--;
    this.combo++;
    const done = critter.hp <= 0;
    const points = (done ? KINDS[critter.kind].points : 5) * timesFor(this.combo);
    this.score += points;
    if (done) this.holes[hole] = null;
    this.emit({ type: "hit", hole, critter, points, done });
    if (done) this.count(critter, true);
  }

  private count(critter: Critter, fills: boolean) {
    this.beaten++;
    if (critter.kind === "boss") {
      this.nextRoom();
      return;
    }
    this.inRoom++;
    if (!fills || this.flush >= FLUSH_AT) return;
    this.flush++;
    if (this.flush === FLUSH_AT) this.emit({ type: "full" });
  }

  private nextRoom() {
    this.room++;
    this.inRoom = 0;
    this.wait = 1.4;
    this.emit({ type: "room" });
  }

  /** Sifon dolunca bütün canavarları süpürür; ördek ve kalp yerinde kalır, deve beş vuruş sayılır. */
  pullFlush() {
    if (this.phase !== "playing" || this.flush < FLUSH_AT) return;
    this.flush = 0;
    const hits: { hole: number; critter: Critter }[] = [];
    let points = 0;
    this.holes.forEach((critter, hole) => {
      if (!critter || critter.kind === "duck" || critter.kind === "heart") return;
      critter.hp -= critter.kind === "boss" ? 5 : critter.hp;
      this.combo++;
      if (critter.hp > 0) return;
      this.holes[hole] = null;
      points += KINDS[critter.kind].points * timesFor(this.combo);
      hits.push({ hole, critter });
    });
    this.score += points;
    this.wait = 0.7;
    this.emit({ type: "flush", hits, points });
    for (const { critter } of hits) this.count(critter, false);
  }

  restart(seed = newSeed()) {
    this.random = createRandom(seed);
    Object.assign(this, {
      holes: Array(HOLES).fill(null), score: 0, hearts: HEARTS, combo: 0, beaten: 0, flush: 0, room: 0,
      phase: "ready", wait: 0.4, inRoom: 0,
    });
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
    return { phase: this.phase, hearts: this.hearts, beaten: this.beaten, full: this.flush >= FLUSH_AT };
  }
}

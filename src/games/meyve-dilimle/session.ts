import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import {
  COMBO_GAP, FREEZE_SECONDS, FRUITS, HEARTS, PARTY_SECONDS, POINTS, STAGE_POINTS, createWave, crosses, isFruit, move, toss,
  type Item, type Kind,
} from "./rules.ts";

export type Phase = "ready" | "playing" | "over";
export type SessionEvent =
  | { type: "phase" }
  | { type: "stage" }
  | { type: "party" }
  | { type: "freeze" }
  | { type: "toss"; item: Item }
  | { type: "cut"; item: Item; angle: number; points: number }
  | { type: "combo"; count: number; x: number; y: number }
  | { type: "onion"; item: Item }
  | { type: "miss"; item: Item };
export type SessionStatus = { phase: Phase; cuts: number };

/** Sonsuz meyve yağmuru: kaçan meyve ve kesilen soğan can götürür. */
export class Session extends DailySession<SessionStatus, SessionEvent> {
  items: Item[] = [];
  score = 0;
  hearts = HEARTS;
  /** Buz ve şölenin kalan süreleri */
  freeze = 0;
  party = 0;
  stage = 0;
  /** Tahtanın eni; sahne ekrana göre yazar. */
  wide = 7;
  status: SessionStatus = { phase: "ready", cuts: 0 };
  private phase: Phase = "ready";
  private random: () => number;
  private cuts = 0;
  private wave = 0;
  private queue: { at: number; kind: Kind }[] = [];
  private clock = 0;
  private nextWave = 0.3;
  private partyToss = 0;
  private lastId = 0;
  private combo = { count: 0, left: 0, x: 0, y: 0 };

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.random = createRandom(seed);
  }

  start() {
    if (this.phase !== "ready") return;
    this.phase = "playing";
    this.emit({ type: "phase" });
  }

  update(seconds: number) {
    if (this.phase !== "playing") return;
    const real = Math.min(seconds, 0.05);
    this.freeze = Math.max(0, this.freeze - real);
    this.party = Math.max(0, this.party - real);
    this.countCombo(real);
    const step = real * (this.freeze > 0 ? 0.35 : 1);
    this.clock += step;
    this.launch(real);
    for (const item of [...this.items]) {
      move(item, step);
      if (item.vy > 0 || item.y > -item.r * 1.3) continue;
      this.items.splice(this.items.indexOf(item), 1);
      // Şölende ve hemen sonrasında kaçan meyve sayılmaz.
      if (!isFruit(item.kind) || this.party > 0 || this.phase !== "playing") continue;
      this.hurt();
      this.emit({ type: "miss", item });
    }
    if (this.phase !== "playing") this.emit({ type: "phase" });
  }

  private launch(real: number) {
    if (this.party > 0) {
      this.partyToss -= real;
      // Son meyveler şölen bitmeden düşsün diye atış erken kesilir.
      if (this.partyToss > 0 || this.party < 1.9) return;
      this.partyToss = 0.13;
      this.throwOne(FRUITS[Math.floor(this.random() * FRUITS.length)]);
      return;
    }
    while (this.queue.length > 0 && this.queue[0].at <= this.clock) this.throwOne(this.queue.shift()!.kind);
    if (this.queue.length > 0 || this.clock < this.nextWave) return;
    const { kinds, gap, rest } = createWave(this.random, this.wave++);
    this.queue = kinds.map((kind, i) => ({ kind, at: this.clock + i * gap }));
    this.nextWave = this.clock + kinds.length * gap + rest;
  }

  private throwOne(kind: Kind) {
    const item = toss(this.random, ++this.lastId, kind, this.wide);
    this.items.push(item);
    this.emit({ type: "toss", item });
  }

  private countCombo(real: number) {
    const { combo } = this;
    if (combo.count === 0) return;
    combo.left -= real;
    if (combo.left > 0) return;
    const { count, x, y } = combo;
    combo.count = 0;
    if (count < 3) return;
    this.addScore(count);
    this.emit({ type: "combo", count, x, y });
  }

  private addScore(points: number) {
    this.score += points;
    const stage = Math.floor(this.score / STAGE_POINTS);
    if (stage <= this.stage) return;
    this.stage = stage;
    this.hearts = Math.min(HEARTS, this.hearts + 1);
    this.emit({ type: "stage" });
  }

  private hurt() {
    this.hearts--;
    if (this.hearts <= 0) this.phase = "over";
  }

  /** Parmağın iki yer arasındaki hareketi; değdiği her şeyi keser. */
  slice(ax: number, ay: number, bx: number, by: number) {
    if (this.phase !== "playing") return;
    const angle = Math.atan2(by - ay, bx - ax);
    for (const item of [...this.items]) {
      if (this.phase !== "playing" || item.y < 0 || !crosses(item, ax, ay, bx, by)) continue;
      this.items.splice(this.items.indexOf(item), 1);
      if (item.kind === "sogan") {
        this.combo.count = 0;
        this.hurt();
        this.emit({ type: "onion", item });
        continue;
      }
      const points = POINTS[item.kind];
      this.cuts++;
      this.combo = { count: this.combo.count + 1, left: COMBO_GAP, x: item.x, y: item.y };
      this.emit({ type: "cut", item, angle, points });
      this.addScore(points);
      if (item.kind === "buz") {
        this.freeze = FREEZE_SECONDS;
        this.emit({ type: "freeze" });
      } else if (item.kind === "yildiz") {
        this.party = PARTY_SECONDS;
        this.queue = [];
        this.nextWave = this.clock + 0.6;
        // Şölen, tahtada soğan kalmadan başlar.
        this.items = this.items.filter(({ kind }) => kind !== "sogan");
        this.emit({ type: "party" });
      }
    }
    if (this.hearts <= 0) this.emit({ type: "phase" });
  }

  restart(seed = newSeed()) {
    this.random = createRandom(seed);
    Object.assign(this, {
      items: [], score: 0, hearts: HEARTS, freeze: 0, party: 0, stage: 0, phase: "ready", cuts: 0, wave: 0,
      queue: [], clock: 0, nextWave: 0.3, partyToss: 0, combo: { count: 0, left: 0, x: 0, y: 0 },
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
    return { phase: this.phase, cuts: this.cuts };
  }
}

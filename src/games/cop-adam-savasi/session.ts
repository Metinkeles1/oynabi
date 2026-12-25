import type { DayKey } from "../../lib/day.ts";
import { levelOf } from "../../lib/level.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import { KINDS, LEVELS, clock, goalsFor, noUpgrades, type Kind, type Spell, type Upgrades } from "./levels.ts";
import { Battle, DEPTH, FIELD, STATS, STEP, type Stance } from "./rules.ts";

export type SessionEvent = { type: "tick" | "start" | "reset" | "won" | "lost" | "command" | "train" | "rain" | "heal" };
export type SessionStatus = {
  phase: "ready" | "battle" | "won" | "lost";
  stance: Stance;
  /** Şu an basılabilen askerler */
  can: Kind[];
  queue: Kind[];
  /** Sıradaki askerin hazır olan kısmı, 0-10 */
  trained: number;
  /** Büyülere kalan saniye */
  rain: number;
  heal: number;
  speed: 1 | 2;
  paused: boolean;
};
export type Loadout = { reach: number; upgrades: Upgrades };

/** Status bu sıklıkta yenilenir; savaşın kendisi her karede ilerler. */
const REFRESH = 0.2;
export const isDaily = (day: DayKey) => levelOf(day) === null;

export class Session extends DailySession<SessionStatus, SessionEvent> {
  battle: Battle;
  status: SessionStatus;
  private loadout: () => Loadout;
  private phase: SessionStatus["phase"] = "ready";
  private speed: 1 | 2 = 1;
  private paused = false;
  private spare = 0;
  private sinceRefresh = 0;

  constructor(day: DayKey, loadout: () => Loadout) {
    super(day);
    this.loadout = loadout;
    this.battle = this.createBattle();
    this.status = this.computeStatus();
  }

  /** Günün savaşında herkes aynı orduyla başlar: bütün askerler açık, geliştirme yok. */
  private createBattle() {
    const { reach, upgrades } = isDaily(this.day) ? { reach: LEVELS, upgrades: noUpgrades() } : this.loadout();
    return new Battle(this.day, Math.max(reach, levelOf(this.day) ?? 1), upgrades);
  }

  /** Geliştirme alınınca başlamamış savaş yeni güçle kurulur. */
  refresh() {
    if (this.phase === "ready") this.restart();
  }

  restart() {
    this.battle = this.createBattle();
    this.phase = "ready";
    this.paused = false;
    this.spare = 0;
    this.emit({ type: "reset" });
  }

  start() {
    if (this.phase !== "ready") return;
    this.phase = "battle";
    this.emit({ type: "start" });
  }

  get running() {
    return this.phase === "battle" && !this.paused;
  }

  /** Son adımdan beri biriken süre; sahne hareketi bununla yumuşatır. */
  get lead() {
    return this.spare;
  }

  update(seconds: number) {
    if (!this.running) return;
    this.spare += Math.min(0.1, seconds) * this.speed;
    while (this.spare >= STEP && this.battle.winner === null) {
      this.battle.step();
      this.spare -= STEP;
    }
    if (this.battle.winner !== null) {
      this.phase = this.battle.winner === 0 ? "won" : "lost";
      return this.emit({ type: this.phase });
    }
    this.sinceRefresh += seconds;
    if (this.sinceRefresh < REFRESH) return;
    this.sinceRefresh = 0;
    // Görünen bir şey değişmediyse sayfa yeniden çizilmez.
    if (JSON.stringify(this.computeStatus()) !== JSON.stringify(this.status)) this.emit({ type: "tick" });
  }

  train(kind: Kind) {
    if (this.running && this.battle.train(kind)) this.emit({ type: "train" });
  }

  cast(spell: Spell) {
    if (this.running && this.battle.cast(spell)) this.emit({ type: spell });
  }

  command(stance: Stance) {
    if (!this.running) return;
    this.battle.stance = stance;
    this.battle.heroGoal = null;
    this.emit({ type: "command" });
  }

  sendHero(x: number, y: number) {
    if (!this.running) return;
    this.battle.heroGoal = { x: Math.min(FIELD - 2, Math.max(1.5, x)), y: Math.min(DEPTH, Math.max(0, y)) };
  }

  toggleSpeed() {
    this.speed = this.speed === 1 ? 2 : 1;
    this.emit({ type: "tick" });
  }

  togglePause() {
    if (this.phase !== "battle") return;
    this.paused = !this.paused;
    this.emit({ type: "tick" });
  }

  /** Savaş birkaç dakika sürer; yarım kalan savaş saklanmaz. */
  save() {
    return null;
  }

  get goals(): Goals {
    return goalsFor(this.day);
  }

  result(): GameResult | null {
    if (this.phase !== "won") return null;
    const { stage, time, castles } = this.battle;
    const damage = Math.ceil(100 * (1 - castles[0].hp / castles[0].max));
    const defend = stage.mode === "defend";
    return {
      day: this.day,
      title: stage.mode === "boss" ? "Patronu yendin!" : defend ? "Kaleni korudun!" : "Kaleyi yıktın!",
      score: defend ? `%${100 - damage}` : clock(Math.ceil(time)),
      scoreLabel: defend ? "Kalenin canı" : "Süre",
      summary: defend ? `kalemi %${100 - damage} canla korudum` : `düşman kalesini ${clock(Math.ceil(time))} sürede yıktım`,
      stars: starsFor(defend ? damage : Math.ceil(time), this.goals),
      rank: Math.ceil(time),
    };
  }

  protected computeStatus(): SessionStatus {
    const { battle } = this;
    const [first] = battle.queue;
    return {
      phase: this.phase,
      stance: battle.stance,
      can: KINDS.filter((kind) => battle.canTrain(kind)),
      queue: [...battle.queue],
      trained: first ? Math.floor((10 * battle.trained) / STATS[first].train) : 0,
      rain: Math.ceil(battle.spells.rain),
      heal: Math.ceil(battle.spells.heal),
      speed: this.speed,
      paused: this.paused,
    };
  }
}

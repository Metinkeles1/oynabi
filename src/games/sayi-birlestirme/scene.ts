import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import { BoardScene, startGame, toNumber, type Point } from "../kit";
import { palette, paletteColors } from "../palette";
import { SIZE, largest, type Board, type Direction } from "./rules";
import type { Session, SessionEvent } from "./session";

const SLIDE_MS = 150;
const KEYS: Record<string, Direction> = {
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
};
/** 2, 4, 8 … sırasıyla palet renkleri. */
const COLOR_ORDER = [6, 1, 3, 2, 5, 0, 7, 4, 1, 3];

class MergeScene extends BoardScene {
  private balls = new Map<number, Phaser.GameObjects.Container>();
  /** Ekrandaki son tahta; animasyon sürerken oturum bir adım ileride olabilir. */
  private shown: Board = [];
  private settling: Phaser.Time.TimerEvent | null = null;
  private cell = 0;
  private origin: Point = { x: 0, y: 0 };
  private swipeStart: Point | null = null;
  private session: Session;

  constructor(session: Session) {
    super("sayi-birlestirme");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("pointerdown", (point, event) => {
      this.swipeStart = point;
      this.game.canvas.setPointerCapture(event.pointerId);
    });
    // Parmak kalkmadan, yön belli olunca hamle yapılır.
    this.listen("pointermove", (point) => {
      if (!this.swipeStart) return;
      const dx = point.x - this.swipeStart.x;
      const dy = point.y - this.swipeStart.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < this.cell * 0.3) return;
      this.swipeStart = null;
      this.play(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
    });
    this.listen("pointerup", () => (this.swipeStart = null));
    this.listen("pointercancel", () => (this.swipeStart = null));
    this.listenKeys((event) => {
      const direction = KEYS[event.key];
      if (!direction) return;
      event.preventDefault();
      this.play(direction);
    });
  }

  private play(direction: Direction) {
    if (!this.session.move(direction) && !this.session.status.over) playSound("wrong");
  }

  protected build() {
    const { width, height } = this.scale;
    this.cell = (Math.min(width, height) * 0.95) / SIZE;
    const side = this.cell * SIZE;
    this.origin = { x: (width - side) / 2, y: (height - side) / 2 };
    const graphics = this.add.graphics();
    graphics.fillStyle(toNumber(this.theme.paperUnder), 1);
    graphics.fillRoundedRect(this.origin.x, this.origin.y, side, side, this.cell * 0.18);
    graphics.fillStyle(toNumber(this.theme.ground), 1);
    for (let i = 0; i < SIZE * SIZE; i++) {
      const { x, y } = this.center(i);
      graphics.fillCircle(x, y, this.cell * 0.42);
    }
    this.settling = null;
    this.balls.clear();
    this.placeBalls(this.session.state.board);
  }

  private center(cell: number): Point {
    return {
      x: this.origin.x + ((cell % SIZE) + 0.5) * this.cell,
      y: this.origin.y + (Math.floor(cell / SIZE) + 0.5) * this.cell,
    };
  }

  private addBall(cell: number, value: number) {
    const { x, y } = this.center(cell);
    const { color, mark } = palette[COLOR_ORDER[(Math.log2(value) - 1) % COLOR_ORDER.length]];
    const size = this.cell * 0.88;
    const ball = this.add.container(x, y, [
      this.add.image(0, 0, this.ballTexture(color, size)),
      this.label(0, 0, String(value), size * (value > 999 ? 0.34 : value > 99 ? 0.42 : 0.52), { color: mark }),
    ]);
    this.balls.set(cell, ball);
  }

  private placeBalls(board: Board) {
    for (const ball of this.balls.values()) ball.destroy();
    this.balls.clear();
    board.forEach((value, cell) => value > 0 && this.addBall(cell, value));
    this.shown = board;
  }

  /** Kazanılan puan, zincir ve yeni en büyük sayı ekranda patlar. */
  private celebrate({ gained, slides, record }: Extract<SessionEvent, { type: "slide" }>, cell: number) {
    const { x, y } = this.center(cell);
    const count = slides.filter(({ merged }) => merged).length;
    this.floatText(x, y - this.cell * 0.3, `+${gained}`, this.cell * 0.36, "#ffde6b");
    const middle = { x: this.scale.width / 2, y: this.scale.height * 0.42 };
    if (record) {
      this.floatText(middle.x, middle.y, `${largest(this.session.state.board)}! Harika!`, this.cell * 0.6);
      this.confetti(paletteColors);
    } else if (count >= 3) this.floatText(middle.x, middle.y, `${count} birden!`, this.cell * 0.5, "#9dffb0");
    if (!this.calm && count >= 3) this.cameras.main.shake(110, 0.005);
  }

  private handleSession = (event: SessionEvent) => {
    if (event.type === "reset") return this.rebuild();
    const { status } = this.session;
    const { board } = this.session.state;
    const merged = event.slides.filter((slide) => slide.merged);
    playSound(merged.length > 0 ? "drop" : "pick");
    if (merged.length > 0) vibrate(8);
    if (event.record) playSound("win", SLIDE_MS);
    else if (status.over) playSound("wrong", SLIDE_MS);

    // Önceki hamlenin animasyonu sürüyorsa tahta önce o hamlenin sonuna atlar.
    if (this.settling) {
      this.settling.remove();
      this.placeBalls(this.shown);
    }
    const settle = () => {
      this.settling = null;
      this.placeBalls(board);
      if (event.gained > 0) this.celebrate(event, merged[0].to);
      if (this.calm) return;
      for (const { to } of merged) {
        const { x, y } = this.center(to);
        const color = COLOR_ORDER[(Math.log2(board[to]) - 1) % COLOR_ORDER.length];
        this.burst(x, y, [palette[color].color, "#ffffff"], 8, this.cell * 0.06);
        this.tweens.add({ targets: this.balls.get(to), scale: 1.2, duration: 90, yoyo: true, ease: "Quad.easeOut" });
      }
      const fresh = this.balls.get(event.spawned)!.setScale(0);
      this.tweens.add({ targets: fresh, scale: 1, duration: 150, ease: "Back.easeOut" });
    };
    if (this.calm) return settle();
    for (const { from, to } of event.slides) {
      this.tweens.add({ targets: this.balls.get(from), ...this.center(to), duration: SLIDE_MS, ease: "Quad.easeOut" });
    }
    this.shown = board;
    this.settling = this.time.delayedCall(SLIDE_MS, settle);
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new MergeScene(session));

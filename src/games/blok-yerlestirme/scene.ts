import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import { BoardScene, startGame, toNumber, type Point } from "../kit";
import { paletteColors } from "../palette";
import { HAND, SIZE, cellsFor, fits, shapes } from "./rules";
import type { Session, SessionEvent } from "./session";

const SMALL = 0.52;

type Drag = { slot: number; piece: number; view: Phaser.GameObjects.Container; lift: number; cell: number | null };

class BlockScene extends BoardScene {
  private cell = 0;
  private origin: Point = { x: 0, y: 0 };
  private slots: Point[] = [];
  private handViews: (Phaser.GameObjects.Container | null)[] = [];
  private tiles: (Phaser.GameObjects.Image | null)[] = [];
  private ghost!: Phaser.GameObjects.Graphics;
  private drag: Drag | null = null;
  private session: Session;

  constructor(session: Session) {
    super("blok-yerlestirme");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("pointerdown", this.pickUp);
    this.listen("pointermove", (point) => this.moveTo(point));
    this.listen("pointerup", () => this.drop());
    this.listen("pointercancel", () => this.cancel());
  }

  protected build() {
    const { width, height } = this.scale;
    const portrait = height > width * 0.82;
    this.cell = portrait
      ? Math.min((width * 0.96) / SIZE, (height * 0.97) / (SIZE + 3))
      : Math.min((height * 0.95) / SIZE, (width * 0.95) / (SIZE + 3.4));
    const side = this.cell * SIZE;
    const handDepth = this.cell * (portrait ? 3 : 3.4);
    this.origin = portrait
      ? { x: (width - side) / 2, y: (height - side - handDepth) / 2 }
      : { x: (width - side - handDepth) / 2, y: (height - side) / 2 };
    this.slots = Array.from({ length: HAND }, (_, i) => {
      const along = ((i + 0.5) * side) / HAND;
      const across = side + handDepth / 2 + this.cell * 0.15;
      return portrait
        ? { x: this.origin.x + along, y: this.origin.y + across }
        : { x: this.origin.x + across, y: this.origin.y + along };
    });

    const grid = this.add.graphics();
    grid.fillStyle(toNumber(this.theme.paperUnder), 1);
    const pad = this.cell * 0.08;
    grid.fillRoundedRect(this.origin.x - pad, this.origin.y - pad, side + pad * 2, side + pad * 2, this.cell * 0.2);
    grid.fillStyle(toNumber(this.theme.ground), 1);
    for (let i = 0; i < SIZE * SIZE; i++) {
      const { x, y } = this.center(i);
      const size = this.cell * 0.92;
      grid.fillRoundedRect(x - size / 2, y - size / 2, size, size, this.cell * 0.12);
    }
    this.ghost = this.add.graphics().setDepth(2);
    this.drag = null;
    this.tiles = this.session.state.board.map((value, i) => (value > 0 ? this.addTile(i, value - 1) : null));
    this.handViews = [];
    this.drawHand();
  }

  private center(cell: number): Point {
    return {
      x: this.origin.x + ((cell % SIZE) + 0.5) * this.cell,
      y: this.origin.y + (Math.floor(cell / SIZE) + 0.5) * this.cell,
    };
  }

  private addTile(cell: number, color: number) {
    const { x, y } = this.center(cell);
    return this.add.image(x, y, this.tileTexture(paletteColors[color], this.cell * 0.94)).setDepth(1);
  }

  private drawHand() {
    for (const view of this.handViews) view?.destroy();
    this.handViews = this.session.state.hand.map((piece, slot) => {
      if (piece === null) return null;
      const shape = shapes[piece];
      const texture = this.tileTexture(paletteColors[shape.color], this.cell * 0.94);
      const parts = shape.cells.map(({ x, y }) =>
        this.add.image(
          (x + 0.5 - shape.width / 2) * this.cell, (y + 0.5 - shape.height / 2) * this.cell, texture,
        ),
      );
      const canPlace = this.session.state.board.some((_, cell) => fits(this.session.state.board, shape, cell));
      return this.add
        .container(this.slots[slot].x, this.slots[slot].y, parts)
        .setScale(SMALL)
        .setDepth(3)
        .setAlpha(canPlace ? 1 : 0.35);
    });
  }

  private pickUp = (point: Point, event: PointerEvent) => {
    if (this.drag || this.session.status.won) return;
    const reach = (this.cell * SIZE) / HAND / 2;
    const slot = this.slots.findIndex(
      ({ x, y }) => Math.abs(point.x - x) <= reach && Math.abs(point.y - y) <= Math.max(reach, this.cell * 1.5),
    );
    const piece = this.session.state.hand[slot];
    const view = this.handViews[slot];
    if (piece === null || piece === undefined || !view) return;
    this.game.canvas.setPointerCapture(event.pointerId);
    this.tweens.killTweensOf(view);
    // Dokunmada parça parmağın üstünde durur, altında kalıp gizlenmez.
    const lift = event.pointerType === "mouse" ? 0 : this.cell * (shapes[piece].height / 2 + 1.1);
    view.setScale(1).setDepth(10);
    this.drag = { slot, piece, view, lift, cell: null };
    playSound("pick");
    this.moveTo(point);
  };

  private moveTo(point: Point) {
    if (!this.drag) return;
    const { view, lift, piece } = this.drag;
    const shape = shapes[piece];
    view.setPosition(point.x, point.y - lift);
    const x = Math.round((view.x - this.origin.x) / this.cell - shape.width / 2);
    const y = Math.round((view.y - this.origin.y) / this.cell - shape.height / 2);
    const cell = x >= 0 && y >= 0 && x < SIZE && y < SIZE ? y * SIZE + x : -1;
    this.drag.cell = fits(this.session.state.board, shape, cell) ? cell : null;

    this.ghost.clear();
    if (this.drag.cell === null) return;
    this.ghost.fillStyle(toNumber(paletteColors[shape.color]), 0.4);
    const size = this.cell * 0.92;
    for (const target of cellsFor(shape, this.drag.cell)!) {
      const at = this.center(target);
      this.ghost.fillRoundedRect(at.x - size / 2, at.y - size / 2, size, size, this.cell * 0.12);
    }
  }

  private drop() {
    if (!this.drag) return;
    const { slot, cell } = this.drag;
    if (cell === null) return this.cancel();
    this.drag = null;
    this.ghost.clear();
    this.session.place({ slot, cell });
  }

  private cancel() {
    if (!this.drag) return;
    const { slot, view } = this.drag;
    this.drag = null;
    this.ghost.clear();
    view.setDepth(3);
    const home = { ...this.slots[slot], scale: SMALL };
    if (this.calm) view.setPosition(home.x, home.y).setScale(home.scale);
    else this.tweens.add({ targets: view, ...home, duration: 180, ease: "Quad.easeOut" });
  }

  private handleSession = (event: SessionEvent) => {
    if (event.type === "reset") return this.rebuild();
    const { filled, cleared, lines, color } = event.placed;
    playSound("drop");
    vibrate(lines > 0 ? 18 : 8);
    for (const cell of filled) this.tiles[cell] = this.addTile(cell, color);

    if (lines > 0) {
      if (!this.session.status.won) playSound("complete", 80);
      cleared.forEach((cell) => {
        const tile = this.tiles[cell];
        this.tiles[cell] = null;
        if (!tile) return;
        if (this.calm) return tile.destroy();
        const delay = ((cell % SIZE) + Math.floor(cell / SIZE)) * 14;
        this.tweens.add({
          targets: tile, scale: 0, angle: 45, delay, duration: 220, ease: "Back.easeIn", onComplete: () => tile.destroy(),
        });
      });
    }
    this.drawHand();
    if (this.session.status.won) {
      playSound("win", 200);
      this.confetti(paletteColors, 200);
    }
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new BlockScene(session));

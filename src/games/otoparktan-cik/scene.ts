import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import { drawTopCar } from "../cars";
import { BoardScene, startGame, toNumber, type Point } from "../kit";
import { paletteColors } from "../palette";
import { EXIT_ROW, GOAL, SIZE, cellsOf } from "./rules";
import type { Session, SessionEvent } from "./session";

const SLIDE_MS = 160;

type Drag = { vehicle: number; from: number; grab: number; min: number; max: number; place: number };

class ParkingScene extends BoardScene {
  private cell = 0;
  private origin: Point = { x: 0, y: 0 };
  private cars: Phaser.GameObjects.Image[] = [];
  private drag: Drag | null = null;
  private session: Session;

  constructor(session: Session) {
    super("otoparktan-cik");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("pointerdown", (point, event) => this.grab(point, event));
    this.listen("pointermove", (point) => this.pull(point));
    this.listen("pointerup", () => this.release());
    this.listen("pointercancel", () => this.release());
  }

  protected build() {
    const { width, height } = this.scale;
    this.drag = null;
    // Sağda kapı ve ok için yer kalır.
    this.cell = Math.min((width * 0.97) / (SIZE + 0.75), (height * 0.95) / (SIZE + 0.4));
    const { cell } = this;
    const side = cell * SIZE;
    this.origin = { x: (width - side - cell * 0.35) / 2, y: (height - side) / 2 };
    const { x, y } = this.origin;
    const wall = cell * 0.14;
    const gateY = y + EXIT_ROW * cell;

    const lot = this.add.graphics();
    lot.fillStyle(toNumber(this.theme.inkSoft), 1).fillRoundedRect(x - wall, y - wall, side + wall * 2, side + wall * 2, wall);
    lot.fillStyle(0x5b6876, 1).fillRect(x, y, side, side);
    lot.fillStyle(0x5b6876, 1).fillRect(x + side - 1, gateY, wall + 2, cell);
    lot.fillStyle(0xffffff, 0.35);
    for (let row = 0; row <= SIZE; row++) {
      for (let column = 0; column <= SIZE; column++) {
        const [cx, cy, arm, line] = [x + column * cell, y + row * cell, cell * 0.12, Math.max(1, cell * 0.03)];
        if (column > 0 && column < SIZE) lot.fillRect(cx - line / 2, cy - (row > 0 ? arm : 0), line, (row > 0 && row < SIZE ? 2 : 1) * arm);
        if (row > 0 && row < SIZE) lot.fillRect(cx - (column > 0 ? arm : 0), cy - line / 2, (column > 0 && column < SIZE ? 2 : 1) * arm, line);
      }
    }
    const [arrowX, arrowY, r] = [x + side + wall + cell * 0.3, gateY + cell / 2, cell * 0.2];
    lot.fillStyle(toNumber(this.theme.red), 1).fillTriangle(arrowX - r * 0.8, arrowY - r, arrowX - r * 0.8, arrowY + r, arrowX + r * 0.9, arrowY);

    this.cars = this.session.level.vehicles.map(({ length, vertical, color }, i) => {
      const [w, h] = [Math.ceil(cell * (length - 0.14)), Math.ceil(cell * 0.78)];
      const key = this.texture(`park-${color}-${length}-${i === 0}-${w}`, w, h, (ctx) => drawTopCar(ctx, w, h, paletteColors[color], i === 0));
      return this.add.image(0, 0, key).setDepth(i === 0 ? 2 : 1).setAngle(vertical ? -90 : 0);
    });
    this.settle();
  }

  private spot(vehicle: number, place: number): Point {
    const { line, length, vertical } = this.session.level.vehicles[vehicle];
    const { cell, origin } = this;
    const along = (place + length / 2) * cell;
    const across = (line + 0.5) * cell;
    return vertical ? { x: origin.x + across, y: origin.y + along } : { x: origin.x + along, y: origin.y + across };
  }

  /** Araçları oturumdaki yerlerine animasyonsuz koyar; çıkan araba artık görünmez. */
  private settle() {
    this.session.positions.forEach((place, i) => {
      const { x, y } = this.spot(i, place);
      this.cars[i].setPosition(x, y).setVisible(i > 0 || !this.session.status.finished);
    });
  }

  private along(vehicle: number, point: Point) {
    return this.session.level.vehicles[vehicle].vertical
      ? (point.y - this.origin.y) / this.cell
      : (point.x - this.origin.x) / this.cell;
  }

  private grab(point: Point, event: PointerEvent) {
    if (this.drag || this.session.status.finished) return;
    const column = Math.floor((point.x - this.origin.x) / this.cell);
    const row = Math.floor((point.y - this.origin.y) / this.cell);
    if (column < 0 || row < 0 || column >= SIZE || row >= SIZE) return;
    const { positions, level } = this.session;
    const vehicle = level.vehicles.findIndex((item, i) => cellsOf(item, positions[i]).includes(row * SIZE + column));
    if (vehicle < 0) return;
    this.game.canvas.setPointerCapture(event.pointerId);
    this.tweens.killTweensOf(this.cars[vehicle]);
    const from = positions[vehicle];
    this.drag = { vehicle, from, grab: this.along(vehicle, point) - from, ...this.session.range(vehicle), place: from };
    playSound("pick");
  }

  private pull(point: Point) {
    const { drag } = this;
    if (!drag) return;
    drag.place = Math.min(drag.max, Math.max(drag.min, this.along(drag.vehicle, point) - drag.grab));
    const { x, y } = this.spot(drag.vehicle, drag.place);
    this.cars[drag.vehicle].setPosition(x, y);
  }

  private release() {
    const { drag } = this;
    if (!drag) return;
    this.drag = null;
    const to = Math.round(drag.place);
    if (!this.session.move(drag.vehicle, to)) this.slide(drag.vehicle, drag.from);
  }

  private slide(vehicle: number, place: number) {
    const { x, y } = this.spot(vehicle, place);
    this.tweens.add({ targets: this.cars[vehicle], x, y, duration: this.calm ? 0 : SLIDE_MS / 2, ease: "Sine.easeOut" });
  }

  private handleSession = (event: SessionEvent) => {
    if (event.type === "reset") {
      this.drag = null;
      this.tweens.killAll();
      playSound("drop");
      this.settle();
      return;
    }
    const vehicle = event.vehicle!;
    this.slide(vehicle, this.session.positions[vehicle]);
    if (!this.session.status.finished) return playSound("drop");
    playSound("win");
    vibrate([40, 60, 40]);
    const car = this.cars[0];
    this.tweens.killTweensOf(car);
    if (this.calm) return this.settle();
    this.tweens.add({
      targets: car,
      x: this.scale.width + this.cell * 2,
      y: this.spot(0, GOAL).y,
      duration: 700,
      ease: "Quad.easeIn",
      onComplete: () => this.settle(),
    });
    this.confetti(paletteColors, 300);
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new ParkingScene(session));

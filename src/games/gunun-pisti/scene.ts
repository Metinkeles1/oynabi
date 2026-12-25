import type * as Phaser from "phaser";
import { createEngine } from "@/lib/engine";
import { playSound, vibrate } from "@/lib/sound";
import { drawTopCar } from "../cars";
import { subscribe } from "@/lib/storage";
import { readVehicle } from "@/lib/useStars";
import type { Vehicle } from "@/lib/vehicles";
import { BoardScene, drawShapes, startGame, toNumber, toShape, type Point } from "../kit";
import { createRandom } from "@/lib/random";
import { paletteColors } from "../palette";
import { CAR_LENGTH, HALF_ROAD, formatSeconds, ghostAt, wrapAngle, type Steer } from "./rules";
import type { Session, SessionEvent } from "./session";

const VIEW_WIDTH = 14;
const VIEW_HEIGHT = 17;
const KERB = 0.55;
const RESTART_WAIT_MS = 700;

class RaceScene extends BoardScene {
  private unit = 0;
  private world!: Phaser.GameObjects.Graphics;
  private map!: Phaser.GameObjects.Graphics;
  private vehicle!: Vehicle;
  private smokeIn = 0;
  private car!: Phaser.GameObjects.Image;
  private ghost!: Phaser.GameObjects.Image;
  private clock!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private mapBox = { x: 0, y: 0, scale: 1 };
  private view = 0;
  private skids: Point[] = [];
  private plants: (Point & { size: number; color: number | null })[] = [];
  private finishedAt = -Infinity;
  private engine = createEngine();
  private sides = { left: false, right: false };
  private session: Session;

  constructor(session: Session) {
    super("gunun-pisti");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.onCleanUp(() => this.engine.close());
    this.onCleanUp(subscribe(() => readVehicle().id !== this.vehicle.id && this.rebuild()));
    this.listenSides(this.sides, () => {
      const { phase } = this.session.status;
      // Bitiş anındaki direksiyon dokunuşu yeni tur başlatmasın.
      if (phase === "racing" || this.time.now - this.finishedAt < RESTART_WAIT_MS) return;
      this.session.start();
    });
  }

  protected build() {
    const { width, height } = this.scale;
    this.unit = Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT);
    this.world = this.add.graphics();
    const length = CAR_LENGTH * this.unit;
    this.ghost = this.add.image(0, 0, this.carTexture(paletteColors[1], length)).setDepth(1).setAlpha(0.55);
    this.vehicle = readVehicle();
    const part = length / 2.2;
    const key = this.texture(`race-${this.vehicle.id}-${Math.round(length)}`, part * 3.2, part * 1.5, (ctx) => {
      ctx.scale(part, part);
      ctx.translate(1.6, 0.75);
      drawShapes(ctx, this.vehicle.top);
    });
    this.car = this.add.image(0, 0, key).setDepth(2);
    this.map = this.add.graphics().setDepth(3);
    const size = Math.min(width, height);
    this.clock = this.label(width * 0.04, height * 0.03, "", size * 0.1).setOrigin(0, 0).setDepth(4);
    this.clock.setStroke(this.theme.paper, size * 0.018);
    this.hint = this.label(width / 2, height * 0.36, "", size * 0.085).setDepth(4).setAlign("center");
    this.hint.setStroke(this.theme.paper, size * 0.02).setWordWrapWidth(width * 0.8);

    const { points } = this.session.track;
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const scale = Math.min((size * 0.27) / (Math.max(...xs) - left), (size * 0.27) / (Math.max(...ys) - top));
    this.mapBox = { x: width * 0.96 - (Math.max(...xs) - left) * scale - left * scale, y: height * 0.04 - top * scale, scale };
    this.plants = this.plantGarden();
    this.view = this.targetView();
    this.updateHint();
    this.draw();
  }

  /** Yol kenarındaki ağaçlar ve çiçekler; pistin üstüne gelmez. */
  private plantGarden() {
    const { points } = this.session.track;
    const random = createRandom(points.length);
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);
    const plants: RaceScene["plants"] = [];
    for (let x = Math.min(...xs) - 18; x < Math.max(...xs) + 18; x += 5) {
      for (let y = Math.min(...ys) - 18; y < Math.max(...ys) + 18; y += 5) {
        const spot = { x: x + random() * 4, y: y + random() * 4 };
        const isTree = random() < 0.45;
        const size = isTree ? 1.1 + random() * 0.8 : 0.32;
        const color = isTree ? null : toNumber(paletteColors[[0, 2, 7, 4][Math.floor(random() * 4)]]);
        if (points.every((point) => Math.hypot(point.x - spot.x, point.y - spot.y) > HALF_ROAD + size + 0.9)) {
          plants.push({ ...spot, size, color });
        }
      }
    }
    return plants;
  }

  private carTexture(color: string, length: number) {
    const [w, h] = [Math.ceil(length), Math.ceil(length * 0.5)];
    return this.texture(`race-${color}-${w}`, w, h, (ctx) => drawTopCar(ctx, w, h, color));
  }

  update(_time: number, delta: number) {
    const { session } = this;
    if (session.status.phase !== "racing") return;
    session.update(delta / 1000, (Number(this.sides.right) - Number(this.sides.left)) as Steer);
    const { car } = session;
    const slip = Math.abs(wrapAngle(car.heading - car.direction));
    if (slip > 0.2 && car.speed > 9 && !car.offRoad) {
      for (const side of [-0.4, 0.4]) {
        this.skids.push({
          x: car.x - Math.cos(car.heading) * 0.8 - Math.sin(car.heading) * side,
          y: car.y - Math.sin(car.heading) * 0.8 + Math.cos(car.heading) * side,
        });
      }
      this.skids.splice(0, this.skids.length - 160);
    }
    this.view += wrapAngle(this.targetView() - this.view) * Math.min(1, (delta / 1000) * 6);
    this.engine.set(car.speed / 19, car.offRoad ? 0.8 : Math.max(0, slip - 0.15) * 3);
    this.draw();
    this.smokeIn -= delta;
    if (this.smokeIn > 0 || car.speed < 6 || (slip < 0.2 && !car.offRoad)) return;
    this.smokeIn = 45;
    const back = this.car.rotation;
    const [x, y] = [this.car.x - Math.cos(back) * this.unit, this.car.y - Math.sin(back) * this.unit];
    this.burst(x, y, car.offRoad ? ["#6fbf4f", "#a07040"] : ["#ffffff", this.vehicle.smoke], 2, this.unit * 0.2, { up: -this.unit * 1.5, depth: 1.5 });
  }

  /** Yol hep yukarı akar. Hareket azaltma açıksa görüntü dönmez, kuzey hep yukarıdadır. */
  private targetView() {
    return this.calm ? -Math.PI / 2 : this.session.car.direction;
  }

  private draw() {
    const { width, height } = this.scale;
    const { unit, world, session } = this;
    const { car, track } = session;
    const turn = -this.view - Math.PI / 2;
    const [cos, sin] = [Math.cos(turn) * unit, Math.sin(turn) * unit];
    const [centerX, centerY] = [width / 2, height * (this.calm ? 0.5 : 0.7)];
    const place = (x: number, y: number) => ({
      x: centerX + (x - car.x) * cos - (y - car.y) * sin,
      y: centerY + (x - car.x) * sin + (y - car.y) * cos,
    });
    world.clear();

    // Çimenin üstündeki açık çizgiler hızı gösterir.
    world.fillStyle(toNumber(this.theme.grass), 1).fillRect(0, 0, width, height);
    const reach = Math.ceil(Math.hypot(width, height) / unit / 4) * 4;
    world.lineStyle(Math.max(1, unit * 0.12), 0xffffff, 0.16);
    for (let k = -reach; k <= reach; k += 4) {
      const [gx, gy] = [Math.floor(car.x / 4) * 4 + k, Math.floor(car.y / 4) * 4 + k];
      for (const [a, b] of [
        [place(gx, car.y - reach), place(gx, car.y + reach)],
        [place(car.x - reach, gy), place(car.x + reach, gy)],
      ]) world.lineBetween(a.x, a.y, b.x, b.y);
    }

    for (const { x, y, size, color } of this.plants) {
      const point = place(x, y);
      const r = size * unit;
      if (point.x < -r * 2 || point.x > width + r * 2 || point.y < -r * 2 || point.y > height + r * 2) continue;
      if (color === null) {
        world.fillStyle(0x10301a, 0.2).fillCircle(point.x + r * 0.2, point.y + r * 0.25, r);
        world.fillStyle(0x2f9148, 1).fillCircle(point.x, point.y, r);
        world.fillStyle(0x55b95a, 1).fillCircle(point.x - r * 0.25, point.y - r * 0.25, r * 0.6);
      } else {
        world.fillStyle(color, 1);
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) world.fillCircle(point.x + dx * r * 0.7, point.y + dy * r * 0.7, r * 0.6);
        world.fillStyle(0xffffff, 1).fillCircle(point.x, point.y, r * 0.5);
      }
    }

    const count = track.points.length;
    const margin = unit * 6;
    const edge = (i: number, offset: number) => {
      const point = track.points[i % count];
      const angle = track.angles[i % count];
      return place(point.x - Math.sin(angle) * offset, point.y + Math.cos(angle) * offset);
    };
    const visible = track.points.map(({ x, y }) => {
      const point = place(x, y);
      return point.x > -margin && point.x < width + margin && point.y > -margin && point.y < height + margin;
    });
    const runs: number[][] = [];
    for (let i = 0; i <= count; i++) {
      if (!visible[i % count]) continue;
      const run = runs.at(-1);
      if (run && run.at(-1) === i - 1) run.push(i);
      else runs.push([i]);
    }
    const strip = (run: number[], from: number, to: number) =>
      toShape([...run.map((i) => edge(i, from)), ...run.toReversed().map((i) => edge(i, to))]);
    for (const run of runs) {
      world.fillStyle(0xffffff, 1).fillPoints(strip(run, -HALF_ROAD - 0.25, HALF_ROAD + 0.25), true);
      for (const i of run.slice(0, -1)) {
        if (Math.abs(track.bends[i % count]) < 0.03) continue;
        world.fillStyle(i % 2 === 0 ? 0xb92a24 : 0xffffff, 1);
        for (const side of [-1, 1]) {
          world.fillPoints(strip([i, i + 1], side * (HALF_ROAD - 0.1), side * (HALF_ROAD + KERB)), true);
        }
      }
    }
    for (const run of runs) {
      world.fillStyle(0x4a5868, 1).fillPoints(strip(run, -HALF_ROAD, HALF_ROAD), true);
      world.fillStyle(0xffffff, 0.55);
      for (const i of run.slice(0, -1)) if (i % 4 === 0) world.fillPoints(strip([i, i + 1], -0.09, 0.09), true);
    }
    if (visible[0]) this.drawLine(place);
    world.fillStyle(0x10171f, 0.3);
    for (const { x, y } of this.skids) {
      const point = place(x, y);
      world.fillCircle(point.x, point.y, unit * 0.16);
    }

    this.car.setPosition(centerX, centerY).setRotation(car.heading + turn);
    const ghost = session.status.phase === "racing" ? ghostAt(session.ghost, session.seconds) : null;
    this.ghost.setVisible(ghost !== null);
    if (ghost) {
      const point = place(ghost.x, ghost.y);
      this.ghost.setPosition(point.x, point.y).setRotation(ghost.heading + turn);
    }
    const { phase } = session.status;
    const time = phase === "finished" ? formatSeconds(session.seconds) : session.seconds.toFixed(1).replace(".", ",");
    if (this.clock.text !== time) this.clock.setText(time);
    this.drawMap(ghost);
    this.drawPads();
  }

  /** Damalı başlangıç ve bitiş çizgisi */
  private drawLine(place: (x: number, y: number) => Point) {
    const { points, angles } = this.session.track;
    const [cos, sin] = [Math.cos(angles[0]), Math.sin(angles[0])];
    const cell = HALF_ROAD / 4;
    const corner = (along: number, across: number) =>
      place(points[0].x + cos * along - sin * across, points[0].y + sin * along + cos * across);
    for (let row = 0; row < 2; row++) {
      for (let i = -4; i < 4; i++) {
        const [a, b] = [row * cell + 1.4, i * cell];
        this.world.fillStyle((row + i) % 2 === 0 ? 0xffffff : 0x182230, 1);
        this.world.fillPoints(toShape([corner(a, b), corner(a + cell, b), corner(a + cell, b + cell), corner(a, b + cell)]), true);
      }
    }
  }

  private drawMap(ghost: Point | null) {
    const { map, unit } = this;
    const { x, y, scale } = this.mapBox;
    const { points } = this.session.track;
    const spot = (point: Point) => ({ x: x + point.x * scale, y: y + point.y * scale });
    map.clear();
    map.lineStyle(unit * 0.55, toNumber(this.theme.paper), 1).strokePoints(toShape(points.map(spot)), true);
    map.lineStyle(unit * 0.26, toNumber(this.theme.ink), 1).strokePoints(toShape(points.map(spot)), true);
    for (const [point, color] of [[ghost, paletteColors[1]], [this.session.car, paletteColors[0]]] as const) {
      if (!point) continue;
      const at = spot(point);
      map.fillStyle(0xffffff, 1).fillCircle(at.x, at.y, unit * 0.62);
      map.fillStyle(toNumber(color), 1).fillCircle(at.x, at.y, unit * 0.45);
    }
  }

  /** Alt köşelerdeki direksiyon okları; ekranın bütün yarısı dokunmaya cevap verir. */
  private drawPads() {
    if (this.session.status.phase === "finished") return;
    const { map } = this;
    const { width, height } = this.scale;
    const r = Math.min(width, height) * 0.075;
    for (const [side, held] of [[-1, this.sides.left], [1, this.sides.right]] as const) {
      const [x, y] = [width / 2 + side * (width / 2 - r * 1.5), height - r * 1.5];
      map.fillStyle(toNumber(this.theme.blue), held ? 1 : 0.75).fillCircle(x, y, r * (held ? 1.12 : 1));
      map.fillStyle(toNumber(this.theme.onBlue), 1);
      map.fillTriangle(x + side * r * 0.5, y, x - side * r * 0.3, y - r * 0.5, x - side * r * 0.3, y + r * 0.5);
    }
  }

  private updateHint() {
    const { phase } = this.session.status;
    this.hint.setText({ ready: "Başlamak için dokun", racing: "", finished: "Yeni tur için dokun" }[phase]);
  }

  private handleSession = (event: SessionEvent) => {
    const { phase, last, rival } = this.session.status;
    if (event.type === "grass") {
      playSound("wrong");
      vibrate(20);
    } else if (event.type === "phase") {
      this.updateHint();
      this.skids = [];
      if (phase === "racing") {
        playSound("pick");
        this.view = this.targetView();
      } else if (phase === "finished") {
        this.finishedAt = this.time.now;
        playSound("win");
        vibrate([40, 60, 40]);
        if (last! < rival) this.confetti(paletteColors);
      } else this.view = this.targetView();
    }
    if (event.type === "reset") this.view = this.targetView();
    this.draw();
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new RaceScene(session));

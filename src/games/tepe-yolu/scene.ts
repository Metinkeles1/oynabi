import type * as Phaser from "phaser";
import { createEngine } from "@/lib/engine";
import { playSound, vibrate } from "@/lib/sound";
import { subscribe } from "@/lib/storage";
import { readVehicle } from "@/lib/useStars";
import { wheelPlaces, type Vehicle } from "@/lib/vehicles";
import { drawWheel } from "../cars";
import { BUDDY_ORIGIN, BoardScene, drawShapes, startGame, toNumber, toShape } from "../kit";
import { paletteColors } from "../palette";
import { canHeight, heightAt } from "./rules";
import type { Session, SessionEvent } from "./session";

const VIEW_WIDTH = 12.5;
const VIEW_HEIGHT = 11.5;
const CAR_AT = 0.28;
const RETRY_WAIT_MS = 600;

class HillScene extends BoardScene {
  private unit = 0;
  private world!: Phaser.GameObjects.Graphics;
  private panel!: Phaser.GameObjects.Graphics;
  private vehicle!: Vehicle;
  private body!: Phaser.GameObjects.Image;
  private back!: Phaser.GameObjects.Image;
  private driver!: Phaser.GameObjects.Image;
  private wheels: Phaser.GameObjects.Image[] = [];
  private marbles: Phaser.GameObjects.Image[] = [];
  private hint!: Phaser.GameObjects.Text;
  private labels: Phaser.GameObjects.Text[] = [];
  private lift = 0;
  private dustIn = 0;
  private stoppedAt = -Infinity;
  private engine = createEngine();
  private sides = { left: false, right: false };
  private session: Session;

  constructor(session: Session) {
    super("tepe-yolu");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.onCleanUp(() => this.engine.close());
    this.onCleanUp(subscribe(() => readVehicle().id !== this.vehicle.id && this.rebuild()));
    this.listenSides(this.sides, () => {
      if (this.time.now - this.stoppedAt > RETRY_WAIT_MS) this.session.start();
    });
  }

  protected build() {
    const { width, height } = this.scale;
    this.unit = Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT);
    const { unit } = this;
    this.world = this.add.graphics();
    this.marbles = this.session.road.marbles.map(({ color }) =>
      this.add.image(0, 0, this.ballTexture(paletteColors[color], unit * 0.8)).setDepth(1),
    );
    const vehicle = readVehicle();
    this.vehicle = vehicle;
    this.wheels = wheelPlaces(vehicle).map(({ r }) => {
      const size = Math.ceil(r * 2 * unit);
      return this.add.image(0, 0, this.texture(`wheel-${size}`, size, size, (ctx) => drawWheel(ctx, size))).setDepth(3);
    });
    // Gövdenin merkezi dokunun ortasındadır; sürücü arka ve ön parçaların arasında oturur.
    const layer = (name: "behind" | "side") =>
      this.texture(`${vehicle.id}-${name}-${Math.round(unit)}`, unit * 4.4, unit * 3.8, (ctx) => {
        ctx.scale(unit, unit);
        ctx.translate(2.2, 1.9);
        drawShapes(ctx, vehicle[name] ?? []);
      });
    this.back = this.add.image(0, 0, layer("behind")).setDepth(1.4);
    this.body = this.add.image(0, 0, layer("side")).setDepth(2);
    this.driver = this.add
      .image(0, 0, this.buddyTexture(unit * vehicle.driver.size, "happy"))
      .setOrigin(...BUDDY_ORIGIN)
      .setDepth(1.5);
    this.panel = this.add.graphics().setDepth(4);
    const size = Math.min(width, height);
    this.hint = this.label(width / 2, height * 0.3, "", size * 0.085).setDepth(5).setAlign("center");
    this.hint.setStroke(this.theme.paper, size * 0.02).setWordWrapWidth(width * 0.86);
    this.labels = ["Fren", "Gaz"].map((text, i) =>
      this.label(this.padX(i), height * 0.9, text, size * 0.055, { color: this.theme.onBlue, display: false }).setDepth(5),
    );
    this.lift = this.session.car.y;
    this.updateHint();
    this.draw();
  }

  private padX(index: number) {
    const { width, height } = this.scale;
    const offset = Math.min(width, height) * 0.15;
    return index === 0 ? offset : width - offset;
  }

  update(_time: number, delta: number) {
    if (this.session.status.phase !== "driving") return;
    this.session.update(delta / 1000, { gas: this.sides.right, brake: this.sides.left });
    const { car } = this.session;
    this.lift += (car.y - this.lift) * Math.min(1, (delta / 1000) * 5);
    this.engine.set(Math.min(1, Math.abs(car.vx) / 14) * 0.7 + (this.sides.right && car.fuel > 0 ? 0.3 : 0));
    this.draw();
    this.kickDust(delta);
  }

  /** Tekerlekten toprak, egzozdan duman çıkar. */
  private kickDust(delta: number) {
    const { car } = this.session;
    this.dustIn -= delta;
    if (this.dustIn > 0 || !this.sides.right || car.fuel === 0) return;
    this.dustIn = 70;
    const { unit } = this;
    const drift = -car.vx * unit * 0.4;
    const [x, y] = [this.body.x - Math.cos(car.angle) * unit * 1.5, this.body.y + Math.sin(car.angle) * unit * 1.5];
    this.burst(x, y, [this.vehicle.smoke], 1, unit * 0.16, { drift, up: unit * 0.5, depth: 1.2 });
    if (car.grounded) this.burst(this.wheels[0].x, this.wheels[0].y + unit * 0.35, ["#c48d55", "#935f32"], 2, unit * 0.1, { drift, up: unit * 0.4, depth: 3.5 });
  }

  private draw() {
    const { width, height } = this.scale;
    const { unit, world, lift } = this;
    const { car, road, collected, usedCans } = this.session;
    const toX = (x: number) => width * CAR_AT + (x - car.x) * unit;
    const toY = (y: number) => height * 0.58 - (y - lift) * unit;
    const firstX = car.x - (width * CAR_AT) / unit - 1;
    const lastX = firstX + width / unit + 2;
    world.clear();

    this.drawSky(world, car.x * unit * 0.05);
    // Arkadaki tepeler daha yavaş kayar.
    for (const [speed, size, base, alpha] of [[0.12, 1.6, 0.5, 0.5], [0.3, 1.1, 0.62, 1]]) {
      const points = [{ x: 0, y: height }];
      for (let i = 0; i <= 24; i++) {
        const at = (i / 24) * (width / unit) + car.x * speed;
        points.push({ x: (i / 24) * width, y: height * base - (Math.sin(at * 0.55) + Math.sin(at * 0.23 + 2) * 1.4) * size * unit * 0.6 });
      }
      points.push({ x: width, y: height });
      world.fillStyle(toNumber(this.theme.grass), alpha * 0.55).fillPoints(toShape(points), true);
    }

    for (const x of road.checkpoints.slice(1)) this.drawFlag(toX(x), toY(heightAt(road, x)), this.theme.blue);
    this.drawFlag(toX(road.length), toY(heightAt(road, road.length)), this.theme.red);

    const ground: { x: number; y: number }[] = [];
    for (let x = Math.floor(firstX * 2) / 2; x <= lastX; x += 0.5) ground.push({ x: toX(x), y: toY(heightAt(road, x)) });
    const band = (top: number) =>
      toShape([
        ...ground.map(({ x, y }) => ({ x, y: y + top * unit })),
        { x: ground.at(-1)!.x, y: height + unit * 20 },
        { x: ground[0].x, y: height + unit * 20 },
      ]);
    // Yol, üst üste konmuş renkli kâğıtlardan kesilmiştir.
    world.fillStyle(toNumber(paletteColors[3]), 1).fillPoints(band(0), true);
    world.fillStyle(0xc48d55, 1).fillPoints(band(0.45), true);
    world.fillStyle(0x935f32, 1).fillPoints(band(1.7), true);

    road.cans.forEach((x, i) => {
      if (usedCans.has(i) || x < firstX || x > lastX) return;
      const [cx, cy, s] = [toX(x), toY(canHeight(road, x)), unit * 0.5];
      world.fillStyle(0xb92a24, 1).fillRoundedRect(cx - s, cy - s * 0.9, s * 2, s * 2.2, s * 0.25);
      world.fillRect(cx + s * 0.2, cy - s * 1.35, s * 0.55, s * 0.6);
      world.lineStyle(s * 0.22, 0xffffff, 0.9);
      world.lineBetween(cx - s * 0.55, cy - s * 0.4, cx + s * 0.55, cy + s * 0.85);
      world.lineBetween(cx + s * 0.55, cy - s * 0.4, cx - s * 0.55, cy + s * 0.85);
    });
    road.marbles.forEach(({ x, y }, i) => {
      this.marbles[i].setVisible(!collected.has(i) && x > firstX && x < lastX).setPosition(toX(x), toY(y));
    });

    const [cos, sin] = [Math.cos(car.angle), Math.sin(car.angle)];
    // Araçtaki bir noktanın ekrandaki yeri; aracın çiziminde y aşağı doğrudur.
    const onCar = (x: number, y: number) => ({ x: car.x + x * cos + y * sin, y: car.y + x * sin - y * cos });
    // Motor çalışırken gövde hafifçe titrer.
    const shiver = this.calm || !this.sides.right ? 0 : Math.sin(this.time.now * 0.06) * 0.02;
    for (const part of [this.back, this.body]) part.setPosition(toX(car.x), toY(car.y + shiver)).setRotation(-car.angle);
    const { phase } = this.session.status;
    const mood = phase === "crashed" || phase === "empty" ? "sad" : car.grounded ? "happy" : "wow";
    this.driver.setTexture(this.buddyTexture(unit * this.vehicle.driver.size, mood));
    const seat = onCar(this.vehicle.driver.x, this.vehicle.driver.y - shiver * 2);
    this.driver.setPosition(toX(seat.x), toY(seat.y)).setRotation(-car.angle);
    wheelPlaces(this.vehicle).forEach((place, i) => {
      const { x, y } = onCar(place.x, place.y);
      // Süspansiyon ezilse de tekerlek toprağa gömülmez.
      this.wheels[i].setPosition(toX(x), Math.min(toY(y), toY(heightAt(road, x) + place.r))).setRotation(car.wheelTurn);
    });
    this.drawPanel();
  }

  private drawFlag(x: number, y: number, color: string) {
    const { unit, world } = this;
    if (x < -unit * 2 || x > this.scale.width + unit) return;
    world.fillStyle(toNumber(this.theme.inkSoft), 1).fillRect(x, y - unit * 3.4, unit * 0.12, unit * 3.6);
    world.fillStyle(toNumber(color), 1);
    world.fillTriangle(x + unit * 0.12, y - unit * 3.4, x + unit * 1.5, y - unit * 2.85, x + unit * 0.12, y - unit * 2.3);
  }

  /** Üstte yol ve yakıt, altta pedallar */
  private drawPanel() {
    const { width, height } = this.scale;
    const { panel, unit, session } = this;
    const { car, road } = session;
    const [x, w, h] = [width * 0.06, width * 0.88, height * 0.022];
    const start = road.checkpoints[0];
    const place = (at: number) => Math.min(1, Math.max(0, (at - start) / (road.length - start)));
    panel.clear();
    for (const [y, value, color] of [
      [height * 0.045, place(car.x), this.theme.blue],
      [height * 0.095, car.fuel, car.fuel < 0.3 ? this.theme.red : paletteColors[5]],
    ] as const) {
      panel.fillStyle(toNumber(this.theme.inkSoft), 0.35).fillRoundedRect(x, y, w, h, h / 2);
      if (value * w > h) panel.fillStyle(toNumber(color), 1).fillRoundedRect(x, y, w * value, h, h / 2);
    }
    panel.fillStyle(toNumber(this.theme.ink), 1);
    for (const at of road.checkpoints.slice(1)) panel.fillRect(x + w * place(at), height * 0.045 - h * 0.3, unit * 0.08, h * 1.6);

    const shown = session.status.phase !== "finished";
    const size = Math.min(width, height);
    this.labels.forEach((label, i) => {
      label.setVisible(shown);
      if (!shown) return;
      const held = i === 0 ? this.sides.left : this.sides.right;
      const [pw, ph] = [size * 0.24, size * 0.13];
      panel.fillStyle(toNumber(this.theme.blue), held ? 1 : 0.8);
      panel.fillRoundedRect(this.padX(i) - pw / 2, label.y - ph / 2 + (held ? ph * 0.06 : 0), pw, ph, ph * 0.2);
    });
  }

  private updateHint() {
    const { phase, section } = this.session.status;
    const again = section === 0 ? "Yeniden denemek için dokun" : "Bayraktan devam etmek için dokun";
    this.hint.setText(
      {
        ready: section === 0 ? "Başlamak için dokun" : "Devam etmek için dokun",
        driving: "",
        crashed: again,
        empty: `Yakıt bitti. ${again}`,
        finished: "",
      }[phase],
    );
  }

  private handleSession = (event: SessionEvent) => {
    const { phase } = this.session.status;
    const { unit } = this;
    const [x, y] = [this.body.x, this.body.y - unit * 1.6];
    if (event.type === "marble") {
      this.burst(x, y, ["#ffc928", "#ffffff", "#ff86b8"], 10, unit * 0.12);
      return playSound("pick");
    }
    if (event.type === "fuel") {
      this.floatText(x, y, "Yakıt doldu!", unit * 0.9, "#ffc928");
      return playSound("drop");
    }
    if (event.type === "checkpoint") {
      this.floatText(x, y, "Bayrak!", unit * 1.1);
      this.burst(x, y, paletteColors, 18, unit * 0.14);
      return playSound("complete");
    }
    this.updateHint();
    this.lift = this.session.car.y;
    if (phase === "crashed" || phase === "empty") {
      this.stoppedAt = this.time.now;
      playSound("wrong");
      vibrate(40);
      if (phase === "crashed") this.burst(this.body.x, this.body.y, ["#ffc928", "#ff9440", "#ffffff"], 20, unit * 0.18);
      if (!this.calm && phase === "crashed") this.cameras.main.shake(160, 0.008);
    } else if (phase === "finished") {
      playSound("win");
      vibrate([40, 60, 40]);
      this.confetti(paletteColors);
    }
    this.draw();
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new HillScene(session));

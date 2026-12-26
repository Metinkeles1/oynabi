import type * as Phaser from "phaser";
import { createEngine } from "@/lib/engine";
import { formatScore, parseBest } from "@/lib/score";
import { playSound, vibrate } from "@/lib/sound";
import { readStored, subscribe } from "@/lib/storage";
import { readVehicle } from "@/lib/useStars";
import { wheelPlaces, type Vehicle } from "@/lib/vehicles";
import { drawWheel } from "../cars";
import { BUDDY_ORIGIN, BoardScene, drawShapes, startGame, toNumber, toShape } from "../kit";
import { paletteColors } from "../palette";
import { heightAt, slopeAt } from "../tepe-yolu/rules";
import { SKINS, drawHills, drawMods, drawSky, drawThing, drawZombie, regions, type Region } from "./art";
import { COINS, REGION_LENGTH, turboSeconds, type Thing } from "./rules";
import type { Session, SessionEvent } from "./session";

type Image = Phaser.GameObjects.Image;
type Backdrop = { index: number; sky: Image; layers: { speed: number; images: [Image, Image] }[] };
type Flying = { image: Image; vx: number; vy: number; spin: number; life: number; colors: string[] };

const VIEW_WIDTH = 13.5;
const VIEW_HEIGHT = 12;
const CAR_AT = 0.27;
const HOP = 15;

class ZombieScene extends BoardScene {
  private unit = 0;
  private world!: Phaser.GameObjects.Graphics;
  private panel!: Phaser.GameObjects.Graphics;
  private flame!: Phaser.GameObjects.Graphics;
  private backdrop: Backdrop | null = null;
  private oldLayers: Backdrop["layers"] = [];
  private vehicle!: Vehicle;
  private body!: Image;
  private back!: Image;
  private mods!: Image;
  private driver!: Image;
  private wheels: Image[] = [];
  private images = new Map<Thing, Image>();
  private flying: Flying[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private labels: Phaser.GameObjects.Text[] = [];
  private lift = 0;
  private clock = 0;
  private dustIn = 0;
  private streak = { count: 0, at: -9 };
  private best = 0;
  private beaten = true;
  private engine = createEngine();
  private sides = { left: false, right: false };
  private session: Session;

  constructor(session: Session) {
    super("zombi-yolu");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.onCleanUp(() => this.engine.close());
    this.onCleanUp(subscribe(() => readVehicle().id !== this.vehicle.id && this.rebuild()));
    // Turbo düğmesi gazın üstündedir; ona basan aynı anda gaz da verir.
    this.listen("pointerdown", ({ x, y }) => {
      const { bx, by, r } = this.turboButton();
      if (Math.hypot(x - bx, y - by) < r * 1.25) this.session.fireTurbo();
    });
    this.listenSides(this.sides, () => {});
    this.listenKeys((event) => {
      if (event.key === " " || event.key === "ArrowUp") {
        event.preventDefault();
        this.session.fireTurbo();
      }
    });
  }

  protected build() {
    const { width, height } = this.scale;
    // Garajda arabaya yaklaşılır, parçalar iyice görünür.
    const zoom = this.session.status.phase === "garage" ? 1.75 : 1;
    this.unit = Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT) * zoom;
    const { unit } = this;
    this.images.clear();
    this.flying = [];
    this.backdrop = null;
    this.oldLayers = [];
    this.lift = this.session.car.y;
    this.showRegion(true);
    this.world = this.add.graphics().setDepth(5);
    const vehicle = readVehicle();
    this.vehicle = vehicle;
    const layer = (name: "behind" | "side") =>
      this.unitTexture(`${vehicle.id}-${name}`, unit, 4.4, 3.8, 2.2, 1.9, (ctx) => drawShapes(ctx, vehicle[name] ?? []));
    this.back = this.add.image(0, 0, layer("behind")).setDepth(10);
    this.driver = this.add.image(0, 0, this.buddyTexture(unit * vehicle.driver.size, "happy")).setOrigin(...BUDDY_ORIGIN).setDepth(11);
    this.body = this.add.image(0, 0, layer("side")).setDepth(12);
    this.mods = this.add.image(0, 0, this.modsKey()).setDepth(13);
    this.flame = this.add.graphics().setDepth(9);
    this.wheels = wheelPlaces(vehicle).map(({ r }) => {
      const size = Math.ceil(r * 2 * unit);
      return this.add.image(0, 0, this.texture(`wheel-${size}`, size, size, (ctx) => drawWheel(ctx, size))).setDepth(14);
    });
    this.panel = this.add.graphics().setDepth(50);
    const size = Math.min(width / 10, height / 14);
    this.scoreText = this.label(width / 2, height * 0.055, "", size * 1.25, { color: "#ffffff" }).setDepth(51).setStroke("#23285c", size * 0.24);
    this.coinText = this.label(width - size * 0.4, height * 0.055, "", size * 0.85, { color: "#ffde6b" }).setOrigin(1, 0.5).setDepth(51).setStroke("#23285c", size * 0.18);
    this.labels = ["Fren", "Gaz", "TURBO"].map((text) => this.label(0, 0, text, size * 0.62, { color: "#ffffff" }).setDepth(52));
    this.draw();
  }

  private modsKey() {
    const { upgrades } = this.session;
    return this.unitTexture(`mods-${Object.values(upgrades).join("")}`, this.unit, 5, 3.8, 2.5, 1.9, (ctx) => drawMods(ctx, upgrades));
  }

  update(_time: number, delta: number) {
    const seconds = Math.min(delta, 50) / 1000;
    this.clock += seconds;
    const { session } = this;
    if (session.status.phase === "driving") {
      session.update(delta / 1000, { gas: this.sides.right, brake: this.sides.left });
      const { car } = session;
      this.lift += (car.y - this.lift) * Math.min(1, seconds * 5);
      this.engine.set(Math.min(1, Math.abs(car.vx) / 18) * 0.7 + (this.sides.right && car.fuel > 0 ? 0.3 : 0));
      this.kickDust(seconds);
    }
    this.moveFlying(seconds);
    this.draw();
  }

  // ---- Bölge ----

  private regionIndex() {
    return Math.floor(this.session.score / REGION_LENGTH) % regions.length;
  }

  private showRegion(instant: boolean) {
    const { width, height } = this.scale;
    const { unit } = this;
    const index = this.regionIndex();
    const region: Region = regions[index];
    const old = this.backdrop;
    const depth = old ? 1 : 0;
    const wide = Math.ceil(Math.max(width * 1.15, unit * 18));
    const tall = Math.ceil(height * 0.8);
    const sky = this.add.image(0, 0, this.texture(`sky-${index}-${width}-${height}-${Math.round(unit)}`, width, height, (ctx) => drawSky(ctx, width, height, region, unit))).setOrigin(0).setDepth(depth);
    const layers = [false, true].map((near, i) => {
      const key = this.texture(`hills-${index}-${near}-${wide}-${tall}`, wide, tall, (ctx) => drawHills(ctx, wide, tall, region, unit, near));
      const make = () => this.add.image(0, height * 0.24, key).setOrigin(0).setDepth(depth + 0.2 + i * 0.2);
      return { speed: near ? 0.32 : 0.12, images: [make(), make()] as [Image, Image] };
    });
    this.backdrop = { index, sky, layers };
    if (!old) return;
    const fresh = [sky, ...layers.flatMap(({ images }) => images)];
    const drop = () => {
      for (const image of [old.sky, ...old.layers.flatMap(({ images }) => images)]) image.destroy();
      for (const image of fresh) image.setDepth(image.depth - 1);
      this.oldLayers = [];
    };
    if (instant || this.calm) return drop();
    this.oldLayers = old.layers;
    fresh.forEach((image) => image.setAlpha(0));
    this.tweens.add({ targets: fresh, alpha: 1, duration: 800, onComplete: drop });
  }

  // ---- Çizim ----

  private draw() {
    const { width, height } = this.scale;
    const { unit, world, lift, session } = this;
    const { car, road, status } = session;
    const garage = status.phase === "garage";
    // Garajda araba yukarıda durur; düğmeler altını kaplar.
    const horizon = garage ? 0.3 : 0.6;
    const carAt = garage ? 0.5 : CAR_AT;
    const toX = (x: number) => width * carAt + (x - car.x) * unit;
    const toY = (y: number) => height * horizon - (y - lift) * unit;
    if (this.backdrop!.index !== this.regionIndex()) this.showRegion(garage);
    for (const { speed, images } of [...this.oldLayers, ...this.backdrop!.layers]) {
      const wide = images[0].width;
      const x = -Math.round((car.x * unit * speed) % (wide - 1));
      images[0].setPosition(x, height * (horizon - 0.36) + lift * unit * speed * 0.3);
      images[1].setPosition(x + wide - 1, images[0].y);
    }

    const firstX = car.x - (width * carAt) / unit - 1;
    const lastX = firstX + width / unit + 2;
    const region = regions[this.backdrop!.index];
    const ground: { x: number; y: number }[] = [];
    for (let x = Math.floor(firstX * 2) / 2; x <= lastX; x += 0.5) ground.push({ x: toX(x), y: toY(heightAt(road, x)) });
    const band = (top: number) =>
      toShape([...ground.map(({ x, y }) => ({ x, y: y + top * unit })), { x: ground.at(-1)!.x, y: height + unit * 30 }, { x: ground[0].x, y: height + unit * 30 }]);
    world.clear();
    world.fillStyle(toNumber(region.edge), 1).fillPoints(band(-0.02), true);
    world.fillStyle(toNumber(region.road), 1).fillPoints(band(0.14), true);
    world.fillStyle(toNumber(region.soil[0]), 1).fillPoints(band(0.85), true);
    world.fillStyle(toNumber(region.soil[1]), 1).fillPoints(band(2.6), true);
    // Yol çizgileri ve topraktaki taşlar hız duygusu verir.
    for (let x = Math.floor(firstX / 2.4) * 2.4; x < lastX; x += 2.4) {
      world.lineStyle(unit * 0.09, 0xffffff, 0.8).lineBetween(toX(x), toY(heightAt(road, x)) + unit * 0.5, toX(x + 1.1), toY(heightAt(road, x + 1.1)) + unit * 0.5);
      const seed = Math.abs(Math.sin(x * 12.9));
      world.fillStyle(toNumber(region.soil[1]), 0.8).fillEllipse(toX(x + seed), toY(heightAt(road, x + seed)) + unit * (1.4 + seed * 0.8), unit * (0.3 + seed * 0.3), unit * 0.2);
      world.fillStyle(toNumber(region.soil[0]), 0.7).fillEllipse(toX(x + 1.2), toY(heightAt(road, x + 1.2)) + unit * (3.2 + seed * 2), unit * (0.4 + seed * 0.4), unit * 0.24);
    }

    this.drawThings(toX, toY, firstX, lastX);
    this.drawCar(toX, toY);
    this.drawPanel();
  }

  private drawThings(toX: (x: number) => number, toY: (y: number) => number, firstX: number, lastX: number) {
    const { unit, session, images } = this;
    const { road } = session;
    const seen = new Set<Thing>();
    for (const thing of road.things) {
      if (thing.x < firstX - 1 || session.status.phase === "garage") continue;
      if (thing.x > lastX + 1) break;
      seen.add(thing);
      const { kind, look } = thing;
      const y = heightAt(road, thing.x) + thing.lift;
      let image = images.get(thing);
      if (kind === "zombie" || kind === "big") {
        const step = Math.floor(this.clock * 3 + thing.lift + look * 0.7) % 2;
        const key = this.zombieKey(kind, look, step);
        image ??= this.add.image(0, 0, key).setOrigin(0.5, 2.1 / 2.25).setDepth(8);
        const wave = this.calm ? 0 : Math.sin(this.clock * 6 + look * 2 + thing.x * 0.3);
        image.setTexture(key).setPosition(toX(thing.x), toY(y) + unit * 0.12 - Math.abs(wave) * unit * 0.07).setRotation(wave * 0.08 - Math.atan(slopeAt(road, thing.x)) * 0.5);
      } else {
        const key = this.unitTexture(`${kind}-${look % 2}`, unit, 2.2, 2, 1.1, kind === "crate" ? 1.9 : 1, (ctx) => drawThing(ctx, thing));
        image ??= this.add.image(0, 0, key).setOrigin(0.5, kind === "crate" ? 0.95 : 0.5).setDepth(kind === "crate" ? 7 : 8);
        const bob = this.calm || kind === "crate" ? 0 : Math.sin(this.clock * 4 + thing.x) * 0.1;
        image.setPosition(toX(thing.x), toY(y + bob) + (kind === "crate" ? unit * 0.08 : 0));
        if (kind === "crate") image.setRotation(-Math.atan(slopeAt(road, thing.x)));
        if (kind === "coin" && !this.calm) image.setScale(0.3 + 0.7 * Math.abs(Math.cos(this.clock * 4 - thing.x * 0.4)), 1);
      }
      images.set(thing, image);
    }
    for (const [thing, image] of images) {
      if (seen.has(thing)) continue;
      image.destroy();
      images.delete(thing);
    }
  }

  private zombieKey(kind: "zombie" | "big", look: number, step: number) {
    return this.unitTexture(`${kind}-${look}-${step}`, this.unit * (kind === "big" ? 1.65 : 1.1), 1.8, 2.25, 0.9, 2.1, (ctx) => drawZombie(ctx, kind, look, step));
  }

  private drawCar(toX: (x: number) => number, toY: (y: number) => number) {
    const { unit, session, flame } = this;
    const { car, road, status } = session;
    const [cos, sin] = [Math.cos(car.angle), Math.sin(car.angle)];
    const onCar = (x: number, y: number) => ({ x: toX(car.x + x * cos + y * sin), y: toY(car.y + x * sin - y * cos) });
    const running = status.phase === "driving" && (this.sides.right || session.boosting);
    const shiver = this.calm ? 0 : running ? Math.sin(this.clock * 60) * 0.02 : status.phase === "garage" ? Math.sin(this.clock * 9) * 0.012 : 0;
    this.mods.setTexture(this.modsKey());
    for (const part of [this.back, this.body, this.mods]) part.setPosition(toX(car.x), toY(car.y + shiver)).setRotation(-car.angle);
    const mood = status.phase === "over" ? "sad" : session.boosting || !car.grounded ? "wow" : "happy";
    const seat = onCar(this.vehicle.driver.x, this.vehicle.driver.y - shiver * 2);
    this.driver.setTexture(this.buddyTexture(unit * this.vehicle.driver.size, mood)).setPosition(seat.x, seat.y).setRotation(-car.angle);
    wheelPlaces(this.vehicle).forEach((place, i) => {
      const { x, y } = onCar(place.x, place.y);
      const under = car.x + (x - toX(car.x)) / unit;
      this.wheels[i].setPosition(x, Math.min(y, toY(heightAt(road, under) + place.r))).setRotation(car.wheelTurn);
    });

    flame.clear();
    if (!session.boosting) return;
    const flicker = this.calm ? 1 : 0.85 + Math.random() * 0.4;
    for (const [size, color] of [[1, 0xff5f3d], [0.68, 0xffb52e], [0.36, 0xfff6c2]] as const) {
      const points = [onCar(-1.75, -0.36 - 0.34 * size), onCar(-2.3, -0.36 - 0.26 * size), onCar(-1.8 - 2.6 * size * flicker, -0.36), onCar(-2.3, -0.36 + 0.26 * size), onCar(-1.75, -0.36 + 0.34 * size)];
      flame.fillStyle(color, 0.95).fillPoints(toShape(points), true);
    }
    if (this.calm) return;
    // Turboda rüzgâr çizgileri
    const { width, height } = this.scale;
    flame.fillStyle(0xffffff, 0.45);
    for (let i = 0; i < 9; i++) {
      const x = width - ((this.clock * unit * (50 + i * 7) + i * 311) % (width * 1.5));
      flame.fillRect(x, height * (0.14 + ((i * 29) % 44) / 100), unit * (2 + (i % 3)), unit * 0.07);
    }
  }

  private turboButton() {
    const { width, height } = this.scale;
    const size = Math.min(width, height);
    return { bx: width - size * 0.16, by: height * 0.9 - size * 0.2, r: size * 0.095 };
  }

  private drawPanel() {
    const { width, height } = this.scale;
    const { panel, unit, session, labels } = this;
    const { car, status } = session;
    const driving = status.phase === "driving";
    panel.clear();
    this.scoreText.setText(driving ? `${formatScore(session.score)} m` : "");
    this.coinText.setText(driving ? `+${session.run}` : "");
    labels.forEach((label) => label.setVisible(driving));
    if (!driving) return;
    // Yakıt: azalınca kırmızıya döner ve yanıp söner.
    const [x, y, w, h] = [width * 0.17, height * 0.115, width * 0.66, height * 0.026];
    const low = car.fuel < 0.25;
    panel.fillStyle(0x23285c, 0.85).fillRoundedRect(x - h * 0.2, y - h * 0.2, w + h * 0.4, h * 1.4, h * 0.7);
    const color = low ? 0xff4d5e : car.fuel < 0.5 ? 0xffb52e : 0x5cd46b;
    if (car.fuel > 0) panel.fillStyle(color, low && !this.calm ? 0.65 + 0.35 * Math.sin(this.clock * 12) : 1).fillRoundedRect(x, y, Math.max(h, w * car.fuel), h, h / 2);
    panel.fillStyle(0xffffff, 0.4).fillRoundedRect(x + h * 0.3, y + h * 0.18, Math.max(1, w * car.fuel - h * 0.6), h * 0.22, h * 0.1);
    const [cx, cy, s] = [x - h * 1.5, y + h * 0.5, h * 0.62];
    panel.fillStyle(0xe8433c, 1).fillRoundedRect(cx - s, cy - s, s * 2, s * 2.3, s * 0.3).fillRect(cx + s * 0.1, cy - s * 1.5, s * 0.6, s * 0.6);
    panel.fillStyle(0xffde6b, 1).fillCircle(cx, cy + s * 0.25, s * 0.5);

    const size = Math.min(width, height);
    const [pw, ph] = [size * 0.27, size * 0.14];
    [this.sides.left, this.sides.right].forEach((held, i) => {
      const px = i === 0 ? size * 0.16 : width - size * 0.16;
      const py = height * 0.92 + (held ? ph * 0.06 : 0);
      const [top, low] = i === 0 ? [0xe8433c, 0x9c1f1f] : [0x2fae55, 0x12692e];
      panel.fillStyle(low, 0.95).fillRoundedRect(px - pw / 2, py - ph / 2 + ph * 0.1, pw, ph, ph * 0.28);
      panel.fillStyle(top, held ? 1 : 0.92).fillRoundedRect(px - pw / 2, py - ph / 2 + (held ? ph * 0.06 : 0), pw, ph, ph * 0.28);
      labels[i].setPosition(px, py);
    });
    const most = turboSeconds(session.upgrades);
    labels[2].setVisible(most > 0);
    if (most === 0) return;
    const { bx, by, r } = this.turboButton();
    const ready = session.turbo > 0 && !session.boosting;
    const beat = ready && !this.calm ? 1 + Math.sin(this.clock * 7) * 0.05 : 1;
    panel.fillStyle(0x23285c, 0.9).fillCircle(bx, by, r * 1.12 * beat);
    panel.fillStyle(session.turbo > 0 ? 0xff7a1f : 0x7a80a8, 1).fillCircle(bx, by, r * beat);
    if (session.turbo > 0) {
      panel.lineStyle(r * 0.16, 0xffde6b, 1).beginPath();
      panel.arc(bx, by, r * 0.98 * beat, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (session.turbo / most)).strokePath();
    }
    labels[2].setPosition(bx, by).setScale(Math.min(1, (r * 1.6) / labels[2].width));
    if (session.boosting && !this.calm) this.burst(this.body.x - unit * 2.4, this.body.y, ["#ffb52e", "#ff5f3d", "#8b8f99"], 1, unit * 0.16, { drift: -unit * 3, depth: 8 });
  }

  // ---- Efektler ----

  private kickDust(seconds: number) {
    const { car } = this.session;
    this.dustIn -= seconds;
    if (this.dustIn > 0 || !this.sides.right || car.fuel === 0) return;
    this.dustIn = 0.07;
    const { unit } = this;
    const drift = -car.vx * unit * 0.35;
    this.burst(this.body.x - unit * 1.6, this.body.y + unit * 0.2, [this.vehicle.smoke], 1, unit * 0.15, { drift, up: unit * 0.5, depth: 8.5 });
    if (car.grounded) this.burst(this.wheels[0].x, this.wheels[0].y + unit * 0.35, regions[this.backdrop!.index].soil, 2, unit * 0.1, { drift, up: unit * 0.4, depth: 14.5 });
  }

  /** Savrulan zombiler ve kırılan tahtalar */
  private moveFlying(seconds: number) {
    const { unit } = this;
    const ground = this.scale.height * 0.62;
    const drag = this.session.status.phase === "driving" ? this.session.car.vx * unit : 0;
    this.flying = this.flying.filter((piece) => {
      const { image } = piece;
      piece.vy += 26 * unit * seconds;
      piece.life -= seconds;
      image.x += (piece.vx - drag) * seconds;
      image.y += piece.vy * seconds;
      image.rotation += piece.spin * seconds;
      if (piece.life > 0 && (piece.vy < 0 || image.y < ground)) return true;
      // Yere düşen zombi yıldız saçıp kaybolur.
      this.burst(image.x, image.y, piece.colors, 7, unit * 0.13);
      image.destroy();
      return false;
    });
  }

  private smash(thing: Thing) {
    const { unit, session } = this;
    const [x, y] = [this.body.x + unit * 1.7, this.body.y - unit * 0.3];
    const push = Math.max(4, session.car.vx);
    if (thing.kind === "crate") {
      const plank = this.texture(`plank-${Math.round(unit)}`, unit * 0.9, unit * 0.22, (ctx) => {
        ctx.fillStyle = "#c98b4c";
        ctx.fillRect(0, 0, unit, unit);
        ctx.fillStyle = "#8a5429";
        ctx.fillRect(0, unit * 0.15, unit, unit);
      });
      for (let i = 0; i < (this.calm ? 0 : 7); i++) {
        this.flying.push({
          image: this.add.image(x, y - (i % 3) * unit * 0.5, plank).setDepth(15),
          vx: unit * push * (0.9 + Math.random() * 0.8), vy: -unit * (3 + Math.random() * 9), spin: Math.random() * 20 - 10, life: 1.1, colors: ["#c98b4c"],
        });
      }
      this.burst(x, y, ["#c98b4c", "#8a5429", "#ffde6b"], 12, unit * 0.18);
      return;
    }
    const kind = thing.kind as "zombie" | "big";
    this.burst(x, y, [SKINS[thing.look], "#ffffff", "#ffde6b"], kind === "big" ? 22 : 11, unit * 0.16);
    this.ripple(x, y, unit * (kind === "big" ? 1.5 : 0.9), 0xffffff, 16);
    if (this.calm) return;
    this.flying.push({
      image: this.add.image(x, y, this.zombieKey(kind, thing.look, 0)).setDepth(16),
      vx: unit * push * (1.15 + Math.random() * 0.5), vy: -unit * (HOP * 0.55 + Math.random() * HOP * 0.45), spin: 7 + Math.random() * 8, life: 1.4,
      colors: [SKINS[thing.look], "#ffde6b", "#ffffff"],
    });
  }

  private handleSession = (event: SessionEvent) => {
    const { unit, session } = this;
    const { width, height } = this.scale;
    if (event.type === "upgrade") {
      playSound("complete");
      this.burst(this.body.x, this.body.y, paletteColors, 24, unit * 0.16);
      this.ripple(this.body.x, this.body.y, unit * 1.6, 0xffde6b, 16);
      if (!this.calm) this.tweens.add({ targets: [this.body, this.mods, this.back], scale: { from: 1.25, to: 1 }, duration: 420, ease: "Bounce.easeOut" });
      return;
    }
    if (event.type === "turbo") {
      playSound("turbo");
      vibrate(80);
      this.floatText(width / 2, height * 0.24, "TURBO!", unit * 1.7, "#ffb52e");
      if (!this.calm) this.cameras.main.shake(500, 0.006);
      return;
    }
    if (event.type === "region") {
      playSound("win");
      this.confetti(paletteColors);
      return this.floatText(width / 2, height * 0.26, regions[this.regionIndex()].name, unit * 1.3, "#ffde6b");
    }
    if (event.type === "touch") {
      const { thing } = event;
      if (thing.kind === "coin") {
        playSound("pick");
        return this.burst(this.body.x + unit * 1.2, this.body.y - unit * 0.6, ["#ffc928", "#fff3b0"], 6, unit * 0.12);
      }
      if (thing.kind === "can") {
        playSound("complete");
        return this.floatText(this.body.x + unit, this.body.y - unit * 1.8, "Yakıt!", unit * 1.1, "#9dffb0");
      }
      playSound(thing.kind === "crate" ? "smash" : "boing");
      vibrate(thing.kind === "zombie" ? 15 : 35);
      this.smash(thing);
      if (!this.calm && thing.kind !== "zombie") this.cameras.main.shake(140, 0.007);
      if (thing.kind === "crate") return;
      this.streak = { count: this.clock - this.streak.at < 1.1 ? this.streak.count + 1 : 1, at: this.clock };
      const { count } = this.streak;
      this.floatText(this.body.x + unit * 1.6, this.body.y - unit * 1.5, `+${COINS[thing.kind]}`, unit * 0.8, "#ffde6b");
      if (count >= 3) this.floatText(width * 0.5, height * 0.3, `${count} zombi!`, unit * Math.min(1.8, 0.9 + count * 0.12), "#9dffb0");
    } else if (event.type === "phase") {
      const { phase } = session.status;
      if (phase === "garage") return this.rebuild();
      if (phase === "driving") {
        this.best = parseBest(readStored("zombi-yolu:best"));
        this.beaten = this.best === 0;
        this.rebuild();
        this.streak = { count: 0, at: -9 };
        playSound("turbo");
        return this.floatText(width / 2, height * 0.35, "Hadi!", this.unit * 1.8, "#ffde6b");
      } else {
        playSound("wrong");
        vibrate([50, 40, 50]);
        this.floatText(width / 2, height * 0.32, session.end === "fuel" ? "Yakıt bitti!" : "Devrildin!", unit * 1.4);
        this.floatText(width / 2, height * 0.42, `+${session.run} altın`, unit * 1.1, "#ffde6b");
        if (session.end === "flip") {
          this.burst(this.body.x, this.body.y, ["#ffc928", "#ff9440", "#8b8f99"], 24, unit * 0.2);
          if (!this.calm) this.cameras.main.shake(260, 0.012);
        }
      }
    }
    if (this.beaten || session.score <= this.best || session.status.phase !== "driving") return;
    this.beaten = true;
    playSound("win");
    this.confetti(paletteColors);
    this.floatText(width / 2, height * 0.22, "Yeni rekor!", unit * 1.4, "#ffde6b");
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new ZombieScene(session));

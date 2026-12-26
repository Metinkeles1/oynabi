import * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import { drawClouds, drawHills, drawSkyBackdrop } from "../engelden-kac/worlds";
import { BoardScene, startGame, type Point } from "../kit";
import { paletteColors } from "../palette";
import { CASTLE, GEM, INK, ROCK_KINDS, TEAMS, battleWorlds, drawArrow, drawCastle, drawFirework, drawGem, drawMine, drawRampart, drawRock, drawStar, drawUnit, sizeOf, type Pose } from "./art";
import { clock } from "./levels";
import { CROWD, DEPTH, FIELD, GATE, MINE, STEP, SWING, type Effect, type Side, type Unit } from "./rules";
import type { Session, SessionEvent } from "./session";

type Ctx = CanvasRenderingContext2D;
/** Savaş alanında kısa süre yaşayan süsler; x ve y savaş birimiyledir, y yukarı doğru artar. */
type Spark = { x: number; y: number; dx: number; dy: number; fall: number; size: number; color: string; shape: "dot" | "star" | "plus" | "puff"; age: number; life: number };
type Float = { x: number; y: number; text: string; color: string; age: number };
type Fallen = { unit: Unit; at: Point; age: number };
/** Askerin ekrandaki hâli; kurallardaki değerlere yumuşakça yaklaşır. */
type Look = Point & { face: number; walk: number; phase: number; flash: number };
type Ring = { x: number; y: number; color: string; age: number };

/** Kameranın kalelerin arkasında gösterdiği pay */
const EDGE = 4.2;
/** Kalenin tamamının göründüğü kamera yeri. */
const HOME = 0.9;
const FIREWORKS = ["#ff5a7a", "#ffe066", "#6fd4ff", "#8ff0a0", "#ffffff"];
const HUD = 58;
/** Alanın derinliği ekranda bu oranda kısalır. */
const TILT = 0.76;
/** Parmakla kaydırılan kamera bu kadar saniye sonra komutana döner. */
const FREE_LOOK = 3.5;

class BattleScene extends BoardScene {
  private session: Session;
  private px = 1;
  private unit = 1;
  private ground = 0;
  private view = 1;
  private camera = HOME;
  private looking = 0;
  private clock = 0;
  private shaking = 0;
  private wallShake = [0, 0];
  private lastHit = 0;
  private shown = new Map<number, Look>();
  private sparks: Spark[] = [];
  private floats: Float[] = [];
  private fallen: Fallen[] = [];
  private rings: Ring[] = [];
  private banner: { text: string; color: string; age: number } | null = null;
  private mark: { x: number; y: number; age: number } | null = null;
  private layers: { images: Phaser.GameObjects.Image[]; speed: number; width: number; drift: number }[] = [];
  private touch: { id: number; from: Point; last: number; moved: boolean; map: boolean } | null = null;

  constructor(session: Session) {
    super("cop-adam-kralligi");
    this.session = session;
  }

  private get world() {
    return battleWorlds[this.session.battle.stage.world];
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    const draw = (renderer: Phaser.Renderer.Canvas.CanvasRenderer) => this.draw(renderer.gameContext);
    this.game.events.on(Phaser.Core.Events.POST_RENDER, draw);
    this.onCleanUp(() => this.game.events.off(Phaser.Core.Events.POST_RENDER, draw));

    this.listen("pointerdown", (point, event) => {
      if (this.touch) return;
      this.game.canvas.setPointerCapture(event.pointerId);
      const map = point.y < HUD * this.px;
      this.touch = { id: event.pointerId, from: point, last: point.x, moved: false, map };
      if (map) this.lookAtMap(point.x);
    });
    this.listen("pointermove", (point, event) => {
      const { touch } = this;
      if (touch?.id !== event.pointerId) return;
      if (touch.map) return this.lookAtMap(point.x);
      if (Math.abs(point.x - touch.from.x) > 9 * this.px) touch.moved = true;
      if (!touch.moved) return;
      this.look(this.camera - (point.x - touch.last) / this.unit);
      touch.last = point.x;
    });
    this.listen("pointerup", (point, event) => {
      const { touch } = this;
      if (touch?.id !== event.pointerId) return;
      this.touch = null;
      if (!touch.map && !touch.moved) this.sendHero(this.camera + (point.x - this.scale.width / 2) / this.unit, (point.y - this.ground) / this.unit / TILT);
    });
    this.listen("pointercancel", () => (this.touch = null));
    this.listenKeys((event) => {
      const step = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -1.6], ArrowDown: [0, 1.6] }[event.key];
      const { hero } = this.session.battle;
      if (!step || !hero || !this.session.running) return;
      event.preventDefault();
      const from = this.session.battle.heroGoal ?? hero;
      this.sendHero(from.x + step[0], from.y + step[1]);
    });
  }

  private sendHero(x: number, y: number) {
    if (!this.session.running) return;
    this.session.sendHero(x, y);
    this.mark = { ...this.session.battle.heroGoal!, age: 0 };
    this.looking = 0;
  }

  private look(x: number) {
    this.camera = this.clampCamera(x);
    this.looking = FREE_LOOK;
  }

  private lookAtMap(x: number) {
    const [left, width] = this.mapBox();
    this.look(((x - left) / width) * FIELD);
  }

  private mapBox() {
    const pad = 12 * this.px;
    return [pad, this.scale.width - pad * 2];
  }

  private clampCamera(x: number) {
    const half = this.view / 2;
    return Math.max(half - EDGE, Math.min(FIELD + EDGE - half, x));
  }

  protected build() {
    const { width, height } = this.scale;
    this.px = 1 / this.scale.zoom;
    this.unit = Math.min(height / 12.5, Math.max(width / 11, height / 18));
    this.view = width / this.unit;
    this.ground = height - this.unit * (DEPTH * TILT + 0.7);
    this.camera = this.clampCamera(this.camera);

    const { world, unit } = this;
    const name = `${this.session.battle.stage.world}-${width}-${height}`;
    this.add.image(0, 0, this.texture(`battle-sky-${name}`, width, height, (ctx) => drawSkyBackdrop(ctx, width, height, world, unit * 1.2))).setOrigin(0);
    this.layers = [];
    const strip = (key: string, span: number, tall: number, y: number, speed: number, drift: number, draw: (ctx: Ctx, w: number, h: number) => void) => {
      const w = Math.ceil(span);
      const h = Math.ceil(tall);
      this.texture(`battle-${key}-${name}`, w, h, (ctx) => draw(ctx, w, h));
      const images = Array.from({ length: Math.ceil(width / w) + 1 }, () => this.add.image(0, y, `battle-${key}-${name}`).setOrigin(0));
      this.layers.push({ images, speed, width: w, drift });
    };
    strip("clouds", Math.max(width, unit * 14), height * 0.32, HUD * this.px, 0.06, 0.25, (ctx, w, h) => drawClouds(ctx, w, h, world, unit * 1.3));
    const tall = height * 0.42;
    strip("far", unit * 20, tall, this.ground - tall + unit * 0.2, 0.18, 0, (ctx, w, h) => drawHills(ctx, w, h, world, unit, false));
    strip("near", unit * 24, tall * 0.75, this.ground - tall * 0.75 + unit * 0.3, 0.42, 0, (ctx, w, h) => drawHills(ctx, w, h, world, unit, true));
    this.placeLayers();
  }

  private placeLayers() {
    for (const { images, speed, width, drift } of this.layers) {
      const shift = (this.camera + EDGE) * this.unit * speed + this.clock * drift * this.unit;
      images.forEach((image, i) => image.setX(Math.round(i * width - (((shift % width) + width) % width))));
    }
  }

  // ---- Her kare ----

  update(_time: number, delta: number) {
    const { session } = this;
    const seconds = Math.min(0.1, delta / 1000);
    this.clock += seconds;
    session.update(seconds);
    const { battle } = session;
    for (const effect of battle.effects.splice(0)) this.show(effect);

    // Kurallar saniyede 30 adım ilerler; ekrandaki yer araları yumuşatır.
    const part = session.running ? Math.min(1, session.lead / STEP) : 1;
    const near = (rate: number) => 1 - Math.exp(-seconds * rate);
    const alive = new Set<number>();
    for (const item of battle.units) {
      alive.add(item.id);
      const x = item.lastX + (item.x - item.lastX) * part;
      const y = item.lastY + (item.y - item.lastY) * part;
      const look = this.shown.get(item.id);
      if (!look) {
        this.shown.set(item.id, { x, y, face: item.face, walk: 0, phase: item.id, flash: 0 });
        continue;
      }
      const dx = (x - look.x) * near(20);
      const dy = (y - look.y) * near(20);
      look.x += dx;
      look.y += dy;
      look.phase += (Math.hypot(dx, dy) * 3.4) / sizeOf(item.kind, item.boss);
      look.face += (item.face - look.face) * near(18);
      look.walk += (Number(item.moving) - look.walk) * near(12);
      // Art arda gelen vuruşlarda asker durmadan yanıp sönmez.
      look.flash = look.flash <= -0.5 && item.hurt > 0.1 ? 0.1 : Math.max(-0.5, look.flash - seconds);
    }
    for (const id of this.shown.keys()) if (!alive.has(id)) this.shown.delete(id);

    this.looking -= seconds;
    if (this.looking <= 0 && !this.touch?.moved && !this.touch?.map) {
      const step = (this.clampCamera(this.focus()) - this.camera) * near(this.calm ? 30 : 3);
      // Komutan kaleye dönünce kamera savrulmaz.
      const limit = (this.calm ? 1000 : 16) * seconds;
      this.camera += Math.max(-limit, Math.min(limit, step));
    }
    this.shaking = Math.max(0, this.shaking - seconds);
    this.wallShake = this.wallShake.map((left) => Math.max(0, left - seconds));
    for (const spark of this.sparks) {
      spark.age += seconds;
      spark.dy -= spark.fall * seconds;
      spark.x += spark.dx * seconds;
      spark.y += spark.dy * seconds;
    }
    this.sparks = this.sparks.filter(({ age, life }) => age < life);
    const grow = <T extends { age: number }>(items: T[], life: number) => {
      for (const item of items) item.age += seconds;
      return items.filter(({ age }) => age < life);
    };
    this.floats = grow(this.floats, 0.9);
    this.fallen = grow(this.fallen, 0.55);
    this.rings = grow(this.rings, 0.4);
    if (this.banner && (this.banner.age += seconds) > 1.8) this.banner = null;
    if (this.mark && (this.mark.age += seconds) > 0.5) this.mark = null;
    this.placeLayers();
    if (!this.calm) this.smoke(seconds);
  }

  /** Kameranın izlediği yer: komutan, yoksa en öndeki asker. */
  private focus() {
    const { battle, status } = this.session;
    if (status.phase === "won") return FIELD;
    if (status.phase === "lost") return 0;
    // Savaş başlamadan önce kale görünür.
    if (status.phase === "ready") return HOME;
    const { hero, heroGoal, stance } = battle;
    const army = battle.units.filter(({ side, kind }) => side === 0 && kind !== "miner" && kind !== "hero").map(({ x }) => x);
    // Saldırıda ordunun önü, dokunulunca komutan izlenir.
    if (stance === "attack" && army.length > 0 && !(heroGoal && hero)) return Math.max(...army) + 1.5;
    // Yakında düşman yoksa kaleye yaklaşan komutanla birlikte kalenin tamamı görünür.
    const quiet = !battle.units.some(({ side, x }) => side === 1 && x < 14);
    if (hero) return hero.x + (stance === "retreat" ? 0 : 2) - (quiet ? 3.2 * Math.max(0, 1 - hero.x / 7) : 0);
    return Math.max(4, ...army);
  }

  private smoke(seconds: number) {
    ([0, 1] as const).forEach((side) => {
      const level = this.damage(side);
      if (level === 0 || Math.random() > seconds * level * 5) return;
      const x = (side === 0 ? -1 : FIELD + 1) + (Math.random() - 0.5) * 3;
      this.sparks.push({ x, y: 3.5 + Math.random() * 1.5, dx: 0.4, dy: 1.3, fall: 0, size: 0.35, color: Math.random() < 0.3 ? "#ff9440" : "#5b5675", shape: "puff", age: 0, life: 1.3 });
    });
  }

  private damage(side: Side) {
    const { hp, max } = this.session.battle.castles[side];
    return hp <= max * 0.35 ? 2 : hp <= max * 0.7 ? 1 : 0;
  }

  private spray(x: number, y: number, count: number, colors: readonly string[], options: Partial<Spark> & { power?: number } = {}) {
    if (this.calm) return;
    const { power = 3, ...rest } = options;
    for (let i = 0; i < count && this.sparks.length < 160; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = power * (0.4 + Math.random() * 0.8);
      this.sparks.push({
        x, y, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed + 1.5, fall: 9, size: 0.09 + Math.random() * 0.08,
        color: colors[i % colors.length], shape: "dot", age: 0, life: 0.35 + Math.random() * 0.25, ...rest,
      });
    }
  }

  /** Askerin yerden yüksekliği; önde duran ekranda daha aşağıdadır. */
  private depth = (y: number) => -y * TILT;

  private show(effect: Effect) {
    if (effect.type === "wave") return this.announce("Düşman dalgası geliyor!", "#ff5a4d");
    if (effect.type === "boss") {
      this.shaking = 0.6;
      vibrate(80);
      return this.announce("Kral Ayı geldi!", "#ff5a4d");
    }
    if (effect.type === "hero") return this.announce("Komutan döndü!", "#ffc928");
    if (effect.type === "wall") {
      if (this.wallShake[effect.side] < 0.08) {
        this.wallShake[effect.side] = 0.2;
        this.spray(effect.side === 0 ? 1 : FIELD - 1, this.depth(effect.y) + 1, 4, effect.side === 0 ? ["#c9d5ec", "#8496bb"] : ["#a98ea4", "#6c566b"]);
        this.hitSound();
      }
      return;
    }
    if (effect.type === "fall") {
      const { unit } = effect;
      const { x, y } = this.shown.get(unit.id) ?? unit;
      this.fallen.push({ unit, at: { x, y }, age: 0 });
      this.spray(unit.x, this.depth(unit.y) + 0.9, unit.boss ? 26 : 7, ["#ffe066", "#ffffff", TEAMS[unit.side].light], { shape: "star", size: 0.2, fall: 5, life: 0.7, power: unit.boss ? 6 : 3 });
      if (unit.kind === "hero") this.announce("Komutan dinleniyor", "#8fc0ff");
      if (unit.boss) {
        this.shaking = 0.5;
        this.announce("Kral Ayı yenildi!", "#ffc928");
      }
      return;
    }
    if (!("x" in effect)) return;
    const y = this.depth(effect.y);
    if (effect.type === "gems") {
      this.floats.push({ x: effect.x + 0.6, y: y + 1.8, text: `+${effect.amount}`, color: "#a8f4ff", age: 0 });
      return this.spray(effect.x + 0.6, y + 1, 4, ["#37c8dc", "#a8f4ff"]);
    }
    if (effect.type === "heal") return this.spray(effect.x, y + 1, 5, ["#7bf0a0", "#ffffff"], { shape: "plus", size: 0.24, fall: -2, life: 0.9, power: 1.2 });
    if (effect.type === "blast") {
      this.rings.push({ x: effect.x, y: y + 0.6, color: effect.side === 0 ? "#ffe066" : "#ff9440", age: 0 });
      return this.spray(effect.x, y + 0.6, 14, FIREWORKS, { power: 6, shape: "star", size: 0.13, life: 0.55 });
    }
    this.spray(effect.x, y + 1, 3, effect.type === "block" ? ["#ffffff", "#c3cddd"] : ["#ffe066", "#ffffff"]);
    this.hitSound();
  }

  private hitSound() {
    if (this.clock - this.lastHit < 0.14) return;
    this.lastHit = this.clock;
    playSound("drop");
  }

  private announce(text: string, color: string) {
    this.banner = { text, color, age: 0 };
  }

  // ---- Çizim ----

  /** Savaş her karede doğrudan oyunun tuvaline çizilir; arka plan katmanları Phaser'ındır. */
  private draw(ctx: Ctx) {
    if (!this.sys.isActive()) return;
    const { unit, ground, camera, clock: now } = this;
    const { width, height } = this.scale;
    const { battle } = this.session;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    this.drawField(ctx, width, height);

    ctx.save();
    const shake = this.calm ? 0 : this.shaking * 0.25;
    ctx.translate(width / 2 + Math.sin(now * 70) * shake * unit, ground + Math.cos(now * 57) * shake * unit);
    ctx.scale(unit, unit);
    ctx.translate(-camera, 0);
    const visible = (x: number, room = 2) => Math.abs(x - camera) < this.view / 2 + room;

    this.drawRocks(ctx, false);
    for (const side of [0, 1] as const) {
      const x = side === 0 ? -1.4 : FIELD + 1.4;
      if (!visible(x, 4)) continue;
      const sway = this.calm ? 0 : Math.sin(now * 60) * this.wallShake[side] * 0.35;
      const image = this.castleImage(side);
      const [w, h] = [CASTLE.width * 0.86, CASTLE.height * 0.86];
      ctx.drawImage(image, x - w / 2 + sway, GATE * TILT - h + 0.35, w, h);
      ctx.drawImage(this.wallImage(side), (side === 0 ? 0.3 : FIELD - 0.3) - (side === 0 ? 0.8 : 1.2) + sway, GATE * TILT - 1.7, 2, 6);
    }
    if (visible(MINE, 3)) ctx.drawImage(this.mineImage(), MINE - 1.9, 1.7 * TILT - 3, 4.4, 3.2);

    if (this.mark) this.drawMark(ctx, this.mark);
    const place = (item: Unit): Look => this.shown.get(item.id) ?? { x: item.x, y: item.y, face: item.face, walk: 0, phase: 0, flash: 0 };
    for (const item of [...battle.units].sort((a, b) => place(a).y - place(b).y)) {
      const at = place(item);
      if (visible(at.x)) this.drawSoldier(ctx, item, at);
    }
    for (const { unit: gone, at, age } of this.fallen) {
      const t = age / 0.55;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.translate(at.x - gone.face * t * 1.2, -this.depth(at.y) - Math.sin(t * Math.PI * 0.6) * 1.1);
      if (!this.calm) ctx.rotate(-gone.face * t * 1.8);
      ctx.scale(gone.face, 1);
      drawUnit(ctx, { side: gone.side, kind: gone.kind, boss: gone.boss, hurt: age < 0.1 });
      ctx.restore();
    }
    this.drawRocks(ctx, true);
    this.drawShots(ctx);
    this.drawSparks(ctx);
    ctx.restore();

    this.drawFloats(ctx);
    this.drawHud(ctx, width);
    if (this.banner) this.drawBanner(ctx, width);
    ctx.restore();
  }

  private drawField(ctx: Ctx, width: number, height: number) {
    const { ground, unit, world } = this;
    const top = ground - unit * 0.8;
    const grass = ctx.createLinearGradient(0, top, 0, height);
    grass.addColorStop(0, world.grass[1]);
    grass.addColorStop(0.35, world.grass[0]);
    grass.addColorStop(1, world.grass[1]);
    ctx.fillStyle = grass;
    ctx.fillRect(0, top, width, height - top);
    const left = this.camera - this.view / 2;
    for (let i = Math.floor(left) - 3; i < left + this.view + 3; i++) {
      // Her sütunda alanın derinliğine yayılmış birkaç süs vardır.
      for (let k = 0; k < 3; k++) {
        const seed = ((((i * 3 + k) * 7919) % 997) + 997) % 997;
        const x = (i + (seed % 89) / 89 - left) * unit;
        const y = ground + unit * TILT * (((seed % 61) / 61) * (DEPTH + 1.4) - 0.6);
        if (seed % 11 === 0) {
          ctx.fillStyle = world.soil[0];
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.ellipse(x, y, unit * 1.5, unit * 0.36, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else if (seed % 5 === 0) {
          ctx.fillStyle = world.soil[1];
          ctx.globalAlpha = 0.4;
          ctx.beginPath();
          ctx.ellipse(x, y, unit * 0.16, unit * 0.09, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else if (seed % 7 === 0) {
          // Çiçek
          for (let petal = 0; petal < 5; petal++) {
            ctx.fillStyle = seed % 2 ? "#ffffff" : world.orb;
            ctx.beginPath();
            ctx.arc(x + Math.cos(petal * 1.257) * unit * 0.09, y + Math.sin(petal * 1.257) * unit * 0.07, unit * 0.06, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = "#ff9440";
          ctx.beginPath();
          ctx.arc(x, y, unit * 0.05, 0, Math.PI * 2);
          ctx.fill();
        } else if (seed % 2 === 0) {
          ctx.strokeStyle = seed % 4 ? world.grass[1] : world.near;
          ctx.lineWidth = unit * 0.07;
          ctx.lineCap = "round";
          ctx.beginPath();
          for (const lean of [-0.14, 0, 0.14]) {
            ctx.moveTo(x + lean * unit * 0.4, y);
            ctx.lineTo(x + lean * unit, y - unit * (lean ? 0.2 : 0.3));
          }
          ctx.stroke();
        }
      }
    }
  }

  /** Kayalar yürünen alanın arka ve ön kenarında durur; hiçbiri askerlerin yolunu kapatmaz. */
  private drawRocks(ctx: Ctx, front: boolean) {
    const { world } = this.session.battle.stage;
    const gap = front ? 5.5 : 2.3;
    const from = Math.floor((this.camera - this.view / 2) / gap) - 1;
    for (let i = from; i < from + this.view / gap + 3; i++) {
      const seed = (((i * 7919 + (front ? 31 : 0)) % 997) + 997) % 997;
      const x = (i + (seed % 53) / 80) * gap;
      if (seed % 4 === 0 || x < 3.5 || x > FIELD - 3.5 || (!front && Math.abs(x - MINE) < 2.8)) continue;
      const size = (front ? 0.42 : 0.55) + (seed % 37) / 90;
      ctx.save();
      ctx.translate(x, (front ? DEPTH + 0.75 : -0.25 + (seed % 5) * 0.07) * TILT);
      ctx.scale(seed % 2 ? size : -size, size);
      ctx.drawImage(this.rockImage(world, seed % ROCK_KINDS), -1.2, -2.05, 2.4, 2.2);
      ctx.restore();
    }
  }

  private rockImage(world: number, kind: number) {
    const scale = Math.ceil(this.unit);
    const key = this.texture(`rock-${world}-${kind}-${scale}`, 2.4 * scale, 2.2 * scale, (ctx) => {
      ctx.scale(scale, scale);
      ctx.translate(1.2, 2.05);
      drawRock(ctx, world, kind);
    });
    return this.textures.get(key).getSourceImage() as HTMLCanvasElement;
  }

  private castleImage(side: Side) {
    const level = this.damage(side);
    const scale = Math.ceil(this.unit);
    const key = this.texture(`castle-${side}-${level}-${scale}`, CASTLE.width * scale, CASTLE.height * scale, (ctx) => {
      ctx.scale(scale, scale);
      ctx.translate(CASTLE.width / 2, CASTLE.height - 0.4);
      if (side === 1) ctx.scale(-1, 1);
      drawCastle(ctx, side, level);
    });
    return this.textures.get(key).getSourceImage() as HTMLCanvasElement;
  }

  private mineImage() {
    const { world } = this.session.battle.stage;
    const scale = Math.ceil(this.unit);
    const key = this.texture(`mine-${world}-${scale}`, 4.4 * scale, 3.2 * scale, (ctx) => {
      ctx.scale(scale, scale);
      ctx.translate(2.1, 3);
      drawMine(ctx, world);
    });
    return this.textures.get(key).getSourceImage() as HTMLCanvasElement;
  }

  private drawSoldier(ctx: Ctx, item: Unit, { x, y: far, face, walk, phase, flash }: Look) {
    const { side, kind, boss, hp, maxHp, swing } = item;
    const size = sizeOf(kind, boss);
    ctx.save();
    ctx.translate(x, -this.depth(far));
    // Öndeki askerler biraz daha büyük görünür.
    const near = 0.9 + (far / DEPTH) * 0.2;
    ctx.scale(near, near);
    ctx.fillStyle = "rgb(20 20 50 / 0.22)";
    ctx.beginPath();
    ctx.ellipse(0, 0.03, 0.46 * size, 0.13 * size, 0, 0, Math.PI * 2);
    ctx.fill();
    if (kind === "hero") {
      ctx.strokeStyle = "#ffe066";
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      ctx.ellipse(0, 0.03, 0.62, 0.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.scale(face, 1);
    const pose: Pose = {
      side, kind, boss, walk, phase, swing: swing === null ? null : Math.min(1, (swing + this.session.lead) / SWING),
      digging: item.digging > 0, loaded: item.loaded, hurt: flash > 0, clock: this.clock + item.id,
    };
    drawUnit(ctx, pose);
    ctx.restore();
    if (hp < maxHp || boss) {
      const w = boss ? 2.2 : kind === "bear" ? 1.2 : 0.8;
      const y = -(kind === "rocketeer" ? 2.6 : 2.35) * size + (boss ? -0.1 : 0);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.roundRect(-w / 2 - 0.05, y - 0.05, w + 0.1, 0.24, 0.12);
      ctx.fill();
      ctx.fillStyle = side === 0 ? "#6fe08a" : "#ff7a6b";
      ctx.beginPath();
      ctx.roundRect(-w / 2, y, Math.max(0.14, w * (hp / maxHp)), 0.14, 0.07);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Komutanın gideceği yerde kısa süre açılan halka */
  private drawMark(ctx: Ctx, { x, y, age }: { x: number; y: number; age: number }) {
    const t = age / 0.5;
    const size = this.calm ? 0.5 : 0.25 + t * 0.45;
    ctx.globalAlpha = (1 - t) * 0.8;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 0.09;
    ctx.beginPath();
    ctx.ellipse(x, -this.depth(y), size, size * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** Kaleden alanın önüne uzanan sur; ordu kalenin her yerinden saldırabilir. */
  private wallImage(side: Side) {
    const scale = Math.ceil(this.unit);
    const key = this.texture(`rampart-${side}-${scale}`, 2 * scale, 6 * scale, (ctx) => {
      ctx.scale(scale, scale);
      ctx.translate(side === 0 ? 0.8 : 1.2, 1.7);
      if (side === 1) ctx.scale(-1, 1);
      drawRampart(ctx, side, (DEPTH + 0.6 - GATE) * TILT);
    });
    return this.textures.get(key).getSourceImage() as HTMLCanvasElement;
  }

  private drawShots(ctx: Ctx) {
    for (const { kind, side, from, to, fromY, toY, high, time: past, length } of this.session.battle.shots) {
      const time = past + this.session.lead;
      if (time < 0) continue;
      const t = Math.min(1, time / length);
      const start = kind === "rain" ? high : Math.abs(from - to) > 0 && (from === 0.5 || from === FIELD - 0.5) ? high : 1;
      // Ok yağmuru gökten düz iner, diğer atışlar kavis çizer.
      const height = (at: number) => (kind === "rain" ? start * (1 - at) : start + (0.9 - start) * at + Math.sin(at * Math.PI) * Math.min(high, 2.4) * 0.6);
      const x = from + (to - from) * t;
      const y = height(t);
      ctx.save();
      const far = -this.depth(fromY + (toY - fromY) * t);
      ctx.translate(x, far - y);
      if (kind === "rocket") {
        // Kuyruğu kıvılcımlı havai fişek
        const way = Math.sign(to - from) || 1;
        ctx.scale(way, 1);
        for (let i = 1; i < 6; i++) {
          ctx.globalAlpha = 1 - i / 6;
          ctx.fillStyle = FIREWORKS[(i + Math.floor(this.clock * 20)) % FIREWORKS.length];
          ctx.beginPath();
          ctx.arc(-0.25 - i * 0.17, Math.sin(this.clock * 30 + i * 2) * 0.07, 0.13 - i * 0.014, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        drawFirework(ctx, side);
      } else {
        const next = Math.min(1, t + 0.05);
        const slope = t < 1 ? Math.atan2(-(height(next) - y) + (toY - fromY) * TILT * (next - t), (to - from) * (next - t)) : 0;
        ctx.rotate(slope);
        drawArrow(ctx, 0.2);
      }
      ctx.restore();
    }
  }

  private drawSparks(ctx: Ctx) {
    for (const { x, y, color, age } of this.rings) {
      const t = age / 0.4;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.3 * (1 - t);
      ctx.beginPath();
      ctx.ellipse(x, -y, 0.4 + t * 1.8, 0.3 + t * 1.1, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const { x, y, size, color, shape, age, life } of this.sparks) {
      const left = 1 - age / life;
      ctx.globalAlpha = shape === "puff" ? left * 0.6 : Math.min(1, left * 2);
      ctx.fillStyle = color;
      if (shape === "star") drawStar(ctx, x, -y, size, color);
      else if (shape === "plus") {
        ctx.fillRect(x - size / 2, -y - size / 6, size, size / 3);
        ctx.fillRect(x - size / 6, -y - size / 2, size / 3, size);
      } else {
        ctx.beginPath();
        ctx.arc(x, -y, shape === "puff" ? size * (1.8 - left) : size * left, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  private write(ctx: Ctx, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center") {
    ctx.font = `800 ${Math.round(size)}px ${this.fonts.display}`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = size * 0.24;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private drawFloats(ctx: Ctx) {
    for (const { x, y, text, color, age } of this.floats) {
      ctx.globalAlpha = Math.min(1, (0.9 - age) * 3);
      const rise = this.calm ? 0 : age * 1.1;
      this.write(ctx, text, this.scale.width / 2 + (x - this.camera) * this.unit, this.ground - (y + rise) * this.unit, 19 * this.px, color);
    }
    ctx.globalAlpha = 1;
  }

  /** Üst şerit: iki kalenin canı, bütün savaş alanının küçük haritası, kristal ve ordu. */
  private drawHud(ctx: Ctx, width: number) {
    const { px } = this;
    const { battle } = this.session;
    const [left, mapWidth] = this.mapBox();
    ctx.fillStyle = "rgb(28 25 60 / 0.62)";
    ctx.beginPath();
    ctx.roundRect(5 * px, 5 * px, width - 10 * px, (HUD - 6) * px, 13 * px);
    ctx.fill();

    const bar = (mapWidth - 74 * px) / 2;
    for (const side of [0, 1] as const) {
      const { hp, max } = battle.castles[side];
      const x = side === 0 ? left : left + mapWidth - bar;
      const fill = Math.max(0, (bar - 4 * px) * (hp / max));
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.roundRect(x, 11 * px, bar, 18 * px, 9 * px);
      ctx.fill();
      if (fill > 0) {
        ctx.fillStyle = TEAMS[side].body;
        ctx.beginPath();
        ctx.roundRect(side === 0 ? x + 2 * px : x + bar - 2 * px - fill, 13 * px, fill, 14 * px, 7 * px);
        ctx.fill();
      }
      this.write(ctx, `%${Math.ceil((100 * hp) / max)}`, x + bar / 2, 20.5 * px, 14 * px, "#ffffff");
    }
    const { stage, time } = battle;
    this.write(ctx, clock(stage.mode === "defend" ? Math.ceil(stage.seconds - time) : time), width / 2, 20 * px, 22 * px, stage.mode === "defend" ? "#ffe066" : "#ffffff");

    // Küçük harita
    const at = (x: number) => left + (Math.max(0, Math.min(FIELD, x)) / FIELD) * mapWidth;
    const y = 42 * px;
    ctx.fillStyle = "rgb(255 255 255 / 0.22)";
    ctx.beginPath();
    ctx.roundRect(left, y - 3 * px, mapWidth, 6 * px, 3 * px);
    ctx.fill();
    ctx.strokeStyle = "rgb(255 255 255 / 0.75)";
    ctx.lineWidth = 1.6 * px;
    const [from, to] = [at(this.camera - this.view / 2), at(this.camera + this.view / 2)];
    ctx.beginPath();
    ctx.roundRect(from, y - 8 * px, to - from, 16 * px, 5 * px);
    ctx.stroke();
    for (const { x, y: far, side, kind, boss } of [...battle.units].sort((a, b) => Number(a.kind === "hero") - Number(b.kind === "hero"))) {
      const r = (boss ? 6 : kind === "hero" ? 5 : 3.4) * px;
      ctx.fillStyle = kind === "hero" ? "#ffc928" : kind === "miner" ? "#ffe9a8" : TEAMS[side].light;
      ctx.beginPath();
      ctx.arc(at(x), y + (far / DEPTH - 0.5) * 9 * px, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2 * px;
      ctx.stroke();
    }

    const row = (HUD + 18) * px;
    drawGem(ctx, 20 * px, row, 12 * px, GEM);
    this.write(ctx, String(Math.floor(battle.gems)), 36 * px, row + px, 25 * px, "#a8f4ff", "left");
    this.write(ctx, `Ordu ${battle.count(0)}/${CROWD}`, width - 12 * px, row + px, 19 * px, "#ffffff", "right");
    if (!battle.hero && this.session.status.phase === "battle") {
      this.write(ctx, `Komutan ${Math.ceil(battle.heroRest)} sn`, width - 12 * px, row + 24 * px, 16 * px, "#ffc928", "right");
    }
  }

  private drawBanner(ctx: Ctx, width: number) {
    const { text, color, age } = this.banner!;
    const pop = this.calm ? 1 : Math.min(1, age * 6) * (1 + Math.max(0, 0.25 - age) * 0.8);
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1.8 - age) * 4);
    ctx.translate(width / 2, (HUD + 62) * this.px);
    ctx.scale(pop, pop);
    this.write(ctx, text, 0, 0, Math.min(34 * this.px, width / 11), color);
    ctx.restore();
  }

  private handleSession = (event: SessionEvent) => {
    if (event.type === "reset") {
      this.sparks = [];
      this.floats = [];
      this.fallen = [];
      this.rings = [];
      this.shown.clear();
      this.banner = this.mark = null;
      this.looking = 0;
      this.camera = this.clampCamera(HOME);
      this.placeLayers();
    } else if (event.type === "start") {
      playSound("complete");
      this.announce("Savaş başladı!", "#ffe066");
    } else if (event.type === "train") playSound("pick");
    else if (event.type === "command" || event.type === "heal") playSound("complete");
    else if (event.type === "rain") {
      this.shaking = 0.3;
      playSound("complete");
    } else if (event.type === "won" || event.type === "lost") {
      const won = event.type === "won";
      playSound(won ? "win" : "wrong", 200);
      vibrate(won ? [60, 60, 120] : 120);
      this.shaking = 0.7;
      this.looking = 0;
      this.touch = null;
      this.announce(won ? "Zafer!" : "Kale düştü", won ? "#ffe066" : "#ff8d88");
      if (won) this.confetti(paletteColors, 300);
      const side = won ? 1 : 0;
      for (let i = 0; i < 5; i++) {
        this.spray(side ? FIELD + 1 : -1, 1 + i, 8, ["#ffe066", "#ff9440", "#ffffff", TEAMS[side].light], { shape: "star", size: 0.3, life: 1.3, power: 7 });
      }
    }
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new BattleScene(session), 2);

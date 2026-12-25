import type * as Phaser from "phaser";
import { formatScore, parseBest } from "@/lib/score";
import { playSound, vibrate } from "@/lib/sound";
import { readStored } from "@/lib/storage";
import { BUDDY_ORIGIN, BoardScene, startGame, toNumber } from "../kit";
import { paletteColors } from "../palette";
import { RADIUS, speedAt, type Coin, type Obstacle, type Power } from "./rules";
import { MAGNET_SECONDS, type Session, type SessionEvent } from "./session";
import { drawBee, drawClouds, drawCoin, drawGround, drawHills, drawObstacle, drawPower, drawSkyBackdrop, worlds, type World } from "./worlds";

/** Ekranda görünen genişlik, koşucunun çapı cinsinden. */
const VIEW_WIDTH = 10.8;
const RUNNER_X = 2;
/** Her dünyanın uzunluğu */
const WORLD_LENGTH = 160;

type Image = Phaser.GameObjects.Image;
type Backdrop = { index: number; sky: Image; layers: { speed: number; images: [Image, Image] }[] };

class RunnerScene extends BoardScene {
  private unit = 0;
  private ground = 0;
  private overlay!: Phaser.GameObjects.Graphics;
  private ropes!: Phaser.GameObjects.Graphics;
  private hero!: Image;
  private shadow!: Phaser.GameObjects.Ellipse;
  private scoreText!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private backdrop: Backdrop | null = null;
  /** Yeni dünya açılırken altta kayan eski şeritler */
  private oldLayers: Backdrop["layers"] = [];
  private items = new Map<Obstacle | Coin | Power, Image>();
  private air: (Phaser.GameObjects.Arc & { sway?: number })[] = [];
  /** Ezilip uzama: 1 normal, üstü uzun, altı basık */
  private stretch = { value: 1, spin: 0 };
  private clock = 0;
  private bees: Image[] = [];
  private beesUsed = 0;
  private dustIn = 0;
  private coinRun = 0;
  private lastCoinAt = 0;
  private best = 0;
  private beaten = false;
  private session: Session;

  constructor(session: Session) {
    super("engelden-kac");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("pointerdown", () => this.session.tap());
    this.listenKeys((event) => {
      if (event.repeat || (event.key !== " " && event.key !== "ArrowUp")) return;
      event.preventDefault();
      this.session.tap();
    });
  }

  protected build() {
    const { width, height } = this.scale;
    this.unit = Math.min(width / VIEW_WIDTH, height / 8);
    this.ground = height * 0.8;
    const { unit } = this;
    this.items.clear();
    this.backdrop = null;
    this.oldLayers = [];
    this.stretch = { value: 1, spin: 0 };
    this.showWorld(this.worldIndex(), true);
    this.air = Array.from({ length: this.calm ? 0 : 16 }, (_, i) =>
      Object.assign(this.add.circle(((i * 97) % 100) * width * 0.01, ((i * 43) % 78) * height * 0.01, unit * (0.05 + (i % 4) * 0.02), 0xffffff, 0.85).setDepth(3), { sway: i }),
    );
    this.ropes = this.add.graphics().setDepth(4);
    const beeKey = this.art("bee", 0.6, 0.6, 0.3, 0.35, drawBee);
    this.bees = Array.from({ length: 8 }, () => this.add.image(0, 0, beeKey).setDepth(6.5));
    this.shadow = this.add.ellipse(RUNNER_X * unit, this.ground + unit * 0.1, unit, unit * 0.22, 0x000000, 0.22).setDepth(5);
    this.hero = this.add.image(0, 0, this.buddyTexture(unit * RADIUS, "happy")).setOrigin(...BUDDY_ORIGIN).setDepth(8);
    this.overlay = this.add.graphics().setDepth(9);
    this.scoreText = this.label(width / 2, height * 0.1, "0", unit * 1.7, { color: "#ffffff" }).setDepth(20).setStroke("#23285c", unit * 0.3);
    this.hint = this.label(width / 2, height * 0.34, "", unit * 1.1, { color: "#ffffff" }).setDepth(20).setAlign("center");
    this.hint.setStroke("#23285c", unit * 0.22).setWordWrapWidth(width * 0.8);
    this.updateHint();
    this.draw();
  }

  update(_time: number, delta: number) {
    const seconds = Math.min(delta, 50) / 1000;
    this.clock += seconds;
    if (this.session.status.phase === "running") {
      this.session.update(delta / 1000);
      this.kickDust(seconds);
    }
    if (!this.calm || this.session.status.phase === "running") {
      this.moveAir(seconds);
      this.draw();
    }
  }

  // ---- Dünya ----

  private worldIndex() {
    return Math.floor(this.session.runner.x / WORLD_LENGTH) % worlds.length;
  }

  /** Yeni dünya eskisinin üstüne yumuşakça açılır. */
  private showWorld(index: number, instant: boolean) {
    const { width, height } = this.scale;
    const { unit, ground } = this;
    const world = worlds[index];
    const old = this.backdrop;
    const depth = old ? 0.5 : 0;
    const make = (name: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) =>
      this.texture(`${name}-${index}-${Math.round(w)}-${Math.round(h)}`, w, h, (ctx) => draw(ctx, Math.ceil(w), Math.ceil(h)));
    const place = (key: string, y: number, order: number) => this.add.image(0, y, key).setOrigin(0, 0).setDepth(order * 0.1 + depth);
    const sky = place(make("sky", width, height, (ctx, w, h) => drawSkyBackdrop(ctx, w, h, world, unit)), 0, 0);
    // Şerit ekrandan geniştir; iki kopyası art arda kayar.
    const wide = Math.ceil(Math.max(width * 1.2, unit * 16));
    const strip = (name: string, h: number, y: number, order: number, speed: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) => {
      const key = make(name, wide, h, draw);
      return { speed, images: [place(key, y, order), place(key, y, order)] as [Image, Image] };
    };
    const layers = [
      strip("clouds", unit * 5, height * 0.18, 0.5, 0.05, (ctx, w, h) => drawClouds(ctx, w, h, world, unit)),
      strip("far", unit * 6.5, ground - unit * 6.4, 1, 0.12, (ctx, w, h) => drawHills(ctx, w, h, world, unit, false)),
      strip("near", unit * 5.6, ground - unit * 5.4, 2, 0.35, (ctx, w, h) => drawHills(ctx, w, h, world, unit, true)),
      strip("ground", height - ground + 2, ground, 3, 1, (ctx, w, h) => drawGround(ctx, w, h, world, unit)),
    ];
    this.backdrop = { index, sky, layers };
    this.slideLayers();
    if (!old) return;
    const fresh = [sky, ...layers.flatMap(({ images }) => images)];
    const drop = () => {
      for (const image of [old.sky, ...old.layers.flatMap(({ images }) => images)]) image.destroy();
      fresh.forEach((image) => image.setDepth(image.depth - 0.5));
    };
    if (instant || this.calm) return drop();
    fresh.forEach((image) => image.setAlpha(0));
    this.tweens.add({ targets: fresh, alpha: 1, duration: 700, onComplete: drop });
    this.oldLayers = old.layers;
  }

  private slideLayers() {
    const shift = this.session.runner.x * this.unit;
    for (const { speed, images } of [...this.oldLayers, ...(this.backdrop?.layers ?? [])]) {
      if (!images[0].active) continue;
      const wide = images[0].width;
      const x = -Math.round((shift * speed) % wide);
      images[0].setX(x);
      images[1].setX(x + wide);
    }
  }

  private moveAir(seconds: number) {
    const { width, height } = this.scale;
    const world: World = worlds[this.backdrop!.index];
    const running = this.session.status.phase === "running" ? speedAt(this.session.runner.x) : 0;
    for (const dot of this.air) {
      const sway = dot.sway ?? 0;
      dot.setFillStyle(toNumber(world.air), world.stars ? 0.5 + 0.5 * Math.sin(this.clock * 3 + sway) : 0.85);
      dot.x -= (running * 0.5 + 0.4) * this.unit * seconds;
      dot.y += (world.airFalls ? 1.1 + (sway % 3) * 0.4 : Math.sin(this.clock * 1.4 + sway) * 0.5) * this.unit * seconds;
      if (dot.x < -this.unit) dot.x = width + this.unit;
      if (dot.y > this.ground) dot.y = -this.unit * 0.3;
      if (dot.y < -this.unit) dot.y = height * 0.5;
    }
  }

  // ---- Çizim ----

  private toScreen(x: number) {
    return (x - this.session.runner.x + RUNNER_X) * this.unit;
  }

  private art(name: string, w: number, h: number, originX: number, originY: number, draw: (ctx: CanvasRenderingContext2D) => void) {
    return this.texture(`run-${name}-${Math.round(this.unit)}`, w * this.unit, h * this.unit, (ctx) => {
      ctx.scale(this.unit, this.unit);
      ctx.translate(originX, originY);
      draw(ctx);
    });
  }

  private imageFor(item: Obstacle | Coin | Power): Image {
    const old = this.items.get(item);
    if (old) return old;
    let image: Image;
    if (!("kind" in item)) image = this.add.image(0, 0, this.art("coin", 0.8, 0.8, 0.4, 0.4, drawCoin)).setDepth(6);
    else if (item.kind === "shield" || item.kind === "magnet") {
      const { kind } = item;
      image = this.add.image(0, 0, this.art(kind, 1.3, 1.3, 0.65, 0.65, (ctx) => drawPower(ctx, kind))).setDepth(6);
    } else {
      const { kind, width, height } = item as Obstacle;
      const tall = kind === "hive" ? 1.8 : height + 0.4;
      // Taban, dokunun altından 0,1 birim yukarıdadır.
      image = this.add
        .image(0, 0, this.art(kind, width + 0.8, tall, 0.4, tall - 0.1, (ctx) => drawObstacle(ctx, kind)))
        .setOrigin(0.5, (tall - 0.1) / tall)
        .setDepth(kind === "hive" ? 6 : 5.5);
    }
    this.items.set(item, image);
    return image;
  }

  private draw() {
    const { unit, ground, session, overlay, ropes } = this;
    const { status } = session;
    const { width } = this.scale;
    if (this.worldIndex() !== this.backdrop!.index) {
      this.showWorld(this.worldIndex(), status.phase === "ready");
      if (status.phase === "running") this.floatText(width / 2, this.scale.height * 0.3, worlds[this.worldIndex()].name, unit * 1.6);
    }
    this.slideLayers();

    // Görünen nesnelerin resmi olur, geride kalanınki silinir.
    const visible = new Set<Obstacle | Coin | Power>();
    ropes.clear();
    this.beesUsed = 0;
    for (const bee of this.bees) bee.setVisible(false);
    for (const obstacle of session.obstacles) {
      const x = this.toScreen(obstacle.x + obstacle.width / 2);
      if (x < -unit * 3 || x > width + unit * 3) continue;
      visible.add(obstacle);
      const image = this.imageFor(obstacle).setPosition(x, ground - obstacle.y * unit);
      if (obstacle.kind !== "hive") continue;
      const sway = this.calm ? 0 : Math.sin(this.clock * 2 + obstacle.x) * 0.05;
      image.setRotation(sway);
      const top = image.y - unit * 1.55;
      ropes.lineStyle(unit * 0.12, 0x5b8f3a, 1).lineBetween(x, 0, x + sway * unit * 1.5, top);
      ropes.fillStyle(0x7bc950, 1);
      for (let y = top - unit * 0.4, i = 0; y > 0; y -= unit * 0.7, i++) ropes.fillCircle(x + (i % 2 ? 1 : -1) * unit * 0.13, y, unit * 0.13);
      this.drawBees(x, image.y - unit * 0.8, obstacle.x);
    }
    session.coins.forEach((coin) => {
      const x = this.toScreen(coin.x);
      if (x < -unit || x > width + unit) return;
      visible.add(coin);
      const turn = this.calm ? 1 : Math.cos(this.clock * 5 - coin.x * 0.5);
      this.imageFor(coin).setPosition(x, ground - coin.y * unit).setScale(0.25 + 0.75 * Math.abs(turn), 1);
    });
    for (const power of session.powers) {
      const x = this.toScreen(power.x);
      if (x < -unit || x > width + unit) continue;
      visible.add(power);
      const bob = this.calm ? 0 : Math.sin(this.clock * 4);
      this.imageFor(power).setPosition(x, ground - (power.y + bob * 0.12) * unit).setScale(1 + bob * 0.06);
    }
    for (const [item, image] of this.items) {
      if (visible.has(item)) continue;
      image.destroy();
      this.items.delete(item);
    }

    if (status.phase !== "crashed") this.poseHero();
    this.drawEffects(overlay);
    const score = formatScore(session.score);
    if (this.scoreText.text !== score) this.scoreText.setText(score);
  }

  private drawBees(x: number, y: number, seed: number) {
    for (let i = 0; i < 2; i++) {
      const angle = this.clock * (2.4 + i) + seed + i * 3;
      const bee = this.bees[this.beesUsed++ % this.bees.length];
      bee.setVisible(true).setFlipX(Math.sin(angle) > 0);
      bee.setPosition(x + Math.cos(angle) * this.unit * 1.05, y + Math.sin(angle * 1.7) * this.unit * 0.5);
    }
  }

  private poseHero() {
    const { unit, ground, session, stretch } = this;
    const { runner, status } = session;
    const running = status.phase === "running";
    const inAir = runner.jumps > 0;
    // Yerde adım adım seker, havada hızına göre uzar.
    const step = running && !inAir && !this.calm ? Math.abs(Math.sin(runner.x * 1.9)) : 0;
    const idle = !running && !this.calm ? Math.sin(this.clock * 4) * 0.04 : 0;
    const tall = stretch.value + idle + (inAir ? Math.min(0.14, Math.abs(runner.velocity) * 0.011) : step * 0.06 - 0.03);
    this.hero
      .setTexture(this.buddyTexture(unit * RADIUS, inAir ? "wow" : "happy"))
      .setScale(2 - tall, tall)
      .setPosition(RUNNER_X * unit, ground - (runner.y + RADIUS * tall + step * 0.16) * unit)
      .setRotation(stretch.spin + (inAir ? -runner.velocity * 0.012 : running && !this.calm ? Math.sin(runner.x * 1.9) * 0.13 : 0));
    this.shadow.setScale(Math.max(0.35, 1 - runner.y * 0.2)).setAlpha(Math.max(0.08, 0.24 - runner.y * 0.05));
  }

  /** Kalkan baloncuğu, mıknatıs halkaları ve hız çizgileri */
  private drawEffects(overlay: Phaser.GameObjects.Graphics) {
    const { unit, session, hero } = this;
    const { width, height } = this.scale;
    overlay.clear();
    if (session.status.phase !== "running") return;
    if (session.shield) {
      const r = unit * (0.86 + (this.calm ? 0 : Math.sin(this.clock * 6) * 0.03));
      overlay.fillStyle(0x7fe9ff, 0.28).fillCircle(hero.x, hero.y, r);
      overlay.lineStyle(unit * 0.07, 0xffffff, 0.9).strokeCircle(hero.x, hero.y, r);
      overlay.fillStyle(0xffffff, 0.8).fillCircle(hero.x - r * 0.45, hero.y - r * 0.5, unit * 0.1);
    }
    if (session.magnet > 0) {
      for (let i = 0; i < 3; i++) {
        const t = this.calm ? (i + 1) / 3 : 1 - ((this.clock * 1.2 + i / 3) % 1);
        overlay.lineStyle(unit * 0.06, 0xc79bff, 0.7 * (1 - t) + 0.1).strokeCircle(hero.x, hero.y, unit * (0.6 + t * 1.6));
      }
      const wide = unit * 2;
      overlay.fillStyle(0x23285c, 0.5).fillRoundedRect(hero.x - wide / 2, hero.y - unit * 1.5, wide, unit * 0.2, unit * 0.1);
      overlay.fillStyle(0xc79bff, 1).fillRect(hero.x - wide / 2, hero.y - unit * 1.5, (wide * session.magnet) / MAGNET_SECONDS, unit * 0.2);
    }
    const speed = speedAt(session.runner.x);
    if (this.calm || speed < 7.5) return;
    overlay.fillStyle(0xffffff, Math.min(0.5, (speed - 7.5) * 0.2));
    for (let i = 0; i < 6; i++) {
      const x = width - ((this.clock * unit * (24 + i * 5) + i * 311) % (width * 1.6));
      overlay.fillRect(x, height * (0.16 + ((i * 29) % 60) / 100), unit * (1.2 + (i % 3) * 0.5), unit * 0.05);
    }
  }

  private kickDust(seconds: number) {
    this.dustIn -= seconds;
    if (this.dustIn > 0) return;
    this.dustIn = 0.09;
    const { unit, session, hero } = this;
    const speed = speedAt(session.runner.x);
    if (session.runner.jumps === 0) {
      this.burst(hero.x - unit * 0.35, this.ground, [worlds[this.backdrop!.index].grass[0], "#ffffff"], 1, unit * 0.13, { drift: -speed * unit * 0.25, up: unit * 0.35, depth: 7 });
    }
  }

  private squash(from: number) {
    if (this.calm) return;
    this.tweens.killTweensOf(this.stretch);
    this.stretch.value = from;
    this.tweens.add({ targets: this.stretch, value: 1, duration: 260, ease: "Back.easeOut" });
  }

  private popScore() {
    if (this.calm) return;
    this.tweens.killTweensOf(this.scoreText);
    this.scoreText.setScale(1.22);
    this.tweens.add({ targets: this.scoreText, scale: 1, duration: 180, ease: "Quad.easeOut" });
  }

  private updateHint() {
    this.hint.setText(this.session.status.phase === "ready" ? "Dokun ve koş!" : "");
  }

  private crash() {
    const { unit, hero, ground } = this;
    playSound("wrong");
    vibrate([60, 30, 60]);
    hero.setTexture(this.buddyTexture(unit * RADIUS, "sad"));
    this.burst(hero.x + unit * 0.4, hero.y, ["#ffc928", "#ffffff", "#ff9440"], 24, unit * 0.18);
    if (this.calm) return;
    this.cameras.main.shake(200, 0.012);
    // Koşucu yuvarlanarak geri düşer.
    this.tweens.add({ targets: hero, x: hero.x - unit * 1.1, angle: -330, duration: 650, ease: "Quad.easeOut" });
    this.tweens.chain({
      targets: hero,
      tweens: [
        { y: hero.y - unit * 1.9, scaleX: 1, scaleY: 1, duration: 260, ease: "Quad.easeOut" },
        { y: ground - unit * RADIUS, duration: 390, ease: "Bounce.easeOut" },
      ],
    });
  }

  private handleSession = (event: SessionEvent) => {
    const { unit, hero, session } = this;
    if (event.type === "jump") {
      playSound("pick");
      this.squash(1.28);
      this.burst(hero.x, hero.y + unit * 0.5, ["#ffffff"], 6, unit * 0.13, { depth: 7 });
      if (session.runner.jumps === 2 && !this.calm) {
        this.stretch.spin = 0;
        this.tweens.add({ targets: this.stretch, spin: Math.PI * 2, duration: 380, ease: "Quad.easeOut", onComplete: () => (this.stretch.spin = 0) });
      }
    } else if (event.type === "land") {
      this.squash(0.7);
      this.burst(hero.x, this.ground, [worlds[this.backdrop!.index].grass[0], "#ffffff"], 7, unit * 0.14, { up: unit * 0.3, depth: 7 });
    } else if (event.type === "coin") {
      // Art arda toplanan altınlar sayılır.
      this.coinRun = this.clock - this.lastCoinAt < 0.6 ? this.coinRun + 1 : 1;
      this.lastCoinAt = this.clock;
      playSound("pick");
      this.popScore();
      const [x, y] = [this.toScreen(event.coin.x), this.ground - event.coin.y * unit];
      this.burst(x, y, ["#ffc928", "#fff3b0"], 6, unit * 0.1);
      if (this.coinRun % 5 === 0) this.floatText(x, y - unit, `${this.coinRun} altın!`, unit * 0.85, "#ffde6b");
    } else if (event.type === "close") {
      playSound("complete");
      this.popScore();
      this.floatText(hero.x + unit * 1.4, hero.y - unit * 1.2, "Kıl payı! +10", unit * 0.85, "#9dffb0");
    } else if (event.type === "power") {
      playSound("complete");
      vibrate(20);
      this.floatText(hero.x + unit * 1.2, hero.y - unit * 1.4, event.power.kind === "shield" ? "Kalkan!" : "Mıknatıs!", unit * 1.1, "#bff6ff");
      this.burst(hero.x, hero.y, ["#7fe9ff", "#ffffff", "#c79bff"], 16, unit * 0.15);
    } else if (event.type === "smash") {
      playSound("drop");
      vibrate(40);
      const { obstacle } = event;
      this.burst(this.toScreen(obstacle.x + obstacle.width / 2), this.ground - (obstacle.y + 0.6) * unit, ["#c48d55", "#8c96a8", "#5cc46b", "#ffffff"], 26, unit * 0.2);
      this.floatText(hero.x + unit, hero.y - unit * 1.3, "Kalkan kurtardı!", unit * 0.9, "#bff6ff");
      if (!this.calm) this.cameras.main.shake(120, 0.006);
    } else {
      const { phase } = session.status;
      this.updateHint();
      if (phase === "running") {
        playSound("pick");
        this.best = parseBest(readStored("engelden-kac:best"));
        this.beaten = this.best === 0;
      } else if (phase === "crashed") this.crash();
      else return this.rebuild();
    }
    // Rekor koşu sırasında da kutlanır.
    if (!this.beaten && session.score > this.best) {
      this.beaten = true;
      playSound("win");
      this.confetti(paletteColors);
      this.floatText(this.scale.width / 2, this.scale.height * 0.24, "Yeni rekor!", unit * 1.5, "#ffde6b");
    }
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new RunnerScene(session));

import type * as Phaser from "phaser";
import { formatScore } from "@/lib/score";
import { playSound, vibrate } from "@/lib/sound";
import { BUDDY_ORIGIN, BoardScene, startGame, toShape, type Point } from "../kit";
import { heart, path } from "../draw";
import { paletteColors } from "../palette";
import { LOOKS, STAGES, drawHalf, drawSplat, drawStage, drawWhole } from "./art";
import { FREEZE_SECONDS, HEARTS, PARTY_SECONDS, TALL, isFruit, type Item, type Kind } from "./rules";
import type { Session, SessionEvent } from "./session";

type Image = Phaser.GameObjects.Image;
type Piece = { image: Image; vx: number; vy: number; spin: number; drip: number; juice: readonly string[] };
type Swipe = Point & { at: number };

const TRAIL_SECONDS = 0.16;
const PIECE_GRAVITY = 15;

class FruitScene extends BoardScene {
  private unit = 0;
  private back!: Image;
  private images = new Map<Item, Image>();
  private pieces: Piece[] = [];
  private trails = new Map<number, Swipe[]>();
  private blade!: Phaser.GameObjects.Graphics;
  private overlay!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private setHearts!: (count: number) => void;
  private buddy!: Image;
  private buddyMood = { until: 0 };
  private demo: Image | null = null;
  private clock = 0;
  private session: Session;

  constructor(session: Session) {
    super("meyve-dilimle");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("pointerdown", (point, event) => {
      this.game.canvas.setPointerCapture(event.pointerId);
      this.trails.set(event.pointerId, [{ ...point, at: this.clock }]);
      this.session.start();
    });
    this.listen("pointermove", (point, event) => {
      const trail = this.trails.get(event.pointerId);
      if (!trail) return;
      const last = trail.at(-1)!;
      // Duran parmak kesmez.
      if (Math.hypot(point.x - last.x, point.y - last.y) < this.unit * 0.12) return;
      trail.push({ ...point, at: this.clock });
      this.session.slice(last.x / this.unit, this.up(last.y), point.x / this.unit, this.up(point.y));
    });
    const letGo = (_point: Point, event: PointerEvent) => this.trails.delete(event.pointerId);
    this.listen("pointerup", letGo);
    this.listen("pointercancel", letGo);
  }

  private up(y: number) {
    return (this.scale.height - y) / this.unit;
  }

  protected build() {
    const { width, height } = this.scale;
    this.unit = height / TALL;
    this.session.wide = width / this.unit;
    this.images.clear();
    this.pieces = [];
    this.trails.clear();
    this.back = this.add.image(0, 0, this.stageKey()).setOrigin(0).setDepth(0);
    this.blade = this.add.graphics().setDepth(40);
    this.overlay = this.add.graphics().setDepth(45);
    const size = Math.min(width / 10, height / 14);
    this.scoreText = this.label(width / 2, height * 0.06, "0", size * 1.5, { color: "#ffffff" }).setDepth(51).setStroke("#23285c", size * 0.26);
    this.setHearts = this.addHearts(size * 0.8, height * 0.055, size * 0.8, HEARTS);
    this.setHearts(this.session.hearts);
    this.buddy = this.add.image(width - size * 1.1, height * 0.075, this.buddyTexture(size * 0.62, "happy")).setOrigin(...BUDDY_ORIGIN).setDepth(51);
    this.hint = this.label(width / 2, height * 0.3, "", size * 1.15, { color: "#ffffff" }).setDepth(60).setAlign("center");
    this.hint.setStroke("#23285c", size * 0.24).setWordWrapWidth(width * 0.86);
    const ready = this.session.status.phase === "ready";
    this.hint.setText(ready ? "Kaydır, meyveyi dilimle!\nSoğana dokunma!" : "");
    this.demo = ready ? this.add.image(width / 2, height * 0.58, this.wholeKey("karpuz", 1.5)).setDepth(10) : null;
    this.draw();
  }

  private stageKey() {
    const { width, height } = this.scale;
    const index = this.session.stage % STAGES.length;
    return this.texture(`stage-${index}-${width}-${height}`, width, height, (ctx) => drawStage(ctx, width, height, index));
  }

  private wholeKey(kind: Kind, r: number) {
    return this.unitTexture(`whole-${kind}`, this.unit * r, 2.6, 3, 1.3, 1.6, (ctx) => drawWhole(ctx, kind));
  }

  update(_time: number, delta: number) {
    const seconds = Math.min(delta, 50) / 1000;
    this.clock += seconds;
    this.session.update(delta / 1000);
    this.movePieces(seconds * (this.session.freeze > 0 ? 0.5 : 1));
    this.draw();
  }

  private movePieces(seconds: number) {
    const { unit } = this;
    this.pieces = this.pieces.filter((piece) => {
      const { image } = piece;
      piece.vy += PIECE_GRAVITY * unit * seconds;
      image.x += piece.vx * seconds;
      image.y += piece.vy * seconds;
      image.rotation += piece.spin * seconds;
      piece.drip -= seconds;
      if (piece.drip < 0 && !this.calm && image.y < this.scale.height) {
        piece.drip = 0.07;
        this.burst(image.x, image.y, piece.juice, 1, unit * 0.09, { up: -unit * 0.4, depth: 14 });
      }
      if (image.y < this.scale.height + unit * 2) return true;
      image.destroy();
      return false;
    });
  }

  private draw() {
    const { session, unit, images } = this;
    const { width, height } = this.scale;
    const seen = new Set<Item>(session.items);
    for (const item of session.items) {
      let image = images.get(item);
      if (!image) {
        image = this.add.image(0, 0, this.wholeKey(item.kind, item.r)).setOrigin(0.5, 1.6 / 3).setDepth(item.kind === "sogan" ? 21 : 20);
        images.set(item, image);
      }
      image.setPosition(item.x * unit, height - item.y * unit);
      // Soğanın yüzü görünsün diye dönmez, sallanır.
      image.setRotation(item.kind === "sogan" ? Math.sin(item.angle * 2) * 0.35 : item.angle);
    }
    for (const [item, image] of images) {
      if (seen.has(item)) continue;
      image.destroy();
      images.delete(item);
    }
    if (this.demo && !this.calm) this.demo.setRotation(Math.sin(this.clock * 2) * 0.2).setScale(1 + Math.sin(this.clock * 4) * 0.04);

    this.drawBlade();
    this.drawPowers(width, height);
    const score = formatScore(session.score);
    if (this.scoreText.text !== score) {
      this.scoreText.setText(score);
      if (!this.calm) {
        this.tweens.killTweensOf(this.scoreText);
        this.tweens.add({ targets: this.scoreText, scale: { from: 1.25, to: 1 }, duration: 180 });
      }
    }
    if (this.buddyMood.until > 0 && this.clock > this.buddyMood.until) this.setBuddy("happy", 0);
  }

  private setBuddy(mood: "happy" | "wow" | "sad", seconds: number) {
    const size = Math.min(this.scale.width / 10, this.scale.height / 14) * 0.62;
    this.buddy.setTexture(this.buddyTexture(size, mood));
    this.buddyMood.until = seconds > 0 ? this.clock + seconds : 0;
    if (this.calm || seconds === 0) return;
    this.tweens.killTweensOf(this.buddy);
    this.tweens.add({ targets: this.buddy, scaleX: { from: 1.25, to: 1 }, scaleY: { from: 0.75, to: 1 }, duration: 320, ease: "Back.easeOut" });
  }

  /** Parmağın izi: ucu ince, ortası kalın parlak bıçak */
  private drawBlade() {
    const { blade, clock, unit, session } = this;
    blade.clear();
    const party = session.party > 0;
    for (const [id, trail] of this.trails) {
      const fresh = trail.filter(({ at }, i) => clock - at < TRAIL_SECONDS || i === trail.length - 1);
      this.trails.set(id, fresh);
      if (fresh.length < 2) continue;
      for (const [size, color, alpha] of [[0.24, party ? 0xffc928 : 0x7fd8ff, 0.55], [0.13, 0xffffff, 1]] as const) {
        const [left, right]: [Point[], Point[]] = [[], []];
        fresh.forEach(({ x, y }, i) => {
          const from = fresh[Math.max(0, i - 1)];
          const to = fresh[Math.min(fresh.length - 1, i + 1)];
          const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
          const thick = (unit * size * i) / (fresh.length - 1);
          const [nx, ny] = [(-(to.y - from.y) / length) * thick, ((to.x - from.x) / length) * thick];
          left.push({ x: x + nx, y: y + ny });
          right.unshift({ x: x - nx, y: y - ny });
        });
        blade.fillStyle(color, alpha).fillPoints(toShape([...left, ...right]), true);
        const tip = fresh.at(-1)!;
        blade.fillCircle(tip.x, tip.y, unit * size);
      }
    }
  }

  /** Buz ve şölen süresince kenarlar renklenir, altta kalan süre görünür. */
  private drawPowers(width: number, height: number) {
    const { overlay, session, unit, clock } = this;
    overlay.clear();
    const bar = (left: number, color: number) => {
      const w = width * 0.6;
      overlay.fillStyle(0x23285c, 0.6).fillRoundedRect((width - w) / 2, height * 0.125, w, unit * 0.22, unit * 0.11);
      overlay.fillStyle(color, 1).fillRoundedRect((width - w) / 2, height * 0.125, Math.max(unit * 0.22, w * left), unit * 0.22, unit * 0.11);
    };
    if (session.freeze > 0) {
      overlay.fillStyle(0x8fe3ff, 0.16).fillRect(0, 0, width, height);
      overlay.fillStyle(0xe8fbff, 0.85);
      for (let i = 0; i < 14; i++) {
        const long = unit * (0.5 + ((i * 7) % 5) * 0.22);
        const x = (i / 13) * width;
        overlay.fillTriangle(x - unit * 0.28, 0, x + unit * 0.28, 0, x, long);
        overlay.fillTriangle(x - unit * 0.28, height, x + unit * 0.28, height, x, height - long * 0.8);
      }
      bar(session.freeze / FREEZE_SECONDS, 0x8fe3ff);
    } else if (session.party > 0) {
      const colors = [0xff4d8d, 0xffc928, 0x5cc46b, 0x4fb8ff];
      for (let i = 0; i < 4; i++) {
        const glow = this.calm ? 0.2 : 0.13 + 0.12 * Math.sin(clock * 10 + i * 1.6);
        const lean = (this.calm ? 0 : Math.sin(clock * 2.4 + i)) * width * 0.3;
        const x = (width * (i + 0.5)) / 4;
        overlay.fillStyle(colors[i], glow).fillTriangle(x, 0, x + lean - width * 0.2, height, x + lean + width * 0.2, height);
      }
      bar(session.party / PARTY_SECONDS, 0xffc928);
    }
  }

  /** Meyve ikiye ayrılır, suyu saçılır ve duvarda leke kalır. */
  private split(item: Item, angle: number) {
    const { unit } = this;
    const [x, y] = [item.x * unit, this.scale.height - item.y * unit];
    const { juice } = LOOKS[item.kind];
    const size = unit * item.r;
    const splat = this.add
      .image(x, y, this.unitTexture(`splat-${item.kind}-${item.id % 3}`, size, 3, 3, 1.5, 1.5, (ctx) => drawSplat(ctx, juice[0], item.id % 3)))
      .setDepth(5)
      .setAlpha(0.6)
      .setRotation(item.angle);
    if (!this.calm) this.tweens.add({ targets: splat, scale: { from: 0.3, to: 1.15 }, duration: 160, ease: "Back.easeOut" });
    this.tweens.add({ targets: splat, alpha: 0, y: y + unit * 0.4, delay: 500, duration: 1500, onComplete: () => splat.destroy() });
    const key = this.unitTexture(`half-${item.kind}`, size, 2.2, 1.6, 1.1, 0.45, (ctx) => drawHalf(ctx, item.kind));
    // Ekranda y aşağı doğrudur; bıçağın açısı ters çevrilir.
    const cut = -angle;
    for (const side of [1, -1]) {
      const image = this.add.image(x, y, key).setOrigin(0.5, 0.45 / 1.6).setRotation(cut + (side === 1 ? 0 : Math.PI)).setDepth(18);
      this.pieces.push({
        image,
        vx: item.vx * unit * 0.6 + Math.cos(cut + (side * Math.PI) / 2) * unit * 2.4,
        vy: -item.vy * unit * 0.4 + Math.sin(cut + (side * Math.PI) / 2) * unit * 2.4 - unit * 1.2,
        spin: side * (1.5 + Math.random() * 2.5),
        drip: 0.05,
        juice,
      });
    }
    this.burst(x, y, [...juice, "#ffffff"], 16, unit * 0.14, { up: -unit * 0.5 });
    if (this.calm) return;
    const shine = this.add.rectangle(x, y, size * 4.2, size * 0.13, 0xffffff, 1).setRotation(cut).setDepth(42);
    this.tweens.add({ targets: shine, scaleX: 0.2, scaleY: 0, alpha: 0, duration: 200, onComplete: () => shine.destroy() });
  }

  private handleSession = (event: SessionEvent) => {
    const { session, unit } = this;
    const { width, height } = this.scale;
    const place = (item: { x: number; y: number }) => ({ x: item.x * unit, y: height - item.y * unit });
    if (event.type === "phase") {
      if (session.status.phase === "ready") return this.rebuild();
      if (session.status.phase === "playing") {
        this.hint.setText("");
        if (this.demo) {
          const { x, y } = this.demo;
          this.split({ id: 0, kind: "karpuz", x: x / unit, y: this.up(y), vx: 0, vy: 0, angle: 0, spin: 0, r: 1.5 }, 0.3);
          this.demo.destroy();
          this.demo = null;
        }
        return playSound("slice");
      }
      this.setHearts(0);
      this.setBuddy("sad", 60);
      playSound("wrong");
      vibrate([60, 40, 120]);
      this.floatText(width / 2, height * 0.42, "Meyveler bitti!", unit * 1.1);
      if (this.calm) return;
      this.cameras.main.shake(300, 0.012);
      // Havada kalanlar dökülür.
      for (const item of session.items) {
        const { x, y } = place(item);
        const image = this.add.image(x, y, this.wholeKey(item.kind, item.r)).setOrigin(0.5, 1.6 / 3).setRotation(item.angle).setDepth(18);
        this.pieces.push({ image, vx: item.vx * unit, vy: 0, spin: item.spin, drip: 99, juice: [] });
      }
      session.items = [];
      return;
    }
    if (event.type === "toss") {
      const { x } = place(event.item);
      if (!this.calm) this.burst(x, height, ["#ffffff"], 3, unit * 0.1, { up: unit * 0.8, depth: 6 });
      return;
    }
    if (event.type === "cut") {
      const { item, angle, points } = event;
      const { x, y } = place(item);
      this.split(item, angle);
      playSound("slice");
      vibrate(10);
      if (points > 1) this.floatText(x, y - unit * 0.7, `+${points}`, unit * 0.6, isFruit(item.kind) ? "#ffffff" : "#ffde6b");
      return;
    }
    if (event.type === "combo") {
      const { x, y } = place(event);
      playSound("complete");
      this.setBuddy("wow", 0.9);
      this.floatText(x, y - unit * 1.3, `Kombo ×${event.count}! +${event.count}`, unit * 0.95, "#ffde6b");
      return this.burst(x, y, paletteColors, 6 * event.count, unit * 0.14);
    }
    if (event.type === "freeze") {
      playSound("complete");
      this.flash(0xbff0ff, 0.7, 400);
      return this.floatText(width / 2, height * 0.3, "Dondu!", unit * 1.4, "#bff6ff");
    }
    if (event.type === "party") {
      playSound("win");
      this.confetti(paletteColors);
      this.setBuddy("wow", PARTY_SECONDS);
      return this.floatText(width / 2, height * 0.3, "Meyve şöleni!", unit * 1.3, "#ffde6b");
    }
    if (event.type === "stage") {
      const old = this.back.setDepth(1);
      this.back = this.add.image(0, 0, this.stageKey()).setOrigin(0).setDepth(0);
      this.tweens.add({ targets: old, alpha: 0, duration: this.calm ? 1 : 700, onComplete: () => old.destroy() });
      this.setHearts(session.hearts);
      playSound("win");
      this.confetti(paletteColors);
      return this.floatText(width / 2, height * 0.24, `${formatScore(session.stage * 100)} puan!`, unit * 1.3, "#ffde6b");
    }
    // Soğan kesildi veya meyve kaçtı
    const { x, y } = place(event.item);
    this.setHearts(session.hearts);
    this.setBuddy("sad", 1.6);
    playSound("wrong");
    vibrate([50, 30, 50]);
    if (event.type === "miss") {
      const mark = this.add
        .image(x, height - unit * 0.7, this.unitTexture("broken", unit, 1.4, 1.4, 0.7, 0.7, (ctx) => {
          path(ctx, heart(0, 0, 0.5), "#ff4d6a");
          path(ctx, "M.05 -.4L-.12 -.1L.12 .08L-.04 .45", "#ffffff", 0.12);
        }))
        .setDepth(46);
      this.tweens.add({ targets: mark, y: height - unit * 1.6, alpha: 0, delay: 250, duration: 650, onComplete: () => mark.destroy() });
      return;
    }
    this.split(event.item, 0.6);
    this.flash(0xe2c4f0, 0.75, 700);
    this.floatText(x, y - unit * 0.9, "Soğan! Gözüm yandı!", unit * 0.8, "#f0d0ff");
    if (this.calm) return;
    this.cameras.main.shake(220, 0.012);
    // Ekrandan gözyaşı süzülür.
    for (let i = 0; i < 9; i++) {
      const tear = this.add.ellipse(((i + 0.5) / 9) * width, -unit * Math.random(), unit * 0.28, unit * 0.5, 0x8fe3ff, 0.75).setDepth(47);
      this.tweens.add({ targets: tear, y: height + unit, scaleY: 1.7, delay: Math.random() * 350, duration: 900 + Math.random() * 500, ease: "Quad.easeIn", onComplete: () => tear.destroy() });
    }
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new FruitScene(session));

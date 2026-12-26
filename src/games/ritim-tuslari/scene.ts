import type * as Phaser from "phaser";
import { formatScore } from "@/lib/score";
import { playNote, playSound, vibrate } from "@/lib/sound";
import { BUDDY_ORIGIN, BoardScene, startGame, toNumber } from "../kit";
import { box, circle, fade, path, star, type Ctx } from "../draw";
import { paletteColors } from "../palette";
import { BELOW, HEARTS, LANES, VIEW_ROWS, isLong, type Tile } from "./rules";
import type { Session, SessionEvent } from "./session";

type Image = Phaser.GameObjects.Image;

/** Turlar ilerledikçe değişen gökyüzü: üst, alt, sütun ışığı */
const SKIES = [
  ["#3a2a8c", "#ff7eb3", "#ffd1e8"],
  ["#0f3d7a", "#37c0d0", "#c9fbff"],
  ["#7a1f5c", "#ff9440", "#ffe3a3"],
  ["#14532d", "#a6e07a", "#efffd1"],
  ["#1b1650", "#8a55d7", "#e2ccff"],
];
const LANE_COLORS = [
  ["#ff4d8d", "#b3124f"],
  ["#ffb52e", "#c26a00"],
  ["#2fc6e0", "#0b7390"],
  ["#8f6bff", "#4a28b8"],
];
const GRADES = { perfect: ["Mükemmel!", "#ffde6b"], great: ["Harika!", "#9dffb0"], good: ["İyi", "#ffffff"] } as const;
const KEYS = ["d", "f", "j", "k"];

class RhythmScene extends BoardScene {
  private row = 0;
  private lane = 0;
  private lineY = 0;
  private sky!: Image;
  private lines!: Phaser.GameObjects.Graphics;
  private glow!: Phaser.GameObjects.Graphics;
  private images = new Map<Tile, Image>();
  private notes: { image: Image; speed: number; sway: number }[] = [];
  private dancer!: Image;
  private scoreText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private gradeText!: Phaser.GameObjects.Text;
  private setHearts!: (count: number) => void;
  /** Dokunulan sütunların parlaklığı */
  private beams = [0, 0, 0, 0];
  private wrongs = [0, 0, 0, 0];
  private pulse = 0;
  private clock = 0;
  private skyIndex = 0;
  private fingers = new Map<number | string, Tile>();
  private session: Session;

  constructor(session: Session) {
    super("ritim-tuslari");
    this.session = session;
  }

  protected start() {
    const { session } = this;
    this.onCleanUp(session.subscribe(this.handleSession));
    const press = (id: number | string, lane: number) => {
      if (session.status.phase !== "playing") return;
      this.beams[lane] = 1;
      const tile = session.press(lane);
      if (tile) this.fingers.set(id, tile);
    };
    const letGo = (id: number | string) => {
      const tile = this.fingers.get(id);
      this.fingers.delete(id);
      if (tile) session.release(tile);
    };
    this.listen("pointerdown", ({ x }, event) => {
      this.game.canvas.setPointerCapture(event.pointerId);
      press(event.pointerId, Math.max(0, Math.min(LANES - 1, Math.floor(x / this.lane))));
    });
    this.listen("pointerup", (_point, event) => letGo(event.pointerId));
    this.listen("pointercancel", (_point, event) => letGo(event.pointerId));
    const laneOf = (event: KeyboardEvent) => {
      const letter = KEYS.indexOf(event.key.toLowerCase());
      return letter >= 0 ? letter : ["1", "2", "3", "4"].indexOf(event.key);
    };
    this.listenKeys((event) => {
      const lane = laneOf(event);
      if (lane >= 0 && !event.repeat) press(event.key.toLowerCase(), lane);
    });
    const keyUp = (event: KeyboardEvent) => letGo(event.key.toLowerCase());
    window.addEventListener("keyup", keyUp);
    this.onCleanUp(() => window.removeEventListener("keyup", keyUp));
  }

  protected build() {
    const { width, height } = this.scale;
    this.row = height / VIEW_ROWS;
    this.lane = width / LANES;
    this.lineY = height - BELOW * this.row;
    this.images.clear();
    this.skyIndex = this.session.round % SKIES.length;
    this.sky = this.add.image(0, 0, this.skyKey()).setOrigin(0).setDepth(0);
    const size = Math.min(width / 10, height / 14);
    this.notes = Array.from({ length: this.calm ? 0 : 12 }, (_, i) => ({
      image: this.add
        .image(((i * 83) % 100) * width * 0.01, ((i * 37) % 100) * height * 0.01, this.unitTexture(`note-${i % 3}`, size * (0.6 + (i % 4) * 0.22), 1.2, 1.2, 0.6, 0.6, (ctx) => drawFloating(ctx, i % 3)))
        .setDepth(2)
        .setAlpha(0.35),
      speed: 0.4 + (i % 5) * 0.16,
      sway: i,
    }));
    this.lines = this.add.graphics().setDepth(3);
    this.glow = this.add.graphics().setDepth(12);
    this.scoreText = this.label(width / 2, height * 0.06, "0", size * 1.5, { color: "#ffffff" }).setDepth(51).setStroke("#23285c", size * 0.26);
    this.comboText = this.label(width / 2, height * 0.14, "", size * 0.75, { color: "#ffde6b" }).setDepth(51).setStroke("#23285c", size * 0.16);
    this.gradeText = this.label(width / 2, height * 0.42, "", size * 1.25, { color: "#ffffff" }).setDepth(52).setStroke("#23285c", size * 0.24).setAlpha(0);
    this.setHearts = this.addHearts(size * 0.8, height * 0.055, size * 0.8, HEARTS);
    this.setHearts(this.session.hearts);
    this.dancer = this.add.image(width - size * 1.1, height * 0.075, this.buddyTexture(size * 0.62, "happy")).setOrigin(...BUDDY_ORIGIN).setDepth(51);
    this.draw();
  }

  private skyKey() {
    const { width, height } = this.scale;
    const [top, bottom, light] = SKIES[this.skyIndex];
    return this.texture(`sky-${this.skyIndex}-${width}-${height}`, width, height, (ctx) => {
      ctx.fillStyle = fade(ctx, 0, height, top, top, bottom);
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = light;
      for (let i = 0; i < 46; i++) {
        ctx.globalAlpha = 0.15 + (i % 5) * 0.12;
        star(ctx, ((i * 61) % 100) * width * 0.01, ((i * 29) % 71) * height * 0.01, width * (0.004 + (i % 4) * 0.002), light, 4, 0.35);
      }
      // Ufukta tepeler ve ışık
      ctx.globalAlpha = 0.3;
      circle(ctx, width / 2, height * 1.02, width * 0.62, light);
      ctx.globalAlpha = 0.22;
      circle(ctx, width / 2, height * 1.02, width * 0.86, light);
      ctx.globalAlpha = 1;
    });
  }

  update(_time: number, delta: number) {
    const seconds = Math.min(delta, 50) / 1000;
    this.clock += seconds;
    this.session.update(delta / 1000);
    this.pulse = Math.max(0, this.pulse - seconds * 3.2);
    for (let i = 0; i < LANES; i++) {
      this.beams[i] = Math.max(0, this.beams[i] - seconds * 4.5);
      this.wrongs[i] = Math.max(0, this.wrongs[i] - seconds * 2.6);
    }
    const { height } = this.scale;
    for (const { image, speed, sway } of this.notes) {
      image.y -= speed * this.row * seconds;
      image.x += Math.sin(this.clock + sway) * this.row * 0.1 * seconds;
      image.setRotation(Math.sin(this.clock * 1.4 + sway) * 0.35);
      if (image.y < -this.row) image.y = height + this.row * 0.4;
    }
    this.draw();
  }

  private tileImage(tile: Tile): Image {
    const old = this.images.get(tile);
    if (old) return old;
    const [w, h] = [this.lane * 0.94, tile.rows * this.row - this.row * 0.05];
    const key = this.texture(`tile-${tile.lane}-${tile.rows}-${Math.round(w)}-${Math.round(h)}`, w, h, (ctx) => drawTile(ctx, w, h, this.row, tile));
    const image = this.add.image((tile.lane + 0.5) * this.lane, 0, key).setOrigin(0.5, 1).setDepth(6);
    this.images.set(tile, image);
    return image;
  }

  private yOf(row: number) {
    return this.lineY - (row - this.session.position) * this.row;
  }

  private draw() {
    const { width, height } = this.scale;
    const { session, lines, glow, row, lane, lineY } = this;
    const { next } = session;
    const playing = session.status.phase === "playing";
    lines.clear();
    for (let i = 0; i < LANES; i++) {
      lines.fillStyle(0xffffff, i % 2 ? 0.05 : 0.11).fillRect(i * lane, 0, lane, height);
      // Dokununca sütundan yukarı ışık çıkar.
      const beam = this.beams[i];
      for (let step = 0; beam > 0 && step < 6; step++) {
        lines.fillStyle(toNumber(LANE_COLORS[i][0]), beam * 0.13).fillRect(i * lane, step * height * 0.13, lane, height - step * height * 0.13);
      }
      if (this.wrongs[i] > 0) lines.fillStyle(0xff2b4e, this.wrongs[i] * 0.7).fillRect(i * lane, 0, lane, height);
    }
    lines.lineStyle(Math.max(1, lane * 0.012), 0xffffff, 0.35);
    for (let i = 1; i < LANES; i++) lines.lineBetween(i * lane, 0, i * lane, height);
    const thick = row * (0.05 + this.pulse * 0.05);
    lines.fillStyle(0xffffff, 0.3 + this.pulse * 0.25).fillRect(0, lineY - thick * 2, width, thick * 4);
    lines.fillStyle(0xffffff, 0.95).fillRect(0, lineY - thick / 2, width, thick);

    glow.clear();
    const seen = new Set<Tile>();
    for (const tile of session.tiles) {
      const y = this.yOf(tile.start);
      if (y - tile.rows * row > height + row * 0.2 || y < -row * 0.2 || tile.state === "done") continue;
      seen.add(tile);
      const image = this.tileImage(tile);
      const breathe = tile === next && playing && !this.calm ? 1 + Math.sin(this.clock * 9) * 0.018 : 1;
      image.setPosition((tile.lane + 0.5) * lane, y).setScale(breathe).setAlpha(tile.state === "missed" ? 0.35 : 1);
      if (tile.state === "held") this.drawHold(tile, y);
    }
    for (const [tile, image] of this.images) {
      if (seen.has(tile)) continue;
      image.destroy();
      this.images.delete(tile);
    }

    const score = formatScore(session.score);
    if (this.scoreText.text !== score) this.scoreText.setText(score);
    this.comboText.setText(session.combo >= 5 ? `${session.combo} seri` : "");
    this.poseDancer();
  }

  /** Basılı tutulan tuş alttan dolar, ucunda ışık yanar. */
  private drawHold(tile: Tile, y: number) {
    const { glow, lane, row } = this;
    const kept = this.session.held.get(tile) ?? 0;
    const x = tile.lane * lane + lane * 0.03;
    const top = y - Math.min(tile.rows, kept + 0.6) * row;
    glow.fillStyle(0xffffff, 0.45).fillRoundedRect(x, top, lane * 0.94, y - top, lane * 0.12);
    const r = lane * (0.24 + (this.calm ? 0 : Math.sin(this.clock * 22) * 0.04));
    glow.fillStyle(0xfff3b0, 0.5).fillCircle(x + lane * 0.47, top, r * 1.5);
    glow.fillStyle(0xffffff, 1).fillCircle(x + lane * 0.47, top, r * 0.75);
    if (!this.calm && Math.random() < 0.35) this.burst(x + lane * 0.47, top, ["#fff3b0", LANE_COLORS[tile.lane][0]], 1, lane * 0.06, { up: row * 0.4 });
  }

  private poseDancer() {
    const { session, dancer } = this;
    const size = dancer.displayWidth / dancer.scaleX;
    const beat = this.calm || session.status.phase !== "playing" ? 0 : Math.abs(Math.sin(session.position * Math.PI * 0.5));
    dancer
      .setPosition(this.scale.width - size * 0.6, this.scale.height * 0.085 - beat * size * 0.12)
      .setScale(1 + (1 - beat) * 0.08, 1 - (1 - beat) * 0.1)
      .setRotation(this.calm ? 0 : Math.sin(session.position * Math.PI * 0.5) * 0.22);
  }

  private showGrade(text: string, color: string) {
    const { gradeText } = this;
    this.tweens.killTweensOf(gradeText);
    gradeText.setText(text).setColor(color).setAlpha(1).setScale(1);
    if (!this.calm) this.tweens.add({ targets: gradeText, scale: { from: 1.35, to: 1 }, duration: 140, ease: "Quad.easeOut" });
    this.tweens.add({ targets: gradeText, alpha: 0, delay: 260, duration: 240 });
  }

  /** Çalınan tuş parlayıp büyüyerek kaybolur. */
  private popTile(tile: Tile) {
    const { lane, row } = this;
    const [x, y] = [(tile.lane + 0.5) * lane, this.yOf(tile.start + 0.5)];
    const colors = [...LANE_COLORS[tile.lane], "#ffffff"];
    this.ripple(x, y, lane * 0.42, 0xffffff);
    this.burst(x, y, colors, 10, lane * 0.07, { up: row * 0.25 });
    if (this.calm) return;
    const ghost = this.add.rectangle(x, y, lane * 0.94, row * 0.95, 0xffffff, 0.9).setDepth(20);
    this.tweens.add({ targets: ghost, scaleX: 1.25, scaleY: 0.2, alpha: 0, duration: 220, ease: "Quad.easeOut", onComplete: () => ghost.destroy() });
  }

  private handleSession = (event: SessionEvent) => {
    const { session, lane, lineY } = this;
    const { width, height } = this.scale;
    if (event.type === "phase") {
      this.fingers.clear();
      if (session.status.phase !== "over") return this.rebuild();
      this.setHearts(0);
      playSound("wrong");
      vibrate([60, 40, 120]);
      this.showGrade("Ezgi bitti!", "#ff9b8f");
      this.dancer.setTexture(this.buddyTexture(Math.min(width / 10, height / 14) * 0.62, "sad"));
      if (this.calm) return;
      this.cameras.main.shake(260, 0.012);
      // Kalan tuşlar dökülür.
      for (const image of this.images.values()) {
        const ghost = this.add.image(image.x, image.y - image.displayHeight / 2, image.texture.key).setDepth(20);
        this.tweens.add({ targets: ghost, y: height * 1.4, angle: Math.random() * 120 - 60, delay: Math.random() * 180, duration: 750, ease: "Quad.easeIn", onComplete: () => ghost.destroy() });
      }
      session.tiles = [];
      return;
    }
    if (event.type === "round") {
      this.skyIndex = session.round % SKIES.length;
      const old = this.sky.setDepth(0.5);
      this.sky = this.add.image(0, 0, this.skyKey()).setOrigin(0).setDepth(0);
      this.tweens.add({ targets: old, alpha: 0, duration: this.calm ? 1 : 900, onComplete: () => old.destroy() });
      playSound("win");
      this.confetti(paletteColors);
      return this.floatText(width / 2, height * 0.32, `Tur ${session.round + 1}: Daha hızlı!`, lane * 0.36, "#ffde6b");
    }
    if (event.type === "hit") {
      const { tile, grade } = event;
      playNote(tile.midi, tile.length / session.speed);
      vibrate(10);
      this.pulse = 1;
      if (!isLong(tile)) this.popTile(tile);
      const [text, color] = GRADES[grade];
      this.showGrade(text, color);
      if (session.combo % 25 === 0) {
        this.floatText(width / 2, height * 0.3, `${session.combo} seri! +10`, lane * 0.36, "#ffde6b");
        this.burst(width / 2, height * 0.3, paletteColors, 26, lane * 0.08);
      }
      if (!this.calm) {
        this.tweens.killTweensOf(this.scoreText);
        this.tweens.add({ targets: this.scoreText, scale: { from: 1.18, to: 1 }, duration: 160 });
      }
      return;
    }
    if (event.type === "hold") {
      const x = (event.tile.lane + 0.5) * lane;
      const y = this.yOf(event.tile.start + event.tile.rows);
      this.burst(x, y, [LANE_COLORS[event.tile.lane][0], "#ffffff", "#ffde6b"], event.full ? 20 : 6, lane * 0.08);
      if (event.full) this.floatText(x, Math.max(height * 0.2, y), `+${event.points}`, lane * 0.32, "#ffde6b");
      return;
    }
    const wrongLane = event.type === "wrong" ? event.lane : event.tile.lane;
    this.wrongs[wrongLane] = 1;
    this.setHearts(session.hearts);
    playSound("wrong");
    vibrate(60);
    if (!this.calm) this.cameras.main.shake(140, 0.008);
    this.floatText((wrongLane + 0.5) * lane, lineY - lane * 0.4, event.type === "wrong" ? "Yanlış!" : "Kaçtı!", lane * 0.3, "#ffd0d8");
  };
}

function drawFloating(ctx: Ctx, kind: number) {
  if (kind === 2) return star(ctx, 0, 0, 0.42, "#ffffff");
  circle(ctx, -0.2, 0.3, 0.17, "#ffffff");
  if (kind === 1) {
    circle(ctx, 0.32, 0.22, 0.17, "#ffffff");
    return path(ctx, "M-.07 .3V-.38L.45 -.46V.22", "#ffffff", 0.1);
  }
  path(ctx, "M-.07 .3V-.45Q.02 -.2 .28 -.15", "#ffffff", 0.1);
}

function drawTile(ctx: Ctx, w: number, h: number, row: number, tile: Tile) {
  const [light, dark] = LANE_COLORS[tile.lane];
  const r = w * 0.12;
  box(ctx, 0, 0, w, h, r, dark);
  ctx.fillStyle = fade(ctx, 0, h, light, light, dark);
  ctx.beginPath();
  ctx.roundRect(w * 0.03, w * 0.03, w * 0.94, h - w * 0.13, r * 0.9);
  ctx.fill();
  box(ctx, w * 0.09, w * 0.08, w * 0.82, Math.min(h * 0.16, w * 0.16), r * 0.7, "rgb(255 255 255 / 0.38)");
  const centerY = h - row * 0.5;
  if (tile.rows > 1) {
    // Uzun tuşun ortasında yukarı uzanan ip
    box(ctx, w * 0.46, w * 0.42, w * 0.08, centerY - w * 0.42, w * 0.04, "rgb(255 255 255 / 0.75)");
    circle(ctx, w / 2, w * 0.42, w * 0.09, "#ffffff");
  }
  circle(ctx, w / 2, centerY, w * 0.23, "rgb(255 255 255 / 0.28)");
  circle(ctx, w / 2, centerY, w * 0.15, "#ffffff");
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new RhythmScene(session));

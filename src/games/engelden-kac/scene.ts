import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import { BoardScene, startGame, toNumber } from "../kit";
import { paletteColors } from "../palette";
import { RADIUS, type Obstacle } from "./rules";
import type { Session, SessionEvent } from "./session";

/** Ekranda görünen genişlik, bilye çapı cinsinden. */
const VIEW_WIDTH = 12.5;
const RUNNER_X = 2.2;
const RETRY_WAIT_MS = 350;

class RunnerScene extends BoardScene {
  private unit = 0;
  private ground = 0;
  private world!: Phaser.GameObjects.Graphics;
  private ball!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Text;
  private crashedAt = 0;
  private session: Session;

  constructor(session: Session) {
    super("engelden-kac");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("pointerdown", () => this.tap());
    this.listenKeys((event) => {
      if (event.repeat || (event.key !== " " && event.key !== "ArrowUp")) return;
      event.preventDefault();
      this.tap();
    });
  }

  private tap() {
    // Çarpma anındaki aceleci dokunuş yeni denemeyi başlatmasın.
    if (this.session.status.phase === "crashed" && this.time.now - this.crashedAt < RETRY_WAIT_MS) return;
    this.session.tap();
  }

  protected build() {
    const { width, height } = this.scale;
    this.unit = Math.min(width / VIEW_WIDTH, height / 8);
    this.ground = height * 0.78;
    this.world = this.add.graphics();
    this.ball = this.add
      .image(RUNNER_X * this.unit, 0, this.runnerTexture())
      .setDepth(2);
    this.hint = this.label(width / 2, height * 0.3, "", this.unit * 1.05).setDepth(3).setAlign("center");
    this.updateHint();
    this.draw();
  }

  /** Dönüşü belli olsun diye bilyenin üstünde yıldız vardır. */
  private runnerTexture() {
    const size = Math.ceil(this.unit * RADIUS * 2);
    const base = this.ballTexture(paletteColors[0], size);
    const key = `runner-${size}`;
    return this.texture(key, size, size, (ctx) => {
      ctx.drawImage(this.textures.get(base).getSourceImage() as HTMLCanvasElement, 0, 0);
      ctx.translate(size / 2, size / 2);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const radius = size * (i % 2 === 0 ? 0.3 : 0.13);
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.fill();
    });
  }

  update(_time: number, delta: number) {
    if (this.session.status.phase !== "running") return;
    this.session.update(delta / 1000);
    this.draw();
  }

  private toScreen(x: number) {
    return (x - this.session.runner.x + RUNNER_X) * this.unit;
  }

  private draw() {
    const { runner, course } = this.session;
    const { width, height } = this.scale;
    const { unit, ground, world } = this;
    const line = Math.max(2, unit * 0.06);
    world.clear();

    // Zemin bir cetveldir; çizgiler hızı gösterir.
    world.fillStyle(toNumber(this.theme.paperUnder), 1);
    world.fillRect(0, ground, width, height - ground);
    world.fillStyle(toNumber(this.theme.inkSoft), 1);
    world.fillRect(0, ground, width, line);
    const first = Math.floor(runner.x - RUNNER_X);
    for (let mark = first; mark < first + width / unit + 2; mark++) {
      const tall = mark % 5 === 0;
      world.fillRect(this.toScreen(mark), ground, line * 0.7, unit * (tall ? 0.7 : 0.35));
    }

    course.checkpoints.slice(1).forEach((x) => this.drawFlag(x, this.theme.blue));
    this.drawFlag(course.length, this.theme.red);
    for (const obstacle of course.obstacles) {
      const x = this.toScreen(obstacle.x);
      if (x < width && x + obstacle.width * unit > 0) this.drawObstacle(obstacle, x);
    }

    // Üstte parkurun ne kadarının geçildiği
    const barWidth = width * 0.88;
    const barX = (width - barWidth) / 2;
    const barY = height * 0.06;
    const progress = Math.min(1, runner.x / course.length);
    world.fillStyle(toNumber(this.theme.paperUnder), 1);
    world.fillRoundedRect(barX, barY, barWidth, unit * 0.3, unit * 0.15);
    world.fillStyle(toNumber(this.theme.blue), 1);
    if (progress > 0.03) world.fillRoundedRect(barX, barY, barWidth * progress, unit * 0.3, unit * 0.15);
    world.fillStyle(toNumber(this.theme.inkSoft), 1);
    for (const x of course.checkpoints.slice(1)) {
      world.fillRect(barX + (barWidth * x) / course.length, barY - unit * 0.1, line, unit * 0.5);
    }

    this.ball.setPosition(RUNNER_X * unit, ground - (runner.y + RADIUS) * unit);
    this.ball.setRotation(runner.x / RADIUS);
  }

  private drawFlag(at: number, color: string) {
    const x = this.toScreen(at);
    const { unit, ground, world } = this;
    if (x < -unit * 2 || x > this.scale.width + unit) return;
    world.fillStyle(toNumber(this.theme.inkSoft), 1);
    world.fillRect(x, ground - unit * 2.6, unit * 0.1, unit * 2.6);
    world.fillStyle(toNumber(color), 1);
    world.fillTriangle(x + unit * 0.1, ground - unit * 2.6, x + unit * 1.1, ground - unit * 2.2, x + unit * 0.1, ground - unit * 1.8);
  }

  /** Engeller masa üstü eşyalarıdır: silgi, kitap, cetvel, kalem ve asılı kıskaç. */
  private drawObstacle({ kind, y, width, height, color }: Obstacle, x: number) {
    const { unit, ground, world } = this;
    const w = width * unit;
    const h = height * unit;
    const top = ground - (y + height) * unit;
    const main = toNumber(paletteColors[color]);
    const dark = toNumber(this.theme.inkSoft);
    if (kind === "eraser") {
      world.fillStyle(0xf4d9d6, 1).fillRoundedRect(x, top, w, h, h * 0.2);
      world.fillStyle(main, 1).fillRect(x + w * 0.36, top, w * 0.64, h);
    } else if (kind === "book") {
      const books = 3;
      for (let i = 0; i < books; i++) {
        world.fillStyle(toNumber(paletteColors[(color + i * 3) % 8]), 1);
        world.fillRoundedRect(x + (i % 2) * w * 0.06, top + (i * h) / books, w * 0.94, h / books - unit * 0.04, unit * 0.06);
        world.fillStyle(0xffffff, 0.8).fillRect(x + w * 0.76, top + (i + 0.35) * (h / books), w * 0.16, h / books / 4);
      }
    } else if (kind === "ruler") {
      world.fillStyle(0xf2bc1f, 1).fillRoundedRect(x, top, w, h, unit * 0.06);
      world.fillStyle(0x182230, 1);
      for (let i = 1; i < 12; i++) world.fillRect(x + (i * w) / 12, top, unit * 0.04, h * (i % 3 === 0 ? 0.6 : 0.35));
    } else if (kind === "pencil") {
      world.fillStyle(main, 1).fillRect(x, top + h * 0.24, w, h * 0.76);
      world.fillStyle(0xffffff, 0.3).fillRect(x + w * 0.2, top + h * 0.24, w * 0.18, h * 0.76);
      world.fillStyle(0xeac9a0, 1).fillTriangle(x, top + h * 0.24, x + w, top + h * 0.24, x + w / 2, top);
      world.fillStyle(0x182230, 1).fillTriangle(x + w * 0.35, top + h * 0.075, x + w * 0.65, top + h * 0.075, x + w / 2, top);
    } else {
      const bottom = ground - y * unit;
      world.fillStyle(dark, 1).fillRect(x + w / 2 - unit * 0.04, 0, unit * 0.08, bottom - unit * 1.3);
      world.lineStyle(unit * 0.1, dark, 1).strokeCircle(x + w / 2, bottom - unit * 1.35, unit * 0.28);
      world.fillStyle(main, 1).fillRoundedRect(x, bottom - unit * 1.1, w, unit * 1.1, unit * 0.12);
      world.fillStyle(0x000000, 0.2).fillRect(x, bottom - unit * 0.25, w, unit * 0.25);
    }
  }

  private updateHint() {
    const { phase, section } = this.session.status;
    const text = {
      ready: section === 0 ? "Başlamak için dokun" : "Devam etmek için dokun",
      running: "",
      crashed: section === 0 ? "Yeniden denemek için dokun" : "Bayraktan devam etmek için dokun",
      finished: "",
    }[phase];
    this.hint.setText(text).setWordWrapWidth(this.scale.width * 0.8);
  }

  private handleSession = (event: SessionEvent) => {
    const { phase } = this.session.status;
    if (event.type === "jump") playSound("pick");
    else if (event.type === "land") playSound("drop");
    else if (event.type === "checkpoint") playSound("complete");
    else {
      this.updateHint();
      if (phase === "crashed") {
        this.crashedAt = this.time.now;
        playSound("wrong");
        vibrate(40);
        if (!this.calm) this.cameras.main.shake(160, 0.008);
      } else if (phase === "finished") {
        playSound("win");
        vibrate([40, 60, 40]);
        this.confetti(paletteColors);
      }
      this.draw();
    }
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new RunnerScene(session));

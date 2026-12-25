import type * as Phaser from "phaser";
import { levelOf } from "@/lib/level";
import { playSound, vibrate } from "@/lib/sound";
import { BoardScene, startGame, toNumber, type Point } from "../kit";
import { paletteColors } from "../palette";
import { findFree, type Caterpillar } from "./rules";
import type { Session, SessionEvent } from "./session";

const DARK = "#2a1a3e";
/** Gövde boğumları arasındaki uzaklık, kare cinsinden. */
const GAP = 0.5;
const STEP = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];

type Sprite = { parts: Phaser.GameObjects.Image[]; color: string; offset: number };

class CaterpillarScene extends BoardScene {
  private sprites = new Map<number, Sprite>();
  private cell = 0;
  private origin: Point = { x: 0, y: 0 };
  private session: Session;

  constructor(session: Session) {
    super("tirtil-kacisi");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("click", (point) => {
      const index = this.caterpillarAt(point);
      if (index !== null) this.session.tap(index);
    });
  }

  protected build() {
    const { width, height } = this.scale;
    const { garden, gone, status } = this.session;
    this.cell = Math.min((width * 0.95) / garden.width, (height * 0.95) / garden.height);
    this.origin = { x: (width - this.cell * garden.width) / 2, y: (height - this.cell * garden.height) / 2 };

    const pad = this.cell * 0.08;
    const graphics = this.add.graphics();
    graphics.fillStyle(toNumber(this.theme.grass), 0.45);
    graphics.fillRoundedRect(
      this.origin.x - pad, this.origin.y - pad,
      this.cell * garden.width + pad * 2, this.cell * garden.height + pad * 2, this.cell * 0.3,
    );
    graphics.fillStyle(toNumber(this.theme.paper), 0.75);
    for (let i = 0; i < garden.width * garden.height; i++) {
      const { x, y } = this.center(i);
      graphics.fillCircle(x, y, this.cell * 0.09);
    }

    this.sprites.clear();
    const colors = this.pickColors();
    garden.caterpillars.forEach((_, index) => !gone.has(index) && this.addCaterpillar(index, colors[index]));
    // İlk bölümde nereye dokunulacağını oyun gösterir.
    if (!status.started && levelOf(this.session.day) === 1) this.showHint(findFree(garden, gone)[0]);
  }

  private center(cell: number): Point {
    const { width } = this.session.garden;
    return {
      x: this.origin.x + ((cell % width) + 0.5) * this.cell,
      y: this.origin.y + (Math.floor(cell / width) + 0.5) * this.cell,
    };
  }

  private caterpillarAt({ x, y }: Point): number | null {
    const { width, height, caterpillars } = this.session.garden;
    const column = Math.floor((x - this.origin.x) / this.cell);
    const row = Math.floor((y - this.origin.y) / this.cell);
    if (column < 0 || column >= width || row < 0 || row >= height) return null;
    const index = caterpillars.findIndex(({ cells }, i) => !this.session.gone.has(i) && cells.includes(row * width + column));
    return index === -1 ? null : index;
  }

  /** Yan yana duran tırtıllar ayrı renkte olur. */
  private pickColors(): string[] {
    const { width, caterpillars } = this.session.garden;
    const touches = (a: Caterpillar, b: Caterpillar) =>
      a.cells.some((p) =>
        b.cells.some((q) => Math.abs((p % width) - (q % width)) + Math.abs(Math.floor(p / width) - Math.floor(q / width)) === 1),
      );
    const chosen: number[] = [];
    caterpillars.forEach((caterpillar, i) => {
      const near = new Set(chosen.filter((_, other) => touches(caterpillar, caterpillars[other])));
      const order = paletteColors.map((_, step) => (i + step) % paletteColors.length);
      chosen.push(order.find((color) => !near.has(color)) ?? order[0]);
    });
    return chosen.map((color) => paletteColors[color]);
  }

  private addCaterpillar(index: number, color: string) {
    const { cells, direction } = this.session.garden.caterpillars[index];
    const count = Math.round((cells.length - 1) / GAP) + 1;
    const parts = Array.from({ length: count }, (_, i) => {
      const size = this.cell * (i === count - 1 ? 0.5 : i % 2 === 0 ? 0.68 : 0.6);
      return i === 0
        ? this.add.image(0, 0, this.headTexture(color)).setAngle(direction * 90)
        : this.add.image(0, 0, this.ballTexture(color, size));
    });
    // Baş en üstte dursun diye derinlik kuyruktan başa artar.
    parts.forEach((part, i) => part.setDepth(1 + (count - i) * 0.01));
    const sprite = { parts, color, offset: 0 };
    this.sprites.set(index, sprite);
    this.pose(index, sprite);
  }

  /** Baş sağa bakar; antenler ve gözler gidilecek yönü gösterir. */
  private headTexture(color: string) {
    const size = Math.max(8, Math.ceil(this.cell * 1.2));
    return this.texture(`caterpillar-${color}-${size}`, size, size, (ctx) => {
      const circle = (x: number, y: number, r: number, fill: string) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
      };
      ctx.translate(size / 2, size / 2);
      ctx.scale(size / 1.2, size / 1.2);
      ctx.lineCap = "round";
      ctx.strokeStyle = DARK;
      ctx.lineWidth = 0.05;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0.3, side * 0.1);
        ctx.quadraticCurveTo(0.46, side * 0.1, 0.5, side * 0.23);
        ctx.stroke();
        circle(0.5, side * 0.23, 0.055, DARK);
      }
      circle(0, 0, 0.41, color);
      ctx.save();
      ctx.clip();
      circle(-0.12, 0, 0.62, "rgb(0 0 0 / 0.08)");
      ctx.restore();
      for (const side of [-1, 1]) {
        circle(0.14, side * 0.18, 0.15, "#ffffff");
        circle(0.2, side * 0.18, 0.08, DARK);
        circle(0.23, side * 0.18 - 0.03, 0.028, "#ffffff");
        circle(-0.1, side * 0.28, 0.05, "rgb(255 255 255 / 0.4)");
      }
    });
  }

  private butterflyTexture(color: string) {
    const size = Math.max(8, Math.ceil(this.cell * 0.95));
    return this.texture(`butterfly-${color}-${size}`, size, size, (ctx) => {
      ctx.translate(size / 2, size / 2);
      ctx.scale(size / 2, size / 2);
      const oval = (x: number, y: number, rx: number, ry: number, turn: number, fill: string) => {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
      };
      for (const side of [-1, 1]) {
        oval(side * 0.46, -0.28, 0.42, 0.5, side * 0.6, color);
        oval(side * 0.36, 0.42, 0.3, 0.36, side * -0.5, color);
        oval(side * 0.5, -0.32, 0.17, 0.22, side * 0.6, "rgb(255 255 255 / 0.65)");
        oval(side * 0.38, 0.44, 0.11, 0.14, 0, "rgb(255 255 255 / 0.65)");
      }
      oval(0, 0.02, 0.1, 0.56, 0, DARK);
    });
  }

  /** Boğumları, baştan `offset` kare ileri kaymış yola dizer. */
  private pose(index: number, { parts, offset }: Sprite) {
    const { cells, direction } = this.session.garden.caterpillars[index];
    const head = this.center(cells[0]);
    parts.forEach((part, i) => {
      const behind = i * GAP - offset;
      if (behind <= 0) {
        part.setPosition(head.x - STEP[direction].x * behind * this.cell, head.y - STEP[direction].y * behind * this.cell);
        return;
      }
      const from = Math.min(cells.length - 1, Math.floor(behind));
      const a = this.center(cells[from]);
      const b = this.center(cells[Math.min(cells.length - 1, from + 1)]);
      part.setPosition(a.x + (b.x - a.x) * (behind - from), a.y + (b.y - a.y) * (behind - from));
    });
  }

  private shake(index: number, times = 2) {
    const sprite = this.sprites.get(index);
    if (!sprite || this.calm) return;
    for (const part of sprite.parts) {
      this.tweens.add({ targets: part, scale: { from: 1, to: 1.16 }, duration: 90, yoyo: true, repeat: times - 1 });
    }
  }

  private showHint(index: number) {
    const sprite = this.sprites.get(index);
    if (!sprite) return;
    const [head] = sprite.parts;
    const ring = this.add.circle(head.x, head.y, this.cell * 0.56).setStrokeStyle(this.cell * 0.09, toNumber(this.theme.blue)).setDepth(5);
    if (!this.calm) this.tweens.add({ targets: ring, scale: 1.25, duration: 450, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    ring.setName("hint");
  }

  private escape(index: number) {
    const sprite = this.sprites.get(index);
    if (!sprite) return;
    this.sprites.delete(index);
    const remove = () => sprite.parts.forEach((part) => part.destroy());
    if (this.calm) return remove();

    const { direction, cells } = this.session.garden.caterpillars[index];
    const [head] = sprite.parts;
    // Yarım kalan çarpma animasyonu çıkışla yarışmasın.
    this.tweens.killTweensOf([sprite, ...sprite.parts]);
    sprite.parts.forEach((part) => part.setScale(1).setDepth(part.depth + 2));
    const toEdge = [this.scale.width - head.x, this.scale.height - head.y, head.x, head.y][direction] / this.cell;
    const distance = sprite.offset + toEdge + cells.length;
    this.tweens.add({
      targets: sprite,
      offset: distance,
      duration: 180 + distance * 38,
      ease: "Quad.easeIn",
      onUpdate: () => this.pose(index, sprite),
      onComplete: () => {
        remove();
        this.flyAway(head.x, head.y, sprite.color);
      },
    });
  }

  /** Bahçeden çıkan tırtıl, kenardan kelebek olarak uçar. */
  private flyAway(x: number, y: number, color: string) {
    const { width, height } = this.scale;
    const half = this.cell * 0.5;
    const startX = Math.min(width - half, Math.max(half, x));
    const startY = Math.min(height - half, Math.max(half, y));
    const butterfly = this.add.image(startX, startY, this.butterflyTexture(color)).setDepth(20);
    this.tweens.add({ targets: butterfly, scaleX: 0.35, duration: 110, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: butterfly, x: startX + (width / 2 - startX) * 0.5, duration: 1300, ease: "Sine.easeInOut" });
    this.tweens.add({
      targets: butterfly,
      // Üstten çıkan kelebek ekranda kalsın diye aşağı süzülür.
      y: startY + height * (startY < height * 0.35 ? 0.3 : -0.35),
      alpha: { from: 1, to: 0 },
      duration: 1300,
      ease: "Sine.easeIn",
      onComplete: () => {
        this.tweens.killTweensOf(butterfly);
        butterfly.destroy();
      },
    });
  }

  private bump(index: number, blocker: number, steps: number) {
    const sprite = this.sprites.get(index);
    if (!sprite) return;
    if (this.calm) return;
    this.tweens.killTweensOf(sprite);
    sprite.offset = 0;
    this.tweens.add({
      targets: sprite,
      offset: steps + 0.22,
      duration: 110 + steps * 35,
      yoyo: true,
      ease: "Quad.easeIn",
      onYoyo: () => this.shake(blocker),
      onUpdate: () => this.pose(index, sprite),
      onComplete: () => {
        sprite.offset = 0;
        this.pose(index, sprite);
      },
    });
  }

  private handleSession = (event: SessionEvent) => {
    if (event.type === "reset") return this.rebuild();
    const ring = this.children.getByName("hint");
    if (ring) {
      this.tweens.killTweensOf(ring);
      ring.destroy();
    }
    if (event.type === "hint") return this.showHint(event.index);
    if (event.type === "bump") {
      playSound("wrong");
      vibrate(30);
      return this.bump(event.index, event.blocker, event.steps);
    }
    playSound("pick");
    this.escape(event.index);
    if (this.session.status.won) {
      playSound("win", 350);
      this.confetti(paletteColors, 500);
    }
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new CaterpillarScene(session));

import * as Phaser from "phaser";
import { ballColors, ballKey, drawBallTextures } from "./balls";
import { CAPACITY, isTubeComplete, type Move } from "./rules";
import type { Session, SessionEvent } from "./session";

const RISE_MS = 150;
const SLIDE_MS = 180;
const DROP_MS = 170;
const HOP_MS = 80;
const FOLLOW_DELAY_MS = 60;

type Point = { x: number; y: number };
type Step = Point & { duration: number; ease: string };
type Layout = { ball: number; tubes: Point[]; cellWidth: number; cellHeight: number };

/** Kaç satır daha büyük bilye veriyorsa o düzen seçilir. y, tüpün taban çizgisidir. */
function computeLayout(count: number, width: number, height: number): Layout {
  const options = [1, 2].map((rows) => {
    const columns = Math.ceil(count / rows);
    const cellWidth = width / columns;
    const cellHeight = height / rows;
    // Dikeyde: tüpün üstünde kalkan bilyeye ve altta boşluğa yer kalır.
    const ball = Math.min(cellWidth * 0.68, cellHeight / (CAPACITY + 2.1), width * 0.16);
    return { rows, columns, cellWidth, cellHeight, ball };
  });
  const best = options[1].ball > options[0].ball ? options[1] : options[0];
  const tubes = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / best.columns);
    const inRow = Math.min(best.columns, count - row * best.columns);
    const left = (width - inRow * best.cellWidth) / 2;
    const content = best.ball * (CAPACITY + 1.3);
    return {
      x: left + ((index % best.columns) + 0.5) * best.cellWidth,
      y: row * best.cellHeight + (best.cellHeight + content) / 2,
    };
  });
  return { ball: best.ball, tubes, cellWidth: best.cellWidth, cellHeight: best.cellHeight };
}

class ColorSortScene extends Phaser.Scene {
  private layout!: Layout;
  private glass!: Phaser.GameObjects.Graphics;
  private balls: Phaser.GameObjects.Image[][] = [];
  private motions = new Map<Phaser.GameObjects.Image, Phaser.Tweens.TweenChain>();
  private selected: number | null = null;
  private session: Session;
  private reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  private darkMode = window.matchMedia("(prefers-color-scheme: dark)");

  constructor(session: Session) {
    super("renk-siralama");
    this.session = session;
  }

  create() {
    this.rebuild();
    this.game.canvas.addEventListener("click", this.handleTap);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.rebuild, this);
    this.darkMode.addEventListener("change", this.rebuild);
    const unsubscribe = this.session.subscribe(this.handleSession);

    const cleanUp = () => {
      unsubscribe();
      this.game.canvas?.removeEventListener("click", this.handleTap);
      this.darkMode.removeEventListener("change", this.rebuild);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.rebuild, this);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanUp);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanUp);
  }

  /** Bütün tahtayı oturumdaki duruma göre animasyonsuz kurar. */
  private rebuild = () => {
    this.motions.clear();
    this.tweens.killAll();
    this.children.removeAll(true);
    this.selected = null;
    this.layout = computeLayout(this.session.tubes.length, this.scale.width, this.scale.height);
    drawBallTextures(this.textures, this.layout.ball);
    this.glass = this.add.graphics();
    this.drawTubes();
    this.balls = this.session.tubes.map((tube, tubeIndex) =>
      tube.map((color, slot) => {
        const { x, y } = this.slotPosition(tubeIndex, slot);
        return this.add.image(x, y, ballKey(color));
      }),
    );
  };

  private cssColor(name: string) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return Phaser.Display.Color.HexStringToColor(value).color;
  }

  private drawTubes() {
    const { ball, tubes } = this.layout;
    const ink = this.cssColor("--ink");
    const fill = this.cssColor("--paper-under");
    const width = ball * 1.22;
    const top = ball * (CAPACITY + 0.35);
    const radius = { tl: 0, tr: 0, bl: width / 2, br: width / 2 };
    const line = Math.max(2, ball * 0.06);

    this.glass.clear();
    tubes.forEach(({ x, y }, index) => {
      const bottom = y + ball * 0.11;
      const isSelected = this.selected === index;
      this.glass.fillStyle(fill, 1);
      this.glass.fillRoundedRect(x - width / 2, y - top, width, bottom - (y - top), radius);
      this.glass.lineStyle(isSelected ? line * 1.8 : line, isSelected ? this.cssColor("--blue") : ink, 1);
      this.glass.beginPath();
      this.glass.moveTo(x - width / 2, y - top);
      this.glass.lineTo(x - width / 2, bottom - width / 2);
      this.glass.arc(x, bottom - width / 2, width / 2, Math.PI, 0, true);
      this.glass.lineTo(x + width / 2, y - top);
      this.glass.strokePath();
      // Biten tüp kapanır.
      if (isTubeComplete(this.session.tubes[index])) {
        this.glass.fillStyle(ink, 1);
        this.glass.fillRoundedRect(x - width * 0.6, y - top - ball * 0.12, width * 1.2, ball * 0.24, ball * 0.06);
      }
    });
  }

  private slotPosition(tube: number, slot: number): Point {
    const { x, y } = this.layout.tubes[tube];
    return { x, y: y - (slot + 0.5) * this.layout.ball };
  }

  /** Tüpün ağzının hemen üstü. */
  private mouthPosition(tube: number): Point {
    const { x, y } = this.layout.tubes[tube];
    return { x, y: y - (CAPACITY + 0.9) * this.layout.ball };
  }

  private animate(ball: Phaser.GameObjects.Image, steps: Step[], delay = 0) {
    this.motions.get(ball)?.stop();
    this.motions.delete(ball);
    if (this.reducedMotion.matches) {
      const last = steps[steps.length - 1];
      ball.setPosition(last.x, last.y);
      return;
    }
    const chain = this.tweens.chain({
      targets: ball,
      tweens: steps.map((step, index) => ({ ...step, delay: index === 0 ? delay : 0 })),
    });
    this.motions.set(ball, chain);
  }

  private dropSteps(tube: number, slot: number): Step[] {
    const rest = this.slotPosition(tube, slot);
    const hop = { x: rest.x, y: rest.y - this.layout.ball * 0.16 };
    return [
      { ...rest, duration: DROP_MS, ease: "Quad.easeIn" },
      { ...hop, duration: HOP_MS, ease: "Quad.easeOut" },
      { ...rest, duration: HOP_MS, ease: "Quad.easeIn" },
    ];
  }

  private select(tube: number | null) {
    if (this.selected !== null) {
      const previous = this.balls[this.selected];
      const slot = previous.length - 1;
      if (slot >= 0) this.animate(previous[slot], this.dropSteps(this.selected, slot));
    }
    this.selected = tube;
    if (tube !== null) {
      const ball = this.balls[tube][this.balls[tube].length - 1];
      this.animate(ball, [{ ...this.mouthPosition(tube), duration: RISE_MS, ease: "Quad.easeOut" }]);
    }
    this.drawTubes();
  }

  // Phaser girişi yerine tarayıcının "click" olayı: dokunma ve fare için bir kez gelir,
  // sayfa kaydırılırken hiç gelmez.
  private handleTap = (event: MouseEvent) => {
    const pointer = { x: event.offsetX / this.scale.zoom, y: event.offsetY / this.scale.zoom };
    const { tubes, cellWidth, cellHeight, ball } = this.layout;
    const tapped = tubes.findIndex(({ x, y }) => {
      const centerY = y - (ball * (CAPACITY + 1.3)) / 2;
      return Math.abs(pointer.x - x) <= cellWidth / 2 && Math.abs(pointer.y - centerY) <= cellHeight / 2;
    });
    if (tapped === -1) return;

    if (this.selected === tapped) return this.select(null);
    if (this.selected !== null && this.session.move(this.selected, tapped)) return;
    const tube = this.session.tubes[tapped];
    this.select(tube.length > 0 && !isTubeComplete(tube) ? tapped : null);
  };

  private handleSession = (event: SessionEvent) => {
    if (event.type === "restart") return this.rebuild();
    const { from, to, count } = event.move;
    if (event.type === "move") {
      this.selected = null;
      this.moveBalls(event.move);
      if (this.session.status.solved) this.celebrate();
    } else {
      this.select(null);
      this.moveBalls({ from: to, to: from, count });
    }
    this.drawTubes();
  };

  private moveBalls({ from, to, count }: Move) {
    for (let i = 0; i < count; i++) {
      const ball = this.balls[from].pop()!;
      const slot = this.balls[to].push(ball) - 1;
      this.children.bringToTop(ball);
      this.animate(
        ball,
        [
          { ...this.mouthPosition(from), duration: RISE_MS, ease: "Quad.easeOut" },
          { ...this.mouthPosition(to), duration: SLIDE_MS, ease: "Sine.easeInOut" },
          ...this.dropSteps(to, slot),
        ],
        i * FOLLOW_DELAY_MS,
      );
    }
  }

  /** Takvim kâğıdından kopmuş renkli parçalar yağar. */
  private celebrate() {
    if (this.reducedMotion.matches) return;
    const { width, height } = this.scale;
    const size = this.layout.ball * 0.24;
    const colors = new Set(this.session.initial.flat());
    const palette = [...colors].map((color) => ballColors[color]);
    for (let i = 0; i < 70; i++) {
      const scrap = this.add.rectangle(
        Phaser.Math.Between(0, width), -size, size, size * Phaser.Math.FloatBetween(0.5, 1.4), palette[i % palette.length],
      );
      this.tweens.add({
        targets: scrap,
        x: scrap.x + Phaser.Math.FloatBetween(-0.15, 0.15) * width,
        y: height + size * 2,
        angle: Phaser.Math.Between(-540, 540),
        delay: 500 + Phaser.Math.Between(0, 900),
        duration: Phaser.Math.Between(1200, 2200),
        ease: "Sine.easeIn",
        onComplete: () => scrap.destroy(),
      });
    }
  }
}

/** Tuval, ekranın gerçek piksel sayısında çizilir; yazı ve kenarlar bulanık olmaz. */
export function createGame(parent: HTMLElement, session: Session): () => void {
  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 3);
  const measure = () => ({
    width: Math.max(1, Math.round(parent.clientWidth * pixelRatio())),
    height: Math.max(1, Math.round(parent.clientHeight * pixelRatio())),
  });

  const game = new Phaser.Game({
    // WebGL açılışı orta seviye telefonda sayfayı kilitler; bu sahneye Canvas yeter.
    type: Phaser.CANVAS,
    parent,
    transparent: true,
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, ...measure(), zoom: 1 / pixelRatio() },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scene: new ColorSortScene(session),
  });

  const observer = new ResizeObserver(() => {
    const { width, height } = measure();
    if (!game.isBooted || (width === game.scale.width && height === game.scale.height)) return;
    game.scale.setZoom(1 / pixelRatio());
    game.scale.resize(width, height);
  });
  observer.observe(parent);

  return () => {
    observer.disconnect();
    game.destroy(true);
  };
}

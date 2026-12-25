import * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import { marbles } from "./marbles";
import { CAPACITY, isTubeComplete, solve, type Move } from "./rules";
import type { Session, SessionEvent } from "./session";
import { TUBE, ballKey, drawTextures } from "./textures";

const RISE_MS = 150;
const SLIDE_MS = 180;
const DROP_MS = 170;
const HOP_MS = 80;
const FOLLOW_DELAY_MS = 60;
const LAND_MS = RISE_MS + SLIDE_MS + DROP_MS;

const DEPTH = { tube: 0, ball: 1, reflection: 2, cork: 3, moving: 4, effect: 5 };

type Point = { x: number; y: number };
type Step = Point & { duration: number; ease: string };
type Layout = { ball: number; tubes: Point[]; cellWidth: number; cellHeight: number };
type TubeView = {
  glass: Phaser.GameObjects.Image;
  reflection: Phaser.GameObjects.Image;
  cork: Phaser.GameObjects.Image;
};

const colorNumber = (index: number) => Number.parseInt(marbles[index].color.slice(1), 16);

/** Kaç satır daha büyük bilye veriyorsa o düzen seçilir. y, tüpün taban çizgisidir. */
function computeLayout(count: number, width: number, height: number): Layout {
  const options = [1, 2].map((rows) => {
    const columns = Math.ceil(count / rows);
    const cellWidth = width / columns;
    const cellHeight = height / rows;
    // Dikeyde: tüpün üstünde kalkan bilyeye ve altta boşluğa yer kalır.
    const ball = Math.min(cellWidth * 0.6, cellHeight / (CAPACITY + 2.1), width * 0.16);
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
  private views: TubeView[] = [];
  private balls: Phaser.GameObjects.Image[][] = [];
  private motions = new Map<Phaser.GameObjects.Image, Phaser.Tweens.TweenChain>();
  private selected: number | null = null;
  private session: Session;
  /** İlk kez oynayana okla gösterilen hamle; ilk hamleden sonra kalkar. */
  private lesson: Move | null;
  private arrow: Phaser.GameObjects.Image | null = null;
  private reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  private darkMode = window.matchMedia("(prefers-color-scheme: dark)");

  constructor(session: Session, showLesson: boolean) {
    super("renk-siralama");
    this.session = session;
    this.lesson = showLesson ? (solve(session.tubes)?.[0] ?? null) : null;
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
    this.time.removeAllEvents();
    this.children.removeAll(true);
    this.selected = null;
    this.arrow = null;
    this.layout = computeLayout(this.session.tubes.length, this.scale.width, this.scale.height);
    const { ball, tubes } = this.layout;
    const css = getComputedStyle(document.documentElement);
    drawTextures(this.textures, ball, {
      ink: css.getPropertyValue("--ink-soft").trim(),
      glass: css.getPropertyValue("--paper-under").trim(),
      accent: css.getPropertyValue("--blue").trim(),
    });

    this.views = tubes.map(({ x, y }, index) => {
      const top = y - ball * (TUBE.height + TUBE.pad);
      const cork = this.add.image(x, this.corkY(index), "cork").setDepth(DEPTH.cork);
      cork.setVisible(isTubeComplete(this.session.tubes[index]));
      return {
        glass: this.add.image(x, top, "tube").setOrigin(0.5, 0).setDepth(DEPTH.tube),
        reflection: this.add.image(x, top, "reflection").setOrigin(0.5, 0).setDepth(DEPTH.reflection),
        cork,
      };
    });
    this.balls = this.session.tubes.map((tube, tubeIndex) =>
      tube.map((color, slot) => {
        const { x, y } = this.slotPosition(tubeIndex, slot);
        return this.add.image(x, y, ballKey(color)).setDepth(DEPTH.ball);
      }),
    );
    this.updateLesson();
  };

  private corkY(tube: number) {
    return this.layout.tubes[tube].y - this.layout.ball * (TUBE.height + 0.12);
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
    ball.setDepth(DEPTH.moving);
    const chain = this.tweens.chain({
      targets: ball,
      tweens: steps.map((step, index) => ({ ...step, delay: index === 0 ? delay : 0 })),
      onComplete: () => ball.setDepth(DEPTH.ball),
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
    this.updateSelection();
  }

  private updateSelection() {
    this.views.forEach(({ glass }, index) =>
      glass.setTexture(index === this.selected ? "tube-selected" : "tube"),
    );
    this.updateLesson();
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
    if (tapped === -1 || this.session.status.solved) return;

    if (this.selected === tapped) {
      playSound("drop", this.reducedMotion.matches ? 0 : DROP_MS);
      return this.select(null);
    }
    if (this.selected !== null && this.session.move(this.selected, tapped)) return;

    const tube = this.session.tubes[tapped];
    const canSelect = tube.length > 0 && !isTubeComplete(tube);
    if (this.selected !== null || !canSelect) this.shake(tapped);
    playSound(canSelect ? "pick" : "wrong");
    this.select(canSelect ? tapped : null);
  };

  /** Hamle olmayınca tüp hafifçe sallanır. */
  private shake(tube: number) {
    if (this.reducedMotion.matches) return;
    const { glass, reflection, cork } = this.views[tube];
    const parts = [glass, reflection, cork];
    const { x } = this.layout.tubes[tube];
    this.tweens.killTweensOf(parts);
    cork.y = this.corkY(tube);
    parts.forEach((part) => part.setX(x - this.layout.ball * 0.07));
    this.tweens.add({
      targets: parts,
      x: x + this.layout.ball * 0.07,
      duration: 45,
      yoyo: true,
      repeat: 1,
      onComplete: () => parts.forEach((part) => part.setX(x)),
    });
  }

  private handleSession = (event: SessionEvent) => {
    this.lesson = null;
    if (event.type === "restart") return this.rebuild();
    const { from, to, count } = event.move;
    if (event.type === "move") {
      this.selected = null;
      this.moveBalls(event.move);
      vibrate(8);
      if (isTubeComplete(this.session.tubes[to])) this.closeTube(to, count);
      if (this.session.status.solved) this.celebrate();
    } else {
      this.select(null);
      this.views[to].cork.setVisible(false);
      this.moveBalls({ from: to, to: from, count });
    }
    this.updateSelection();
  };

  private moveBalls({ from, to, count }: Move) {
    for (let i = 0; i < count; i++) {
      const ball = this.balls[from].pop()!;
      const slot = this.balls[to].push(ball) - 1;
      const delay = i * FOLLOW_DELAY_MS;
      this.animate(
        ball,
        [
          { ...this.mouthPosition(from), duration: RISE_MS, ease: "Quad.easeOut" },
          { ...this.mouthPosition(to), duration: SLIDE_MS, ease: "Sine.easeInOut" },
          ...this.dropSteps(to, slot),
        ],
        delay,
      );
      playSound("drop", this.reducedMotion.matches ? 0 : LAND_MS + delay);
    }
  }

  /** Son bilye düşünce tüp mantarla kapanır ve parıldar. */
  private closeTube(tube: number, movedCount: number) {
    const wait = this.reducedMotion.matches ? 0 : LAND_MS + movedCount * FOLLOW_DELAY_MS + 60;
    if (!this.session.status.solved) playSound("complete", wait);
    this.time.delayedCall(wait, () => {
      // Oyuncu bu sırada geri almış olabilir.
      if (!isTubeComplete(this.session.tubes[tube])) return;
      const { cork } = this.views[tube];
      cork.setVisible(true);
      vibrate(18);
      if (this.reducedMotion.matches) return;
      const { ball } = this.layout;
      cork.y = this.corkY(tube) - ball * 0.6;
      this.tweens.add({ targets: cork, y: this.corkY(tube), duration: 160, ease: "Quad.easeIn" });
      this.sparkle(tube);
    });
  }

  private sparkle(tube: number) {
    const { ball, tubes } = this.layout;
    const color = colorNumber(this.session.tubes[tube][0]);
    const y = this.corkY(tube);
    for (let i = 0; i < 12; i++) {
      const angle = Math.PI + (i / 11) * Math.PI;
      const distance = ball * Phaser.Math.FloatBetween(0.8, 1.4);
      const spark = this.add
        .rectangle(tubes[tube].x, y, ball * 0.13, ball * 0.13, color)
        .setAngle(45)
        .setDepth(DEPTH.effect);
      this.tweens.add({
        targets: spark,
        x: spark.x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance * 0.7,
        scale: 0,
        delay: 120,
        duration: 420,
        ease: "Quad.easeOut",
        onComplete: () => spark.destroy(),
      });
    }
  }

  private updateLesson() {
    if (!this.lesson) {
      if (this.arrow) this.tweens.killTweensOf(this.arrow);
      this.arrow?.destroy();
      this.arrow = null;
      return;
    }
    const tube = this.selected === this.lesson.from ? this.lesson.to : this.lesson.from;
    const { x, y } = this.mouthPosition(tube);
    this.arrow ??= this.add.image(0, 0, "arrow").setDepth(DEPTH.effect);
    this.tweens.killTweensOf(this.arrow);
    this.arrow.setPosition(x, y);
    if (this.reducedMotion.matches) return;
    this.tweens.add({
      targets: this.arrow,
      y: y - this.layout.ball * 0.18,
      duration: 380,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  /** Takvim kâğıdından kopmuş renkli parçalar yağar. */
  private celebrate() {
    const wait = this.reducedMotion.matches ? 0 : LAND_MS + 200;
    playSound("win", wait);
    vibrate([0, wait, 40, 60, 40]);
    if (this.reducedMotion.matches) return;
    const { width, height } = this.scale;
    const size = this.layout.ball * 0.24;
    const palette = [...new Set(this.session.initial.flat())].map(colorNumber);
    for (let i = 0; i < 70; i++) {
      const scrap = this.add
        .rectangle(
          Phaser.Math.Between(0, width), -size, size, size * Phaser.Math.FloatBetween(0.5, 1.4), palette[i % palette.length],
        )
        .setDepth(DEPTH.effect);
      this.tweens.add({
        targets: scrap,
        x: scrap.x + Phaser.Math.FloatBetween(-0.15, 0.15) * width,
        y: height + size * 2,
        angle: Phaser.Math.Between(-540, 540),
        delay: wait + Phaser.Math.Between(0, 900),
        duration: Phaser.Math.Between(1200, 2200),
        ease: "Sine.easeIn",
        onComplete: () => scrap.destroy(),
      });
    }
  }
}

/** Tuval, ekranın gerçek piksel sayısında çizilir; yazı ve kenarlar bulanık olmaz. */
export function createGame(parent: HTMLElement, session: Session, showLesson: boolean): () => void {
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
    scene: new ColorSortScene(session, showLesson),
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

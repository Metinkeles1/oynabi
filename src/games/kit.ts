import * as Phaser from "phaser";
import { buddyShapes, findBuddy, type Mood, type Shape } from "@/lib/buddies";
import { readStored } from "@/lib/storage";
import { BUDDY_KEY } from "@/lib/useStars";
import { heart, path } from "./draw";

export type Point = { x: number; y: number };
type Theme = Record<"ground" | "paper" | "paperUnder" | "ink" | "inkSoft" | "red" | "blue" | "onBlue" | "sky" | "grass", string>;
type TextOptions = { color?: string; display?: boolean };

export const toNumber = (css: string) => Phaser.Display.Color.HexStringToColor(css).color;

/** Arkadaş dokusunda gövde merkezinin yeri */
export const BUDDY_ORIGIN = [0.5, 2.1 / 3.3] as const;

/** Phaser yalnızca x ve y okur ama tipi Vector2 ister. */
export const toShape = (points: Point[]) => points as Phaser.Math.Vector2[];

/** Sayfadaki SVG ile aynı yolları tuvale çizer. */
export function drawShapes(ctx: CanvasRenderingContext2D, shapes: Shape[]) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const { d, fill, stroke, width = 0, opacity = 1 } of shapes) {
    const path = new Path2D(d);
    ctx.globalAlpha = opacity;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  }
  ctx.globalAlpha = 1;
}

/** Bütün sahnelerin ortak işleri: tema, yazı, ekran boyu değişimi, dokunma ve temizlik. */
export abstract class BoardScene extends Phaser.Scene {
  protected theme!: Theme;
  protected fonts!: { sans: string; display: string };
  private reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  private darkMode = window.matchMedia("(prefers-color-scheme: dark)");
  private cleanUps: (() => void)[] = [];

  /** Tahtayı oturumdaki duruma göre baştan ve animasyonsuz kurar. */
  protected abstract build(): void;

  /** Sahne açılınca bir kez çalışır; dinleyiciler burada bağlanır. */
  protected abstract start(): void;

  protected get calm() {
    return this.reducedMotion.matches;
  }

  create() {
    this.rebuild();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.rebuild);
    this.darkMode.addEventListener("change", this.rebuild);
    this.onCleanUp(() => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.rebuild);
      this.darkMode.removeEventListener("change", this.rebuild);
    });
    this.start();
    const cleanUp = () => {
      for (const run of this.cleanUps.splice(0)) run();
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanUp);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanUp);
  }

  protected rebuild = () => {
    this.tweens.killAll();
    this.time.removeAllEvents();
    this.children.removeAll(true);
    const css = getComputedStyle(document.documentElement);
    const read = (name: string) => css.getPropertyValue(name).trim();
    this.theme = {
      ground: read("--ground"),
      paper: read("--paper"),
      paperUnder: read("--paper-under"),
      ink: read("--ink"),
      inkSoft: read("--ink-soft"),
      red: read("--red"),
      blue: read("--blue"),
      onBlue: read("--on-blue"),
      sky: read("--ground"),
      grass: read("--grass"),
    };
    this.fonts = {
      sans: `${read("--font-sans-latin")}, ${read("--font-sans-ext")}, sans-serif`,
      display: `${read("--font-display-latin")}, ${read("--font-display-ext")}, sans-serif`,
    };
    this.build();
  };

  protected onCleanUp(run: () => void) {
    this.cleanUps.push(run);
  }

  /** Tuvaldeki dokunma ve fare olayları, sahne koordinatlarıyla. */
  protected listen(
    type: "click" | "pointerdown" | "pointermove" | "pointerup" | "pointercancel",
    handler: (point: Point, event: PointerEvent) => void,
  ) {
    const { canvas } = this.game;
    const listener = (event: Event) => {
      const pointer = event as PointerEvent;
      const box = canvas.getBoundingClientRect();
      const { zoom } = this.scale;
      handler({ x: (pointer.clientX - box.left) / zoom, y: (pointer.clientY - box.top) / zoom }, pointer);
    };
    canvas.addEventListener(type, listener);
    this.onCleanUp(() => canvas.removeEventListener(type, listener));
  }

  /** Düğme veya bağlantı odaktayken tuşlar onlara kalır. */
  protected listenKeys(handler: (event: KeyboardEvent) => void) {
    const listener = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if ((event.key === "Enter" || event.key === " ") && (event.target as Element).closest?.("a, button")) return;
      handler(event);
    };
    window.addEventListener("keydown", listener);
    this.onCleanUp(() => window.removeEventListener("keydown", listener));
  }

  /**
   * İki yönlü oyunlar: ekranın sol ve sağ yarısı ile ok tuşları. Basılı kalan yanlar `sides` içine yazılır,
   * her yeni basışta `press` çağrılır.
   */
  protected listenSides(sides: { left: boolean; right: boolean }, press: () => void) {
    const held = new Map<number | string, "left" | "right">();
    const refresh = () => {
      const values = [...held.values()];
      sides.left = values.includes("left");
      sides.right = values.includes("right");
    };
    const letGo = (_point: Point, event: PointerEvent) => {
      held.delete(event.pointerId);
      refresh();
    };
    this.listen("pointerdown", ({ x }, event) => {
      this.game.canvas.setPointerCapture(event.pointerId);
      held.set(event.pointerId, x < this.scale.width / 2 ? "left" : "right");
      refresh();
      press();
    });
    this.listen("pointerup", letGo);
    this.listen("pointercancel", letGo);

    const keys: Record<string, "left" | "right"> = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
    const nameOf = (event: KeyboardEvent) => (event.key.length === 1 ? event.key.toLowerCase() : event.key);
    this.listenKeys((event) => {
      const side = keys[nameOf(event)];
      if (!side && event.key !== " ") return;
      event.preventDefault();
      if (event.repeat) return;
      if (side) held.set(nameOf(event), side);
      refresh();
      press();
    });
    const keyUp = (event: KeyboardEvent) => {
      held.delete(nameOf(event));
      refresh();
    };
    // Pencere arkaya geçince tuşun bırakıldığı duyulmaz.
    const blur = () => {
      held.clear();
      refresh();
    };
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", blur);
    this.onCleanUp(() => {
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", blur);
    });
  }

  protected label(x: number, y: number, text: string, size: number, options: TextOptions = {}) {
    const { color = this.theme.ink, display = true } = options;
    return this.add
      .text(x, y, text, {
        fontFamily: display ? this.fonts.display : this.fonts.sans,
        fontSize: `${Math.round(size)}px`,
        fontStyle: display ? "800" : "700",
        color,
      })
      .setOrigin(0.5);
  }

  /** Doku yoksa çizer; boyut veya renk değişirse yeni ad kullanılır. */
  protected texture(key: string, width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
    if (!this.textures.exists(key)) {
      const texture = this.textures.createCanvas(key, Math.max(2, Math.ceil(width)), Math.max(2, Math.ceil(height)));
      if (texture) {
        draw(texture.getContext());
        texture.refresh();
      }
    }
    return key;
  }

  /** Birim ölçüsüyle çizilen doku; (0, 0) noktası dokunun içinde originX, originY'dedir. */
  protected unitTexture(name: string, unit: number, w: number, h: number, originX: number, originY: number, draw: (ctx: CanvasRenderingContext2D) => void) {
    return this.texture(`${name}-${Math.round(unit)}`, w * unit, h * unit, (ctx) => {
      ctx.scale(unit, unit);
      ctx.translate(originX, originY);
      draw(ctx);
    });
  }

  /** Can sırası. Dönen işlev kalan canı gösterir; eksilen kalp sallanıp solar. */
  protected addHearts(x: number, y: number, size: number, max: number) {
    const key = (full: boolean) =>
      this.unitTexture(`heart-${full}`, size, 1.2, 1.2, 0.6, 0.6, (ctx) => {
        path(ctx, heart(0, 0, 0.46), full ? "#ff4d6a" : "#23285c", 0);
        path(ctx, heart(0, 0, 0.46), "#ffffff", 0.09);
        if (full) path(ctx, "M-.36 -.12Q-.34 -.28 -.2 -.3", "#ffc4cf", 0.09);
      });
    const images = Array.from({ length: max }, (_, i) => this.add.image(x + i * size * 1.12, y, key(true)).setDepth(60));
    let shown = max;
    return (count: number) => {
      images.forEach((image, i) => {
        const full = i < count;
        image.setTexture(key(full)).setAlpha(full ? 1 : 0.6);
        if (this.calm || full === i < shown) return;
        image.setScale(1.7);
        this.tweens.add({ targets: image, scale: 1, duration: 420, ease: "Bounce.easeOut" });
      });
      shown = count;
    };
  }

  /** Bütün tahtayı kısa süre renklendirir. */
  protected flash(color: number, strength = 0.4, duration = 260) {
    if (this.calm) return;
    const { width, height } = this.scale;
    const cover = this.add.rectangle(width / 2, height / 2, width, height, color, strength).setDepth(70);
    this.tweens.add({ targets: cover, alpha: 0, duration, onComplete: () => cover.destroy() });
  }

  /** Genişleyip kaybolan halka */
  protected ripple(x: number, y: number, radius: number, color: number, depth = 40) {
    if (this.calm) return;
    const ring = this.add.circle(x, y, radius).setStrokeStyle(radius * 0.16, color, 0.9).setDepth(depth).setScale(0.3);
    this.tweens.add({ targets: ring, scale: 1.5, alpha: 0, duration: 380, ease: "Quad.easeOut", onComplete: () => ring.destroy() });
  }

  /** Düz renkli parlak bilye dokusu. */
  protected ballTexture(color: string, diameter: number) {
    const size = Math.max(4, Math.ceil(diameter));
    return this.texture(`ball-${color}-${size}`, size, size, (ctx) => {
      ctx.translate(size / 2, size / 2);
      ctx.scale(size / 2, size / 2);
      ctx.beginPath();
      ctx.arc(0, 0, 0.97, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      const shade = ctx.createRadialGradient(-0.3, -0.4, 0.1, 0, 0, 1);
      shade.addColorStop(0, "rgb(255 255 255 / 0.32)");
      shade.addColorStop(0.5, "rgb(255 255 255 / 0)");
      shade.addColorStop(0.72, "rgb(0 0 0 / 0)");
      shade.addColorStop(1, "rgb(0 0 0 / 0.34)");
      ctx.fillStyle = shade;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-0.42, -0.6, 0.26, 0.13, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = "rgb(255 255 255 / 0.75)";
      ctx.fill();
    });
  }

  /** Oyuncunun seçtiği arkadaş. Doku gövdeden büyüktür; gövdenin merkezi BUDDY_ORIGIN noktasındadır. */
  protected buddyTexture(radius: number, mood: Mood) {
    const buddy = findBuddy(readStored(BUDDY_KEY));
    const size = Math.max(4, Math.round(radius));
    return this.texture(`buddy-${buddy.id}-${mood}-${size}`, size * 3, size * 3.3, (ctx) => {
      ctx.scale(size, size);
      ctx.translate(1.5, 2.1);
      drawShapes(ctx, buddyShapes(buddy, mood));
    });
  }

  /** Oyun gökyüzünde geçiyorsa arka plan: gök, güneş ve yavaş kayan bulutlar. */
  protected drawSky(graphics: Phaser.GameObjects.Graphics, shift: number) {
    const { width, height } = this.scale;
    const size = Math.min(width, height);
    graphics.fillStyle(toNumber(this.theme.sky), 1).fillRect(0, 0, width, height);
    graphics.fillStyle(0xffd84a, 1).fillCircle(width * 0.84, height * 0.25, size * 0.075);
    graphics.fillStyle(0xffffff, this.darkMode.matches ? 0.16 : 0.85);
    [[0.1, 0.2, 1], [0.55, 0.3, 0.75], [1.05, 0.16, 0.9]].forEach(([x, y, scale]) => {
      const span = width * 1.5;
      const r = size * 0.05 * scale;
      const at = ((((x * width - shift) % span) + span) % span) - width * 0.25;
      graphics.fillCircle(at, height * y, r).fillCircle(at + r * 1.2, height * y - r * 0.6, r * 1.3);
      graphics.fillCircle(at + r * 2.6, height * y, r).fillRect(at, height * y, r * 2.6, r);
    });
  }

  /** Kabartmalı yuvarlak köşeli kare dokusu. */
  protected tileTexture(color: string, side: number) {
    const size = Math.max(4, Math.ceil(side));
    return this.texture(`tile-${color}-${size}`, size, size, (ctx) => {
      const radius = size * 0.16;
      ctx.beginPath();
      ctx.roundRect(0, 0, size, size, radius);
      ctx.clip();
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "rgb(0 0 0 / 0.2)";
      ctx.fillRect(0, size * 0.88, size, size * 0.12);
      ctx.fillStyle = "rgb(255 255 255 / 0.28)";
      ctx.fillRect(0, 0, size, size * 0.1);
    });
  }

  /** Yükselip kaybolan yazı: "+20", "Harika!" */
  protected floatText(x: number, y: number, text: string, size: number, color = "#ffffff") {
    const { width } = this.scale;
    const label = this.label(x, y, text, size, { color }).setDepth(90).setStroke("#23285c", size * 0.2);
    const half = label.width / 2;
    label.setX(Math.min(width - half, Math.max(half, x)));
    if (this.calm) return void this.time.delayedCall(700, () => label.destroy());
    label.setScale(0.4);
    this.tweens.add({ targets: label, scale: 1, duration: 160, ease: "Back.easeOut" });
    this.tweens.add({
      targets: label, y: y - size * 1.8, alpha: { from: 1, to: 0 }, delay: 260, duration: 620, ease: "Quad.easeIn",
      onComplete: () => label.destroy(),
    });
  }

  /** Bir noktadan saçılan parçacıklar. drift, kayan oyunlarda parçaları geride bırakır. */
  protected burst(x: number, y: number, colors: readonly string[], count: number, size: number, options: { drift?: number; up?: number; depth?: number } = {}) {
    if (this.calm) return;
    const { drift = 0, up = 0, depth = 80 } = options;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const reach = size * (3 + Math.random() * 6);
      const dot = this.add.circle(x, y, size * (0.5 + Math.random() * 0.7), toNumber(colors[i % colors.length])).setDepth(depth);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * reach + drift,
        y: y + Math.sin(angle) * reach - up,
        scale: 0,
        duration: 320 + Math.random() * 260,
        ease: "Quad.easeOut",
        onComplete: () => dot.destroy(),
      });
    }
  }

  /** Takvim kâğıdından kopmuş renkli parçalar yağar. */
  protected confetti(colors: string[], wait = 0) {
    if (this.calm) return;
    const { width, height } = this.scale;
    const size = Math.min(width, height) * 0.022;
    for (let i = 0; i < 70; i++) {
      const scrap = this.add
        .rectangle(
          Phaser.Math.Between(0, width),
          -size,
          size,
          size * Phaser.Math.FloatBetween(0.5, 1.4),
          toNumber(colors[i % colors.length]),
        )
        .setDepth(100);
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

/** Tuval, ekranın gerçek piksel sayısında çizilir; yazı ve kenarlar bulanık olmaz. Kalabalık sahneler sharpest ile sınır koyar. */
export function startGame(parent: HTMLElement, scene: Phaser.Scene, sharpest = 3): () => void {
  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, sharpest);
  const measure = () => ({
    width: Math.max(1, Math.round(parent.clientWidth * pixelRatio())),
    height: Math.max(1, Math.round(parent.clientHeight * pixelRatio())),
  });

  const game = new Phaser.Game({
    // WebGL açılışı orta seviye telefonda sayfayı kilitler; bu sahnelere Canvas yeter.
    type: Phaser.CANVAS,
    parent,
    transparent: true,
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, ...measure(), zoom: 1 / pixelRatio() },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scene,
  });

  const observer = new ResizeObserver(() => {
    const { width, height } = measure();
    if (!game.isBooted || (width === game.scale.width && height === game.scale.height)) return;
    game.scale.setZoom(1 / pixelRatio());
    game.scale.resize(width, height);
    // Yoğunluğu 1 olan ekranda Phaser tuvalin sayfadaki boyutunu güncellemez.
    game.canvas.style.width = `${parent.clientWidth}px`;
    game.canvas.style.height = `${parent.clientHeight}px`;
    game.scale.updateBounds();
  });
  observer.observe(parent);

  return () => {
    observer.disconnect();
    game.destroy(true);
  };
}

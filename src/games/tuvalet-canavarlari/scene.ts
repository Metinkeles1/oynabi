import type * as Phaser from "phaser";
import { formatScore } from "@/lib/score";
import { playSound, vibrate } from "@/lib/sound";
import { BoardScene, startGame } from "../kit";
import { paletteColors } from "../palette";
import { colorsOf, drawCritter, drawPlunger, drawRoom, drawToiletBack, drawToiletFront, rooms } from "./art";
import { FLUSH_AT, HEARTS, HOLES, RISE, timesFor, type Critter } from "./rules";
import type { Session, SessionEvent } from "./session";

type Image = Phaser.GameObjects.Image;
type Toilet = { x: number; y: number; back: Image; front: Image; critter: Image; plunger: Image; wobble: { value: number } };
const TALL = 0.86;

class ToiletScene extends BoardScene {
  private unit = 0;
  private toilets: Toilet[] = [];
  private wall!: Image;
  private shownRoom = 0;
  private meter!: Phaser.GameObjects.Graphics;
  private water!: Phaser.GameObjects.Graphics;
  private setHearts!: (count: number) => void;
  private scoreText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private flushText!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private lever = { x: 0, y: 0, r: 0 };
  private wave = { value: -1 };
  private clock = 0;
  private session: Session;

  constructor(session: Session) {
    super("tuvalet-canavarlari");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("pointerdown", ({ x, y }) => {
      if (this.session.status.phase === "ready") return this.session.start();
      const { lever } = this;
      if (this.session.status.full && Math.hypot(x - lever.x, y - lever.y) < lever.r * 1.5) return this.session.pullFlush();
      const hole = this.toilets.findIndex((toilet) => Math.abs(x - toilet.x) < this.unit * 0.5 && y > toilet.y - this.unit * 0.95 && y < toilet.y + this.unit * 0.45);
      if (hole >= 0) this.session.tap(hole);
    });
    this.listenKeys((event) => {
      if (event.repeat) return;
      if (event.key === " ") {
        event.preventDefault();
        if (this.session.status.phase === "ready") this.session.start();
        else this.session.pullFlush();
      } else if (event.key >= "1" && event.key <= "9") this.session.tap(Number(event.key) - 1);
    });
  }

  protected build() {
    const { width, height } = this.scale;
    const top = height * 0.15;
    this.unit = Math.min(width / 3.15, (height - top) / 4.1);
    const { unit } = this;
    this.shownRoom = this.session.room % rooms.length;
    this.wave.value = -1;
    this.wall = this.add.image(0, 0, this.wallKey()).setOrigin(0).setDepth(0);
    const [gapX, gapY] = [Math.min(width / 3, unit * 1.5), (height - top - unit * 0.55) / 3];
    this.toilets = Array.from({ length: HOLES }, (_, hole) => {
      const [col, row] = [hole % 3, Math.floor(hole / 3)];
      const [x, y] = [width / 2 + (col - 1) * gapX, top + gapY * (row + 1) - unit * 0.02];
      const depth = 2 + row * 4;
      const [back, front] = this.toiletKeys();
      return {
        x, y,
        back: this.add.image(x, y, back).setOrigin(0.5, 0.7 / 1.3).setDepth(depth),
        critter: this.add.image(x, y, this.critterKey({ kind: "slime", look: 0 }, false)).setVisible(false).setDepth(depth + 1),
        front: this.add.image(x, y, front).setOrigin(0.5, 0.7 / 1.3).setDepth(depth + 2),
        plunger: this.add.image(x, y, this.unitTexture("plunger", unit, 0.6, 1, 0.3, 0.92, drawPlunger)).setOrigin(0.5, 0.92).setDepth(30).setVisible(false),
        wobble: { value: 1 },
      };
    });
    this.water = this.add.graphics().setDepth(45);
    this.meter = this.add.graphics().setDepth(50);
    const size = Math.min(width / 10, height / 14);
    this.setHearts = this.addHearts(size * 0.85, height * 0.05, size * 0.85, HEARTS);
    this.setHearts(this.session.hearts);
    this.scoreText = this.label(width / 2, height * 0.05, "0", size * 1.25, { color: "#ffffff" }).setDepth(51).setStroke("#23285c", size * 0.24);
    this.comboText = this.label(width / 2, height * 0.115, "", size * 0.62, { color: "#ffde6b" }).setDepth(51).setStroke("#23285c", size * 0.14);
    this.lever = { x: width - size * 1.3, y: height * 0.07, r: size * 0.95 };
    this.flushText = this.label(this.lever.x, this.lever.y + size * 1.2, "SİFON", size * 0.5, { color: "#ffffff" }).setDepth(51).setStroke("#23285c", size * 0.12);
    this.hint = this.label(width / 2, height * 0.5, "", size * 1.2, { color: "#ffffff" }).setDepth(60).setAlign("center");
    this.hint.setStroke("#23285c", size * 0.26).setWordWrapWidth(width * 0.85);
    this.updateHint();
    this.draw();
  }

  private wallKey() {
    const { width, height } = this.scale;
    const room = rooms[this.shownRoom];
    return this.texture(`wall-${this.shownRoom}-${width}-${height}`, width, height, (ctx) => drawRoom(ctx, width, height, room, this.unit));
  }

  private toiletKeys() {
    const room = rooms[this.shownRoom];
    return ([["back", drawToiletBack], ["front", drawToiletFront]] as const).map(([name, draw]) =>
      this.unitTexture(`toilet-${name}-${this.shownRoom}`, this.unit, 1, 1.3, 0.5, 0.7, (ctx) => draw(ctx, room)),
    );
  }

  private critterKey({ kind, look }: Pick<Critter, "kind" | "look">, hurt: boolean) {
    const unit = this.unit * (kind === "boss" ? 1.75 : 1);
    return this.unitTexture(`critter-${kind}-${look}-${hurt}`, unit, 0.76, TALL, 0.38, TALL - 0.01, (ctx) => drawCritter(ctx, kind, look, hurt));
  }

  update(_time: number, delta: number) {
    this.clock += Math.min(delta, 50) / 1000;
    this.session.update(delta / 1000);
    this.draw();
  }

  private draw() {
    const { session, unit, meter, lever, clock } = this;
    this.toilets.forEach((toilet, hole) => {
      const critter = session.holes[hole];
      toilet.critter.setVisible(critter !== null);
      if (!critter) return;
      const { age, stay, kind } = critter;
      // Yaylanarak çıkar, süresi dolarken aceleyle iner.
      const up = Math.min(1, age / RISE);
      const rise = up < 1 ? 1 - (1 - up) ** 3 * Math.cos(up * 5) : 1;
      const left = stay + RISE - age;
      const shown = Math.min(rise, Math.max(0, left / 0.18));
      this.poseCritter(toilet, critter, shown);
      if (this.calm) return;
      // Kaçmaya yakın titrer.
      const shake = left < 0.55 && kind !== "duck" ? Math.sin(clock * 60) * unit * 0.018 : 0;
      toilet.critter.x += shake + Math.sin(clock * 5 + hole) * unit * 0.012;
      toilet.critter.setRotation(Math.sin(clock * 4 + hole * 2) * 0.05);
    });
    if (this.scoreText.text !== formatScore(session.score)) this.scoreText.setText(formatScore(session.score));
    const times = timesFor(session.combo);
    this.comboText.setText(session.combo >= 3 ? `${session.combo} vuruş${times > 1 ? ` ×${times}` : ""}` : "");

    // Sifon: dolunca parlayıp zıplayan altın düğme
    const full = session.status.full;
    const r = lever.r * (full && !this.calm ? 1 + Math.sin(clock * 9) * 0.08 : 1);
    meter.clear();
    meter.fillStyle(0x23285c, 0.9).fillCircle(lever.x, lever.y, r * 1.12);
    meter.fillStyle(0xffffff, 1).fillCircle(lever.x, lever.y, r * 0.96);
    const level = session.flush / FLUSH_AT;
    if (level > 0) {
      const half = Math.acos(1 - 2 * level);
      meter.fillStyle(full ? 0xffc928 : 0x3fa9e8, 1).beginPath();
      meter.arc(lever.x, lever.y, r * 0.96, Math.PI / 2 - half, Math.PI / 2 + half).closePath().fillPath();
    }
    meter.fillStyle(0x23285c, 1).fillTriangle(lever.x, lever.y - r * 0.62, lever.x - r * 0.34, lever.y + r * 0.05, lever.x + r * 0.34, lever.y + r * 0.05);
    meter.fillCircle(lever.x, lever.y + r * 0.17, r * 0.37);
    meter.fillStyle(0xffffff, 0.9).fillCircle(lever.x - r * 0.14, lever.y + r * 0.2, r * 0.09);
    this.flushText.setColor(full ? "#ffde6b" : "#ffffff");
    this.drawBossBar();
    this.drawWave();
  }

  private poseCritter(toilet: Toilet, critter: Critter, shown: number) {
    const { unit } = this;
    const image = toilet.critter.setTexture(this.critterKey(critter, toilet.wobble.value < 0.98));
    const tall = image.frame.realHeight;
    const cut = Math.max(1, Math.min(tall, tall * shown));
    const squash = toilet.wobble.value;
    // Dokunun yalnızca delikten çıkan kısmı görünür.
    image.setCrop(0, 0, image.frame.realWidth, cut).setOrigin(0.5, cut / tall);
    image.setPosition(toilet.x, toilet.y + unit * 0.07).setScale(2 - squash, squash);
  }

  private drawBossBar() {
    const hole = this.session.holes.findIndex((critter) => critter?.kind === "boss");
    if (hole < 0) return;
    const { unit, meter } = this;
    const critter = this.session.holes[hole]!;
    const { x, y } = this.toilets[hole];
    const [w, top] = [unit * 1.2, y - unit * 1.62];
    const most = 12 + this.session.room * 2;
    meter.fillStyle(0x23285c, 0.85).fillRoundedRect(x - w / 2, top, w, unit * 0.13, unit * 0.06);
    meter.fillStyle(0xff4d6a, 1).fillRoundedRect(x - w / 2 + unit * 0.02, top + unit * 0.02, Math.max(unit * 0.1, (w - unit * 0.04) * (critter.hp / most)), unit * 0.09, unit * 0.04);
  }

  /** Sifon çekilince tahtayı boydan boya geçen su */
  private drawWave() {
    const { water, wave, unit, clock } = this;
    const { width, height } = this.scale;
    water.clear();
    if (wave.value < 0) return;
    const front = -unit + (height + unit * 4) * wave.value;
    for (const [shift, color, alpha] of [[0, 0x8fe3ff, 0.8], [0.35, 0x3fa9e8, 0.85]] as const) {
      const points = [];
      for (let i = 0; i <= 16; i++) points.push({ x: (width * i) / 16, y: front - unit * shift + Math.sin(i * 1.1 + clock * 14 + shift * 9) * unit * 0.16 });
      for (let i = 16; i >= 0; i--) points.push({ x: (width * i) / 16, y: front - unit * (2.6 - shift) + Math.sin(i * 0.9 - clock * 11) * unit * 0.2 });
      water.fillStyle(color, alpha).fillPoints(points as Phaser.Math.Vector2[], true);
    }
    water.fillStyle(0xffffff, 0.95);
    for (let i = 0; i <= 14; i++) water.fillCircle((width * i) / 14, front + Math.sin(i * 1.3 + clock * 14) * unit * 0.14, unit * (0.1 + (i % 3) * 0.04));
  }

  private updateHint() {
    this.hint.setText(this.session.status.phase === "ready" ? "Canavarlara vur!\nÖrdeğe dokunma!" : "");
  }

  private strike(toilet: Toilet, high: boolean) {
    const { unit } = this;
    const { plunger } = toilet;
    const y = toilet.y - unit * (high ? 0.38 : 0);
    this.tweens.killTweensOf(plunger);
    plunger.setVisible(true).setAlpha(1).setPosition(toilet.x + unit * 0.03, y);
    if (this.calm) return void this.tweens.add({ targets: plunger, alpha: 0, delay: 80, duration: 120 });
    plunger.setRotation(-0.35).setScale(1.15, 0.8).setY(y - unit * 0.12);
    this.tweens.chain({
      targets: plunger,
      tweens: [
        { y, rotation: 0, scaleX: 1.2, scaleY: 0.72, duration: 45 },
        { y: y - unit * 0.42, scaleX: 1, scaleY: 1, rotation: 0.3, duration: 130, ease: "Back.easeOut" },
        { alpha: 0, duration: 90 },
      ],
    });
  }

  /** Vurulan canavar yıldız saçar ve döne döne deliğe çekilir. */
  private suck(toilet: Toilet, critter: Critter, wait = 0) {
    if (this.calm) return;
    const { unit } = this;
    const ghost = this.add.image(toilet.x, toilet.y + unit * 0.05, this.critterKey(critter, true)).setOrigin(0.5, 1).setScale(1.35, 0.5).setDepth(toilet.critter.depth);
    this.tweens.chain({
      targets: ghost,
      tweens: [
        { scaleX: 0.85, scaleY: 1.15, delay: 60 + wait, duration: 90 },
        { scale: 0.12, angle: 540, duration: 260, ease: "Quad.easeIn" },
      ],
      onComplete: () => {
        ghost.destroy();
        this.burst(toilet.x, toilet.y, ["#8fe3ff", "#ffffff"], 6, unit * 0.045, { up: unit * 0.35, depth: 29 });
      },
    });
  }

  private changeRoom() {
    const { width, height } = this.scale;
    const { unit } = this;
    this.shownRoom = this.session.room % rooms.length;
    this.floatText(width / 2, height * 0.42, rooms[this.shownRoom].name, unit * 0.36, "#ffde6b");
    playSound("win");
    this.confetti(paletteColors);
    const old = this.wall;
    this.wall = this.add.image(0, 0, this.wallKey()).setOrigin(0).setDepth(0);
    old.setDepth(1);
    this.tweens.add({ targets: old, alpha: 0, duration: this.calm ? 1 : 500, onComplete: () => old.destroy() });
    const [back, front] = this.toiletKeys();
    this.toilets.forEach((toilet, i) => {
      toilet.back.setTexture(back);
      toilet.front.setTexture(front);
      if (this.calm) return;
      this.tweens.add({ targets: [toilet.back, toilet.front], scale: { from: 0, to: 1 }, delay: i * 45, duration: 380, ease: "Back.easeOut" });
    });
  }

  private handleSession = (event: SessionEvent) => {
    const { unit, session } = this;
    if (event.type === "phase") {
      this.updateHint();
      if (session.status.phase === "ready") return this.rebuild();
      if (session.status.phase === "over") {
        this.setHearts(0);
        this.floatText(this.scale.width / 2, this.scale.height * 0.45, "Tuvalet doldu!", unit * 0.42);
        if (!this.calm) this.cameras.main.shake(350, 0.014);
        for (const { x, y } of this.toilets) this.burst(x, y, ["#8fe3ff", "#ffffff", "#7bd84a"], 8, unit * 0.06, { up: unit * 0.6 });
        return playSound("splash");
      }
      return playSound("pick");
    }
    if (event.type === "room") return this.changeRoom();
    if (event.type === "full") {
      playSound("complete");
      this.ripple(this.lever.x, this.lever.y, this.lever.r * 1.6, 0xffc928, 55);
      return this.floatText(this.lever.x, this.lever.y + unit * 0.65, "Sifonu çek!", unit * 0.24, "#ffde6b");
    }
    if (event.type === "flush") {
      playSound("splash");
      vibrate([30, 30, 80]);
      if (!this.calm) {
        this.cameras.main.shake(500, 0.01);
        this.tweens.add({ targets: this.wave, value: { from: 0, to: 1 }, duration: 800, ease: "Sine.easeIn", onComplete: () => (this.wave.value = -1) });
      }
      event.hits.forEach(({ hole, critter }) => this.suck(this.toilets[hole], critter, Math.floor(hole / 3) * 170 + 120));
      return this.floatText(this.scale.width / 2, this.scale.height * 0.5, event.points > 0 ? `Fooooş! +${event.points}` : "Fooooş!", unit * 0.45, "#bff6ff");
    }
    const toilet = this.toilets[event.hole];
    const { x, y } = toilet;
    if (event.type === "spawn") {
      toilet.wobble.value = 1;
      if (event.critter.kind === "boss") {
        playSound("smash");
        this.floatText(this.scale.width / 2, this.scale.height * 0.3, "Dev geliyor!", unit * 0.42, "#ff9b8f");
        if (!this.calm) this.cameras.main.shake(400, 0.008);
      }
      if (this.calm) return;
      // Çıkarken klozet hoplar, su sıçrar.
      this.burst(x, y, ["#8fe3ff", "#ffffff"], 4, unit * 0.035, { up: unit * 0.25, depth: 29 });
      this.tweens.add({ targets: [toilet.back, toilet.front], scaleX: { from: 1.07, to: 1 }, scaleY: { from: 0.93, to: 1 }, duration: 240, ease: "Back.easeOut" });
      return;
    }
    if (event.type === "miss") {
      this.strike(toilet, false);
      this.burst(x, y, ["#8fe3ff", "#ffffff"], 5, unit * 0.04, { up: unit * 0.2 });
      return playSound("drop");
    }
    if (event.type === "leave") return;
    if (event.type === "heart") {
      this.setHearts(session.hearts);
      this.burst(x, y - unit * 0.35, ["#ff4d6a", "#ffffff"], 14, unit * 0.06);
      this.floatText(x, y - unit * 0.5, "+1 can", unit * 0.28, "#ff9bb0");
      return playSound("complete");
    }
    const { critter } = event;
    if (event.type === "hit") {
      const { points, done } = event;
      this.strike(toilet, true);
      playSound("boing");
      vibrate(done ? 25 : 12);
      this.burst(x, y - unit * 0.4, [...colorsOf(critter.kind, critter.look), "#ffffff"], done ? 14 : 6, unit * 0.06);
      this.ripple(x, y - unit * 0.35, unit * 0.36, 0xffffff);
      this.floatText(x, y - unit * 0.62, `+${points}`, unit * (done ? 0.27 : 0.2), critter.kind === "roll" ? "#ffde6b" : "#ffffff");
      if (done) {
        this.suck(toilet, critter);
        if (critter.kind === "boss") {
          vibrate([40, 40, 120]);
          this.flash(0xffffff, 0.7, 400);
          for (let i = 0; i < 3; i++) this.burst(x, y - unit * 0.6, ["#8b5a34", "#c98b4c", "#ffc928", "#ffffff"], 20, unit * (0.07 + i * 0.03));
        }
      } else if (!this.calm) {
        this.tweens.killTweensOf(toilet.wobble);
        this.tweens.add({ targets: toilet.wobble, value: { from: 0.62, to: 1 }, duration: 300, ease: "Back.easeOut" });
      }
      const times = timesFor(session.combo);
      if (times > timesFor(session.combo - 1)) this.floatText(this.scale.width / 2, this.scale.height * 0.22, `×${times} puan!`, unit * 0.4, "#ffde6b");
      return;
    }
    // Ördek vuruldu veya canavar kaçtı
    this.setHearts(session.hearts);
    this.flash(0xff3b4e, 0.35);
    vibrate([50, 30, 50]);
    playSound("wrong");
    if (event.type === "duck") {
      this.strike(toilet, true);
      this.floatText(x, y - unit * 0.6, "Vak! Ördek!", unit * 0.28, "#ffd93b");
    } else this.floatText(x, y - unit * 0.6, "Kaçtı!", unit * 0.28, "#ff9b8f");
    if (this.calm) return;
    this.cameras.main.shake(160, 0.008);
    const runaway = this.add.image(x, y, this.critterKey(critter, event.type === "duck")).setOrigin(0.5, 0.6).setDepth(48);
    const side = x < this.scale.width / 2 ? -1 : 1;
    this.tweens.add({ targets: runaway, x: x + side * unit * 1.6, angle: side * 400, duration: 800, onComplete: () => runaway.destroy() });
    this.tweens.chain({
      targets: runaway,
      tweens: [{ y: y - unit * 1.3, duration: 300, ease: "Quad.easeOut" }, { y: this.scale.height + unit, duration: 500, ease: "Quad.easeIn" }],
    });
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new ToiletScene(session));

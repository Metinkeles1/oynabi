import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import type { VersusEvent, VersusSession } from "@/lib/versus";
import { BoardScene, startGame, toNumber, type Point } from "../kit";
import { paletteColors } from "../palette";
import { isTreasury, legalMoves, sideOf, sow, type Move, type State } from "./rules";

const SOW_MS = 150;
const COMPUTER_WAIT_MS = 600;
const PER_ROW = 3;

type Pit = Point & { width: number; height: number };

class MangalaScene extends BoardScene {
  private pits: Pit[] = [];
  private stones: Phaser.GameObjects.Image[][] = [];
  private labels: Phaser.GameObjects.Text[] = [];
  private outline!: Phaser.GameObjects.Graphics;
  private busy = false;
  private session: VersusSession<State, Move>;

  constructor(session: VersusSession<State, Move>) {
    super("mangala");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("click", (point) => {
      if (this.busy || this.session.status.computerTurn || this.session.status.winner !== null) return;
      const pit = this.pits.findIndex(
        ({ x, y, width, height }) => Math.abs(point.x - x) <= width * 0.56 && Math.abs(point.y - y) <= height * 0.6,
      );
      if (pit !== -1 && !this.session.play(pit)) playSound("wrong");
    });
  }

  protected build() {
    const { width, height } = this.scale;
    const boardWidth = width * 0.98;
    const boardHeight = Math.min(height * 0.86, boardWidth * 0.82);
    const left = (width - boardWidth) / 2;
    const top = (height - boardHeight) / 2;
    const column = boardWidth / 8;
    const pitWidth = column * 0.86;
    const pitHeight = boardHeight * 0.34;

    const wood = this.add.graphics();
    wood.fillStyle(0xc48d55, 1).fillRoundedRect(left, top, boardWidth, boardHeight, column * 0.5);
    wood.lineStyle(column * 0.06, 0x935f32, 1).strokeRoundedRect(left, top, boardWidth, boardHeight, column * 0.5);

    this.pits = Array.from({ length: 14 }, (_, pit) => {
      const isTop = sideOf(pit) === 1;
      if (isTreasury(pit)) {
        return {
          x: left + column * (isTop ? 0.54 : 7.46),
          y: top + boardHeight / 2,
          width: pitWidth * 0.94,
          height: boardHeight * 0.74,
        };
      }
      const position = isTop ? 13 - pit : pit + 1;
      return {
        x: left + column * (position + 0.5),
        y: top + boardHeight * (isTop ? 0.3 : 0.7),
        width: pitWidth,
        height: pitHeight,
      };
    });
    this.labels = this.pits.map((pit, index) => {
      wood.fillStyle(0x7a4b26, 1);
      wood.fillRoundedRect(pit.x - pit.width / 2, pit.y - pit.height / 2, pit.width, pit.height, pit.width * 0.45);
      const isTop = sideOf(index) === 1;
      const y = isTreasury(index)
        ? pit.y + (pit.height / 2 + column * 0.33) * (isTop ? -1 : 1)
        : isTop ? pit.y - pit.height / 2 - column * 0.33 : pit.y + pit.height / 2 + column * 0.33;
      return this.label(pit.x, y, "", column * (isTreasury(index) ? 0.62 : 0.5), { color: "#2f1a0a" });
    });
    // Hazinelerin sahibi, tahtadaki renkle belli olur.
    ([[6, this.colorOf(0)], [13, this.colorOf(1)]] as const).forEach(([pit, color]) => {
      const { x, y, width: w, height: h } = this.pits[pit];
      wood.lineStyle(column * 0.08, toNumber(color), 1).strokeRoundedRect(x - w / 2, y - h / 2, w, h, w * 0.45);
    });
    this.outline = this.add.graphics();
    this.busy = false;
    this.show(this.session.state.pits);
    this.nextTurn();
  }

  private colorOf(side: number) {
    return paletteColors[side];
  }

  private show(counts: readonly number[]) {
    for (const stone of this.stones.flat()) stone.destroy();
    this.stones = this.pits.map(() => []);
    let color = 0;
    counts.forEach((count, pit) => {
      for (let i = 0; i < count; i++) this.addStone(pit, color++);
    });
    this.pits.forEach((_, pit) => this.updateLabel(pit));
  }

  private stoneSize() {
    return this.pits[0].width / (PER_ROW + 0.35);
  }

  /** Taşlar üçlü sıralar halinde ve hafif dağınık durur. */
  private stonePosition(pit: number, index: number): Point {
    const { x, y, height } = this.pits[pit];
    const size = this.stoneSize();
    const row = Math.floor(index / PER_ROW);
    // Taşan taşlar alttakilerin üstüne biner.
    const rows = Math.max(1, Math.floor((height - size) / size));
    const wobble = Math.sin((index + 1) * 12.9 + pit * 4.1) * size * 0.1;
    const order = [0, -1, 1][index % PER_ROW];
    const level = row % rows;
    const vertical = Math.ceil(level / 2) * (level % 2 === 0 ? 1 : -1);
    return { x: x + order * size * 0.94 + wobble, y: y + vertical * size * 0.96 + wobble };
  }

  private addStone(pit: number, color: number) {
    const { x, y } = this.stonePosition(pit, this.stones[pit].length);
    const stone = this.add.image(x, y, this.ballTexture(paletteColors[color % 8], this.stoneSize() * 0.96));
    this.stones[pit].push(stone);
    return stone;
  }

  private updateLabel(pit: number) {
    this.labels[pit].setText(String(this.stones[pit].length));
  }

  private transfer(stone: Phaser.GameObjects.Image, to: number, duration: number) {
    const target = this.stonePosition(to, this.stones[to].length);
    this.stones[to].push(stone);
    this.children.bringToTop(stone);
    this.tweens.add({ targets: stone, ...target, duration, ease: "Sine.easeInOut" });
    this.updateLabel(to);
  }

  /** Oynanabilecek kuyuları çerçeveler; sıra bilgisayardaysa onu oynatır. */
  private nextTurn() {
    this.outline.clear();
    const { status, state } = this.session;
    if (status.winner !== null) return;
    if (status.computerTurn) {
      this.time.delayedCall(COMPUTER_WAIT_MS, () => this.session.playComputer());
      return;
    }
    this.outline.lineStyle(this.pits[0].width * 0.07, 0xffffff, 1);
    for (const pit of legalMoves(state)) {
      const { x, y, width, height } = this.pits[pit];
      this.outline.strokeRoundedRect(x - width / 2, y - height / 2, width, height, width * 0.45);
    }
  }

  private handleSession = (event: VersusEvent<State, Move>) => {
    if (event.type === "reset") return this.rebuild();
    const { path, captured, treasury, state } = sow(event.before, event.move)!;
    this.outline.clear();
    const finish = () => {
      this.busy = false;
      this.show(state.pits);
      if (this.session.status.winner === 0 || (this.session.status.winner === 1 && this.session.status.mode === "friend")) {
        playSound("win");
        this.confetti(paletteColors);
      }
      this.nextTurn();
    };
    if (this.calm) {
      playSound("drop");
      return finish();
    }

    this.busy = true;
    const hand = this.stones[event.move].splice(0);
    this.updateLabel(event.move);
    path.forEach((pit, step) => {
      this.time.delayedCall(step * SOW_MS, () => {
        this.transfer(hand[step], pit, SOW_MS);
        playSound("drop", SOW_MS * 0.6);
      });
    });
    const sown = path.length * SOW_MS + 120;
    this.time.delayedCall(sown, () => {
      if (captured.length === 0) return;
      playSound("complete");
      vibrate(18);
      for (const pit of captured) {
        for (const stone of this.stones[pit].splice(0)) this.transfer(stone, treasury, 240);
        this.updateLabel(pit);
      }
    });
    this.time.delayedCall(sown + (captured.length > 0 ? 320 : 0), finish);
  };
}

export const createGame = (parent: HTMLElement, session: VersusSession<State, Move>) =>
  startGame(parent, new MangalaScene(session));

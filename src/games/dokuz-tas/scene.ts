import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import type { VersusEvent, VersusSession } from "@/lib/versus";
import { BoardScene, startGame, toNumber, type Point } from "../kit";
import { paletteColors } from "../palette";
import { legalMoves, mills, neighbors, points, type Move, type State } from "./rules";

const MOVE_MS = 200;
const COMPUTER_WAIT_MS = 500;

class NineScene extends BoardScene {
  private spots: Point[] = [];
  private cell = 0;
  private pieces: (Phaser.GameObjects.Image | null)[] = [];
  private marks!: Phaser.GameObjects.Graphics;
  private hint!: Phaser.GameObjects.Text;
  /** Seçilen taş ve üçlü olduysa gittiği yer; hamle, alınacak taş seçilince tamamlanır. */
  private from: number | null = null;
  private to: number | null = null;
  private busy = false;
  private session: VersusSession<State, Move>;

  constructor(session: VersusSession<State, Move>) {
    super("dokuz-tas");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("click", (point) => {
      if (this.busy || this.session.status.computerTurn || this.session.status.winner !== null) return;
      const spot = this.spots.findIndex(
        ({ x, y }) => Math.abs(point.x - x) <= this.cell / 2 && Math.abs(point.y - y) <= this.cell / 2,
      );
      if (spot !== -1) this.tap(spot);
    });
  }

  protected build() {
    const { width, height } = this.scale;
    const side = Math.min(width, height) * 0.98;
    this.cell = side / 7;
    this.spots = points.map(({ x, y }) => ({
      x: width / 2 + (x - 3) * this.cell,
      y: height / 2 + (y - 3) * this.cell,
    }));
    const board = this.add.graphics();
    board.fillStyle(toNumber(this.theme.paperUnder), 1);
    board.fillRoundedRect((width - side) / 2, (height - side) / 2, side, side, this.cell * 0.3);
    board.lineStyle(Math.max(2, this.cell * 0.07), toNumber(this.theme.inkSoft), 1);
    neighbors.forEach((near, point) => {
      for (const other of near) {
        if (other > point) board.lineBetween(this.spots[point].x, this.spots[point].y, this.spots[other].x, this.spots[other].y);
      }
    });
    board.fillStyle(toNumber(this.theme.inkSoft), 1);
    for (const { x, y } of this.spots) board.fillCircle(x, y, this.cell * 0.13);

    this.marks = this.add.graphics().setDepth(3);
    this.hint = this.label(width / 2, height / 2, "", this.cell * 0.36, { display: false })
      .setAlign("center")
      .setWordWrapWidth(this.cell * 1.75);
    this.pieces = this.session.state.board.map((value, point) => (value > 0 ? this.addPiece(point, value - 1) : null));
    this.busy = false;
    this.from = null;
    this.to = null;
    this.nextTurn();
  }

  /** Mavi taşın ortasında halka vardır; taraflar renk olmadan da ayrılır. */
  private pieceTexture(side: number) {
    const size = Math.ceil(this.cell * 0.78);
    const base = this.ballTexture(paletteColors[side], size);
    if (side === 0) return base;
    return this.texture(`ringed-${size}`, size, size, (ctx) => {
      ctx.drawImage(this.textures.get(base).getSourceImage() as HTMLCanvasElement, 0, 0);
      ctx.lineWidth = size * 0.09;
      ctx.strokeStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.2, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  private addPiece(point: number, side: number) {
    const { x, y } = this.spots[point];
    return this.add.image(x, y, this.pieceTexture(side)).setDepth(2);
  }

  private tap(point: number) {
    const moves = legalMoves(this.session.state);
    if (this.to !== null) {
      const move = moves.find((m) => m.from === (this.from ?? -1) && m.to === this.to && m.capture === point);
      if (move) this.session.play(move);
      else playSound("wrong");
      return;
    }
    if (moves.some((move) => move.from === point)) {
      this.from = this.from === point ? null : point;
      playSound("pick");
      return this.drawMarks();
    }
    const options = moves.filter((move) => move.from === (this.from ?? -1) && move.to === point);
    if (options.length === 0) {
      playSound("wrong");
      return;
    }
    if (options[0].capture === -1) {
      this.session.play(options[0]);
      return;
    }
    // Üçlü oldu: taş yerine gider, oyuncu rakipten alacağı taşı seçer.
    this.to = point;
    this.showStep(this.from ?? -1, point, this.session.status.turn);
    playSound("complete");
    this.drawMarks();
  }

  private showStep(from: number, to: number, side: number) {
    playSound("drop");
    vibrate(8);
    const piece = from === -1 ? this.addPiece(to, side) : this.pieces[from]!;
    if (from !== -1) this.pieces[from] = null;
    this.pieces[to] = piece;
    const target = this.spots[to];
    if (this.calm) piece.setPosition(target.x, target.y);
    else if (from === -1) {
      piece.setScale(1.5).setAlpha(0);
      this.tweens.add({ targets: piece, scale: 1, alpha: 1, duration: MOVE_MS, ease: "Quad.easeIn" });
    } else this.tweens.add({ targets: piece, x: target.x, y: target.y, duration: MOVE_MS, ease: "Sine.easeInOut" });
  }

  private ring(point: number, color: string) {
    const { x, y } = this.spots[point];
    this.marks.lineStyle(this.cell * 0.08, toNumber(color), 1).strokeCircle(x, y, this.cell * 0.44);
  }

  private drawMarks() {
    this.marks.clear();
    const { status, state } = this.session;
    if (status.winner !== null) return void this.hint.setText("");
    if (status.computerTurn) return void this.hint.setText("Bekle");
    const moves = legalMoves(state);
    const accent = this.theme.blue;
    if (this.to !== null) {
      for (const move of moves) {
        if (move.from === (this.from ?? -1) && move.to === this.to) this.ring(move.capture, this.theme.ink);
      }
      this.hint.setText("Rakipten\ntaş al");
      return;
    }
    if (state.inHand[status.turn] > 0) {
      this.hint.setText(`Taş koy\nElinde ${state.inHand[status.turn]}`);
      return;
    }
    if (this.from === null) {
      this.hint.setText("Taşını\nseç");
      return;
    }
    this.ring(this.from, accent);
    this.marks.fillStyle(toNumber(accent), 1);
    for (const move of moves) {
      if (move.from === this.from) this.marks.fillCircle(this.spots[move.to].x, this.spots[move.to].y, this.cell * 0.2);
    }
    this.hint.setText("Yerini\nseç");
  }

  private nextTurn() {
    this.drawMarks();
    if (this.session.status.computerTurn) {
      this.time.delayedCall(COMPUTER_WAIT_MS, () => this.session.playComputer());
    }
  }

  private handleSession = (event: VersusEvent<State, Move>) => {
    if (event.type === "reset") return this.rebuild();
    const { from, to, capture } = event.move;
    const alreadyShown = this.to !== null;
    this.from = null;
    this.to = null;
    this.busy = true;
    if (!alreadyShown) this.showStep(from, to, event.before.turn);
    const wait = this.calm || alreadyShown ? 0 : MOVE_MS;
    if (capture !== -1) {
      this.flashMill(to);
      const taken = this.pieces[capture];
      this.pieces[capture] = null;
      if (!alreadyShown) playSound("complete", wait);
      vibrate(18);
      if (this.calm) taken?.destroy();
      else if (taken) {
        this.tweens.add({
          targets: taken, scale: 0, delay: wait + 120, duration: 200, ease: "Back.easeIn", onComplete: () => taken.destroy(),
        });
      }
    }
    this.time.delayedCall(wait + (capture !== -1 ? 340 : 0), () => {
      this.busy = false;
      const { winner, mode } = this.session.status;
      if (winner === 0 || (winner === 1 && mode === "friend")) {
        playSound("win");
        this.confetti(paletteColors);
      }
      this.nextTurn();
    });
  };

  /** Üçlüyü oluşturan taşları kısa süre çerçeveler. */
  private flashMill(point: number) {
    const { board } = this.session.state;
    this.marks.clear();
    for (const mill of mills) {
      if (mill.includes(point) && mill.every((other) => board[other] === board[point])) {
        for (const other of mill) this.ring(other, this.theme.blue);
      }
    }
  }
}

export const createGame = (parent: HTMLElement, session: VersusSession<State, Move>) =>
  startGame(parent, new NineScene(session));

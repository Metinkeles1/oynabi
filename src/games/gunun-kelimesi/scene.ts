import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import { BoardScene, startGame, toNumber } from "../kit";
import { paletteColors } from "../palette";
import { KEY_ROWS, LENGTH, TRIES, evaluate, letterMarks, upper, type Mark } from "./rules";
import type { Session, SessionEvent } from "./session";

const FLIP_MS = 220;
const COLORS: Record<Mark, { fill: string; text: string }> = {
  correct: { fill: "#24794a", text: "#ffffff" },
  present: { fill: "#f2bc1f", text: "#182230" },
  absent: { fill: "#5b6876", text: "#ffffff" },
};

type Key = { value: string; x: number; y: number; width: number; height: number };

class WordScene extends BoardScene {
  private keys: Key[] = [];
  private cells: Phaser.GameObjects.Container[] = [];
  private keyViews: Phaser.GameObjects.Container[] = [];
  private cell = 0;
  private session: Session;

  constructor(session: Session) {
    super("gunun-kelimesi");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("pointerdown", (point) => {
      const key = this.keys.find(
        ({ x, y, width, height }) => Math.abs(point.x - x) <= width / 2 && Math.abs(point.y - y) <= height / 2,
      );
      if (key) this.press(key.value);
    });
    this.listenKeys((event) => {
      if (event.key === "Enter") this.press("Gir");
      else if (event.key === "Backspace") this.press("Sil");
      else if (event.key.length === 1) this.press(upper(event.key));
    });
  }

  private press(value: string) {
    if (value === "Gir") this.session.submit();
    else if (value === "Sil") this.session.erase();
    else this.session.type(value);
  }

  protected build() {
    const { width, height } = this.scale;
    const keyboardWidth = Math.min(width * 0.98, height * 1.25);
    const keyHeight = Math.min(height * 0.115, keyboardWidth * 0.14);
    const keyboardHeight = keyHeight * 3;
    const gridHeight = height - keyboardHeight - height * 0.05;
    this.cell = Math.min(gridHeight / TRIES, (width * 0.9) / LENGTH);
    const gridTop = height * 0.015 + (gridHeight - this.cell * TRIES) / 2;

    this.cells = Array.from({ length: TRIES * LENGTH }, (_, i) =>
      this.add.container(
        width / 2 + ((i % LENGTH) - (LENGTH - 1) / 2) * this.cell,
        gridTop + (Math.floor(i / LENGTH) + 0.5) * this.cell,
      ),
    );
    const keyWidth = keyboardWidth / 11;
    const top = height - keyboardHeight - height * 0.015;
    this.keys = KEY_ROWS.flatMap((letters, row) => {
      const values = row === 2 ? ["Gir", ...letters, "Sil"] : [...letters];
      const widths = values.map((value) => (value.length > 1 ? keyWidth * 1.5 : keyWidth));
      let x = (width - widths.reduce((sum, w) => sum + w, 0)) / 2;
      return values.map((value, i) => {
        x += widths[i];
        return { value, x: x - widths[i] / 2, y: top + (row + 0.5) * keyHeight, width: widths[i], height: keyHeight };
      });
    });
    for (let row = 0; row < TRIES; row++) this.drawRow(row);
    this.keyViews = [];
    this.drawKeys();
  }

  private drawRow(row: number) {
    const { guesses, answer, status } = this.session;
    const guess = guesses[row];
    const text = guess ?? (row === guesses.length ? status.typed : "");
    const marks = guess ? evaluate(guess, answer) : null;
    for (let i = 0; i < LENGTH; i++) this.drawCell(row * LENGTH + i, text[i] ?? "", marks?.[i] ?? null);
  }

  private drawCell(index: number, letter: string, mark: Mark | null) {
    const view = this.cells[index];
    view.removeAll(true);
    const size = this.cell * 0.9;
    const box = this.add.graphics();
    const radius = size * 0.1;
    if (mark) box.fillStyle(toNumber(COLORS[mark].fill), 1).fillRoundedRect(-size / 2, -size / 2, size, size, radius);
    else {
      box.fillStyle(toNumber(this.theme.paperUnder), 1).fillRoundedRect(-size / 2, -size / 2, size, size, radius);
      box.lineStyle(size * 0.05, toNumber(letter ? this.theme.ink : this.theme.inkSoft), letter ? 1 : 0.4);
      box.strokeRoundedRect(-size / 2, -size / 2, size, size, radius);
    }
    view.add(box);
    // Renkten bağımsız işaretler: yeri doğruysa alt çizgi, başka yerdeyse nokta.
    if (mark === "correct") box.fillStyle(0xffffff, 1).fillRect(-size * 0.2, size * 0.36, size * 0.4, size * 0.05);
    if (mark === "present") box.fillStyle(0x182230, 1).fillCircle(0, size * 0.38, size * 0.05);
    if (letter) {
      view.add(this.label(0, -size * 0.03, letter, size * 0.68, { color: mark ? COLORS[mark].text : this.theme.ink }));
    }
  }

  private drawKeys() {
    for (const view of this.keyViews) view.destroy();
    const known = letterMarks(this.session.guesses, this.session.answer);
    this.keyViews = this.keys.map(({ value, x, y, width, height }) => {
      const mark = known.get(value);
      const isAction = value.length > 1;
      const fill = mark ? COLORS[mark].fill : isAction ? this.theme.blue : this.theme.paperUnder;
      const color = mark ? COLORS[mark].text : isAction ? this.theme.onBlue : this.theme.ink;
      const box = this.add.graphics();
      box.fillStyle(toNumber(fill), 1);
      box.fillRoundedRect(-width * 0.46, -height * 0.45, width * 0.92, height * 0.9, width * 0.12);
      const label = this.label(0, 0, value, isAction ? height * 0.36 : height * 0.48, { color, display: false });
      return this.add.container(x, y, [box, label]).setAlpha(mark === "absent" ? 0.45 : 1);
    });
  }

  private handleSession = (event: SessionEvent) => {
    const { guesses, status } = this.session;
    if (event.type === "typed") {
      playSound("pick");
      return this.drawRow(guesses.length);
    }
    if (event.type === "incomplete") {
      playSound("wrong");
      return this.shake(guesses.length);
    }
    const row = guesses.length - 1;
    const reveal = () => {
      this.drawKeys();
      if (status.won) {
        playSound("win");
        vibrate([40, 60, 40]);
        this.confetti(paletteColors);
      }
    };
    if (this.calm) {
      this.drawRow(row);
      return reveal();
    }
    const marks = evaluate(guesses[row], this.session.answer);
    marks.forEach((mark, i) => {
      const index = row * LENGTH + i;
      this.tweens.add({
        targets: this.cells[index],
        scaleY: 0,
        delay: i * FLIP_MS * 0.6,
        duration: FLIP_MS / 2,
        yoyo: true,
        onYoyo: () => {
          this.drawCell(index, guesses[row][i], mark);
          playSound("drop");
        },
      });
    });
    this.time.delayedCall((LENGTH - 1) * FLIP_MS * 0.6 + FLIP_MS, reveal);
  };

  private shake(row: number) {
    if (this.calm) return;
    const views = this.cells.slice(row * LENGTH, (row + 1) * LENGTH);
    if (this.tweens.isTweening(views[0])) return;
    this.tweens.add({ targets: views, x: `+=${this.cell * 0.08}`, duration: 45, yoyo: true, repeat: 2 });
  }
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new WordScene(session));

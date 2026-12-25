import type { DayKey } from "../../lib/day.ts";
import { difficulty } from "../../lib/level.ts";
import { createRandom, dailySeed } from "../../lib/random.ts";

export const SIZE = 4;
export type Direction = "left" | "right" | "up" | "down";
/** Soldan sağa, yukarıdan aşağıya 16 kare; 0 boş demektir. */
export type Board = readonly number[];
export type Slide = { from: number; to: number; merged: boolean };

export const directions: Direction[] = ["left", "down", "right", "up"];

/** Hafta içi 256, cuma-pazar 512. */
export function goalFor(day: DayKey): number {
  return difficulty(day, [512, 256, 256, 256, 256, 512, 512], [32, 64, 64, 128, 128, 128, 256, 256, 512, 512]);
}

/** Hareket yönündeki kenardan başlayarak dört sıranın kare numaraları. */
function lines(direction: Direction): number[][] {
  return Array.from({ length: SIZE }, (_, line) =>
    Array.from({ length: SIZE }, (_, step) => {
      const along = direction === "left" || direction === "up" ? step : SIZE - 1 - step;
      return direction === "left" || direction === "right" ? line * SIZE + along : along * SIZE + line;
    }),
  );
}
const LINES = Object.fromEntries(directions.map((d) => [d, lines(d)])) as Record<Direction, number[][]>;

/** Sayıları kaydırır; hiçbir şey oynamıyorsa null. Bir sayı aynı hamlede iki kez birleşmez. */
export function slide(board: Board, direction: Direction): { board: Board; slides: Slide[] } | null {
  const next = new Array<number>(SIZE * SIZE).fill(0);
  const slides: Slide[] = [];
  for (const line of LINES[direction]) {
    let slot = 0;
    let canMerge = false;
    for (const from of line) {
      const value = board[from];
      if (value === 0) continue;
      if (canMerge && next[line[slot - 1]] === value) {
        next[line[slot - 1]] = value * 2;
        slides.push({ from, to: line[slot - 1], merged: true });
        canMerge = false;
      } else {
        next[line[slot]] = value;
        slides.push({ from, to: line[slot], merged: false });
        slot++;
        canMerge = true;
      }
    }
  }
  return slides.some(({ from, to }) => from !== to) ? { board: next, slides } : null;
}

/** turn'uncu yeni sayı. Aynı gün aynı hamleleri yapan herkese aynı sayı gelir. */
export function spawn(day: DayKey, turn: number, board: Board): { board: Board; cell: number } {
  const random = createRandom(dailySeed(day, 1000 + turn));
  const empty = board.flatMap((value, cell) => (value === 0 ? [cell] : []));
  const cell = empty[Math.floor(random() * empty.length)];
  const value = random() < 0.9 ? 2 : 4;
  return { board: board.map((old, i) => (i === cell ? value : old)), cell };
}

export function startBoard(day: DayKey): Board {
  const empty = new Array<number>(SIZE * SIZE).fill(0);
  return spawn(day, 1, spawn(day, 0, empty).board).board;
}

export const hasMove = (board: Board) => directions.some((direction) => slide(board, direction) !== null);
export const largest = (board: Board) => Math.max(...board);

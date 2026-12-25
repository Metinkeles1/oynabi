import type { DayKey } from "../../lib/day.ts";
import { difficulty } from "../../lib/level.ts";
import { createRandom, dailySeed } from "../../lib/random.ts";

export const SIZE = 8;
export const HAND = 3;

/** Her satır bir parça: "#" dolu, "." boş, "/" yeni satır. */
const DRAWINGS = [
  "##", "#/#", "###", "#/#/#", "####", "#/#/#/#", "#####", "#/#/#/#/#",
  "##/##", "###/###/###", "###/###", "##/##/##",
  "#./##", ".#/##", "##/#.", "##/.#",
  "#../###", "..#/###", "###/#..", "###/..#", "##/#./#.", "##/.#/.#", "#./#./##", ".#/.#/##",
  "###/.#.", ".#./###", "#./##/#.", ".#/##/.#",
  "##./.##", ".##/##.", "#",
];
export type Shape = { cells: { x: number; y: number }[]; width: number; height: number; color: number };

export const shapes: Shape[] = DRAWINGS.map((drawing, index) => {
  const rows = drawing.split("/");
  return {
    cells: rows.flatMap((row, y) => [...row].flatMap((mark, x) => (mark === "#" ? [{ x, y }] : []))),
    width: rows[0].length,
    height: rows.length,
    color: (index * 3) % 8,
  };
});

export type State = {
  /** 0 boş, yoksa renk numarası + 1. */
  board: readonly number[];
  /** Elde kalan parçaların numaraları. */
  hand: readonly (number | null)[];
  /** Kaçıncı üçlü elde. */
  round: number;
  lines: number;
};
export type Placement = { slot: number; cell: number };
export type Placed = { state: State; filled: number[]; cleared: number[]; lines: number; color: number };
/** seed, günün bütün parçalarını belirler. */
export type Puzzle = { seed: number; goal: number };

export function goalFor(day: DayKey): number {
  return difficulty(day, [15, 8, 8, 10, 10, 12, 12], [2, 3, 4, 5, 6, 7, 8, 10, 12, 15]);
}

function drawHand(seed: number, round: number): number[] {
  const random = createRandom(seed + round * 7919);
  return Array.from({ length: HAND }, () => Math.floor(random() * shapes.length));
}

export function startState(puzzle: Puzzle): State {
  return { board: new Array(SIZE * SIZE).fill(0), hand: drawHand(puzzle.seed, 0), round: 0, lines: 0 };
}

/** cell, parçanın sol üst köşesinin geldiği karedir. */
export function cellsFor(shape: Shape, cell: number): number[] | null {
  const x = cell % SIZE;
  const y = Math.floor(cell / SIZE);
  if (cell < 0 || x + shape.width > SIZE || y + shape.height > SIZE) return null;
  return shape.cells.map((part) => (y + part.y) * SIZE + x + part.x);
}

export function fits(board: State["board"], shape: Shape, cell: number): boolean {
  return cellsFor(shape, cell)?.every((target) => board[target] === 0) ?? false;
}

const LINES = Array.from({ length: SIZE }, (_, i) => [
  Array.from({ length: SIZE }, (_, j) => i * SIZE + j),
  Array.from({ length: SIZE }, (_, j) => j * SIZE + i),
]).flat();

export function place(puzzle: Puzzle, state: State, { slot, cell }: Placement): Placed | null {
  const piece = state.hand[slot];
  if (piece === null || piece === undefined || !fits(state.board, shapes[piece], cell)) return null;
  const filled = cellsFor(shapes[piece], cell)!;
  const board = [...state.board];
  for (const target of filled) board[target] = shapes[piece].color + 1;
  const full = LINES.filter((line) => line.every((target) => board[target] !== 0));
  const cleared = [...new Set(full.flat())];
  for (const target of cleared) board[target] = 0;

  let hand: State["hand"] = state.hand.map((old, i) => (i === slot ? null : old));
  let round = state.round;
  if (hand.every((old) => old === null)) hand = drawHand(puzzle.seed, ++round);
  return {
    state: { board, hand, round, lines: state.lines + full.length },
    filled,
    cleared,
    lines: full.length,
    color: shapes[piece].color,
  };
}

export function placements(state: State): Placement[] {
  return state.hand.flatMap((piece, slot) =>
    piece === null
      ? []
      : state.board.flatMap((_, cell) => (fits(state.board, shapes[piece], cell) ? [{ slot, cell }] : [])),
  );
}

/** Küçük olan iyidir: dolu kare sayısı ve dolu-boş sınırlarının uzunluğu. */
function roughness(board: State["board"]): number {
  let total = 0;
  for (let i = 0; i < board.length; i++) {
    const x = i % SIZE;
    if (board[i] !== 0) total += 1;
    if (x < SIZE - 1 && (board[i] === 0) !== (board[i + 1] === 0)) total += 1;
    if (i < SIZE * (SIZE - 1) && (board[i] === 0) !== (board[i + SIZE] === 0)) total += 1;
  }
  return total;
}

/** Her adımda en düzgün tahtayı seçen basit oyuncu; hedefe ulaşırsa hamleleri verir. */
export function solve(puzzle: Puzzle): Placement[] | null {
  let state = startState(puzzle);
  const path: Placement[] = [];
  while (state.lines < puzzle.goal) {
    let best: { score: number; placement: Placement; state: State } | null = null;
    for (const placement of placements(state)) {
      const placed = place(puzzle, state, placement)!;
      const score = roughness(placed.state.board) - placed.lines * 4;
      if (!best || score < best.score) best = { score, placement, state: placed.state };
    }
    if (!best) return null;
    path.push(best.placement);
    state = best.state;
  }
  return path;
}

/** Günün parçaları. Hedefine ulaşılamayan diziler atlanır. */
export function createPuzzle(day: DayKey): Puzzle {
  const goal = goalFor(day);
  for (let salt = 2000; ; salt++) {
    const puzzle = { seed: dailySeed(day, salt), goal };
    if (solve(puzzle)) return puzzle;
  }
}

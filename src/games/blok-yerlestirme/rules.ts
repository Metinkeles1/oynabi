import { createRandom } from "../../lib/random.ts";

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
  score: number;
  /** Art arda çizgi temizleyen parça sayısı. */
  combo: number;
};
export type Placement = { slot: number; cell: number };
export type Placed = { state: State; filled: number[]; cleared: number[]; lines: number; gained: number; color: number };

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

/** Parçayı koyar ve dolan çizgileri siler. */
function drop(board: State["board"], shape: Shape, cell: number) {
  const filled = cellsFor(shape, cell)!;
  const next = [...board];
  for (const target of filled) next[target] = shape.color + 1;
  const full = LINES.filter((line) => line.every((target) => next[target] !== 0));
  const cleared = [...new Set(full.flat())];
  for (const target of cleared) next[target] = 0;
  return { board: next, filled, cleared, lines: full.length };
}

/** Parçaların hepsi, bir sırayla tahtaya sığıyor mu? */
function fitsAll(board: State["board"], pieces: number[]): boolean {
  return pieces.length === 0 || pieces.some((piece, i) => {
    const rest = pieces.filter((_, other) => other !== i);
    return board.some((_, cell) => fits(board, shapes[piece], cell) && fitsAll(drop(board, shapes[piece], cell).board, rest));
  });
}

/** Yeni üçlü. Tahtaya sığan bir üçlü aranır; oyun şanssız parçayla değil, dolan tahtayla biter. */
function drawHand(seed: number, round: number, board: State["board"]): number[] {
  const random = createRandom(seed + round * 7919);
  const draw = () => Array.from({ length: HAND }, () => Math.floor(random() * shapes.length));
  const free = board.filter((value) => value === 0).length;
  let hand = draw();
  // Çok dolu tahtada arama uzar ve zaten oyunun sonudur.
  for (let tries = 0; tries < 10 && free > 14 && !fitsAll(board, hand); tries++) hand = draw();
  return hand;
}

export function startState(seed: number): State {
  const board = new Array<number>(SIZE * SIZE).fill(0);
  return { board, hand: drawHand(seed, 0, board), round: 0, score: 0, combo: 0 };
}

/** Her kare 1 puan. Çizgiler birlikte silinince ve art arda gelince değeri katlanır. */
export function place(seed: number, state: State, { slot, cell }: Placement): Placed | null {
  const piece = state.hand[slot];
  if (piece === null || piece === undefined || !fits(state.board, shapes[piece], cell)) return null;
  const { board, filled, cleared, lines } = drop(state.board, shapes[piece], cell);
  const combo = lines > 0 ? state.combo + 1 : 0;
  const gained = filled.length + 10 * lines * lines * Math.max(1, combo);
  let hand: State["hand"] = state.hand.map((old, i) => (i === slot ? null : old));
  let round = state.round;
  if (hand.every((old) => old === null)) hand = drawHand(seed, ++round, board);
  return {
    state: { board, hand, round, score: state.score + gained, combo },
    filled, cleared, lines, gained,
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

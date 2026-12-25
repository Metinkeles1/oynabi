import { starsFor } from "../../lib/stars.ts";
import type { Level, Side, VersusRules } from "../../lib/versus.ts";

/** 24 noktanın 7x7 ızgaradaki yerleri; dıştan içe üç kare, her birinde sol üstten saat yönünde. */
export const points = [3, 2, 1].flatMap((ring) =>
  [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([x, y]) => ({
    x: 3 + x * ring,
    y: 3 + y * ring,
  })),
);

export const neighbors: number[][] = points.map((_, point) => {
  const ring = Math.floor(point / 8);
  const spot = point % 8;
  const near = [ring * 8 + ((spot + 1) % 8), ring * 8 + ((spot + 7) % 8)];
  // Kareler yalnızca kenar ortalarından birbirine bağlanır.
  if (spot % 2 === 1) near.push(...[point - 8, point + 8].filter((other) => other >= 0 && other < 24));
  return near;
});

export const mills: number[][] = [
  ...[0, 1, 2].flatMap((ring) => [0, 2, 4, 6].map((corner) => [0, 1, 2].map((i) => ring * 8 + ((corner + i) % 8)))),
  ...[1, 3, 5, 7].map((spot) => [spot, spot + 8, spot + 16]),
];
const millsAt = points.map((_, point) => mills.filter((mill) => mill.includes(point)));

const PIECES = 9;
/** Bu kadar hamle taş alınmadan geçerse oyun berabere biter. */
const QUIET_LIMIT = 50;

export type State = {
  /** 0 boş, 1 kırmızı, 2 mavi. */
  board: readonly number[];
  /** Henüz konmamış taşlar. */
  inHand: readonly [number, number];
  turn: Side;
  quiet: number;
};
/** from -1 ise taş elden konur; capture -1 ise taş alınmaz. */
export type Move = { from: number; to: number; capture: number };

export const start = (): State => ({ board: new Array(24).fill(0), inHand: [PIECES, PIECES], turn: 0, quiet: 0 });

const pieceOf = (side: Side) => side + 1;
const otherSide = (side: Side): Side => (side === 0 ? 1 : 0);
const pointsOf = (board: readonly number[], side: Side) =>
  board.flatMap((value, point) => (value === pieceOf(side) ? [point] : []));
const inMill = (board: readonly number[], point: number) =>
  millsAt[point].some((mill) => mill.every((other) => board[other] === board[point]));

/** Üçlüdeki taşlar, dışarıda taş varken alınamaz. */
function capturable(board: readonly number[], side: Side): number[] {
  const all = pointsOf(board, side);
  const free = all.filter((point) => !inMill(board, point));
  return free.length > 0 ? free : all;
}

export function legalMoves({ board, inHand, turn }: State): Move[] {
  const empty = board.flatMap((value, point) => (value === 0 ? [point] : []));
  const own = pointsOf(board, turn);
  let steps: { from: number; to: number }[];
  if (inHand[turn] > 0) steps = empty.map((to) => ({ from: -1, to }));
  else if (own.length < 3) steps = [];
  // Üç taşı kalan oyuncu istediği boş noktaya uçar.
  else if (own.length === 3) steps = own.flatMap((from) => empty.map((to) => ({ from, to })));
  else steps = own.flatMap((from) => neighbors[from].filter((to) => board[to] === 0).map((to) => ({ from, to })));

  return steps.flatMap(({ from, to }) => {
    const next = [...board];
    if (from !== -1) next[from] = 0;
    next[to] = pieceOf(turn);
    if (!inMill(next, to)) return [{ from, to, capture: -1 }];
    const targets = capturable(next, otherSide(turn));
    return targets.length > 0 ? targets.map((capture) => ({ from, to, capture })) : [{ from, to, capture: -1 }];
  });
}

function apply({ board, inHand, turn, quiet }: State, { from, to, capture }: Move): State {
  const next = [...board];
  const hand: [number, number] = [inHand[0], inHand[1]];
  if (from === -1) hand[turn]--;
  else next[from] = 0;
  next[to] = pieceOf(turn);
  if (capture !== -1) next[capture] = 0;
  return { board: next, inHand: hand, turn: otherSide(turn), quiet: from === -1 || capture !== -1 ? 0 : quiet + 1 };
}

export function play(state: State, move: Move): State | null {
  const isLegal = legalMoves(state).some(
    ({ from, to, capture }) => from === move?.from && to === move.to && capture === move.capture,
  );
  return isLegal ? apply(state, move) : null;
}

/** Üç taştan aza düşen veya kıpırdayamayan oyuncu kaybeder. */
export function winner(state: State): Side | "draw" | null {
  const { board, inHand, turn, quiet } = state;
  if (inHand[turn] === 0 && pointsOf(board, turn).length < 3) return otherSide(turn);
  if (legalMoves(state).length === 0) return otherSide(turn);
  return quiet >= QUIET_LIMIT ? "draw" : null;
}

/** Sırası gelen oyuncu açısından konumun değeri. */
function evaluate({ board, inHand, turn }: State): number {
  let total = 0;
  for (const side of [0, 1] as Side[]) {
    const own = pointsOf(board, side);
    let value = (own.length + inHand[side]) * 100;
    for (const point of own) value += neighbors[point].filter((near) => board[near] === 0).length * 2 + neighbors[point].length;
    for (const mill of mills) {
      const mine = mill.filter((point) => board[point] === pieceOf(side)).length;
      const empty = mill.filter((point) => board[point] === 0).length;
      if (mine === 3) value += 12;
      else if (mine === 2 && empty === 1) value += 10;
    }
    total += side === turn ? value : -value;
  }
  return total;
}

const WIN = 100_000;

function search(state: State, depth: number, alpha: number, beta: number): number {
  const { board, inHand, turn } = state;
  if (inHand[turn] === 0 && pointsOf(board, turn).length < 3) return -WIN - depth;
  if (depth === 0) return evaluate(state);
  const moves = legalMoves(state);
  if (moves.length === 0) return -WIN - depth;
  if (state.quiet >= QUIET_LIMIT) return 0;
  // Taş alan hamleler önce denenir; arama çok daha erken kesilir.
  moves.sort((a, b) => Number(b.capture !== -1) - Number(a.capture !== -1));
  let best = -Infinity;
  for (const move of moves) {
    best = Math.max(best, -search(apply(state, move), depth - 1, -beta, -alpha));
    alpha = Math.max(alpha, best);
    if (alpha >= beta) break;
  }
  return best;
}

const DEPTHS: Record<Level, number> = { 0: 0, 1: 0, 2: 1, 3: 2, 4: 3 };

export function choose(state: State, level: Level, random: () => number): Move {
  let best: { move: Move; value: number } | null = null;
  for (const move of legalMoves(state)) {
    // Kolay seviyede büyük pay, bilgisayarın ara sıra fırsat kaçırmasını sağlar.
    const noise = random() * [160, 40, 4, 4, 4][level];
    const value: number = -search(apply(state, move), DEPTHS[level], -Infinity, best ? -(best.value - noise) : Infinity) + noise;
    if (!best || value > best.value) best = { move, value };
  }
  return best!.move;
}

export const rules: VersusRules<State, Move> = {
  start,
  play,
  turn: (state) => state.turn,
  winner,
  choose,
  victory: (_, moveCount) => {
    const moves = Math.ceil(moveCount / 2);
    return {
      score: moves, scoreLabel: "Hamle", summary: `bilgisayarı ${moves} hamlede yendim`,
      stars: starsFor(moves, 18, 26), goal: "En çok 18 hamlede kazan",
    };
  },
};

import type { Level, Side, VersusRules } from "../../lib/versus.ts";

/**
 * 0-5 kırmızının kuyuları, 6 kırmızının hazinesi, 7-12 mavinin kuyuları, 13 mavinin hazinesi.
 * Taşlar numara sırasıyla dağıtılır.
 */
export type State = { pits: readonly number[]; turn: Side; over: boolean };
export type Move = number;
/** Dağıtımın sahnede adım adım gösterilebilmesi için ayrıntıları. */
export type Sowing = { state: State; path: number[]; captured: number[]; treasury: number };

const STONES = 4;
const TOTAL = STONES * 12;

export const treasuryOf = (side: Side) => (side === 0 ? 6 : 13);
export const sideOf = (pit: number): Side => (pit <= 6 ? 0 : 1);
export const isTreasury = (pit: number) => pit === 6 || pit === 13;
export const opposite = (pit: number) => 12 - pit;
const pitsOf = (side: Side) => Array.from({ length: 6 }, (_, i) => side * 7 + i);

export function start(): State {
  return { pits: Array.from({ length: 14 }, (_, i) => (isTreasury(i) ? 0 : STONES)), turn: 0, over: false };
}

export function legalMoves({ pits, turn, over }: State): Move[] {
  return over ? [] : pitsOf(turn).filter((pit) => pits[pit] > 0);
}

export function sow(state: State, pit: Move): Sowing | null {
  if (!legalMoves(state).includes(pit)) return null;
  const { turn } = state;
  const other: Side = turn === 0 ? 1 : 0;
  const treasury = treasuryOf(turn);
  const pits = [...state.pits];
  const stones = pits[pit];
  pits[pit] = 0;

  // İlk taş alındığı kuyuya bırakılır; kuyuda tek taş varsa doğrudan yandaki kuyuya geçer.
  const path: number[] = [];
  let target = stones === 1 ? pit + 1 : pit;
  while (path.length < stones) {
    target %= 14;
    if (target !== treasuryOf(other)) {
      pits[target]++;
      path.push(target);
    }
    target++;
  }

  const last = path[path.length - 1];
  const captured: number[] = [];
  if (!isTreasury(last)) {
    if (sideOf(last) === other && pits[last] % 2 === 0) captured.push(last);
    if (sideOf(last) === turn && pits[last] === 1 && pits[opposite(last)] > 0) captured.push(last, opposite(last));
  }
  for (const from of captured) {
    pits[treasury] += pits[from];
    pits[from] = 0;
  }

  // Taşları önce biten oyuncu, rakibin kuyularında kalanları da alır.
  const finished = ([turn, other] as Side[]).find((side) => pitsOf(side).every((from) => pits[from] === 0));
  if (finished !== undefined) {
    for (const from of pitsOf(finished === 0 ? 1 : 0)) {
      pits[treasuryOf(finished)] += pits[from];
      pits[from] = 0;
    }
  }
  const next = last === treasury ? turn : other;
  return { state: { pits, turn: next, over: finished !== undefined }, path, captured, treasury };
}

export function winner({ pits, over }: State): Side | "draw" | null {
  if (!over) return null;
  if (pits[6] === pits[13]) return "draw";
  return pits[6] > pits[13] ? 0 : 1;
}

/** Alfa-beta araması; sonuç, sırası gelen oyuncunun hazine farkıdır. */
function search(state: State, depth: number, alpha: number, beta: number): number {
  const mine = state.pits[treasuryOf(state.turn)];
  const theirs = state.pits[treasuryOf(state.turn === 0 ? 1 : 0)];
  if (depth === 0 || state.over) return mine - theirs;
  let best = -Infinity;
  for (const move of legalMoves(state)) {
    const next = sow(state, move)!.state;
    const value =
      next.turn === state.turn ? search(next, depth - 1, alpha, beta) : -search(next, depth - 1, -beta, -alpha);
    best = Math.max(best, value);
    alpha = Math.max(alpha, value);
    if (alpha >= beta) break;
  }
  return best;
}

const DEPTHS: Record<Level, number> = { 0: 0, 1: 0, 2: 2, 3: 4, 4: 5 };

export function choose(state: State, level: Level, random: () => number): Move {
  const scored = legalMoves(state).map((move) => {
    const next = sow(state, move)!.state;
    const sign = next.turn === state.turn ? 1 : -1;
    // Eşit hamleler arasında seçim güne göre değişir.
    return { move, value: sign * search(next, DEPTHS[level], -Infinity, Infinity) + random() * (level === 0 ? 14 : 0.5) };
  });
  return scored.reduce((best, item) => (item.value > best.value ? item : best)).move;
}

export const rules: VersusRules<State, Move> = {
  start,
  play: (state, move) => sow(state, move)?.state ?? null,
  turn: (state) => state.turn,
  winner,
  choose,
  victory: ({ pits }) => ({
    score: `${pits[6]}-${TOTAL - pits[6]}`,
    scoreLabel: "Taş",
    summary: `bilgisayarı ${pits[6]}-${TOTAL - pits[6]} yendim`,
    value: TOTAL - pits[6],
  }),
  // Değer rakibin taşıdır; çocuğa kendi taşı söylenir.
  goals: { three: 20, two: 22, text: (limit) => `En az ${TOTAL - limit} taş` },
};

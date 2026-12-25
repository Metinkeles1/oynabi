import { dayNumber, describeDay, type DayKey } from "../../lib/day.ts";

export const CAPACITY = 4;
export const EMPTY_TUBES = 2;
export const MAX_COLORS = 8;

/** Bir tüp, alttan üste doğru renk numaraları. */
export type Tube = readonly number[];
export type Tubes = readonly Tube[];
export type Move = { from: number; to: number; count: number };

/** Pazar'dan başlayarak haftanın günlerine göre renk sayısı. */
const COLORS_BY_WEEKDAY = [8, 5, 5, 6, 6, 7, 7];

export function colorCount(day: DayKey): number {
  return COLORS_BY_WEEKDAY[describeDay(day).weekdayIndex];
}

/** Üstte yan yana duran aynı renkli bilyelerin sayısı. */
export function topRun(tube: Tube): number {
  let count = 0;
  while (count < tube.length && tube[tube.length - 1 - count] === tube[tube.length - 1]) count++;
  return count;
}

export function isTubeComplete(tube: Tube): boolean {
  return tube.length === CAPACITY && topRun(tube) === CAPACITY;
}

export function isSolved(tubes: Tubes): boolean {
  return tubes.every((tube) => tube.length === 0 || isTubeComplete(tube));
}

/** Kurala uygunsa hamleyi verir. Aynı renkli üst bilyelerden sığanlar birlikte gider. */
export function getMove(tubes: Tubes, from: number, to: number): Move | null {
  const source = tubes[from];
  const target = tubes[to];
  if (!source || !target || from === to || source.length === 0 || isTubeComplete(source)) return null;
  if (target.length > 0 && target[target.length - 1] !== source[source.length - 1]) return null;
  const count = Math.min(topRun(source), CAPACITY - target.length);
  return count > 0 ? { from, to, count } : null;
}

export function applyMove(tubes: Tubes, { from, to, count }: Move): Tubes {
  const balls = tubes[from].slice(tubes[from].length - count);
  return tubes.map((tube, index) => {
    if (index === from) return tube.slice(0, tube.length - count);
    if (index === to) return [...tube, ...balls];
    return tube;
  });
}

export function undoMove(tubes: Tubes, { from, to, count }: Move): Tubes {
  return applyMove(tubes, { from: to, to: from, count });
}

/** Bir işe yarayabilecek hamleler. Tek renkli tüpü boş tüpe taşımak sayılmaz. */
export function usefulMoves(tubes: Tubes): Move[] {
  const moves: Move[] = [];
  const firstEmpty = tubes.findIndex((tube) => tube.length === 0);
  for (let from = 0; from < tubes.length; from++) {
    const isUniform = topRun(tubes[from]) === tubes[from].length;
    for (let to = 0; to < tubes.length; to++) {
      if (tubes[to].length === 0 && (isUniform || to !== firstEmpty)) continue;
      const move = getMove(tubes, from, to);
      if (move) moves.push(move);
    }
  }
  // Dolu tüpe giden hamleler önce denenir; boş tüpler yedekte kalır.
  return moves.sort((a, b) => Number(tubes[a.to].length === 0) - Number(tubes[b.to].length === 0));
}

/** Tüplerin sırası önemsizdir; aynı durum tekrar aranmaz. */
const stateKey = (tubes: Tubes) => tubes.map((tube) => tube.join("")).sort().join("|");

/** Derinlemesine arama. Sınır, süreye değil durum sayısına bağlıdır; her telefonda sonuç aynıdır. */
export function solve(start: Tubes, stateLimit = 20_000): Move[] | null {
  const seen = new Set([stateKey(start)]);
  const stack = [{ tubes: start, moves: usefulMoves(start), next: 0 }];
  const path: Move[] = [];

  while (stack.length > 0) {
    const node = stack[stack.length - 1];
    if (isSolved(node.tubes)) return path;
    if (node.next === node.moves.length) {
      stack.pop();
      path.pop();
      continue;
    }
    const move = node.moves[node.next++];
    const tubes = applyMove(node.tubes, move);
    const key = stateKey(tubes);
    if (seen.has(key)) continue;
    if (seen.size >= stateLimit) return null;
    seen.add(key);
    path.push(move);
    stack.push({ tubes, moves: usefulMoves(tubes), next: 0 });
  }
  return null;
}

/** mulberry32: aynı tohum her cihazda aynı sayıları verir. */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function deal(colors: number, random: () => number): Tubes {
  const balls = Array.from({ length: colors * CAPACITY }, (_, i) => Math.floor(i / CAPACITY));
  for (let i = balls.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [balls[i], balls[j]] = [balls[j], balls[i]];
  }
  return Array.from({ length: colors + EMPTY_TUBES }, (_, i) =>
    balls.slice(i * CAPACITY, (i + 1) * CAPACITY),
  );
}

/** Günün bölümü. Çözülemeyen veya hazır biten tüp içeren dağıtımlar atlanır. */
export function createPuzzle(day: DayKey): Tubes {
  const random = createRandom(Math.imul(dayNumber(day), 0x9e3779b1));
  const colors = colorCount(day);
  for (;;) {
    const tubes = deal(colors, random);
    if (!tubes.some(isTubeComplete) && solve(tubes)) return tubes;
  }
}

import type { DayKey } from "../../lib/day.ts";
import { difficulty } from "../../lib/level.ts";
import { createRandom, dailySeed } from "../../lib/random.ts";

/** 0 sağ, 1 aşağı, 2 sol, 3 yukarı */
export type Direction = 0 | 1 | 2 | 3;
/** cells baştan kuyruğa dizilir; tırtıl başının baktığı yöne dümdüz gider. */
export type Caterpillar = { cells: number[]; direction: Direction };
export type Garden = { width: number; height: number; caterpillars: Caterpillar[] };

type Size = readonly [width: number, height: number, longest: number];
const STEPS: Size[] = [
  [4, 5, 3], [5, 6, 4], [5, 7, 4], [6, 7, 5], [6, 8, 5], [7, 8, 5], [7, 9, 6], [8, 9, 6], [8, 10, 6], [8, 10, 7],
];
const WEEKLY: Size[] = [STEPS[9], STEPS[4], STEPS[4], STEPS[5], STEPS[5], STEPS[6], STEPS[6]];
const DIRECTIONS: Direction[] = [0, 1, 2, 3];
const ATTEMPTS = 24;

/** Yandaki kare; bahçenin dışındaysa null. */
function neighbor(cell: number, direction: Direction, width: number, height: number): number | null {
  const x = (cell % width) + (direction === 0 ? 1 : direction === 2 ? -1 : 0);
  const y = Math.floor(cell / width) + (direction === 1 ? 1 : direction === 3 ? -1 : 0);
  return x >= 0 && x < width && y >= 0 && y < height ? y * width + x : null;
}

/** Baştan bahçenin kenarına kadar geçilecek kareler. */
export function pathOut(head: number, direction: Direction, width: number, height: number): number[] {
  const path: number[] = [];
  for (let cell = neighbor(head, direction, width, height); cell !== null; cell = neighbor(cell, direction, width, height)) {
    path.push(cell);
  }
  return path;
}

/** Yolu kapatan ilk tırtıl ve ona kadar kalan boş kare sayısı; yol açıksa null. */
export function findBlocker(garden: Garden, gone: ReadonlySet<number>, index: number): { index: number; steps: number } | null {
  const { cells, direction } = garden.caterpillars[index];
  const path = pathOut(cells[0], direction, garden.width, garden.height);
  for (let steps = 0; steps < path.length; steps++) {
    const blocker = garden.caterpillars.findIndex((other, i) => !gone.has(i) && other.cells.includes(path[steps]));
    if (blocker !== -1) return { index: blocker, steps };
  }
  return null;
}

export const findFree = (garden: Garden, gone: ReadonlySet<number>) =>
  garden.caterpillars.flatMap((_, i) => (!gone.has(i) && !findBlocker(garden, gone, i) ? [i] : []));

/**
 * Her yeni tırtılın yolu, o ana kadar konanlara göre açıktır. Bu yüzden son konan ilk çıkar ve bahçe hep boşalır.
 * Çıkan tırtıl yalnızca yer açtığı için oyuncu hiçbir sırayla kilitlenemez.
 */
function grow([width, height, longest]: Size, random: () => number): Garden {
  const taken = new Set<number>();
  const caterpillars: Caterpillar[] = [];
  const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];

  for (;;) {
    const spots: { head: number; direction: Direction; path: number[]; neck: number }[] = [];
    for (let head = 0; head < width * height; head++) {
      if (taken.has(head)) continue;
      for (const direction of DIRECTIONS) {
        const neck = neighbor(head, ((direction + 2) % 4) as Direction, width, height);
        if (neck === null || taken.has(neck)) continue;
        const path = pathOut(head, direction, width, height);
        if (!path.some((cell) => taken.has(cell))) spots.push({ head, direction, path, neck });
      }
    }
    if (spots.length === 0) return { width, height, caterpillars };

    // Uzun yol, sonradan konanların önünü kesmesi için yer bırakır; bulmacayı bu zorlaştırır.
    const { head, direction, path, neck } = [pick(spots), pick(spots), pick(spots)].reduce((best, spot) =>
      spot.path.length > best.path.length ? spot : best,
    );
    const cells = [head, neck];
    const length = 2 + Math.floor(random() * (longest - 1));
    while (cells.length < length) {
      const next = DIRECTIONS.map((side) => neighbor(cells[cells.length - 1], side, width, height)).filter(
        (cell): cell is number => cell !== null && !taken.has(cell) && !cells.includes(cell) && !path.includes(cell),
      );
      if (next.length === 0) break;
      cells.push(pick(next));
    }
    for (const cell of cells) taken.add(cell);
    caterpillars.push({ cells, direction });
  }
}

/** Birkaç bahçe büyütülür; en dolu ve başta en az tırtılın çıkabildiği seçilir. */
export function createGarden(day: DayKey): Garden {
  const size = difficulty(day, WEEKLY, STEPS);
  const nobody = new Set<number>();
  let best: Garden | null = null;
  let bestScore = -Infinity;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const garden = grow(size, createRandom(dailySeed(day, 7000 + attempt)));
    const filled = garden.caterpillars.reduce((total, { cells }) => total + cells.length, 0) / (size[0] * size[1]);
    const score = filled - (2 * findFree(garden, nobody).length) / garden.caterpillars.length;
    if (score > bestScore) [best, bestScore] = [garden, score];
  }
  return best!;
}

import { dayNumber, type DayKey } from "../../lib/day.ts";
import { difficulty, levelOf } from "../../lib/level.ts";
import { createRandom, dailySeed } from "../../lib/random.ts";
import { FIRST_DAY, levelSalts, salts } from "./salts.ts";

export const SIZE = 6;
export const EXIT_ROW = 2;
/** İlk araç oyuncunundur: yataydır, iki karedir ve sağdaki kapıdan çıkar. */
export const GOAL = SIZE - 2;
const MAX_STATES = 5000;

/** line, aracın içinde durduğu satır veya sütundur; araç yalnızca onun boyunca kayar. */
export type Vehicle = { line: number; length: 2 | 3; vertical: boolean; color: number };
export type Level = { vehicles: Vehicle[]; start: number[]; fewest: number };
export type Move = { vehicle: number; to: number };

export const cellsOf = ({ line, length, vertical }: Vehicle, position: number) =>
  Array.from({ length }, (_, i) => (vertical ? (position + i) * SIZE + line : line * SIZE + position + i));

function occupied(vehicles: Vehicle[], positions: number[]) {
  const grid = new Uint8Array(SIZE * SIZE);
  vehicles.forEach((vehicle, i) => cellsOf(vehicle, positions[i]).forEach((cell) => (grid[cell] = 1)));
  return grid;
}

/** Aracın kayabileceği en geri ve en ileri yer. */
export function rangeOf(vehicles: Vehicle[], positions: number[], index: number, grid = occupied(vehicles, positions)) {
  const { line, length, vertical } = vehicles[index];
  const free = (place: number) => place >= 0 && place < SIZE && grid[vertical ? place * SIZE + line : line * SIZE + place] === 0;
  let min = positions[index];
  let max = min;
  while (free(min - 1)) min--;
  while (free(max + length)) max++;
  return { min, max };
}

/** Başlangıçtan ulaşılan bütün durumlar ve aralarındaki geçişler. Çok büyükse null. */
function explore(vehicles: Vehicle[], start: number[]) {
  const keyOf = (positions: number[]) => positions.reduce((key, position) => key * SIZE + position, 0);
  const states = [start];
  const links: number[][] = [];
  const known = new Map([[keyOf(start), 0]]);
  for (let i = 0; i < states.length; i++) {
    const positions = states[i];
    const grid = occupied(vehicles, positions);
    links.push([]);
    for (let v = 0; v < vehicles.length; v++) {
      const { min, max } = rangeOf(vehicles, positions, v, grid);
      for (let to = min; to <= max; to++) {
        if (to === positions[v]) continue;
        const next = positions.with(v, to);
        const key = keyOf(next);
        let index = known.get(key);
        if (index === undefined) {
          index = states.length;
          if (index >= MAX_STATES) return null;
          known.set(key, index);
          states.push(next);
        }
        links[i].push(index);
      }
    }
  }
  return { states, links };
}

/** Her durumdan çıkışa en az kaç hamle kaldığı; çıkış yoksa -1. */
function distances({ states, links }: { states: number[][]; links: number[][] }) {
  const left = new Int16Array(states.length).fill(-1);
  const queue = states.flatMap((positions, i) => (positions[0] === GOAL ? [i] : []));
  for (const i of queue) left[i] = 0;
  for (let head = 0; head < queue.length; head++) {
    for (const next of links[queue[head]]) {
      if (left[next] !== -1) continue;
      left[next] = left[queue[head]] + 1;
      queue.push(next);
    }
  }
  return left;
}

/** En kısa çözüm; yoksa null. */
export function solve(vehicles: Vehicle[], start: number[]): Move[] | null {
  const graph = explore(vehicles, start);
  if (!graph) return null;
  const left = distances(graph);
  if (left[0] === -1) return null;
  const moves: Move[] = [];
  for (let i = 0; left[i] > 0; ) {
    const next = graph.links[i].find((link) => left[link] === left[i] - 1)!;
    const vehicle = graph.states[i].findIndex((position, v) => position !== graph.states[next][v]);
    moves.push({ vehicle, to: graph.states[next][vehicle] });
    i = next;
  }
  return moves;
}

function layOut(day: DayKey, salt: number): Level | null {
  const random = createRandom(dailySeed(day, salt));
  const int = (count: number) => Math.floor(random() * count);
  const target = difficulty(day, [15, 7, 7, 9, 9, 12, 12], [2, 3, 4, 5, 6, 7, 8, 10, 12, 14]);
  const vehicles: Vehicle[] = [{ line: EXIT_ROW, length: 2, vertical: false, color: 0 }];
  const positions = [int(3)];
  // Kolay bölümlerde az araç vardır.
  const count = (levelOf(day) === null ? 9 : Math.min(9, target + 2)) + int(4);
  for (let tries = 0; tries < 80 && vehicles.length < count; tries++) {
    const vehicle: Vehicle = {
      line: int(SIZE),
      length: random() < 0.3 ? 3 : 2,
      vertical: random() < 0.55,
      color: 1 + ((vehicles.length - 1) % 7),
    };
    // Çıkış satırındaki yatay araç kapıyı hep kapatır.
    if (!vehicle.vertical && vehicle.line === EXIT_ROW) continue;
    const position = int(SIZE - vehicle.length + 1);
    const grid = occupied(vehicles, positions);
    if (cellsOf(vehicle, position).some((cell) => grid[cell])) continue;
    vehicles.push(vehicle);
    positions.push(position);
  }
  const graph = explore(vehicles, positions);
  if (!graph) return null;
  const left = distances(graph);
  const starts = graph.states.filter((_, i) => left[i] === target);
  return starts.length > 0 ? { vehicles, start: starts[int(starts.length)], fewest: target } : null;
}

/** İstenen zorlukta bölüm veren ilk tohumu arar; zor günlerde bir saniyeyi bulur. */
export function findSalt(day: DayKey): number {
  for (let salt = 0; ; salt++) if (layOut(day, 9000 + salt)) return salt;
}

/** Günün otoparkı: en kısa çözümü hafta sonuna doğru uzar. Üç yılın ve bölümlerin tohumu önceden bulunmuştur. */
export function createLevel(day: DayKey): Level {
  const level = levelOf(day);
  const salt = (level === null ? salts[dayNumber(day) - dayNumber(FIRST_DAY)] : levelSalts[level - 1]) ?? findSalt(day);
  return layOut(day, 9000 + salt)!;
}

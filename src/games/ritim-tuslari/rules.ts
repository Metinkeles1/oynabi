import { parseNotes, type Song } from "./songs.ts";

export const LANES = 4;
export const HEARTS = 3;
/** Ekrana sığan satır; bir satır en kısa notadır. */
export const VIEW_ROWS = 4.8;
/** Vuruş çizgisinin altında kalan satır; tuş burayı da geçince kaçmış sayılır. */
export const BELOW = 1.05;
/** Bundan uzun nota basılı tutulur. */
const HOLD_FROM = 4;
const GAP_ROWS = 4;

export type Tile = {
  /** Kaçıncı satırda çalınacağı */
  start: number;
  /** Tuşun boyu, satır */
  rows: number;
  lane: number;
  midi: number;
  length: number;
  state: "waiting" | "held" | "done" | "missed";
};
export type Grade = "perfect" | "great" | "good";
export const GRADE_POINTS: Record<Grade, number> = { perfect: 3, great: 2, good: 1 };

export const roundSpeed = (song: Song, round: number) => song.speed * Math.min(2.2, 1.13 ** round);
export const isLong = (tile: Tile) => tile.rows > 1;

/** Ezginin bir turu. Art arda iki tuş aynı sütuna düşmez; ezgi yükselince sütun çoğunlukla sağa kayar. */
export function layTiles(song: Song, from: number, random: () => number): { tiles: Tile[]; end: number } {
  let start = from;
  let lane = Math.floor(random() * LANES);
  let before = 0;
  const tiles = parseNotes(song.notes).map(({ midi, length }): Tile => {
    const way = midi === before ? (random() < 0.5 ? 1 : -1) : Math.sign(midi - before);
    const step = random() < 0.3 ? 2 : 1;
    const next = lane + way * step;
    lane = next >= 0 && next < LANES ? next : lane - way >= 0 && lane - way < LANES ? lane - way : (lane + 1) % LANES;
    before = midi;
    const tile: Tile = { start, rows: length >= HOLD_FROM ? length - 1 : 1, lane, midi, length, state: "waiting" };
    start += length;
    return tile;
  });
  return { tiles, end: start + GAP_ROWS };
}

/** Tuşun ortası çizgiye ne kadar yakınsa puan o kadar çoktur. */
export function gradeOf(tile: Tile, position: number): Grade {
  const off = Math.abs(tile.start + 0.35 - position);
  return off < 0.45 ? "perfect" : off < 1 ? "great" : "good";
}

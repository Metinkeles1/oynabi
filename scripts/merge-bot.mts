import { directions, slide, spawn, type Board, type Direction } from "../src/games/sayi-birlestirme/rules.ts";
import { Session } from "../src/games/sayi-birlestirme/session.ts";

/** Basit oyuncu: boş kare, köşe ve sıralı dizilişe bakar, iki hamle ileriyi dener. */
const WEIGHTS = [15, 14, 13, 12, 8, 9, 10, 11, 7, 6, 5, 4, 0, 1, 2, 3].map((n) => 1.6 ** n);
const score = (board: Board) =>
  board.reduce((sum, value, i) => sum + value * WEIGHTS[i], 0) * (1 + board.filter((v) => v === 0).length * 0.12);
function best(day: string, turn: number, board: Board, depth: number): [number, Direction | null] {
  let top: [number, Direction | null] = [-1, null];
  for (const direction of directions) {
    const moved = slide(board, direction);
    if (!moved) continue;
    const next = spawn(day, turn, moved.board).board;
    const value = depth === 0 ? score(next) : best(day, turn + 1, next, depth - 1)[0];
    if (value > top[0]) top = [value, direction];
  }
  return top;
}

/** Hedefe ulaşan oturum; bazı bölümlerde daha ileriyi görmek gerekir. */
export function finishMerge(day: string): Session | null {
  for (let depth = 2; depth <= 5; depth++) {
    const attempt = new Session(day);
    while (!attempt.status.won && !attempt.status.lost) {
      attempt.move(best(day, attempt.status.moveCount + 2, attempt.board, depth)[1]!);
    }
    if (attempt.status.won) return attempt;
  }
  return null;
}

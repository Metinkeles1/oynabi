import { STEP, solve } from "../src/games/engelden-kac/rules.ts";
import type { Session as Runner } from "../src/games/engelden-kac/session.ts";
import { SIZE, place, placements, type State } from "../src/games/blok-yerlestirme/rules.ts";
import type { Session as Blocks } from "../src/games/blok-yerlestirme/session.ts";
import { directions, slide, type Board } from "../src/games/sayi-birlestirme/rules.ts";
import type { Session as Merge } from "../src/games/sayi-birlestirme/session.ts";

const WEIGHTS = [15, 14, 13, 12, 8, 9, 10, 11, 7, 6, 5, 4, 0, 1, 2, 3].map((n) => 1.6 ** n);
const value = (board: Board) =>
  board.reduce((sum, n, i) => sum + n * WEIGHTS[i], 0) * (1 + board.filter((n) => n === 0).length * 0.12);

/** Büyük sayıları köşede toplayan basit oyuncu; oyun bitene kadar oynar. */
export function playMerge(session: Merge) {
  while (!session.status.over) {
    const options = directions.flatMap((direction) => {
      const moved = slide(session.state.board, direction);
      return moved ? [{ direction, value: value(moved.board) }] : [];
    });
    session.move(options.reduce((best, option) => (option.value > best.value ? option : best)).direction);
  }
}

/** Küçük olan iyidir: dolu kare sayısı ve dolu-boş sınırlarının uzunluğu. */
function roughness(board: State["board"]): number {
  return board.reduce((total, n, i) => {
    const right = i % SIZE < SIZE - 1 && (n === 0) !== (board[i + 1] === 0);
    const below = i < SIZE * (SIZE - 1) && (n === 0) !== (board[i + SIZE] === 0);
    return total + Number(n !== 0) + Number(right) + Number(below);
  }, 0);
}

/** Her adımda en düzgün tahtayı seçer; en çok `limit` parça koyar. */
export function playBlocks(session: Blocks, limit: number): number {
  let count = 0;
  for (; count < limit && !session.status.over; count++) {
    const options = placements(session.state).map((placement) => {
      const placed = place(session.seed, session.state, placement)!;
      return { placement, score: roughness(placed.state.board) - placed.lines * 4 };
    });
    session.place(options.reduce((best, option) => (option.score < best.score ? option : best)).placement);
  }
  return count;
}

/** Önündeki engellere bakarak koşar; istenen yere varınca durur. */
export function playRunner(session: Runner, distance: number) {
  if (session.status.phase === "ready") session.tap();
  while (session.status.phase === "running" && session.runner.x < distance) {
    const taps = new Set(solve(session.obstacles, { ...session.runner }, session.runner.x + 30) ?? []);
    for (let step = 0; step < 120 && session.status.phase === "running"; step++) {
      if (taps.has(step)) session.tap();
      session.update(STEP * 1.0001);
    }
  }
}

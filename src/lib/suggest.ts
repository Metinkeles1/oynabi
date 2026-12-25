import type { GameMeta } from "../games/types.ts";

/**
 * Oyun sayfasında önerilen oyunlar: önce hiç yıldız alınmamış olanlar, onların içinde aynı türdekiler gelir.
 * Eşitlikte liste, oynanan oyundan sonrakinden başlar; böylece her sayfa farklı oyunları öne çıkarır.
 */
export function suggestGames(games: GameMeta[], slug: string, starsByGame: Record<string, number>): GameMeta[] {
  const at = games.findIndex((game) => game.slug === slug);
  const category = games[at]?.category;
  const score = (game: GameMeta) => (starsByGame[game.slug] ? 0 : 2) + (game.category === category ? 1 : 0);
  return [...games.slice(at + 1), ...games.slice(0, Math.max(0, at))].sort((a, b) => score(b) - score(a));
}

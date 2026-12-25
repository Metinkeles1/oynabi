import Link from "next/link";
import { gamePath } from "@/games";
import type { GameMeta } from "@/games/types";

export function GameList({ games }: { games: GameMeta[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {games.map((game) => (
        <li key={game.slug}>
          <Link
            href={gamePath(game)}
            className="flex h-full items-center gap-4 rounded-sm bg-paper p-3 shadow-leaf"
          >
            <img src={game.cover} alt="" width={88} height={88} className="shrink-0" loading="lazy" />
            <span>
              <span className="block font-display text-2xl leading-tight">{game.name}</span>
              <span className="text-ink-soft">{game.tagline}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

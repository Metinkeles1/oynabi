"use client";

import Link from "next/link";
import { gamePath } from "@/games";
import type { GameMeta } from "@/games/types";
import { useStoredList } from "@/lib/storage";
import { parseHistory } from "@/lib/streak";
import { useToday } from "@/lib/useToday";

export function GameList({ games }: { games: GameMeta[] }) {
  const today = useToday();
  const histories = useStoredList(games.map((game) => `${game.slug}:history`)).map(parseHistory);

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {games.map((game, index) => (
        <li key={game.slug}>
          <Link
            href={gamePath(game)}
            className="flex h-full items-center gap-4 rounded-sm bg-paper p-3 shadow-leaf transition-transform duration-150 hover:-translate-y-0.5"
          >
            <img src={game.cover} alt="" width={88} height={88} className="shrink-0" loading="lazy" />
            <span>
              <span className="block font-display text-2xl leading-tight">{game.name}</span>
              <span className="text-ink-soft">{game.tagline}</span>
              {today && histories[index]?.includes(today) && (
                <span className="block font-bold text-blue">Bugün tamam ✓</span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

"use client";

import Link from "next/link";
import { gamePath } from "@/games";
import type { GameMeta } from "@/games/types";
import { useStoredList } from "@/lib/storage";
import { parseHistory } from "@/lib/streak";
import { useStars } from "@/lib/useStars";
import { useToday } from "@/lib/useToday";
import { formatScore, parseBest } from "@/lib/score";
import { StarIcon } from "./Stars";

export function GameList({ games }: { games: GameMeta[] }) {
  const today = useToday();
  const { byGame } = useStars();
  const histories = useStoredList(games.map((game) => `${game.slug}:history`)).map(parseHistory);

  const records = useStoredList(games.map((game) => `${game.slug}:best`)).map(parseBest);

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      {games.map((game, index) => (
        <li key={game.slug}>
          <Link
            href={gamePath(game)}
            className="flex h-full flex-col overflow-hidden rounded-3xl bg-paper shadow-leaf transition-transform duration-150 hover:-translate-y-1"
          >
            {/* İlk sıradaki kapaklar ekranda hemen görünür. */}
            <img src={game.cover} alt="" width={240} height={240} className="aspect-square w-full" loading={index < 4 ? "eager" : "lazy"} />
            <span className="flex grow flex-col p-3">
              <span className="font-display text-2xl leading-none">{game.name}</span>
              <span className="mt-1 leading-tight text-ink-soft">{game.aim}</span>
              <span className="mt-auto flex items-center gap-1 pt-2 font-bold">
                {game.milestones ? (
                  `Rekor ${formatScore(records[index] ?? 0)}`
                ) : (
                  <>
                    <StarIcon className="size-5" />
                    {byGame[game.slug] ?? 0}/{game.levels * 3}
                  </>
                )}
                {today && histories[index]?.includes(today) && <span className="ml-auto text-blue">Bugün ✓</span>}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

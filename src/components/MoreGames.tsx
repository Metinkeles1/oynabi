"use client";

import Link from "next/link";
import { gamePath, games } from "@/games";
import { suggestGames } from "@/lib/suggest";
import { useStars } from "@/lib/useStars";

/** Yana kayan oyun kartları; oyuncu ana sayfaya dönmeden başka oyuna geçer. */
export function MoreGames({ slug, limit }: { slug: string; limit?: number }) {
  const { byGame } = useStars();
  return (
    <ul className="more-games">
      {suggestGames(games, slug, byGame).slice(0, limit).map((game) => (
        <li key={game.slug}>
          <Link href={gamePath(game)} className="more-game">
            <img src={game.cover} alt="" width={96} height={96} className="aspect-square w-full" loading="lazy" />
            <span className="grid grow place-items-center p-1.5">{game.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

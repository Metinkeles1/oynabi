"use client";

import dynamic from "next/dynamic";
import { useAfterFirstPaint } from "@/lib/useAfterFirstPaint";
import { BoardLoading } from "./BoardLoading";

/** Her oyunun kodu yalnızca kendi sayfasında iner. */
const loaders = {
  "renk-siralama": dynamic(() => import("@/games/renk-siralama/Game"), { ssr: false, loading: BoardLoading }),
  "engelden-kac": dynamic(() => import("@/games/engelden-kac/Game"), { ssr: false, loading: BoardLoading }),
  mangala: dynamic(() => import("@/games/mangala/Game"), { ssr: false, loading: BoardLoading }),
  "blok-yerlestirme": dynamic(() => import("@/games/blok-yerlestirme/Game"), { ssr: false, loading: BoardLoading }),
  "dokuz-tas": dynamic(() => import("@/games/dokuz-tas/Game"), { ssr: false, loading: BoardLoading }),
  "gunun-kelimesi": dynamic(() => import("@/games/gunun-kelimesi/Game"), { ssr: false, loading: BoardLoading }),
  "gunun-pisti": dynamic(() => import("@/games/gunun-pisti/Game"), { ssr: false, loading: BoardLoading }),
  "otoparktan-cik": dynamic(() => import("@/games/otoparktan-cik/Game"), { ssr: false, loading: BoardLoading }),
  "tepe-yolu": dynamic(() => import("@/games/tepe-yolu/Game"), { ssr: false, loading: BoardLoading }),
  "tirtil-kacisi": dynamic(() => import("@/games/tirtil-kacisi/Game"), { ssr: false, loading: BoardLoading }),
  "cop-adam-kralligi": dynamic(() => import("@/games/cop-adam-kralligi/Game"), { ssr: false, loading: BoardLoading }),
  "sayi-birlestirme": dynamic(() => import("@/games/sayi-birlestirme/Game"), { ssr: false, loading: BoardLoading }),
  "tuvalet-canavarlari": dynamic(() => import("@/games/tuvalet-canavarlari/Game"), { ssr: false, loading: BoardLoading }),
  "zombi-yolu": dynamic(() => import("@/games/zombi-yolu/Game"), { ssr: false, loading: BoardLoading }),
  "ritim-tuslari": dynamic(() => import("@/games/ritim-tuslari/Game"), { ssr: false, loading: BoardLoading }),
  "meyve-dilimle": dynamic(() => import("@/games/meyve-dilimle/Game"), { ssr: false, loading: BoardLoading }),
};

export type PlayableSlug = keyof typeof loaders;

export function GameLoader({ slug }: { slug: PlayableSlug }) {
  const Game = loaders[slug];
  return useAfterFirstPaint() ? <Game /> : <BoardLoading />;
}

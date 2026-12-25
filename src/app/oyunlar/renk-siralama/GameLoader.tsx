"use client";

import dynamic from "next/dynamic";
import { BoardLoading } from "@/components/BoardLoading";

const Game = dynamic(() => import("@/games/renk-siralama/Game"), { ssr: false, loading: BoardLoading });

export function GameLoader() {
  return <Game />;
}

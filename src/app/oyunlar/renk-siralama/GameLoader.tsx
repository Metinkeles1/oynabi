"use client";

import dynamic from "next/dynamic";
import { BoardLoading } from "@/components/BoardLoading";
import { useAfterFirstPaint } from "@/lib/useAfterFirstPaint";

const Game = dynamic(() => import("@/games/renk-siralama/Game"), { ssr: false, loading: BoardLoading });

export function GameLoader() {
  return useAfterFirstPaint() ? <Game /> : <BoardLoading />;
}

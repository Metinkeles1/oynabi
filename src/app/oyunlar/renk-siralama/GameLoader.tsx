"use client";

import dynamic from "next/dynamic";

const Game = dynamic(() => import("@/games/renk-siralama/Game"), {
  ssr: false,
  loading: () => (
    <>
      <div className="game-board grid place-items-center text-ink-soft">Oyun yükleniyor…</div>
      <div className="mt-3 min-h-12" />
    </>
  ),
});

export function GameLoader() {
  return <Game />;
}

"use client";

import dynamic from "next/dynamic";

const GameCanvas = dynamic(() => import("./GameCanvas"), {
  ssr: false,
  loading: () => (
    <p className="absolute inset-0 grid place-items-center text-ink-soft">Oyun yükleniyor…</p>
  ),
});

export function GameLoader() {
  return <GameCanvas />;
}

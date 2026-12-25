"use client";

import { useEffect, useRef } from "react";
import { createGame } from "@/games/renk-siralama/scene";

export default function GameCanvas() {
  const parentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const game = createGame(parentRef.current!);
    return () => game.destroy(true);
  }, []);

  return <div ref={parentRef} className="absolute inset-0" />;
}

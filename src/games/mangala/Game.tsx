"use client";

import { useState } from "react";
import { Daily } from "@/components/SessionBoard";
import { VersusBoard } from "@/components/VersusBoard";
import type { DayKey } from "@/lib/day";
import { readStored } from "@/lib/storage";
import { VersusSession } from "@/lib/versus";
import { rules } from "./rules";

const SLUG = "mangala";

export default function Game() {
  return <Daily>{(day) => <Board key={day} day={day} />}</Daily>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new VersusSession(rules, day, readStored(`${SLUG}:progress`)));

  return (
    <VersusBoard
      slug={SLUG}
      session={session}
      label="İki sıra altı kuyu ve iki hazineden oluşan mangala tahtası"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
    />
  );
}

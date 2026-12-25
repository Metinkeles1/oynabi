"use client";

import { useState } from "react";
import { ScoreControls } from "@/components/ScoreControls";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { formatScore } from "@/lib/score";
import { readStored } from "@/lib/storage";
import { Session } from "./session";

const SLUG = "sayi-birlestirme";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, readStored(progressKey(SLUG, day))));

  return (
    <SessionBoard
      slug={SLUG}
      session={session}
      drag
      resultDelay={1100}
      replay={() => session.restart()}
      label="Üzerinde sayılar olan bilyelerin dizildiği dört çarpı dört tahta"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ score }) => `Skor ${formatScore(score)}`}
      controls={(status) => <ScoreControls session={session} status={status} />}
    />
  );
}

"use client";

import { useState } from "react";
import { useGameShell } from "@/components/GameShell";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { levelOf, progressKey } from "@/lib/level";
import { readStored } from "@/lib/storage";
import { TRIES } from "./rules";
import { Session } from "./session";

const SLUG = "gunun-kelimesi";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const { replay } = useGameShell();
  const isLevel = levelOf(day) !== null;
  const [session] = useState(() => new Session(day, readStored(progressKey(SLUG, day))));

  return (
    <SessionBoard
      slug={SLUG}
      session={session}
      drag
      tall
      resultDelay={3000}
      label="Altı satırlık tahmin tablosu ve Türkçe klavye"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ guessCount, won, lost }) => {
        if (won) return "Buldun!";
        return lost ? "Bulamadık" : `${guessCount + 1}. tahmin / ${TRIES}`;
      }}
      notice={({ lost }) =>
        lost
          ? {
              title: session.answer,
              text: isLevel ? "Gizli kelime buydu. Şimdi sen yaz!" : "Bugünün kelimesi buydu. Yenisi gece 00:00’da gelir.",
              action: isLevel ? { label: "Yeniden dene", run: replay } : undefined,
            }
          : null
      }
    />
  );
}

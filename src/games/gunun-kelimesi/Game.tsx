"use client";

import { useState } from "react";
import { Daily, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { readStored } from "@/lib/storage";
import { TRIES } from "./rules";
import { Session } from "./session";

const SLUG = "gunun-kelimesi";

export default function Game() {
  return <Daily>{(day) => <Board key={day} day={day} />}</Daily>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, readStored(`${SLUG}:progress`)));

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
        return lost ? "Yarın yine dene" : `${guessCount + 1}. tahmin / ${TRIES}`;
      }}
      notice={({ lost }) =>
        lost ? { title: session.answer, text: "Bugünün kelimesi buydu. Yeni kelime gece 00:00’da gelir." } : null
      }
    />
  );
}

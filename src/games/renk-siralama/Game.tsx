"use client";

import { useState } from "react";
import { Daily, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { readStored } from "@/lib/storage";
import { parseHistory } from "@/lib/streak";
import { Session } from "./session";

const SLUG = "renk-siralama";

export default function Game() {
  return <Daily>{(day) => <Board key={day} day={day} />}</Daily>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, readStored(`${SLUG}:progress`)));
  const [isFirstGame] = useState(
    () => session.status.moveCount === 0 && parseHistory(readStored(`${SLUG}:history`)).length === 0,
  );

  return (
    <SessionBoard
      slug={SLUG}
      session={session}
      label="Renkli bilyelerle dolu tüpler"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session, isFirstGame);
      }}
      message={({ moveCount, solved, stuck, touched }) => {
        if (solved) return "Bitti!";
        if (stuck) return "Hamle kalmadı. Geri al.";
        return isFirstGame && !touched ? "Okun gösterdiği tüpe dokun" : `${moveCount} hamle`;
      }}
      controls={({ moveCount, solved }) => (
        <>
          {!solved && (
            <button type="button" className="button-quiet" onClick={() => session.undo()} disabled={moveCount === 0}>
              Geri al
            </button>
          )}
          <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={moveCount === 0}>
            Baştan başla
          </button>
        </>
      )}
    />
  );
}

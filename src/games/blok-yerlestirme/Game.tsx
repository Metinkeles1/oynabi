"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { readStored } from "@/lib/storage";
import { Session } from "./session";

const SLUG = "blok-yerlestirme";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, readStored(progressKey(SLUG, day))));
  const { goal } = session.puzzle;

  return (
    <SessionBoard
      slug={SLUG}
      session={session}
      drag
      label="Sekize sekiz blok tahtası ve yerleştirilecek üç parça"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ lines, won }) => (won ? "Bitti!" : `${lines} / ${goal} çizgi`)}
      controls={({ pieceCount, won }) => (
        <>
          {!won && (
            <button type="button" className="button-quiet" onClick={() => session.undo()} disabled={pieceCount === 0}>
              Geri al
            </button>
          )}
          <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={pieceCount === 0}>
            Baştan başla
          </button>
        </>
      )}
      notice={({ lost, lines }) =>
        lost
          ? {
              title: "Yer kalmadı",
              text: `${goal} çizgiden ${lines} tanesini temizledin.`,
              action: { label: "Son parçayı geri al", run: () => session.undo() },
            }
          : null
      }
    />
  );
}

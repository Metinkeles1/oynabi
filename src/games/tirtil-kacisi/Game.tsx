"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { readStored } from "@/lib/storage";
import { Session } from "./session";

const SLUG = "tirtil-kacisi";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, readStored(progressKey(SLUG, day))));

  return (
    <SessionBoard
      slug={SLUG}
      session={session}
      label="İçinde renkli tırtıllar olan bahçe"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ left, bumps, won }) => (won ? "Bitti!" : `${left} tırtıl · ${bumps} çarpma`)}
      controls={({ won, started, hintsLeft }) => (
        <>
          {!won && (
            <button type="button" className="button-quiet" onClick={() => session.hint()} disabled={hintsLeft === 0}>
              İpucu ({hintsLeft})
            </button>
          )}
          <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={!started}>
            Yeniden
          </button>
        </>
      )}
    />
  );
}

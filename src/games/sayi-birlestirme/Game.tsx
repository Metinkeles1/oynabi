"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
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
      label="Üzerinde sayılar olan bilyelerin dizildiği dört çarpı dört tahta"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ moveCount, won }) => (won ? "Bitti!" : `Hedef ${session.goal} · ${moveCount} hamle`)}
      controls={({ moveCount, won, undosLeft }) => (
        <>
          {!won && (
            <button
              type="button"
              className="button-quiet"
              onClick={() => session.undo()}
              disabled={moveCount === 0 || undosLeft === 0}
            >
              Geri al ({undosLeft})
            </button>
          )}
          <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={moveCount === 0}>
            Yeniden
          </button>
        </>
      )}
      notice={({ lost, largest, undosLeft }) =>
        lost
          ? {
              title: "Yer kalmadı",
              text: `En büyük sayın ${largest}. Hedef ${session.goal}.`,
              action:
                undosLeft > 0
                  ? { label: "Son hamleyi geri al", run: () => session.undo() }
                  : { label: "Yeniden dene", run: () => session.restart() },
            }
          : null
      }
    />
  );
}

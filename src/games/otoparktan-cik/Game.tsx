"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { readStored } from "@/lib/storage";
import { Session } from "./session";

const SLUG = "otoparktan-cik";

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
      label="Araçların kaydırıldığı otopark"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ moves, fewest, finished }) => (finished ? "Çıktın!" : `${moves} hamle · en az ${fewest}`)}
      controls={({ moves, finished }) => (
        <>
          <button type="button" className="button-quiet" onClick={() => session.undo()} disabled={moves === 0 || finished}>
            Geri al
          </button>
          <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={moves === 0}>
            Baştan başla
          </button>
        </>
      )}
    />
  );
}

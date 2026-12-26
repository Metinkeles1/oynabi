"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { Session } from "./session";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <SessionBoard
      slug="meyve-dilimle"
      session={session}
      drag
      tall
      resultDelay={1400}
      replay={() => session.restart()}
      label="Havaya fırlayan meyveler ve onları dilimleyen parmak izi"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      controls={({ phase }) =>
        phase === "over" && (
          <button type="button" className="button-quiet" onClick={() => session.restart()}>
            Yeniden
          </button>
        )
      }
      message={({ phase, cuts }) => (phase === "ready" ? "Kaydır ve dilimle!" : `${cuts} meyve`)}
    />
  );
}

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
      slug="tuvalet-canavarlari"
      session={session}
      drag
      tall
      resultDelay={1400}
      replay={() => session.restart()}
      label="Dokuz klozetten fırlayan komik canavarlar"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      controls={({ phase, full }) =>
        phase === "over" ? (
          <button type="button" className="button-quiet" onClick={() => session.restart()}>
            Yeniden
          </button>
        ) : (
          full && (
            <button type="button" className="button-quiet" onClick={() => session.pullFlush()}>
              Sifonu çek
            </button>
          )
        )
      }
      message={({ phase, beaten }) => (phase === "ready" ? "Dokun ve başla!" : `${beaten} canavar`)}
    />
  );
}

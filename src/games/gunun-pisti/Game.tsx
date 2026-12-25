"use client";

import { useState } from "react";
import { Daily, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { readStored } from "@/lib/storage";
import { formatSeconds } from "./rules";
import { Session } from "./session";

const SLUG = "gunun-pisti";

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
      label="Yukarıdan görünen pist ve yarış arabası"
      resultDelay={1200}
      replay={{ label: "Yeniden yarış", run: () => session.restart() }}
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ phase, best, last, rival }) => {
        if (phase === "finished") return `Bu tur ${formatSeconds(last!)}`;
        return best === null ? `Rakip ${formatSeconds(rival)}` : `En iyi ${formatSeconds(best)}`;
      }}
      controls={({ phase }) => (
        <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={phase === "ready"}>
          Baştan başla
        </button>
      )}
    />
  );
}

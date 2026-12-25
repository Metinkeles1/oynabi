"use client";

import { useState } from "react";
import { Garage } from "@/components/Garage";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { readStored } from "@/lib/storage";
import { formatSeconds } from "./rules";
import { Session } from "./session";

const SLUG = "gunun-pisti";

export default function Game() {
  return (
    <>
      <Playing>{(day) => <Board day={day} />}</Playing>
      <Garage />
    </>
  );
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, readStored(progressKey(SLUG, day))));

  return (
    <SessionBoard
      slug={SLUG}
      session={session}
      drag
      label="Yukarıdan görünen pist ve yarış arabası"
      resultDelay={1200}
      replay={() => session.restart()}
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

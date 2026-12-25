"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { readStored } from "@/lib/storage";
import { SECTIONS } from "./rules";
import { Session } from "./session";

const SLUG = "engelden-kac";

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
      label="Engellerin üstünden zıplayan bilye"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ phase, attempt, section }) =>
        phase === "finished" ? "Bitti!" : `Bayrak ${section + 1}/${SECTIONS} · ${attempt}. deneme`
      }
      controls={({ attempt, section, phase }) => (
        <button
          type="button"
          className="button-quiet"
          onClick={() => session.restart()}
          disabled={phase === "ready" && attempt === 1 && section === 0}
        >
          Baştan başla
        </button>
      )}
    />
  );
}

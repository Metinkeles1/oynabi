"use client";

import { useState } from "react";
import { Garage } from "@/components/Garage";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { readStored } from "@/lib/storage";
import { SECTIONS } from "./rules";
import { Session } from "./session";

const SLUG = "tepe-yolu";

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
      label="Tepelerde giden araba"
      replay={() => session.restart()}
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ phase, section, collected, total }) =>
        phase === "finished" ? "Bitti!" : `Bayrak ${section + 1}/${SECTIONS} · ${collected}/${total} bilye`
      }
      controls={({ phase, section, collected }) => (
        <button
          type="button"
          className="button-quiet"
          onClick={() => session.restart()}
          disabled={phase === "ready" && section === 0 && collected === 0}
        >
          Baştan başla
        </button>
      )}
    />
  );
}

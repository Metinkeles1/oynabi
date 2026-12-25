"use client";

import { useState } from "react";
import { Daily, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { readStored } from "@/lib/storage";
import { SECTIONS } from "./rules";
import { Session } from "./session";

const SLUG = "tepe-yolu";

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
      label="Tepelerde giden araba"
      replay={{ label: "Yeniden sür", run: () => session.restart() }}
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ phase, section, collected, total }) =>
        phase === "finished" ? "Bitti!" : `Bölüm ${section + 1}/${SECTIONS} · ${collected}/${total} bilye`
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

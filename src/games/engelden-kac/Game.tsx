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
      slug="engelden-kac"
      session={session}
      drag
      tall
      resultDelay={1300}
      replay={() => session.restart()}
      label="Renkli dünyalarda koşup engellerin üstünden zıplayan arkadaş"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ phase, coins }) => (phase === "ready" ? "Dokun ve koş!" : `${coins} altın`)}
    />
  );
}

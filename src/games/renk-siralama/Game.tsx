"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useCompleteGame } from "@/components/GameShell";
import { dayKey, type DayKey } from "@/lib/day";
import { readStored, writeStored } from "@/lib/storage";
import { useToday } from "@/lib/useToday";
import { createGame } from "./scene";
import { Session } from "./session";

const PROGRESS_KEY = "renk-siralama:progress";

export default function Game() {
  // Gece yarısı oynayan kişi bölümünü bitirebilsin diye gün kendiliğinden değişmez.
  const [day, setDay] = useState<DayKey>(() => dayKey());
  const today = useToday();

  return (
    <>
      <Board key={day} day={day} />
      {today && today !== day && (
        <button type="button" className="button mt-3 w-full" onClick={() => setDay(today)}>
          Yeni günün bölümüne geç
        </button>
      )}
    </>
  );
}

function Board({ day }: { day: DayKey }) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [session] = useState(() => new Session(day, readStored(PROGRESS_KEY)));
  const status = useSyncExternalStore(session.subscribe, session.getStatus);
  const complete = useCompleteGame();

  useEffect(() => createGame(parentRef.current!, session), [session]);

  useEffect(
    () =>
      session.subscribe(() => {
        writeStored(PROGRESS_KEY, session.save());
        const { solved, moveCount } = session.getStatus();
        if (solved) complete(day, `${moveCount} hamlede bitirdim`);
      }),
    [session, complete, day],
  );

  let message = `${status.moveCount} hamle`;
  if (status.solved) message = `Bitti! ${status.moveCount} hamle`;
  else if (status.stuck) message = "Hamle kalmadı. Geri al.";

  return (
    <>
      <div ref={parentRef} role="img" aria-label="Renkli bilyelerle dolu tüpler" className="game-board" />
      <div className="mt-3 flex min-h-12 items-center gap-2">
        <button
          type="button"
          className="button-quiet"
          onClick={() => session.undo()}
          disabled={status.moveCount === 0 || status.solved}
        >
          Geri al
        </button>
        <button
          type="button"
          className="button-quiet"
          onClick={() => session.restart()}
          disabled={status.moveCount === 0}
        >
          Baştan başla
        </button>
        <p role="status" className="ml-auto text-right font-bold leading-tight">{message}</p>
      </div>
    </>
  );
}

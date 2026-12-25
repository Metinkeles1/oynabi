"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useGameShell } from "@/components/GameShell";
import { ResultPanel } from "@/components/ResultPanel";
import { dayKey, type DayKey } from "@/lib/day";
import { readStored, writeStored } from "@/lib/storage";
import { parseHistory } from "@/lib/streak";
import { createGame } from "./scene";
import { Session } from "./session";

const PROGRESS_KEY = "renk-siralama:progress";
const HISTORY_KEY = "renk-siralama:history";
/** Konfeti görülsün diye sonuç biraz bekler. */
const RESULT_DELAY_MS = 2200;

export default function Game() {
  // Gece yarısı oynayan kişi bölümünü bitirebilsin diye gün kendiliğinden değişmez.
  const [day, setDay] = useState<DayKey>(() => dayKey());
  const { today } = useGameShell();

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
  const [isFirstGame] = useState(
    () => session.status.moveCount === 0 && parseHistory(readStored(HISTORY_KEY)).length === 0,
  );
  const [hasPlayed, setHasPlayed] = useState(false);
  const [showResult, setShowResult] = useState(session.status.solved);
  const status = useSyncExternalStore(session.subscribe, session.getStatus);
  const { complete } = useGameShell();

  useEffect(() => createGame(parentRef.current!, session, isFirstGame), [session, isFirstGame]);

  useEffect(() => {
    let timer = 0;
    const unsubscribe = session.subscribe(() => {
      setHasPlayed(true);
      writeStored(PROGRESS_KEY, session.save());
      window.clearTimeout(timer);
      const { solved, moveCount } = session.getStatus();
      if (!solved) return setShowResult(false);
      complete({ day, score: moveCount, scoreLabel: "Hamle", summary: `${moveCount} hamlede bitirdim` });
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      timer = window.setTimeout(() => setShowResult(true), calm ? 0 : RESULT_DELAY_MS);
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [session, complete, day]);

  let message = `${status.moveCount} hamle`;
  if (status.solved) message = "Bitti!";
  else if (status.stuck) message = "Hamle kalmadı. Geri al.";
  else if (isFirstGame && !hasPlayed) message = "Okun gösterdiği tüpe dokun";

  return (
    <>
      <div className="game-board">
        <div ref={parentRef} role="img" aria-label="Renkli bilyelerle dolu tüpler" className="absolute inset-0" />
        {showResult && <ResultPanel onClose={() => setShowResult(false)} />}
      </div>
      <div className="mt-3 flex min-h-12 items-center gap-2">
        {status.solved ? (
          <button type="button" className="button-quiet" onClick={() => setShowResult(true)} disabled={showResult}>
            Sonucu gör
          </button>
        ) : (
          <button type="button" className="button-quiet" onClick={() => session.undo()} disabled={status.moveCount === 0}>
            Geri al
          </button>
        )}
        <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={status.moveCount === 0}>
          Baştan başla
        </button>
        <p role="status" className="ml-auto text-right font-bold leading-tight">{message}</p>
      </div>
    </>
  );
}

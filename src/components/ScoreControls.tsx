"use client";

import { UNDO_LIMIT, type ScoreSession, type ScoreStatus } from "@/lib/score";

type Props<State extends { score: number }, Event> = { session: ScoreSession<State, Event>; status: ScoreStatus };

/** Hamleli skor oyunlarının ortak düğmeleri. */
export function ScoreControls<State extends { score: number }, Event>({ session, status }: Props<State, Event>) {
  return (
    <>
      {!status.over && (
        <button type="button" className="button-quiet" onClick={() => session.undo()} disabled={!session.canUndo} title={`En çok ${UNDO_LIMIT} kez`}>
          Geri al ({status.undosLeft})
        </button>
      )}
      <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={!status.started}>
        Yeniden
      </button>
    </>
  );
}

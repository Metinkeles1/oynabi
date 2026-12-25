"use client";

import { levelNames, type VersusSession } from "@/lib/versus";
import { SessionBoard, type StartScene } from "./SessionBoard";

type Props<State, Move> = {
  slug: string;
  session: VersusSession<State, Move>;
  label: string;
  load: () => Promise<StartScene>;
};

/** Karşılıklı oyunların ortak düğmeleri: rakip seçimi, yeni oyun ve sıra bilgisi. */
export function VersusBoard<State, Move>({ slug, session, label, load }: Props<State, Move>) {
  return (
    <SessionBoard
      slug={slug}
      session={session}
      label={label}
      load={load}
      message={({ winner, mode, turn, computerTurn }) => {
        if (winner !== null) return "Oyun bitti";
        if (mode === "friend") return turn === 0 ? "Sıra kırmızıda" : "Sıra mavide";
        return computerTurn ? "Bilgisayar oynuyor" : `Sıra sende (${levelNames[session.level]})`;
      }}
      controls={({ mode, moveCount }) => (
        <>
          <button
            type="button"
            className="button-quiet"
            onClick={() => session.restart(mode === "computer" ? "friend" : "computer")}
          >
            {mode === "computer" ? "İki kişi oyna" : "Bilgisayara karşı"}
          </button>
          <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={moveCount === 0}>
            Yeni oyun
          </button>
        </>
      )}
      notice={({ winner, mode }) => {
        if (winner === null || (mode === "computer" && winner === 0)) return null;
        const action = { label: "Yeniden oyna", run: () => session.restart() };
        if (winner === "draw") return { title: "Berabere", text: "Bu kez kazanan yok.", action };
        if (mode === "friend") {
          return { title: winner === 0 ? "Kırmızı kazandı" : "Mavi kazandı", text: "Rövanşa var mısınız?", action };
        }
        return { title: "Bilgisayar kazandı", text: "Bugün istediğin kadar deneyebilirsin.", action };
      }}
    />
  );
}

"use client";

import { useEffect, useState } from "react";
import { msUntilNextDay } from "@/lib/day";
import { levelKey, levelOf } from "@/lib/level";
import type { GameResult } from "@/lib/session";
import { Buddy } from "./Buddy";
import { useGameShell } from "./GameShell";
import { StarRow } from "./Stars";

function Countdown() {
  const [left, setLeft] = useState(() => msUntilNextDay());
  useEffect(() => {
    const timer = window.setInterval(() => setLeft(msUntilNextDay()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = Math.floor(left / 1000);
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return <strong className="tabular-nums text-ink">{parts.map((n) => String(n).padStart(2, "0")).join(":")}</strong>;
}

type Props = {
  result: GameResult;
  onClose: () => void;
  /** Oyunun kendi yeniden başlatması; yoksa bölüm baştan açılır. */
  replay?: () => void;
};

/** Bölüm bitince tahtanın üstüne gelen kutlama. */
export function ResultPanel({ result, onClose, replay }: Props) {
  const { streak, buddy, unlocked, levelCount, open, replay: replayLevel, share, shareNote } = useGameShell();
  const level = levelOf(result.day);
  const following = level !== null && level < levelCount ? level + 1 : null;

  return (
    <section aria-label="Sonuç" className="result-panel">
      <div className="result-leaf">
        <StarRow stars={result.stars} className="size-12" pop />
        <div className="mt-1 flex items-center justify-center gap-3">
          <Buddy buddy={unlocked ?? buddy} mood={unlocked ? "wow" : "happy"} className="buddy-hop size-16 shrink-0" />
          <div className="text-left">
            <h2 className="font-display text-3xl leading-none">{unlocked ? `${unlocked.name} geldi!` : (result.title ?? "Başardın!")}</h2>
            <p className="mt-1 text-ink-soft">
              {result.scoreLabel}: <strong className="text-ink">{result.score}</strong>
            </p>
          </div>
        </div>
        <p className="mt-2 leading-tight text-ink-soft">
          {unlocked ? "Yeni bir arkadaş kazandın." : result.stars < 3 ? `3 yıldız için: ${result.goal}` : "Üç yıldız! Harikasın."}
        </p>
        {level === null && (
          <p className="mt-1 text-ink-soft">
            Seri: <strong className="text-ink">{streak} gün</strong> · Yenisi <Countdown />
          </p>
        )}
        <button
          type="button"
          className="button mt-3 w-full"
          onClick={() => (level === null ? share() : following ? open(levelKey(following)) : onClose())}
        >
          {level === null ? shareNote || "Sonucu paylaş" : following ? "Sonraki bölüm" : "Bütün bölümler bitti!"}
        </button>
        <div className="flex justify-center gap-6">
          <button type="button" className="text-link" onClick={replay ?? replayLevel}>
            Yeniden oyna
          </button>
          <button type="button" className="text-link min-w-11 justify-center" onClick={onClose}>
            Kapat
          </button>
        </div>
      </div>
    </section>
  );
}

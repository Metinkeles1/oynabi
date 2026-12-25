"use client";

import { useEffect, useRef, useState } from "react";
import { msUntilNextDay } from "@/lib/day";
import { levelKey, levelOf } from "@/lib/level";
import type { GameResult } from "@/lib/session";
import type { Goals } from "@/lib/stars";
import { Buddy } from "./Buddy";
import { useGameShell } from "./GameShell";
import { LevelMap } from "./LevelMap";
import { MoreGames } from "./MoreGames";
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
  goals: Goals | null;
  onClose: () => void;
  /** Oyunun kendi yeniden başlatması; yoksa bölüm baştan açılır. */
  replay?: () => void;
};

/** Bölüm bitince açılan ekran: kutlama, bölümler ve sıradaki bölüm. */
export function ResultPanel({ result, goals, onClose, replay }: Props) {
  const { slug, streak, buddy, unlocked, levelCount, levels, upcoming, open, replay: replayLevel, share, shareNote } = useGameShell();
  const level = levelOf(result.day);
  const following = level !== null && level < levelCount ? level + 1 : null;

  const again = replay ?? replayLevel;
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Odak düğmeye değil pencereye gider; oyunda basılı kalan tuş yanlışlıkla bölüm geçirmez.
  useEffect(() => {
    const dialog = dialogRef.current!;
    if (!dialog.open) dialog.showModal();
    dialog.focus();
    dialog.querySelector("[data-next]")?.scrollIntoView({ block: "center" });
  }, []);

  return (
    <dialog ref={dialogRef} tabIndex={-1} aria-label="Sonuç" className="result-dialog" onClose={onClose}>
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
          {unlocked && "Yeni bir arkadaş kazandın. "}
          {result.stars === 3
            ? !unlocked && "Üç yıldız! Harikasın."
            : goals && `${result.stars + 1} yıldız için: ${goals.text(result.stars === 2 ? goals.three : goals.two)}`}
        </p>
        {level === null && (
          <p className="mt-1 text-ink-soft">
            Seri: <strong className="text-ink">{streak} gün</strong> · Yenisi <Countdown />
          </p>
        )}
        {level !== null && (
          <LevelMap
            levels={levels}
            count={levelCount}
            current={level}
            next={following}
            onPick={(picked) => (picked === level ? again() : open(levelKey(picked)))}
          />
        )}
        <button
          type="button"
          className="button mt-3 w-full shrink-0"
          onClick={() => (level === null ? share() : following ? open(levelKey(following)) : onClose())}
        >
          {level === null ? shareNote || "Sonucu paylaş" : following ? "Sonraki bölüm" : "Bütün bölümler bitti!"}
        </button>
        {level === null && (
          <button type="button" className="button-quiet mt-3 w-full shrink-0" onClick={() => open(levelKey(upcoming))}>
            Bölümlere geç
          </button>
        )}
        {following === null && (
          <section className="mt-3 w-full shrink-0">
            <h3 className="mb-1 font-bold">Şimdi bunu dene</h3>
            <MoreGames slug={slug} limit={3} />
          </section>
        )}
        <div className="flex shrink-0 justify-center gap-6">
          <button type="button" className="text-link" onClick={again}>
            Yeniden oyna
          </button>
          <button type="button" className="text-link min-w-11 justify-center" onClick={onClose}>
            Kapat
          </button>
        </div>
      </div>
    </dialog>
  );
}

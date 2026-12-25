"use client";

import { useEffect, useState } from "react";
import { msUntilNextDay } from "@/lib/day";
import { useGameShell } from "./GameShell";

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

/** Bölüm bitince tahtanın üstüne gelen takvim yaprağı. */
type Props = { onClose: () => void; replay?: { label: string; run: () => void } };

export function ResultPanel({ onClose, replay }: Props) {
  const { today, streak, result, share, shareNote } = useGameShell();
  if (!result) return null;

  return (
    <section aria-label="Sonuç" className="result-panel">
      <div className="result-leaf">
        <h2 className="font-display text-3xl leading-none">{result.title ?? "Bölüm tamam"}</h2>
        <dl className="mt-2 grid grid-cols-2">
          {[
            { label: result.scoreLabel, value: result.score },
            { label: "Günlük seri", value: streak },
          ].map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-ink-soft">{label}</dt>
              <dd className="font-display text-6xl leading-none">{value}</dd>
            </div>
          ))}
        </dl>
        {result.day === today && (
          <p className="mt-2 text-ink-soft">
            Yeni bölüme <Countdown />
          </p>
        )}
        <button type="button" className="button mt-3 w-full" onClick={share}>
          {shareNote || "Sonucu paylaş"}
        </button>
        <button type="button" className="text-link" onClick={replay?.run ?? onClose}>
          {replay?.label ?? "Tahtaya dön"}
        </button>
      </div>
    </section>
  );
}

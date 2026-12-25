"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { describeDay, type DayKey } from "@/lib/day";
import { readStored, useStored, writeStored } from "@/lib/storage";
import { completeDay, currentStreak, parseStreak } from "@/lib/streak";
import { useToday } from "@/lib/useToday";

type Props = {
  slug: string;
  name: string;
  howToPlay: ReactNode;
  children: ReactNode;
};

/** summary, "24 hamlede bitirdim" gibi paylaşılacak kısa cümledir. */
type CompleteGame = (day: DayKey, summary: string) => void;
type Result = { day: DayKey; summary: string };

const CompleteGameContext = createContext<CompleteGame>(() => {});

/** Oyun, günün bölümü bitince bunu çağırır; seri ve paylaşım metni buradan yürür. */
export const useCompleteGame = () => useContext(CompleteGameContext);

export function GameShell({ slug, name, howToPlay, children }: Props) {
  const today = useToday();
  const streakRecord = parseStreak(useStored(`${slug}:streak`));
  const result = useStored(`${slug}:result`) as Result | null;
  const streak = today ? currentStreak(streakRecord, today) : 0;
  const todaysResult = today && result?.day === today ? result : null;
  const [shareNote, setShareNote] = useState("");

  const complete = useCallback<CompleteGame>(
    (day, summary) => {
      // İlk bitiriş geçerlidir; bölümü tekrar oynamak sonucu değiştirmez.
      if ((readStored(`${slug}:result`) as Result | null)?.day === day) return;
      writeStored(`${slug}:result`, { day, summary });
      writeStored(`${slug}:streak`, completeDay(parseStreak(readStored(`${slug}:streak`)), day));
    },
    [slug],
  );

  async function share() {
    const url = window.location.origin + window.location.pathname;
    let text = `${name}: her gün yeni bölüm.`;
    if (todaysResult) {
      const { day, month } = describeDay(todaysResult.day);
      text = `${name}, ${day} ${month}: ${todaysResult.summary}. Serim ${streak} gün.`;
    }
    try {
      if (navigator.share) {
        await navigator.share({ title: name, text, url });
      } else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setShareNote("Kopyalandı.");
      }
    } catch (error) {
      // Paylaşım penceresini kapatmak hata sayılmaz.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareNote("Paylaşılamadı. Adresi tarayıcıdan kopyalayabilirsin.");
    }
  }

  return (
    <article className="mx-auto w-full max-w-xl px-4 pb-10">
      <header className="flex items-end justify-between gap-4 pb-3">
        <h1 className="font-display text-4xl leading-none">{name}</h1>
        <p className="shrink-0 text-ink-soft">
          Seri: <strong className="text-ink">{streak} gün</strong>
        </p>
      </header>

      <CompleteGameContext value={complete}>{children}</CompleteGameContext>

      <div className="mt-3 flex min-h-12 items-center gap-4">
        <button type="button" onClick={share} className="button shrink-0">
          {todaysResult ? "Sonucu paylaş" : "Oyunu paylaş"}
        </button>
        <p role="status" className="text-ink-soft">
          {shareNote || (todaysResult && "Yeni bölüm gece 00:00’da.")}
        </p>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-3xl">Nasıl oynanır?</h2>
        {howToPlay}
      </section>
    </article>
  );
}

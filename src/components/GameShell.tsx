"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { describeDay, type DayKey } from "@/lib/day";
import type { CategorySlug } from "@/games/types";
import type { GameResult } from "@/lib/session";
import { readStored, useStored, writeStored } from "@/lib/storage";
import { addToHistory, completeDay, currentStreak, parseHistory, parseStreak } from "@/lib/streak";
import { useToday } from "@/lib/useToday";
import { MusicToggle } from "./MusicToggle";
import { SoundToggle } from "./SoundToggle";

type Shell = {
  today: DayKey | null;
  streak: number;
  result: GameResult | null;
  /** Oyun, günün bölümü bitince çağırır; seri, takvim ve paylaşım buradan yürür. */
  complete: (result: GameResult) => void;
  share: () => void;
  shareNote: string;
};

const ShellContext = createContext<Shell | null>(null);

export function useGameShell(): Shell {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error("useGameShell yalnızca GameShell içinde kullanılır.");
  return shell;
}

type Props = {
  slug: string;
  name: string;
  category: CategorySlug;
  /** Tahtanın yanında veya altında duran kısa kurallar. */
  howToPlay: ReactNode;
  /** İpuçları ve sık sorulanlar. */
  details: ReactNode;
  children: ReactNode;
};

export function GameShell({ slug, name, category, howToPlay, details, children }: Props) {
  const today = useToday();
  const streakRecord = parseStreak(useStored(`${slug}:streak`));
  const result = useStored(`${slug}:result`) as GameResult | null;
  const streak = today ? currentStreak(streakRecord, today) : 0;
  const [shareNote, setShareNote] = useState("");

  const complete = useCallback(
    (next: GameResult) => {
      // İlk bitiriş geçerlidir; yalnızca yarış gibi derecesi olan oyunlarda daha iyisi yazılır.
      const old = readStored(`${slug}:result`) as GameResult | null;
      if (old?.day === next.day) {
        if (next.rank !== undefined && next.rank < (old.rank ?? Infinity)) writeStored(`${slug}:result`, next);
        return;
      }
      writeStored(`${slug}:result`, next);
      writeStored(`${slug}:streak`, completeDay(parseStreak(readStored(`${slug}:streak`)), next.day));
      writeStored(`${slug}:history`, addToHistory(parseHistory(readStored(`${slug}:history`)), next.day));
    },
    [slug],
  );

  async function share() {
    if (!result) return;
    const url = window.location.origin + window.location.pathname;
    const { day, month } = describeDay(result.day);
    const text = `${name}, ${day} ${month}: ${result.summary}. Serim ${streak} gün.${result.details ? `\n${result.details}` : ""}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: name, text, url });
      } else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setShareNote("Kopyalandı");
      }
    } catch (error) {
      // Paylaşım penceresini kapatmak hata sayılmaz.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareNote("Paylaşılamadı");
    }
  }

  return (
    <article className="mx-auto grid w-full max-w-5xl gap-x-10 px-4 pb-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div>
        <header className="flex items-center justify-between gap-2 pb-2">
          <h1 className="font-display text-4xl leading-none sm:text-5xl">{name}</h1>
          <div className="flex shrink-0 items-center">
            <p className="whitespace-nowrap text-ink-soft">
              <span className="max-[374px]:sr-only">Seri: </span>
              <strong className="text-ink">{streak} gün</strong>
            </p>
            <MusicToggle today={today} category={category} />
            <SoundToggle />
          </div>
        </header>
        <ShellContext value={{ today, streak, result, complete, share, shareNote }}>{children}</ShellContext>
      </div>
      <aside className="guide lg:pt-3">{howToPlay}</aside>
      <div className="guide lg:col-span-2">{details}</div>
    </article>
  );
}

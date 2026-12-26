"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { CategorySlug } from "@/games/types";
import { unlockedBetween, type Buddy as BuddyData } from "@/lib/buddies";
import { dayKey, describeDay, type DayKey } from "@/lib/day";
import { levelKey, levelOf } from "@/lib/level";
import { parseBest } from "@/lib/score";
import type { GameResult } from "@/lib/session";
import { addDailyStars, addLevelStars, nextLevel, parseBonus, parseLevels } from "@/lib/stars";
import { readStored, useStored, writeStored } from "@/lib/storage";
import { addToHistory, completeDay, currentStreak, parseHistory, parseStreak } from "@/lib/streak";
import { useFullscreen } from "@/lib/useFullscreen";
import { readTotalStars, useStars } from "@/lib/useStars";
import { useToday } from "@/lib/useToday";
import { Buddy } from "./Buddy";
import { LevelMap } from "./LevelMap";
import { MoreGames } from "./MoreGames";
import { MusicToggle } from "./MusicToggle";
import { ScoreBar } from "./ScoreBar";
import { SoundToggle } from "./SoundToggle";
import { StarBadge } from "./StarBadge";
import { StarRow } from "./Stars";

type Shell = {
  slug: string;
  /** Skor oyunlarının hedefleri; bölümlü oyunda yoktur. */
  milestones?: readonly number[];
  /** Son oyundan önceki rekor */
  previousBest: number;
  today: DayKey | null;
  streak: number;
  /** Açık olan bölümün veya günün anahtarı; sayfa yeni açılırken null. */
  playing: DayKey | null;
  /** Aynı bölüm baştan istenince değişir. */
  round: number;
  levelCount: number;
  chapters?: readonly string[];
  /** Bölüm bölüm kazanılan yıldızlar */
  levels: number[];
  /** Sıradaki bölüm */
  upcoming: number;
  buddy: BuddyData;
  /** Son sonuçla açılan arkadaş */
  unlocked: BuddyData | null;
  open: (key: DayKey) => void;
  replay: () => void;
  /** Günün oyununda en iyi sonuç, bölümde son sonuç gösterilir. */
  resultFor: (result: GameResult | null) => GameResult | null;
  /** Oyun, bölüm bitince çağırır; yıldız, seri, takvim ve paylaşım buradan yürür. */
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

function FullscreenIcon({ exit = false }: { exit?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={exit ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} />
    </svg>
  );
}

/** Takvimden gelen bağlantı günün oyununu açar, diğerleri sıradaki bölümü. */
export const DAILY_HASH = "#gunun";

type Props = {
  slug: string;
  name: string;
  category: CategorySlug;
  aim: string;
  levelCount: number;
  chapters?: readonly string[];
  milestones?: readonly number[];
  /** Tahtanın yanında veya altında duran kısa kurallar. */
  howToPlay: ReactNode;
  /** İpuçları ve sık sorulanlar. */
  details: ReactNode;
  children: ReactNode;
};

export function GameShell({ slug, name, category, aim, levelCount, chapters, milestones, howToPlay, details, children }: Props) {
  const today = useToday();
  const streakRecord = parseStreak(useStored(`${slug}:streak`));
  const dailyResult = useStored(`${slug}:result`) as GameResult | null;
  const levels = parseLevels(useStored(`${slug}:levels`));
  const { buddy } = useStars();
  const streak = today ? currentStreak(streakRecord, today) : 0;
  const [playing, setPlaying] = useState<DayKey | null>(null);
  const [round, setRound] = useState(0);
  const [mapOpen, setMapOpen] = useState(false);
  const [finishedKey, setFinishedKey] = useState<DayKey | null>(null);
  const [unlocked, setUnlocked] = useState<BuddyData | null>(null);
  const [previousBest, setPreviousBest] = useState(0);
  const [shareNote, setShareNote] = useState("");
  const { full, areaRef, enter, exit } = useFullscreen();
  const level = playing ? levelOf(playing) : null;
  const upcoming = nextLevel(levels, levelCount);
  const isScore = milestones !== undefined;

  // Nereden devam edileceği tarayıcıdaki kayıttan bilinir; sayfa üretilirken belli değildir.
  useEffect(() => {
    const saved = nextLevel(parseLevels(readStored(`${slug}:levels`)), levelCount);
    setPlaying(isScore || window.location.hash === DAILY_HASH ? dayKey() : levelKey(saved));
  }, [slug, levelCount, isScore]);

  function open(key: DayKey) {
    setMapOpen(false);
    // Biten bölüm haritadan yeniden seçilirse baştan başlar.
    if (key === playing && key === finishedKey && levelOf(key) !== null) return replay();
    setPlaying(key);
    setFinishedKey(null);
    setUnlocked(null);
    setShareNote("");
  }

  function replay() {
    if (!playing) return;
    writeStored(`${slug}:${level === null ? "progress" : "level"}`, null);
    setUnlocked(null);
    setFinishedKey(null);
    setRound((value) => value + 1);
  }

  const complete = useCallback(
    (next: GameResult) => {
      const before = readTotalStars();
      const finished = levelOf(next.day);
      if (finished !== null) {
        writeStored(`${slug}:levels`, addLevelStars(parseLevels(readStored(`${slug}:levels`)), finished, next.stars ?? 1));
      } else {
        if (isScore) {
          const best = parseBest(readStored(`${slug}:best`));
          setPreviousBest(best);
          writeStored(`${slug}:best`, Math.max(best, next.points ?? 0));
        } else {
          writeStored(`${slug}:bonus`, addDailyStars(parseBonus(readStored(`${slug}:bonus`)), next.day, next.stars ?? 1));
        }
        const old = readStored(`${slug}:result`) as GameResult | null;
        const isFirst = old?.day !== next.day;
        // İlk bitiriş geçerlidir; yalnızca yarış gibi derecesi olan oyunlarda daha iyisi yazılır.
        const isBetter = next.rank !== undefined && next.rank < (old?.rank ?? Infinity);
        if (isFirst || isBetter) writeStored(`${slug}:result`, next);
        if (isFirst) {
          writeStored(`${slug}:streak`, completeDay(parseStreak(readStored(`${slug}:streak`)), next.day));
          writeStored(`${slug}:history`, addToHistory(parseHistory(readStored(`${slug}:history`)), next.day));
        }
      }
      setFinishedKey(next.day);
      setUnlocked(unlockedBetween(before, readTotalStars()));
    },
    [slug, isScore],
  );

  const resultFor = (result: GameResult | null) =>
    result && !isScore && level === null && dailyResult?.day === result.day ? { ...result, ...dailyResult } : result;

  async function share() {
    if (!dailyResult) return;
    const url = window.location.origin + window.location.pathname;
    const { day, month } = describeDay(dailyResult.day);
    const text = `${name}, ${day} ${month}: ${dailyResult.summary}. Serim ${streak} gün.${dailyResult.details ? `\n${dailyResult.details}` : ""}`;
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

  const shell: Shell = {
    slug, milestones, previousBest, today, streak, playing, round, levelCount, chapters, levels, upcoming, buddy, unlocked, open, replay, resultFor, complete, share, shareNote,
  };

  return (
    <article className="mx-auto grid w-full max-w-5xl gap-x-10 px-4 pb-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="min-w-0">
        <div ref={areaRef} tabIndex={-1} className="play-area" data-full={full || undefined}>
          <header className="play-bar flex items-center justify-between gap-2 pb-2">
            <h1 className="font-display text-4xl leading-none max-[23rem]:text-3xl sm:text-5xl">{name}</h1>
            <div className="flex shrink-0 items-center">
              <StarBadge />
              <MusicToggle today={today} category={category} />
              <SoundToggle />
              {full && (
                <button type="button" className="icon-button ml-2.5" aria-label="Tam ekrandan çık" title="Tam ekrandan çık" onClick={exit}>
                  <FullscreenIcon exit />
                </button>
              )}
            </div>
          </header>

          {full ? null : milestones ? (
            <ScoreBar slug={slug} milestones={milestones} />
          ) : (
            <div className="mb-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="tab"
                aria-pressed={playing !== null && level !== null}
                aria-expanded={mapOpen}
                onClick={() => (level === null ? open(levelKey(upcoming)) : setMapOpen(!mapOpen))}
              >
                <span className="whitespace-nowrap">Bölüm {level ?? upcoming}</span>
                <StarRow stars={levels[(level ?? upcoming) - 1] ?? 0} className="size-3.5 sm:size-4" />
                <svg viewBox="0 0 12 8" className={`w-3 transition-transform ${mapOpen ? "rotate-180" : ""}`} aria-hidden="true">
                  <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                className="tab"
                aria-pressed={playing !== null && level === null}
                onClick={() => open(today ?? dayKey())}
              >
                Günün oyunu{dailyResult?.day === today && today && " ✓"}
              </button>
            </div>
          )}
          {mapOpen && !full && <LevelMap levels={levels} count={levelCount} chapters={chapters} current={level} onPick={(next) => open(levelKey(next))} />}

          {!full && (
            <div className="mb-2 flex items-center gap-2">
              <Buddy buddy={buddy} className="-my-2 size-12 shrink-0" />
              <p className="bubble">{aim}</p>
              <button type="button" className="tab ml-auto shrink-0 px-3!" onClick={enter}>
                <FullscreenIcon />
                <span className="max-sm:sr-only">Tam ekran</span>
              </button>
            </div>
          )}
          <ShellContext value={shell}>{children}</ShellContext>
        </div>
        <section className="mt-6">
          <h2 className="mb-2 font-display text-2xl leading-none">Başka oyun oyna</h2>
          <MoreGames slug={slug} />
        </section>
      </div>
      <aside className="guide lg:pt-3">{howToPlay}</aside>
      <div className="guide lg:col-span-2">{details}</div>
    </article>
  );
}

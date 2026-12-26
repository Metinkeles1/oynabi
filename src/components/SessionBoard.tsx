"use client";

import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { DayKey } from "@/lib/day";
import { levelKey, levelOf, progressKey } from "@/lib/level";
import type { DailySession } from "@/lib/session";
import { writeStored } from "@/lib/storage";
import { BoardLoading, LoadingMarbles } from "./BoardLoading";
import { useGameShell } from "./GameShell";
import { ResultPanel } from "./ResultPanel";
import { ScorePanel } from "./ScorePanel";
import { StarRow } from "./Stars";

/** Açık olan bölümü veya günün oyununu kurar. Gece yarısı oynayan bitirebilsin diye gün kendiliğinden değişmez. */
export function Playing({ children }: { children: (key: DayKey) => ReactNode }) {
  const { today, playing, round, open, milestones } = useGameShell();
  if (!playing) return <BoardLoading />;
  return (
    <>
      <Fragment key={`${playing}-${round}`}>{children(playing)}</Fragment>
      {!milestones && today && today !== playing && levelOf(playing) === null && (
        <button type="button" className="button mt-3 w-full" onClick={() => open(today)}>
          Yeni günün oyununa geç
        </button>
      )}
    </>
  );
}

export type StartScene = (parent: HTMLElement) => () => void;
export type Notice = { title: string; text: string; action?: { label: string; run: () => void } };

type Props<Status, Event> = {
  slug: string;
  session: DailySession<Status, Event>;
  /** Phaser sahnesini ayrı dosyadan getirir. */
  load: () => Promise<StartScene>;
  label: string;
  /** Sürükleme isteyen oyunlarda tahtanın üstünden sayfa kaydırılmaz. */
  drag?: boolean;
  /** Klavyeli oyunlar daha yüksek tahta ister. */
  tall?: boolean;
  /** Konfeti görülsün diye sonuç biraz bekler. */
  resultDelay?: number;
  /** Yarış gibi oyunlar en iyi süreyi silmeden yeniden başlar. */
  replay?: () => void;
  message: (status: Status) => string;
  controls?: (status: Status) => ReactNode;
  /** Tahtanın altına yerleşen düğmeler; sahne üstte kalan alana çizilir. */
  dock?: (status: Status) => ReactNode;
  /** Oyundan önce tahtanın üstünde açılan ekran: şarkı seçimi, garaj */
  overlay?: (status: Status) => ReactNode;
  /** Oyun kaybedilince tahtanın üstünde çıkan kutu. */
  notice?: (status: Status) => Notice | null;
};

export function SessionBoard<Status, Event>(props: Props<Status, Event>) {
  const { slug, session, label, drag, tall, resultDelay = 2200, replay, message, controls, dock, notice, overlay } = props;
  const parentRef = useRef<HTMLDivElement>(null);
  const [load] = useState(() => props.load);
  const [loading, setLoading] = useState<"waiting" | "ready" | "failed">("waiting");
  const [showResult, setShowResult] = useState(() => session.result() !== null);
  const status = useSyncExternalStore(session.subscribe, session.getStatus);
  const { complete, resultFor, open, levelCount, milestones } = useGameShell();
  const result = resultFor(session.result());
  const finished = result !== null;
  const level = levelOf(session.day);
  const currentNotice = notice?.(status);

  // Phaser ayrı iner ve ayrı bir görevde açılır; sayfa bu sırada dokunmaya cevap verir.
  useEffect(() => {
    let active = true;
    let stopGame: (() => void) | undefined;
    load()
      .then(async (start) => {
        await new Promise((resolve) => window.setTimeout(resolve, 0));
        if (!active) return;
        stopGame = start(parentRef.current!);
        setLoading("ready");
      })
      .catch(() => active && setLoading("failed"));
    return () => {
      active = false;
      stopGame?.();
    };
  }, [load]);

  useEffect(() => {
    let timer = 0;
    let wasFinished = session.result() !== null;
    const unsubscribe = session.subscribe(() => {
      writeStored(progressKey(slug, session.day), session.save());
      const result = session.result();
      if (!result) {
        window.clearTimeout(timer);
        setShowResult(false);
      } else if (!wasFinished) {
        complete(result);
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        timer = window.setTimeout(() => setShowResult(true), calm ? 0 : resultDelay);
      }
      wasFinished = result !== null;
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [session, complete, slug, resultDelay]);

  return (
    <>
      <div className="game-board" data-drag={drag || undefined} data-tall={tall || undefined} data-dock={dock ? true : undefined}>
        <div ref={parentRef} role="img" aria-label={label} className="game-stage" />
        {loading === "ready" && dock && <div className="game-dock">{dock(status)}</div>}
        {loading === "waiting" && <LoadingMarbles />}
        {loading === "failed" && (
          <p role="alert" className="absolute inset-0 grid place-items-center p-6 text-center">
            Oyun yüklenemedi. Bağlantını kontrol edip sayfayı yenile.
          </p>
        )}
        {loading === "ready" && showResult && result &&
          (milestones && replay ? (
            <ScorePanel result={result} milestones={milestones} replay={replay} onClose={() => setShowResult(false)} />
          ) : (
            <ResultPanel result={result} goals={session.goals} replay={replay} onClose={() => setShowResult(false)} />
          ))}
        {loading === "ready" && overlay?.(status)}
        {loading === "ready" && currentNotice && (
          <section aria-label="Oyun sonu" className="result-panel notice-panel">
            <div className="result-leaf pb-4">
              <h2 className="font-display text-3xl leading-none">{currentNotice.title}</h2>
              <p className="mt-2 text-ink-soft">{currentNotice.text}</p>
              {currentNotice.action && (
                <button type="button" className="button mt-4 w-full" onClick={currentNotice.action.run}>
                  {currentNotice.action.label}
                </button>
              )}
            </div>
          </section>
        )}
      </div>
      {session.goals && (
        <ul aria-label="Yıldız hedefleri" className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-bold">
          {([3, 2] as const).map((stars) => (
            <li key={stars} className="flex items-center gap-1.5 whitespace-nowrap">
              <StarRow stars={stars} className="size-4" />
              {session.goals!.text(stars === 3 ? session.goals!.three : session.goals!.two)}
            </li>
          ))}
        </ul>
      )}
      {finished && !showResult && level !== null && level < levelCount && (
        <button type="button" className="button mt-3 w-full" onClick={() => open(levelKey(level + 1))}>
          Sonraki bölüm
        </button>
      )}
      <div className="mt-3 flex min-h-12 flex-wrap items-center gap-2">
        {finished && (
          <button type="button" className="button-quiet" onClick={() => setShowResult(true)} disabled={showResult}>
            Sonucu gör
          </button>
        )}
        {controls?.(status)}
        <p role="status" className="ml-auto text-right font-bold leading-tight">
          {message(status)}
        </p>
      </div>
    </>
  );
}

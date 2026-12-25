"use client";

import { useState } from "react";
import { openLevels, sum } from "@/lib/stars";
import { StarIcon, StarRow } from "./Stars";

const PAGE = 10;
type Props = {
  levels: number[];
  count: number;
  current: number | null;
  next?: number | null;
  /** Her on bölümün adı; yoksa yalnızca numaralar yazılır. */
  chapters?: readonly string[];
  onPick: (level: number) => void;
};

/** Bölüm seçme ekranı: her sayfada on bölüm vardır, hiçbir ekranda kaydırma gerekmez. */
export function LevelMap({ levels, count, current, next, chapters, onPick }: Props) {
  const open = openLevels(levels, count);
  const pages = Math.ceil(count / PAGE);
  const [page, setPage] = useState(() => Math.floor(((next ?? current ?? open) - 1) / PAGE));
  const first = page * PAGE + 1;
  const last = Math.min(count, first + PAGE - 1);
  const earned = sum(levels.slice(first - 1, last));

  return (
    <section aria-label="Bölümler" className="level-map">
      <div className="mb-2 flex items-center justify-between gap-2">
        <PageButton label="Önceki bölümler" path="M8 1.5 2.5 7 8 12.5" disabled={page === 0} onClick={() => setPage(page - 1)} />
        <div className="min-w-0 text-center" aria-live="polite">
          <h3 className="font-display text-xl leading-none">{chapters?.[page] ?? `Bölüm ${first}–${last}`}</h3>
          <p className="mt-0.5 flex items-center justify-center gap-1 text-sm leading-none text-ink-soft">
            {chapters && `${first}–${last} · `}
            <StarIcon className="size-3.5" /> {earned}/{(last - first + 1) * 3}
          </p>
        </div>
        <PageButton label="Sonraki bölümler" path="M2.5 1.5 8 7l-5.5 5.5" disabled={page === pages - 1} onClick={() => setPage(page + 1)} />
      </div>
      <ol className="level-grid">
        {Array.from({ length: last - first + 1 }, (_, i) => first + i).map((level) => {
          const stars = levels[level - 1] ?? 0;
          const locked = level > open;
          return (
            <li key={level}>
              <button
                type="button"
                className="level"
                data-done={stars > 0 || undefined}
                data-next={level === next || undefined}
                aria-current={level === current ? "step" : undefined}
                aria-label={locked ? `Bölüm ${level}, kilitli` : `Bölüm ${level}, ${stars} yıldız`}
                disabled={locked}
                onClick={() => onPick(level)}
              >
                <span className="font-display text-2xl leading-none">{level}</span>
                {locked ? (
                  <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor" aria-hidden="true">
                    <path d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm2.4 0h5.2V8a2.6 2.6 0 0 0-5.2 0z" />
                  </svg>
                ) : (
                  <StarRow stars={stars} className="size-3" />
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function PageButton({ label, path, disabled, onClick }: { label: string; path: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" className="level-page" aria-label={label} disabled={disabled} onClick={onClick}>
      <svg viewBox="0 0 10.5 14" className="h-4" aria-hidden="true">
        <path d={path} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

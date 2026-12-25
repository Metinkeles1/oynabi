"use client";

import { MILESTONE_STARS, formatScore, parseBest } from "@/lib/score";
import { useStored } from "@/lib/storage";
import { StarIcon } from "./Stars";

/** Skor oyunlarında rekor ve sıradaki hedef. */
export function ScoreBar({ slug, milestones }: { slug: string; milestones: readonly number[] }) {
  const best = parseBest(useStored(`${slug}:best`));
  const next = milestones.find((goal) => goal > best);
  return (
    <div className="mb-2 flex min-h-11 items-center gap-3 rounded-2xl bg-paper px-4 py-1.5 font-bold shadow-leaf">
      <span className="whitespace-nowrap">
        Rekor <span className="font-display text-2xl leading-none">{formatScore(best)}</span>
      </span>
      <span className="h-3 grow overflow-hidden rounded-full bg-paper-under">
        <span className="block h-full rounded-full bg-star" style={{ width: `${next ? (100 * best) / next : 100}%` }} />
      </span>
      {next ? (
        <span className="flex items-center gap-1 whitespace-nowrap">
          {formatScore(next)} <StarIcon className="size-5" />+{MILESTONE_STARS}
        </span>
      ) : (
        "Hepsi tamam!"
      )}
    </div>
  );
}

"use client";

import { useEffect } from "react";
import type { CategorySlug } from "@/games/types";
import type { DayKey } from "@/lib/day";
import { MUSIC_KEY, startMusic } from "@/lib/music";
import { useStored, writeStored } from "@/lib/storage";
import { composeTune, type Mood } from "@/lib/tune";

const MOODS: Record<CategorySlug, Mood | null> = {
  bulmaca: "sakin",
  kelime: "sakin",
  strateji: "derin",
  refleks: "hareketli",
  araba: "hareketli",
  // Ezgiyi oyuncunun kendisi çalar.
  muzik: null,
};

type Props = { today: DayKey | null; category: CategorySlug };

/** Müzik, oyun seslerinden ayrı açılır ve varsayılan olarak kapalıdır. */
export function MusicToggle({ today, category }: Props) {
  const on = useStored(MUSIC_KEY) === true;
  const mood = MOODS[category];

  useEffect(() => {
    if (on && today && mood) return startMusic(composeTune(today, mood));
  }, [on, today, mood]);

  if (!mood) return null;

  return (
    <button
      type="button"
      className="icon-button"
      aria-pressed={on}
      aria-label="Müzik"
      title={on ? "Müziği kapat" : "Müziği aç"}
      onClick={() => writeStored(MUSIC_KEY, !on)}
    >
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 17.5V6l10-2v11.5" />
        <circle cx="6.5" cy="17.5" r="2.5" fill="currentColor" />
        <circle cx="16.5" cy="15.5" r="2.5" fill="currentColor" />
        {!on && <path d="m3 3 18 18" />}
      </svg>
    </button>
  );
}

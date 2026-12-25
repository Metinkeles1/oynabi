"use client";

import Link from "next/link";
import { nextBuddy } from "@/lib/buddies";
import { useStars } from "@/lib/useStars";
import { Buddy } from "./Buddy";
import { StarIcon } from "./Stars";

/** Ana sayfadaki karşılama: seçili arkadaş ve sıradaki ödüle kalan yıldız. */
export function Greeting() {
  const { total, buddy } = useStars();
  const next = nextBuddy(total);

  return (
    <section className="flex items-center gap-3 rounded-3xl bg-paper p-4 shadow-leaf">
      <Buddy buddy={buddy} className="buddy-hop size-24 shrink-0" />
      <div className="min-w-0 grow">
        <p className="font-display text-3xl leading-none">Merhaba! Hadi oynayalım</p>
        <Link href="/arkadaslar" className="mt-1 block min-h-11 py-1">
          <span className="flex items-center gap-2">
            <StarIcon className="size-6 shrink-0" />
            <span className="h-4 grow overflow-hidden rounded-full bg-paper-under">
              <span className="block h-full rounded-full bg-star" style={{ width: `${next ? (100 * total) / next.stars : 100}%` }} />
            </span>
            {next && <Buddy buddy={next} locked className="size-10 shrink-0" />}
          </span>
          <span className="leading-tight text-ink-soft">
            {next ? `${next.stars - total} yıldız daha topla, yeni arkadaşın gelsin!` : "Bütün arkadaşların geldi!"}
          </span>
        </Link>
      </div>
    </section>
  );
}

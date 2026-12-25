"use client";

import { buddies } from "@/lib/buddies";
import { writeStored } from "@/lib/storage";
import { BUDDY_KEY, useStars } from "@/lib/useStars";
import { Buddy } from "./Buddy";
import { StarIcon } from "./Stars";

/** Açılan ve sırada bekleyen bütün arkadaşlar. Dokunulan arkadaş oyunlarda yanında olur. */
export function BuddyAlbum() {
  const { total, buddy: chosen } = useStars();
  return (
    <>
      <p className="mb-4 flex items-center gap-1 text-xl font-bold">
        <StarIcon className="size-7" /> {total} yıldızın var
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {buddies.map((buddy) => {
          const locked = buddy.stars > total;
          return (
            <li key={buddy.id}>
              <button
                type="button"
                className="level h-full rounded-3xl! bg-paper! p-3"
                aria-pressed={buddy.id === chosen.id}
                aria-current={buddy.id === chosen.id ? "true" : undefined}
                disabled={locked}
                onClick={() => writeStored(BUDDY_KEY, buddy.id)}
              >
                <Buddy buddy={buddy} locked={locked} className="size-28" />
                <span className="font-display text-2xl leading-none">{buddy.name}</span>
                <span className="flex min-h-6 items-center gap-1">
                  {locked ? (
                    <>
                      <StarIcon className="size-5" /> {buddy.stars}
                      <span className="sr-only">yıldızla açılır</span>
                    </>
                  ) : buddy.id === chosen.id ? (
                    "Yanında"
                  ) : (
                    "Seç"
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

"use client";

import Link from "next/link";
import { dayNumber, describeDay } from "@/lib/day";
import { leafScript } from "@/lib/dateScript";
import { useToday } from "@/lib/useToday";
import { MarbleIcon } from "./MarbleIcon";

type Props = { games: { name: string; tagline: string; href: string }[] };

// Boş yerler, betiğin yazdığı metni React silmesin diye tek boşlukla başlar.
const EMPTY = " ";

/** Günün yaprağı. Takvimde her gün sıradaki oyun durur. */
export function CalendarLeaf({ games }: Props) {
  const today = useToday();
  const date = today ? describeDay(today) : null;
  const game = today ? games[dayNumber(today) % games.length] : null;
  const dateColor = date?.isSunday ? "text-red" : "text-ink";

  return (
    <section className="calendar-pad">
      <div className="calendar-binding" />
      <div className="torn-stub h-3 bg-paper-under" />
      <div className="-mt-1.5 bg-paper rounded-b-3xl px-6 pb-7 pt-4 text-center">
        <time data-fill="date" suppressHydrationWarning dateTime={today ?? undefined} className={`block font-display ${dateColor}`}>
          <span data-fill="month" suppressHydrationWarning className="block min-h-7 text-xl leading-7">
            {date ? `${date.month} ${date.year}` : EMPTY}
          </span>
          <span data-fill="day" suppressHydrationWarning className="block h-[6.5rem] text-[8.5rem] leading-[6.5rem]">
            {date ? `${date.day}` : EMPTY}
          </span>
          <span data-fill="weekday" suppressHydrationWarning className="mt-1 block min-h-8 text-3xl leading-8">
            {date?.weekday ?? EMPTY}
          </span>
        </time>

        <div className="mt-3 flex justify-center gap-1.5">
          {[4, 0, 2, 1, 3].map((index, order) => (
            <span key={index} className="marble-land" style={{ animationDelay: `${order * 70}ms` }}>
              <MarbleIcon index={index} className="size-8" />
            </span>
          ))}
        </div>
        <div className="perforation mb-5" />

        <h2 data-fill="name" suppressHydrationWarning className="min-h-9 font-display text-4xl leading-none">
          {game?.name ?? EMPTY}
        </h2>
        <p data-fill="tagline" suppressHydrationWarning className="mx-auto mb-5 mt-2 min-h-12 max-w-[26ch] text-balance text-ink-soft">
          {game?.tagline ?? EMPTY}
        </p>
        <Link data-fill="link" suppressHydrationWarning href={game?.href ?? games[0].href} className="button w-full">
          Günün oyununu oyna
        </Link>
        {!today && <script dangerouslySetInnerHTML={{ __html: leafScript(games) }} />}
      </div>
    </section>
  );
}

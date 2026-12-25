"use client";

import Link from "next/link";
import { dayNumber, describeDay } from "@/lib/day";
import { useToday } from "@/lib/useToday";
import { MarbleIcon } from "./MarbleIcon";

type Props = { games: { name: string; tagline: string; href: string }[] };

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
      <div className="-mt-1.5 bg-paper px-6 pb-6 pt-5 text-center">
        <time dateTime={today ?? undefined} className={`block font-display ${dateColor}`}>
          <span className="block min-h-8 text-2xl leading-8">{date && `${date.month} ${date.year}`}</span>
          <span className="block h-[9.5rem] text-[12rem] leading-[9.5rem]">{date?.day}</span>
          <span className="mt-2 block min-h-10 text-4xl leading-10">{date?.weekday}</span>
        </time>

        <div className="mt-4 flex justify-center gap-1.5">
          {[4, 0, 2, 1, 3].map((index, order) => (
            <span key={index} className="marble-land" style={{ animationDelay: `${order * 70}ms` }}>
              <MarbleIcon index={index} className="size-8" />
            </span>
          ))}
        </div>
        <div className="perforation mb-5" />

        <h2 className="min-h-9 font-display text-4xl leading-none">{game?.name}</h2>
        <p className="mx-auto mb-5 mt-2 min-h-12 max-w-[26ch] text-balance text-ink-soft">{game?.tagline}</p>
        <Link href={game?.href ?? games[0].href} className="button w-full">
          Günün oyununu oyna
        </Link>
      </div>
    </section>
  );
}

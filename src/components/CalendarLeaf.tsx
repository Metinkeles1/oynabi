"use client";

import Link from "next/link";
import { describeDay } from "@/lib/day";
import { useToday } from "@/lib/useToday";

type Props = { name: string; tagline: string; href: string };

export function CalendarLeaf({ name, tagline, href }: Props) {
  const today = useToday();
  const date = today ? describeDay(today) : null;
  const dateColor = date?.isSunday ? "text-red" : "text-ink";

  return (
    <section className="mx-auto w-full max-w-sm drop-shadow-leaf">
      <div className="h-7 rounded-t-sm bg-binding" />
      <div className="torn-stub h-3 bg-paper-under" />
      <div className="-mt-1.5 bg-paper px-6 pb-6 pt-5 text-center">
        <time dateTime={today ?? undefined} className={`block font-display ${dateColor}`}>
          <span className="block min-h-8 text-2xl leading-8">
            {date && `${date.month} ${date.year}`}
          </span>
          <span className="block h-[9.5rem] text-[12rem] leading-[9.5rem]">{date?.day}</span>
          <span className="mt-2 block min-h-10 text-4xl leading-10">{date?.weekday}</span>
        </time>

        <div className="perforation my-5" />

        <h1 className="font-display text-4xl leading-none">{name}</h1>
        <p className="mx-auto mb-5 mt-2 max-w-[26ch] text-balance text-ink-soft">{tagline}</p>
        <Link href={href} className="button w-full">
          Bugünün bölümünü oyna
        </Link>
      </div>
    </section>
  );
}

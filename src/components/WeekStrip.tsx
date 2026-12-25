"use client";

import { describeDay, weekOf } from "@/lib/day";
import { weekScript } from "@/lib/dateScript";
import { useStoredList } from "@/lib/storage";
import { parseHistory, streakFromDays } from "@/lib/streak";
import { useToday } from "@/lib/useToday";

const SHORT_WEEKDAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

/** Bu haftanın takvimi. En az bir oyunu bitirilen günler, duvar takvimindeki gibi kalemle daire içine alınır. */
export function WeekStrip({ slugs }: { slugs: string[] }) {
  const today = useToday();
  const history = useStoredList(slugs.map((slug) => `${slug}:history`)).flatMap(parseHistory);
  const streak = today ? streakFromDays(history, today) : 0;
  const days = today ? weekOf(today) : null;

  let note = "Bugün bir oyunu bitir, serin başlasın.";
  if (today && history.includes(today)) note = `Bugün tamam. Serin ${streak} gün.`;
  else if (streak > 0) note = `Serin ${streak} gün. Bugün bir oyunu bitirirsen ${streak + 1} olur.`;

  return (
    <div>
      <ol className="grid grid-cols-7 overflow-hidden rounded-2xl bg-paper shadow-leaf">
        {SHORT_WEEKDAYS.map((label, index) => {
          const key = days?.[index];
          const done = key !== undefined && history.includes(key);
          const isToday = key !== undefined && key === today;
          return (
            <li
              key={label}
              aria-current={isToday ? "date" : undefined}
              className={`relative py-2 text-center ${isToday ? "bg-paper-under" : ""} ${index === 6 ? "text-red" : ""}`}
            >
              <span className={`block text-sm ${index === 6 ? "" : "text-ink-soft"} ${isToday ? "font-bold" : ""}`}>
                {label}
              </span>
              <span data-fill={index} suppressHydrationWarning className="block min-h-9 font-display text-3xl leading-9">
                {key ? `${describeDay(key).day}` : " "}
              </span>
              {done && (
                <svg viewBox="0 0 40 40" className="absolute inset-x-0 bottom-0.5 mx-auto size-12 text-blue" fill="none" aria-hidden="true">
                  <path d="M27 7C15 3 5 10 5 21c0 9 8 14 17 13 9-1 14-8 13-16C34 9 25 5 16 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
              )}
              {done && <span className="sr-only">bitti</span>}
            </li>
          );
        })}
      </ol>
      {!today && <script dangerouslySetInnerHTML={{ __html: weekScript() }} />}
      <p className="mt-2 text-ink-soft">{note}</p>
    </div>
  );
}

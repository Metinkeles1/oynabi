"use client";

import { useState } from "react";
import { Garage as VehicleGarage } from "@/components/Garage";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { formatScore } from "@/lib/score";
import { readStored } from "@/lib/storage";
import { LEVELS, UPGRADES, type UpgradeId } from "./rules";
import { Session, type SessionStatus } from "./session";

const SLUG = "zombi-yolu";

const ICONS: Record<UpgradeId, { color: string; d: string }> = {
  engine: { color: "#e8433c", d: "M5 9h4V7h6v2h3l2 3v5h-3l-2 2H8l-2-2H3v-6h2z" },
  tank: { color: "#2fae55", d: "M6 7h7V4h4v3h1v13H6zM9 11h6v5H9z" },
  plow: { color: "#e08a00", d: "M4 5h5q1 8 11 11v4H4z" },
  turbo: { color: "#8a55d7", d: "M13 2 4 14h6l-1 8 10-13h-6z" },
};

export default function Game() {
  return (
    <>
      <Playing>{(day) => <Board day={day} />}</Playing>
      <VehicleGarage />
    </>
  );
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, readStored(progressKey(SLUG, day))));

  return (
    <SessionBoard
      slug={SLUG}
      session={session}
      drag
      tall
      resultDelay={1700}
      replay={() => session.restart()}
      label="Zombi dolu tepelerde giden güçlendirilmiş araba"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      overlay={(status) => status.phase === "garage" && <Workshop session={session} status={status} />}
      controls={({ phase }) =>
        phase === "over" && (
          <button type="button" className="button-quiet" onClick={() => session.restart()}>
            Garaja dön
          </button>
        )
      }
      message={({ phase, coins, run }) => (phase === "garage" ? "Arabanı güçlendir!" : `+${run} altın · Toplam ${formatScore(coins)}`)}
    />
  );
}

function CoinIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#d98f00" />
      <circle cx="12" cy="11.4" r="9.6" fill="#ffc928" />
      <circle cx="12" cy="12" r="6.4" fill="#ffde6b" />
    </svg>
  );
}

/** Yolculuklar arasındaki garaj: altınla dört parça güçlenir. */
function Workshop({ session, status }: { session: Session; status: SessionStatus }) {
  return (
    <section aria-label="Garaj" className="board-overlay workshop">
      <p className="workshop-coins">
        <CoinIcon className="size-6" /> {formatScore(status.coins)}
        <span className="sr-only">altının var</span>
      </p>
      <ul className="grid grid-cols-2 gap-2">
        {UPGRADES.map(({ id, name, text }) => {
          const level = status.upgrades[id];
          const price = session.priceOf(id);
          const canBuy = price !== null && price <= status.coins;
          return (
            <li key={id}>
              <button type="button" className="workshop-part" data-ready={canBuy || undefined} disabled={!canBuy} onClick={() => session.upgrade(id)}>
                <svg viewBox="0 0 24 24" className="size-9 shrink-0 rounded-xl p-1.5" style={{ background: ICONS[id].color }} aria-hidden="true">
                  <path d={ICONS[id].d} fill="#fff" fillRule="evenodd" />
                </svg>
                <span className="min-w-0 grow text-left leading-tight">
                  <span className="block font-display text-lg leading-none">{name}</span>
                  <span className="block text-xs font-normal text-ink-soft">{text}</span>
                  <span className="mt-1 flex gap-0.5" role="img" aria-label={`Seviye ${level}, en çok ${LEVELS}`}>
                    {Array.from({ length: LEVELS }, (_, i) => (
                      <span key={i} className={`h-1.5 w-3 rounded-full ${i < level ? "bg-star" : "bg-paper-under"}`} />
                    ))}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-0.5 text-sm">
                  {price === null ? "Tam" : <><CoinIcon className="size-4" />{price}</>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="button w-full shrink-0" onClick={() => session.start()}>
        Yola çık!
      </button>
    </section>
  );
}

"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { openLevels, parseLevels, sum } from "@/lib/stars";
import { readStored } from "@/lib/storage";
import { Dock } from "./Dock";
import { LEVELS, parseUpgrades, upgradesKey } from "./levels";
import { Session, type Loadout } from "./session";
import { Upgrades } from "./Upgrades";

const SLUG = "cop-adam-savasi";
const LEVELS_KEY = `${SLUG}:levels`;

function readLoadout(): Loadout {
  const levels = parseLevels(readStored(LEVELS_KEY));
  return { reach: openLevels(levels, LEVELS), upgrades: parseUpgrades(readStored(upgradesKey), sum(levels)) };
}

const STANCE = { attack: "Ordu saldırıyor", hold: "Ordu savunuyor", retreat: "Ordu geri çekiliyor" };

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, readLoadout));

  return (
    <div style={{ "--dock": "8.25rem" } as React.CSSProperties}>
      <SessionBoard
        slug={SLUG}
        session={session}
        drag
        tall
        resultDelay={2600}
        label="İki kalenin arasında çöp adamların savaşı"
        replay={() => session.restart()}
        load={async () => {
          const { createGame } = await import("./scene");
          return (parent) => createGame(parent, session);
        }}
        dock={(status) => <Dock session={session} status={status} />}
        message={({ phase, paused, stance }) =>
          phase === "ready" ? "Hazır mısın?" : phase === "won" ? "Zafer!" : phase === "lost" ? "Kale düştü" : paused ? "Durdu" : STANCE[stance]
        }
        notice={({ phase }) =>
          phase === "lost"
            ? {
                title: "Kalen yıkıldı",
                text: "Aşağıda yıldızlarınla ordunu güçlendir ve yeniden dene.",
                action: { label: "Yeniden dene", run: () => session.restart() },
              }
            : null
        }
        controls={({ phase, speed, paused }) => (
          <>
            <button type="button" className="button-quiet" aria-pressed={speed === 2} onClick={() => session.toggleSpeed()}>
              Hız {speed}x
            </button>
            {phase === "battle" && (
              <>
                <button type="button" className="button-quiet" onClick={() => session.togglePause()}>
                  {paused ? "Devam" : "Durdur"}
                </button>
                <button type="button" className="button-quiet" onClick={() => session.restart()}>
                  Yeniden
                </button>
              </>
            )}
          </>
        )}
      />
      <Upgrades levelsKey={LEVELS_KEY} onChange={() => session.refresh()} />
    </div>
  );
}

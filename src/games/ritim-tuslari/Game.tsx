"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { SOUND_KEY } from "@/lib/sound";
import { useStored, writeStored } from "@/lib/storage";
import { Session } from "./session";
import { songs } from "./songs";

const LEVELS = { 1: "Kolay", 2: "Orta", 3: "Zor" } as const;

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <SessionBoard
      slug="ritim-tuslari"
      session={session}
      drag
      tall
      resultDelay={1300}
      replay={() => session.restart()}
      label="Dört sütunda aşağı inen piyano tuşları"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      overlay={({ phase }) => phase === "choosing" && <SongList session={session} />}
      controls={({ phase }) =>
        phase === "over" && (
          <button type="button" className="button-quiet" onClick={() => session.restart()}>
            Yeniden
          </button>
        )
      }
      message={({ phase, round, song }) =>
        phase === "choosing" ? "Bir ezgi seç!" : `${songs.find(({ id }) => id === song)!.name} · Tur ${round + 1}`
      }
    />
  );
}

function SongList({ session }: { session: Session }) {
  const soundOn = useStored(SOUND_KEY) === true;
  return (
    <section aria-label="Ezgi seç" className="board-overlay">
      {/* Ses kapalı başlar; bu oyunda ezgiyi duymak için açmak gerekir. */}
      <button type="button" className="tab shrink-0" aria-pressed={soundOn} onClick={() => writeStored(SOUND_KEY, !soundOn)}>
        {soundOn ? "Ses açık" : "Ezgiyi duymak için sesi aç"}
      </button>
      <ul className="grid gap-2">
        {songs.map((song) => (
          <li key={song.id}>
            <button
              type="button"
              className="song"
              style={{ backgroundImage: `linear-gradient(100deg, rgb(0 0 0 / 0.42), rgb(0 0 0 / 0.18)), linear-gradient(100deg, ${song.colors.join(", ")})` }}
              onClick={() => session.choose(song)}
            >
              <svg viewBox="0 0 24 24" className="size-9 shrink-0" aria-hidden="true">
                <circle cx="12" cy="12" r="12" fill="#fff" />
                <path d="M9.5 7v10l8-5z" fill="#23285c" />
              </svg>
              <span className="grow text-left leading-tight">
                <span className="block font-display text-xl leading-none">{song.name}</span>
                <span className="text-sm">{song.by}</span>
              </span>
              <span className="text-sm">{LEVELS[song.level]}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { levelOf } from "@/lib/level";
import { Icon } from "./Icon";
import { copAdamKralligi } from "./meta";
import { KINDS, NAMES, UNLOCKS, type Spell } from "./levels";
import { STATS, unlockedAt, type Stance } from "./rules";
import { isDaily, type Session, type SessionStatus } from "./session";

const COMMANDS: [Stance, string, string][] = [
  ["attack", "Saldır", "M4 20l3-3m-2-3 5 5M8.5 15.5 19 5V3h-2L6.5 13.5"],
  ["hold", "Savun", "M12 2.5 20 5v6c0 5-3.4 8.7-8 10.5C7.4 19.7 4 16 4 11V5z"],
  ["retreat", "Çekil", "M10 5 3.5 11.5 10 18M4 11.5h10a6 6 0 0 1 6 6V19"],
];
const SPELLS: Spell[] = ["rain", "heal"];

/** Savaş alanının altındaki düğmeler: emirler, büyüler ve askerler. */
export function Dock({ session, status }: { session: Session; status: SessionStatus }) {
  const { phase, stance, can, queue, trained } = status;
  const { battle } = session;
  const level = levelOf(session.day);
  const active = phase === "battle" && !status.paused;

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const kind = KINDS[Number(event.key) - 1];
      const command = COMMANDS["qwe".indexOf(event.key.toLowerCase())];
      if (kind) session.train(kind);
      else if (event.key.length === 1 && command) session.command(command[0]);
      else if (event.key.toLowerCase() === "r") session.cast("rain");
      else if (event.key.toLowerCase() === "t") session.cast("heal");
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [session]);

  // İlk bölümlerde sıradaki dokunulacak düğme yanıp söner.
  const army = battle.count(0) - battle.count(0, "miner");
  const teaching = active && level !== null && level <= 2;
  const hintTrain = teaching && army + queue.length < 4 && can.includes("sword");
  const hintAttack = teaching && army >= 4 && stance !== "attack";

  return (
    <div className="battle-dock">
      {phase === "ready" && <StartCard session={session} />}
      <div className="battle-row">
        {COMMANDS.map(([name, label, path]) => (
          <button
            key={name}
            type="button"
            className="battle-key"
            data-command={name}
            aria-pressed={active && stance === name}
            data-hint={(name === "attack" && hintAttack) || undefined}
            disabled={!active}
            onClick={() => session.command(name)}
          >
            <svg viewBox="0 0 24 24" className="size-4.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={path} />
            </svg>
            {label}
          </button>
        ))}
        {SPELLS.map((spell) => {
          const locked = !battle.unlocked.has(spell);
          const wait = status[spell];
          return (
            <button
              key={spell}
              type="button"
              className="battle-key"
              data-spell
              data-locked={locked || undefined}
              disabled={!active || locked || wait > 0}
              aria-label={locked ? `${NAMES[spell]}, ${UNLOCKS[spell]}. bölümde açılır` : wait > 0 ? `${NAMES[spell]}, ${wait} saniye sonra` : NAMES[spell]}
              onClick={() => session.cast(spell)}
            >
              <Icon name={spell} className="size-9" />
              {locked ? <Lock level={UNLOCKS[spell]} /> : wait > 0 && active && <span className="absolute font-display text-2xl">{wait}</span>}
            </button>
          );
        })}
      </div>
      <div className="battle-row">
        {KINDS.map((kind) => {
          const locked = !battle.unlocked.has(kind);
          const waiting = queue.filter((item) => item === kind).length;
          return (
            <button
              key={kind}
              type="button"
              className="battle-key"
              data-unit
              data-locked={locked || undefined}
              data-hint={(kind === "sword" && hintTrain) || undefined}
              disabled={!active || !can.includes(kind)}
              aria-label={locked ? `${NAMES[kind]}, ${UNLOCKS[kind]}. bölümde açılır` : `${NAMES[kind]}, ${STATS[kind].cost} kristal`}
              onClick={() => session.train(kind)}
            >
              <Icon name={kind} className="min-h-0 max-w-12 flex-1" />
              {locked ? <Lock level={UNLOCKS[kind]} /> : <span className="flex items-center gap-1 font-display text-lg leading-none"><span className="gem" />{STATS[kind].cost}</span>}
              {waiting > 0 && (
                <span className="absolute -top-1 right-0 grid size-5 place-items-center rounded-full bg-[#c9302c] text-xs text-white">{waiting}</span>
              )}
              {queue[0] === kind && (
                <span className="absolute inset-x-1.5 bottom-0.5 h-1 overflow-hidden rounded-full bg-[#1d2350]/30">
                  <span className="block h-full bg-[#2f9e4f] transition-[width] duration-200" style={{ width: `${trained * 10}%` }} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Lock({ level }: { level: number }) {
  return (
    <span className="absolute inset-x-0 bottom-1 flex items-center justify-center gap-0.5 text-xs">
      <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor" aria-hidden="true">
        <path d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm2.4 0h5.2V8a2.6 2.6 0 0 0-5.2 0z" />
      </svg>
      {level}
    </span>
  );
}

function StartCard({ session }: { session: Session }) {
  const ref = useRef<HTMLElement>(null);
  const { stage } = session.battle;
  const level = levelOf(session.day);
  const fresh = level === null ? [] : unlockedAt(level);
  const title = stage.mode === "boss" ? "Patron savaşı!" : stage.mode === "defend" ? "Kaleni koru!" : "Kaleyi yık!";
  const text =
    stage.mode === "boss"
      ? "Kral Ayı 50 saniye sonra gelecek."
      : stage.mode === "defend"
        ? `${stage.seconds} saniye dayan.`
        : isDaily(session.day)
          ? "Bugün herkes aynı orduyla savaşıyor."
          : "Asker topla, düşman kalesine saldır.";
  function start() {
    // Küçük ekranda savaş alanı ve düğmeler birlikte görünsün.
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const board = ref.current?.closest(".game-board");
    const box = board?.getBoundingClientRect();
    if (box && (box.top < 0 || box.bottom > window.innerHeight)) board!.scrollIntoView({ block: "end", behavior: calm ? "auto" : "smooth" });
    session.start();
  }

  return (
    <section ref={ref} className="battle-start" aria-label="Savaş başlangıcı">
      <p className="battle-ribbon">{level === null ? "Günün savaşı" : `Bölüm ${level}`} · {copAdamKralligi.chapters[stage.world]}</p>
      <h2 className="font-display text-3xl leading-none">{title}</h2>
      <p className="mt-1 leading-tight text-ink-soft">{text}</p>
      {fresh.map((name) => (
        <p key={name} className="mt-2 flex items-center justify-center gap-2 font-bold">
          <Icon name={name} className="size-12" /> Yeni: {NAMES[name]}!
        </p>
      ))}
      <button type="button" className="button mt-3 w-full" onClick={start}>
        Savaşa başla
      </button>
    </section>
  );
}

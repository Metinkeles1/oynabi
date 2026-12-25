"use client";

import { useEffect } from "react";
import { levelOf } from "@/lib/level";
import { Icon } from "./Icon";
import { KINDS, NAMES, UNLOCKS, type Spell } from "./levels";
import { STATS, unlockedAt, type Stance } from "./rules";
import { isDaily, type Session, type SessionStatus } from "./session";

const COMMANDS: [Stance, string][] = [["attack", "Saldır"], ["hold", "Savun"], ["retreat", "Çekil"]];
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
        {COMMANDS.map(([name, label]) => (
          <button
            key={name}
            type="button"
            className="battle-key"
            aria-pressed={active && stance === name}
            data-hint={(name === "attack" && hintAttack) || undefined}
            disabled={!active}
            onClick={() => session.command(name)}
          >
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
              aria-label={locked ? `${NAMES[kind]}, ${UNLOCKS[kind]}. bölümde açılır` : `${NAMES[kind]}, ${STATS[kind].cost} altın`}
              onClick={() => session.train(kind)}
            >
              <Icon name={kind} className="size-9" />
              {locked ? <Lock level={UNLOCKS[kind]} /> : <span className="font-display text-lg leading-none">{STATS[kind].cost}</span>}
              {waiting > 0 && (
                <span className="absolute -top-1 right-0 grid size-5 place-items-center rounded-full bg-blue text-xs text-(--on-blue)">{waiting}</span>
              )}
              {queue[0] === kind && (
                <span className="absolute inset-x-1.5 bottom-0.5 h-1 overflow-hidden rounded-full bg-paper">
                  <span className="block h-full bg-grass" style={{ width: `${trained * 10}%` }} />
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
  const { stage } = session.battle;
  const level = levelOf(session.day);
  const fresh = level === null ? [] : unlockedAt(level);
  const title = stage.mode === "boss" ? "Patron savaşı!" : stage.mode === "defend" ? "Kaleni koru!" : "Kaleyi yık!";
  const text =
    stage.mode === "boss"
      ? "Dev patron 50 saniye sonra gelecek."
      : stage.mode === "defend"
        ? `${stage.seconds} saniye dayan.`
        : isDaily(session.day)
          ? "Bugün herkes aynı orduyla savaşıyor."
          : "Asker topla, düşman kalesine saldır.";
  return (
    <section className="battle-start" aria-label="Savaş başlangıcı">
      <h2 className="font-display text-3xl leading-none">{title}</h2>
      <p className="mt-1 leading-tight text-ink-soft">{text}</p>
      {fresh.map((name) => (
        <p key={name} className="mt-2 flex items-center justify-center gap-2 font-bold">
          <Icon name={name} className="size-12" /> Yeni: {NAMES[name]}!
        </p>
      ))}
      <button type="button" className="button mt-3 w-full" onClick={() => session.start()}>
        Savaşa başla
      </button>
    </section>
  );
}

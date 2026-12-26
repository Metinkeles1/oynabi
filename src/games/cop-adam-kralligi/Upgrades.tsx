"use client";

import { StarIcon } from "@/components/Stars";
import { parseLevels, sum } from "@/lib/stars";
import { useStoredList, writeStored } from "@/lib/storage";
import { Icon } from "./Icon";
import { UPGRADES, UPGRADE_COSTS, noUpgrades, parseUpgrades, spent, upgradesKey } from "./levels";

const ICONS = { attack: "sword", health: "shield", mine: "miner", castle: "castle", spell: "rocketeer", chest: "gem" } as const;

/** Bu oyunda kazanılan yıldızlarla alınan kalıcı güçler. */
export function Upgrades({ levelsKey, onChange }: { levelsKey: string; onChange: () => void }) {
  const [levels, saved] = useStoredList([levelsKey, upgradesKey]);
  const stars = sum(parseLevels(levels));
  const upgrades = parseUpgrades(saved, stars);
  const left = stars - spent(upgrades);

  function save(next: typeof upgrades) {
    writeStored(upgradesKey, next);
    onChange();
  }

  return (
    <section className="mt-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl leading-none">Ordunu güçlendir</h2>
        <p className="flex items-center gap-1 font-bold">
          <StarIcon className="size-5" /> {left} <span className="sr-only">yıldız harcayabilirsin</span>
        </p>
      </div>
      <ul className="relative grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {UPGRADES.map(({ id, name, text }) => {
          const level = upgrades[id];
          const cost = UPGRADE_COSTS[level];
          return (
            <li key={id}>
              <button
                type="button"
                className="level h-full bg-paper! p-2"
                disabled={cost === undefined || cost > left}
                onClick={() => save({ ...upgrades, [id]: level + 1 })}
              >
                <Icon name={ICONS[id]} className="size-12" />
                <span className="leading-tight">{name}</span>
                <span className="text-sm leading-tight font-normal text-ink-soft">{text}</span>
                <span className="my-1 flex gap-1" role="img" aria-label={`Seviye ${level}, en çok ${UPGRADE_COSTS.length}`}>
                  {UPGRADE_COSTS.map((_, i) => (
                    <span key={i} className={`h-2 w-4 rounded-full ${i < level ? "bg-grass-ink" : "bg-paper-under"}`} />
                  ))}
                </span>
                {cost === undefined ? (
                  <span className="text-sm">Tamam</span>
                ) : (
                  <span className="flex items-center gap-1 text-sm">
                    <StarIcon className="size-4" /> {cost}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">Bölümlerde yıldız kazan, burada harca. Yeni güç sonraki savaşta başlar.</p>
        <button type="button" className="button-quiet shrink-0" disabled={spent(upgrades) === 0} onClick={() => save(noUpgrades())}>
          Geri al
        </button>
      </div>
    </section>
  );
}

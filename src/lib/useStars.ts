"use client";

import { games } from "@/games";
import type { GameMeta } from "@/games/types";
import { findBuddy } from "./buddies";
import { milestoneStars, parseBest } from "./score";
import { parseBonus, parseLevels, sum } from "./stars";
import { readStored, useStored, useStoredList } from "./storage";
import { findVehicle } from "./vehicles";

export const BUDDY_KEY = "settings:buddy";
export const VEHICLE_KEY = "settings:vehicle";
const PARTS = ["levels", "bonus", "best"];
const keys = games.flatMap(({ slug }) => PARTS.map((part) => `${slug}:${part}`));

function count(values: unknown[]) {
  const byGame = Object.fromEntries(
    games.map(({ slug, milestones = [] }: GameMeta, i) => {
      // Skor düzeninden önce bölümlerden kazanılan yıldızlar da sayılır.
      const [levels, , best] = values.slice(i * PARTS.length);
      return [slug, sum(parseLevels(levels)) + milestoneStars(parseBest(best), milestones)];
    }),
  );
  const bonus = sum(games.map((_, i) => parseBonus(values[i * PARTS.length + 1]).total));
  return { byGame, total: sum(Object.values(byGame)) + bonus };
}

export const readTotalStars = () => count(keys.map(readStored)).total;

/** Sahnelerin okuduğu, kilidi açık araç. */
export function readVehicle() {
  const vehicle = findVehicle(readStored(VEHICLE_KEY));
  return vehicle.stars <= readTotalStars() ? vehicle : findVehicle(null);
}

/** Bütün oyunlardan toplanan yıldızlar ve seçili arkadaş. */
export function useStars() {
  const { byGame, total } = count(useStoredList(keys));
  const chosen = findBuddy(useStored(BUDDY_KEY));
  const vehicle = findVehicle(useStored(VEHICLE_KEY));
  return {
    byGame, total,
    buddy: chosen.stars <= total ? chosen : findBuddy(null),
    vehicle: vehicle.stars <= total ? vehicle : findVehicle(null),
  };
}

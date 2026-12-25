"use client";

import { games } from "@/games";
import { findBuddy } from "./buddies";
import { parseBonus, parseLevels, sum } from "./stars";
import { readStored, useStored, useStoredList } from "./storage";

export const BUDDY_KEY = "settings:buddy";
const keys = games.flatMap(({ slug }) => [`${slug}:levels`, `${slug}:bonus`]);

function count(values: unknown[]) {
  const byGame = Object.fromEntries(games.map(({ slug }, i) => [slug, sum(parseLevels(values[i * 2]))]));
  const bonus = sum(games.map((_, i) => parseBonus(values[i * 2 + 1]).total));
  return { byGame, total: sum(Object.values(byGame)) + bonus };
}

export const readTotalStars = () => count(keys.map(readStored)).total;

/** Bütün oyunlardan toplanan yıldızlar ve seçili arkadaş. */
export function useStars() {
  const { byGame, total } = count(useStoredList(keys));
  const chosen = findBuddy(useStored(BUDDY_KEY));
  return { byGame, total, buddy: chosen.stars <= total ? chosen : findBuddy(null) };
}

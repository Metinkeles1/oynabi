import { dayNumber, type DayKey } from "./day.ts";

/** mulberry32: aynı tohum her cihazda aynı sayıları verir. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** salt, aynı günün farklı oyun ve denemelerini birbirinden ayırır. */
export function dailySeed(day: DayKey, salt = 0): number {
  return (Math.imul(dayNumber(day), 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b)) >>> 0;
}

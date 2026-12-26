import { heightAt, type Car, type Tuning } from "../tepe-yolu/rules.ts";

/** Uzunluklar metre gibidir; araba fiziği Tepe Yolu ile ortaktır. */
export const START_X = 8;
export const REGION_LENGTH = 200;
export const LEVELS = 5;
export const CAN_SECONDS = 6;

export type UpgradeId = "engine" | "tank" | "plow" | "turbo";
export type Upgrades = Record<UpgradeId, number>;
export const UPGRADES: { id: UpgradeId; name: string; text: string }[] = [
  { id: "engine", name: "Motor", text: "Daha hızlı" },
  { id: "tank", name: "Depo", text: "Daha çok yakıt" },
  { id: "plow", name: "Kepçe", text: "Kolay savurur" },
  { id: "turbo", name: "Turbo", text: "Roket gibi fırlar" },
];
export const COSTS = [40, 100, 220, 420, 750];

export const noUpgrades = (): Upgrades => ({ engine: 0, tank: 0, plow: 0, turbo: 0 });
/** Kayıt bozuksa eksik yerler sıfırdan başlar. */
export function parseGarage(value: unknown): { coins: number; upgrades: Upgrades } {
  const saved = (value ?? {}) as { coins?: unknown; upgrades?: Partial<Record<UpgradeId, unknown>> };
  const whole = (item: unknown, most: number) => (Number.isInteger(item) ? Math.max(0, Math.min(most, item as number)) : 0);
  const upgrades = noUpgrades();
  for (const { id } of UPGRADES) upgrades[id] = whole(saved.upgrades?.[id], LEVELS);
  return { coins: whole(saved.coins, 1e9), upgrades };
}

export const tuningOf = ({ engine, tank }: Upgrades): Tuning => ({
  drive: 11 + engine * 1.6,
  topSpeed: 10 + engine * 1.7,
  tankSeconds: 9 + tank * 3.4,
  assist: 16,
});
export const turboSeconds = ({ turbo }: Upgrades) => (turbo === 0 ? 0 : 0.8 + turbo * 0.55);
/** Çarpınca hızın ne kadarı kalır */
export const keepSpeed = (kind: Thing["kind"], { plow }: Upgrades) =>
  1 - { zombie: 0.12, big: 0.34, crate: 0.5, coin: 0, can: 0 }[kind] * (1 - plow * 0.165);

export type Thing = {
  kind: "zombie" | "big" | "crate" | "coin" | "can";
  x: number;
  /** Yoldan yükseklik */
  lift: number;
  look: number;
};
export const COINS: Record<Thing["kind"], number> = { zombie: 2, big: 6, crate: 3, coin: 1, can: 0 };

export type Road = { heights: number[]; things: Thing[]; nextCan: number; canGap: number; waves: { size: number; wave: number; shift: number }[] };

export function startRoad(random: () => number): Road {
  const waves = [
    { size: 2.3, wave: 38 + random() * 10 },
    { size: 0.95, wave: 17 + random() * 5 },
    { size: 0.22, wave: 7 + random() * 2 },
  ].map((item) => ({ ...item, shift: random() * Math.PI * 2 }));
  return { heights: [], things: [], nextCan: 130, canGap: 130, waves };
}

const CHUNK = 60;
/** Yolun sonuna yeni bir parça ekler; tepeler ve zombiler uzaklaştıkça çoğalır. */
export function extendRoad(road: Road, random: () => number) {
  const from = road.heights.length;
  for (let x = from; x < from + CHUNK; x++) {
    const ease = Math.min(1, Math.max(0, (x - START_X - 8) / 22));
    const growth = Math.min(1.45, 0.6 + x / 1400);
    road.heights.push(ease * growth * road.waves.reduce((sum, { size, wave, shift }) => sum + size * Math.sin((x / wave) * Math.PI * 2 + shift), 0));
  }
  if (from === 0) return extendRoad(road, random);
  const gap = Math.max(3.2, 8.5 - from / 320);
  for (let x = from + random() * gap; x < from + CHUNK; x += gap * (0.6 + random() * 0.8)) {
    const luck = random();
    const look = Math.floor(random() * 4);
    if (luck < 0.62) {
      // Zombiler çoğu zaman sürüyle gelir.
      const pack = 1 + Math.floor(random() * Math.min(4, 1.6 + from / 400));
      for (let i = 0; i < pack; i++) road.things.push({ kind: "zombie", x: x + i * 1.1, lift: 0, look: (look + i) % 4 });
      x += pack * 1.1;
    } else if (luck < 0.62 + Math.min(0.12, from / 3500)) road.things.push({ kind: "big", x, lift: 0, look });
    else if (luck < 0.82 && from > 100) road.things.push({ kind: "crate", x, lift: 0, look });
    else {
      for (let i = 0; i < 5; i++) road.things.push({ kind: "coin", x: x + i * 1.2, lift: 1.1 + Math.sin((i / 4) * Math.PI) * 1.3, look: 0 });
      x += 5;
    }
  }
  while (road.nextCan < from + CHUNK) {
    road.things.push({ kind: "can", x: road.nextCan, lift: 0.9, look: 0 });
    // Bidonlar gittikçe seyrekleşir; yol sonsuzdur ama yakıt değildir.
    road.canGap *= 1.09;
    road.nextCan += road.canGap;
  }
  road.things.sort((a, b) => a.x - b.x);
}

const REACH: Record<Thing["kind"], [number, number]> = { zombie: [1.75, 2.1], big: [1.95, 2.9], crate: [1.95, 2], coin: [1.6, 1.5], can: [1.7, 1.8] };
export function touchesThing(car: Car, road: Road, thing: Thing): boolean {
  const [wide, tall] = REACH[thing.kind];
  if (Math.abs(thing.x - car.x) > wide) return false;
  const up = car.y - 0.5 - (heightAt(road, thing.x) + thing.lift);
  return thing.kind === "coin" || thing.kind === "can" ? Math.abs(up) < tall : up < tall;
}

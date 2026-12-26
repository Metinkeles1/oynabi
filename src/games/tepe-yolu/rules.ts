import type { DayKey } from "../../lib/day.ts";
import { difficulty } from "../../lib/level.ts";
import { createRandom, dailySeed } from "../../lib/random.ts";

/** Uzunluklar metre gibidir, süreler saniyedir. y yukarı doğru artar; +açı burnu kaldırır. */
export const STEP = 1 / 240;
export const SECTIONS = 4;
export const WHEEL_RADIUS = 0.42;
export const WHEELS = [-0.95, 0.95];
/** Tekerlek merkezinin gövde merkezine göre yüksekliği. */
export const WHEEL_DROP = -0.42;
const ROOF = [{ x: -0.55, y: 0.72 }, { x: 0.35, y: 0.72 }];
const SECTION_LENGTH = 95;
const GRAVITY = 14;
const SPRING = 130;
const DAMPING = 11;
const INERTIA = 0.95;
const TOP_SPEED = 14;
const DRIVE = 13;
const GRIP = 1.5;
const TANK_SECONDS = 15;
const CAN_GAP = 60;
const REACH = 1.5;

export type Marble = { x: number; y: number; color: number };
export type Road = { heights: number[]; length: number; checkpoints: number[]; cans: number[]; marbles: Marble[] };
export type Car = {
  x: number; y: number; vx: number; vy: number; angle: number; spin: number;
  fuel: number; grounded: boolean; wheelTurn: number;
};
export type Pedals = { gas: boolean; brake: boolean };
/** Aracın gücü. assist, devrilmeyi zorlaştıran denge yardımıdır. */
export type Tuning = { drive: number; topSpeed: number; tankSeconds: number; assist: number };
export const STOCK: Tuning = { drive: DRIVE, topSpeed: TOP_SPEED, tankSeconds: TANK_SECONDS, assist: 0 };

/** Yolun yüksekliği; noktalar arası yumuşak eğridir. */
export function heightAt({ heights }: Pick<Road, "heights">, x: number): number {
  const place = Math.max(0, Math.min(heights.length - 1.001, x));
  const i = Math.floor(place);
  const t = place - i;
  const h = (k: number) => heights[Math.max(0, Math.min(heights.length - 1, k))];
  const [a, b, c, d] = [h(i - 1), h(i), h(i + 1), h(i + 2)];
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
}

export const slopeAt = (road: Pick<Road, "heights">, x: number) => (heightAt(road, x + 0.05) - heightAt(road, x - 0.05)) / 0.1;

export function startCar(road: Pick<Road, "heights">, x: number): Car {
  return {
    x, y: heightAt(road, x) + WHEEL_RADIUS - WHEEL_DROP, vx: 0, vy: 0,
    angle: Math.atan(slopeAt(road, x)), spin: 0, fuel: 1, grounded: true, wheelTurn: 0,
  };
}

/** Bir adım sürer. Tavan yere değerse false döner. */
export function advance(car: Car, road: Pick<Road, "heights">, pedals: Pedals, tuning = STOCK): boolean {
  const { drive, topSpeed, tankSeconds, assist } = tuning;
  const gas = pedals.gas && car.fuel > 0;
  const cos = Math.cos(car.angle);
  const sin = Math.sin(car.angle);
  let forceX = 0;
  let forceY = -GRAVITY;
  let torque = 0;
  car.grounded = false;
  for (const side of WHEELS) {
    const rx = side * cos - WHEEL_DROP * sin;
    const ry = side * sin + WHEEL_DROP * cos;
    const slope = slopeAt(road, car.x + rx);
    const size = Math.hypot(1, slope);
    const [nx, ny] = [-slope / size, 1 / size];
    const depth = (heightAt(road, car.x + rx) + WHEEL_RADIUS * size - (car.y + ry)) * ny;
    if (depth <= 0) continue;
    car.grounded = true;
    // Kuvvet tekerleğin yere değdiği noktaya uygulanır.
    const [px, py] = [rx - nx * WHEEL_RADIUS, ry - ny * WHEEL_RADIUS];
    const speedX = car.vx - car.spin * py;
    const speedY = car.vy + car.spin * px;
    const load = Math.max(0, SPRING * depth - DAMPING * (speedX * nx + speedY * ny));
    const along = speedX * ny - speedY * nx;
    let push = -0.15 * along;
    if (pedals.brake) push = along > 0.4 ? -drive / 2 : along > -4 ? -drive / 3 : 0;
    else if (gas) push = along < topSpeed ? drive / 2 : 0;
    push = Math.max(-GRIP * load, Math.min(GRIP * load, push));
    const [fx, fy] = [nx * load + ny * push, ny * load - nx * push];
    forceX += fx;
    forceY += fy;
    torque += px * fy - py * fx;
  }
  // Havadayken gaz burnu kaldırır, fren indirir.
  if (!car.grounded) torque += pedals.brake ? -5 : gas ? 4 : 0;
  if (assist > 0) torque += assist * (Math.atan(slopeAt(road, car.x + car.vx * 0.15)) - car.angle) - car.spin * 2;
  car.vx += forceX * STEP;
  car.vy += forceY * STEP;
  car.spin = (car.spin + (torque / INERTIA) * STEP) * (1 - 1.2 * STEP);
  car.x += car.vx * STEP;
  car.y += car.vy * STEP;
  car.angle += car.spin * STEP;
  car.wheelTurn += (car.vx / WHEEL_RADIUS) * STEP;
  if (car.x < 2) Object.assign(car, { x: 2, vx: Math.max(0, car.vx) });
  car.fuel = Math.max(0, car.fuel - (STEP / tankSeconds) * (gas ? 1 : 0.25));
  return ROOF.every(({ x, y }) => {
    const roofX = car.x + x * Math.cos(car.angle) - y * Math.sin(car.angle);
    const roofY = car.y + x * Math.sin(car.angle) + y * Math.cos(car.angle);
    return roofY > heightAt(road, roofX);
  });
}

export const touches = (car: Car, x: number, y: number) => Math.hypot(car.x - x, car.y - y) < REACH;
export const canHeight = (road: Pick<Road, "heights">, x: number) => heightAt(road, x) + 0.8;

/** Bilgisayarın sürüşü: hızını sınırlar, havada arabayı yola paralel tutar. */
export function autopilot(car: Car, road: Pick<Road, "heights">, cruise: number): Pedals {
  if (!car.grounded) {
    const tilt = car.angle + car.spin * 0.25 - Math.atan(slopeAt(road, car.x + car.vx * 0.3));
    return { gas: tilt < -0.12, brake: tilt > 0.12 };
  }
  const tilt = car.angle - Math.atan(slopeAt(road, car.x));
  return { gas: car.vx < cruise && tilt < 0.4, brake: car.vx > cruise + 2 };
}

/** Yolu baştan sona, yakıt bitmeden ve devrilmeden geçen hız; yoksa null. */
export function findCruise(road: Road): number | null {
  for (const cruise of [11, 9, 7.5, 6]) {
    const car = startCar(road, road.checkpoints[0]);
    for (let step = 0; step < 150 / STEP; step++) {
      if (!advance(car, road, autopilot(car, road, cruise)) || car.fuel === 0) break;
      if (road.cans.some((x) => touches(car, x, canHeight(road, x)))) car.fuel = 1;
      if (car.x >= road.length) return cruise;
    }
  }
  return null;
}

function layOut(day: DayKey, salt: number): Road {
  const random = createRandom(dailySeed(day, salt));
  const level = difficulty(day, [3, 0, 0, 1, 1, 2, 2], [-4, -3, -2, -1, 0, 0, 1, 1, 2, 3]);
  const start = 6;
  const length = start + SECTIONS * SECTION_LENGTH;
  const waves = [
    { size: 2.6, wave: 34 + random() * 10 },
    { size: 1.1, wave: 15 + random() * 5 },
    { size: 0.32, wave: 6.5 + random() * 2 },
  ].map((item) => ({ ...item, shift: random() * Math.PI * 2 }));
  // Baş ve son düzdür; tepeler yol boyunca büyür.
  const heights = Array.from({ length: length + 40 }, (_, x) => {
    const growth = (0.5 + (0.6 * x) / length) * (1 + level * 0.14);
    const ease = Math.min(1, Math.max(0, (x - start - 6) / 14)) * Math.min(1, Math.max(0, (length + 4 - x) / 14));
    return ease * growth * waves.reduce((sum, { size, wave, shift }) => sum + size * Math.sin((x / wave) * Math.PI * 2 + shift), 0);
  });
  const road = { heights };
  const cans: number[] = [];
  for (let x = start + CAN_GAP; x < length - 20; x += CAN_GAP) cans.push(x);
  const marbles = Array.from({ length: SECTIONS * 3 }, (_, i) => {
    const x = start + ((i + 0.35 + random() * 0.4) * (length - start)) / (SECTIONS * 3);
    return { x, y: heightAt(road, x) + 1.1 + random() * 0.9, color: i % 8 };
  });
  return {
    heights, length, cans, marbles,
    checkpoints: Array.from({ length: SECTIONS }, (_, i) => start + i * SECTION_LENGTH),
  };
}

/** Günün yolu. Bilgisayarın geçemediği yollar atlanır. */
export function createRoad(day: DayKey): Road {
  for (let salt = 11000; ; salt++) {
    const road = layOut(day, salt);
    if (findCruise(road)) return road;
  }
}

import type { DayKey } from "../../lib/day.ts";
import { difficulty } from "../../lib/level.ts";
import { createRandom, dailySeed } from "../../lib/random.ts";

/** Uzunluklar metre gibidir, süreler saniyedir. y aşağı doğru artar, yani +açı sağa dönüştür. */
export const STEP = 1 / 120;
export const CAR_LENGTH = 2.2;
export const HALF_ROAD = 3.2;
const SPACING = 1.5;
const GRASS_SPEED = 7;
const TURN_RATE = 2.7;
/** Pistten bu kadar uzaklaşan araba yola geri konur. */
const LOST = HALF_ROAD + 5;
const MIN_RADIUS = 9;
/** Pistin çizildiği defter karesinin kenarı */
const CELL = 27;

export type Point = { x: number; y: number };
export type Track = { points: Point[]; angles: number[]; bends: number[]; topSpeed: number; rival: Run };
/** Sürmek için gereken kadarı */
type Road = Pick<Track, "points" | "angles" | "topSpeed">;
export type Steer = -1 | 0 | 1;
/** direction, arabanın gerçekten gittiği yöndür; burun ondan önce döner ve araba hafifçe kayar. */
export type Car = Point & { heading: number; direction: number; speed: number; at: number; offRoad: boolean };
/** Saniyenin onda birinde bir kaydedilen x, y, yön; hepsi yüz ile çarpılmış tam sayıdır. */
export type Run = { seconds: number; path: number[] };

export const RECORD_EVERY = 12;

export const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export function startCar(track: Pick<Track, "points" | "angles">): Car {
  return { ...track.points[0], heading: track.angles[0], direction: track.angles[0], speed: 0, at: 0, offRoad: false };
}

const pointAt = <T,>(items: T[], index: number) => items[((index % items.length) + items.length) % items.length];

/** Bir adım sürer. Araba yoldan çok uzaklaşıp geri konduysa true döner. */
export function advance(car: Car, track: Road, steer: Steer, topSpeed = track.topSpeed): boolean {
  const limit = (car.offRoad ? GRASS_SPEED : topSpeed) * (steer === 0 ? 1 : 0.86);
  const change = car.speed < limit ? 11 : car.offRoad ? -26 : -9;
  car.speed = change > 0 ? Math.min(limit, car.speed + change * STEP) : Math.max(limit, car.speed + change * STEP);
  car.heading += steer * TURN_RATE * Math.min(1, car.speed / 8) * STEP;
  car.direction += wrapAngle(car.heading - car.direction) * Math.min(1, 7 * STEP);
  car.x += Math.cos(car.direction) * car.speed * STEP;
  car.y += Math.sin(car.direction) * car.speed * STEP;

  // Konum yalnızca yakındaki noktalarda aranır; pistin öbür yanına kestirme olmaz.
  let nearest = Infinity;
  let index = car.at;
  for (let i = car.at - 3; i <= car.at + 5; i++) {
    const point = pointAt(track.points, i);
    const distance = Math.hypot(point.x - car.x, point.y - car.y);
    if (distance < nearest) [nearest, index] = [distance, i];
  }
  car.at = index;
  car.offRoad = nearest > HALF_ROAD;
  if (nearest <= LOST) return false;
  const angle = pointAt(track.angles, index);
  Object.assign(car, pointAt(track.points, index), { heading: angle, direction: angle, speed: 0, offRoad: false });
  return true;
}

/** Bilgisayarın sürüşü: hep biraz ilerideki noktaya bakar. */
export function autopilot(car: Car, track: Pick<Track, "points">): Steer {
  const target = pointAt(track.points, car.at + 3 + Math.round(car.speed * 0.2));
  const turn = wrapAngle(Math.atan2(target.y - car.y, target.x - car.x) - car.heading);
  return Math.abs(turn) < 0.05 ? 0 : turn > 0 ? 1 : -1;
}

export const record = (car: Car) => [car.x, car.y, wrapAngle(car.heading)].map((value) => Math.round(value * 100));

/** Bilgisayar turu atar; yoldan çıkarsa veya tur çok uzarsa null. */
export function drive(track: Road, topSpeed: number): Run | null {
  const car = startCar(track);
  const path: number[] = [];
  for (let step = 0; step < 90 / STEP; step++) {
    if (step % RECORD_EVERY === 0) path.push(...record(car));
    advance(car, track, autopilot(car, track), topSpeed);
    if (car.offRoad) return null;
    if (car.at >= track.points.length) return { seconds: (step + 1) * STEP, path };
  }
  return null;
}

/** Hayaletin verilen andaki yeri; tur bittiyse null. */
export function ghostAt(run: Run, seconds: number): (Point & { heading: number }) | null {
  const position = seconds / (RECORD_EVERY * STEP);
  const index = Math.floor(position);
  const part = position - index;
  const from = run.path.slice(index * 3, index * 3 + 3);
  const to = run.path.slice(index * 3 + 3, index * 3 + 6);
  if (to.length < 3) return null;
  const [x, y, heading] = from.map((value) => value / 100);
  return {
    x: x + (to[0] / 100 - x) * part,
    y: y + (to[1] / 100 - y) * part,
    heading: heading + wrapAngle(to[2] / 100 - heading) * part,
  };
}

/** Kapalı çizgiyi eşit aralıklı noktalara böler. */
function resample(line: Point[]): Point[] {
  const gaps = line.map((point, i) => Math.hypot(pointAt(line, i + 1).x - point.x, pointAt(line, i + 1).y - point.y));
  const total = gaps.reduce((sum, gap) => sum + gap, 0);
  const count = Math.round(total / SPACING);
  let index = 0;
  let passed = 0;
  return Array.from({ length: count }, (_, i) => {
    const goal = (i * total) / count;
    while (passed + gaps[index] < goal) passed += gaps[index++];
    const t = (goal - passed) / gaps[index];
    const [from, to] = [line[index], pointAt(line, index + 1)];
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  });
}

const headingAt = (points: Point[], i: number) => {
  const [from, to] = [pointAt(points, i - 1), pointAt(points, i + 1)];
  return Math.atan2(to.y - from.y, to.x - from.x);
};
const bendsOf = (points: Point[]) =>
  points.map((_, i) => wrapAngle(headingAt(points, i + 1) - headingAt(points, i - 1)) / (2 * SPACING));

/** Köşeleri, araba dönebilecek kadar yumuşayana dek törpüler. */
function roundCorners(corners: Point[]): Point[] {
  let points = resample(corners);
  for (let pass = 0; pass < 60; pass++) {
    if (bendsOf(points).every((bend) => Math.abs(bend) <= 1 / MIN_RADIUS)) break;
    for (let i = 0; i < 6; i++) {
      points = points.map(({ x, y }, k) => {
        const [a, b] = [pointAt(points, k - 1), pointAt(points, k + 1)];
        return { x: (a.x + b.x + 2 * x) / 4, y: (a.y + b.y + 2 * y) / 4 };
      });
    }
    points = resample(points);
  }
  return points;
}

/**
 * Kareli defterde birbirine değen kareler seçilir, dış çizgileri pist olur.
 * Çizgi kendine değiyorsa veya ortada delik kaldıysa null.
 */
function outline(random: () => number, edges: number): Point[] | null {
  const cells = [[0, 0]];
  const has = (x: number, y: number) => cells.some(([cx, cy]) => cx === x && cy === y);
  const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const border = () => cells.flatMap(([x, y]) => SIDES.flatMap(([dx, dy], side) => (has(x + dx, y + dy) ? [] : [[x, y, side]])));
  for (let tries = 0; tries < 40 && border().length < edges; tries++) {
    const [x, y] = cells[Math.floor(random() * cells.length)];
    const [dx, dy] = SIDES[Math.floor(random() * 4)];
    if (!has(x + dx, y + dy)) cells.push([x + dx, y + dy]);
  }
  const lines = border();
  if (lines.length !== edges) return null;
  // Her kenar karenin çevresinde saat yönünde gider: üst, sağ, alt, sol.
  const STARTS = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const next = new Map<string, number[]>();
  for (const [x, y, side] of lines) {
    const from = [x + STARTS[side][0], y + STARTS[side][1]];
    if (next.has(from.join())) return null;
    next.set(from.join(), [x + STARTS[(side + 1) % 4][0], y + STARTS[(side + 1) % 4][1]]);
  }
  const loop: Point[] = [];
  let [x, y] = lines[0];
  [x, y] = [x + STARTS[lines[0][2]][0], y + STARTS[lines[0][2]][1]];
  do {
    loop.push({ x, y });
    [x, y] = next.get([x, y].join())!;
  } while (loop.length <= edges && (x !== loop[0].x || y !== loop[0].y));
  return loop.length === edges ? loop : null;
}

/** Saat yönündeki çizgide sola dönen, yani içeri giren köşeler. */
const innerCorners = (loop: Point[]) =>
  loop.filter((point, i) => {
    const [a, b] = [pointAt(loop, i - 1), pointAt(loop, i + 1)];
    return (point.x - a.x) * (b.y - point.y) - (point.y - a.y) * (b.x - point.x) < 0;
  }).length;

function layOut(day: DayKey, salt: number): Track | null {
  const random = createRandom(dailySeed(day, salt));
  const level = difficulty(day, [3, 0, 0, 1, 1, 2, 2], [0, 0, 0, 1, 1, 1, 2, 2, 3, 3]);
  const loop = outline(random, 16 + 2 * Math.ceil(level * 0.67));
  if (!loop || innerCorners(loop) < 2 + level) return null;
  const nudge = () => (random() - 0.5) * CELL * 0.4;
  let points = roundCorners(loop.map(({ x, y }) => ({ x: x * CELL + nudge(), y: y * CELL + nudge() })));
  if (random() < 0.5) points.reverse();
  let bends = bendsOf(points);
  if (bends.some((bend) => Math.abs(bend) > 1 / MIN_RADIUS)) return null;
  // Hem sağa hem sola belirgin viraj olmalıdır.
  if (Math.min(...bends) > -0.06 || Math.max(...bends) < 0.06) return null;
  // Yolun iki parçası birbirine değmez.
  const near = Math.ceil((HALF_ROAD * 4) / SPACING);
  for (let i = 0; i < points.length; i++) {
    for (let j = i + near; j < points.length && j - i < points.length - near; j++) {
      if (Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y) < HALF_ROAD * 2 + 3) return null;
    }
  }
  // Başlangıç çizgisi en düz yere gelir.
  const straightness = (i: number) =>
    Array.from({ length: 16 }, (_, k) => Math.abs(pointAt(bends, i + k - 3))).reduce((sum, value) => sum + value, 0);
  const scores = points.map((_, i) => straightness(i));
  const first = scores.indexOf(Math.min(...scores));
  points = [...points.slice(first), ...points.slice(0, first)];
  bends = [...bends.slice(first), ...bends.slice(0, first)];
  const topSpeed = difficulty(day, [19, 16, 16, 17, 17, 18, 18], [12, 13, 14, 15, 15.5, 16, 16.5, 17, 18, 19]);
  const track = { points, bends, topSpeed, angles: points.map((_, i) => headingAt(points, i)) };
  // Tam hızda da yoldan çıkmadan tur atılabilmelidir.
  if (!drive(track, topSpeed)) return null;
  const rival = drive(track, topSpeed * 0.86);
  return rival && { ...track, rival };
}

/** Günün pisti. Bilgisayarın yoldan çıktığı pistler atlanır. */
export function createTrack(day: DayKey): Track {
  for (let salt = 8000; ; salt++) {
    const track = layOut(day, salt);
    if (track) return track;
  }
}

export const formatSeconds = (seconds: number) => seconds.toFixed(2).replace(".", ",");

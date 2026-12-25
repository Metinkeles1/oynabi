import type { DayKey } from "../../lib/day.ts";
import { difficulty, levelOf } from "../../lib/level.ts";
import { createRandom, dailySeed } from "../../lib/random.ts";

/** Uzunluk birimi bilyenin çapıdır, süreler saniyedir. */
export const RADIUS = 0.5;
export const STEP = 1 / 120;
export const SECTIONS = 4;
const SECTION_SECONDS = 9;
const GRAVITY = 42;
const FIRST_JUMP = 13.5;
const SECOND_JUMP = 12;
/** Kenara hafif sürtünme çarpma sayılmaz. */
const HIT_RADIUS = 0.42;

export type ObstacleKind = "eraser" | "book" | "ruler" | "pencil" | "hanging";
export type Obstacle = { kind: ObstacleKind; x: number; y: number; width: number; height: number; color: number };
export type Course = { speed: number; length: number; checkpoints: number[]; obstacles: Obstacle[] };
export type Runner = { x: number; y: number; velocity: number; jumps: number };

const SIZES: Record<ObstacleKind, { y: number; width: number; height: number }> = {
  eraser: { y: 0, width: 0.9, height: 0.8 },
  book: { y: 0, width: 1.2, height: 1.3 },
  ruler: { y: 0, width: 2.4, height: 0.55 },
  pencil: { y: 0, width: 0.6, height: 2.5 },
  // Altından yuvarlanarak geçilir.
  hanging: { y: 1.5, width: 1.3, height: 4 },
};
const KINDS = Object.keys(SIZES) as ObstacleKind[];

export const startRunner = (x: number): Runner => ({ x, y: 0, velocity: 0, jumps: 0 });

/** Yerdeyken bir, havadayken bir kez daha zıplanır. */
export function jump(runner: Runner): boolean {
  if (runner.jumps >= 2) return false;
  runner.velocity = runner.jumps === 0 ? FIRST_JUMP : SECOND_JUMP;
  runner.jumps++;
  return true;
}

export function advance(runner: Runner, course: Course) {
  runner.x += course.speed * STEP;
  if (runner.jumps === 0) return;
  runner.velocity -= GRAVITY * STEP;
  runner.y += runner.velocity * STEP;
  if (runner.y <= 0) Object.assign(runner, { y: 0, velocity: 0, jumps: 0 });
}

export function hits(runner: Runner, course: Course): boolean {
  const centerY = runner.y + RADIUS;
  return course.obstacles.some(({ x, y, width, height }) => {
    if (x > runner.x + 1 || x + width < runner.x - 1) return false;
    const dx = runner.x - Math.max(x, Math.min(runner.x, x + width));
    const dy = centerY - Math.max(y, Math.min(centerY, y + height));
    return dx * dx + dy * dy < HIT_RADIUS * HIT_RADIUS;
  });
}

const DECISION_STEPS = 10;

/** Parkuru baştan sona geçen dokunma anları (adım numarası); yol yoksa null. */
export function solve(course: Course): number[] | null {
  const seen = new Set<string>();
  const stack = [{ runner: startRunner(0), step: 0, taps: [] as number[] }];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (node.runner.x >= course.length) return node.taps;
    const { y, velocity, jumps } = node.runner;
    const key = `${node.step}|${y.toFixed(2)}|${velocity.toFixed(1)}|${jumps}`;
    if (seen.has(key)) continue;
    seen.add(key);
    // Dokunmadan ilerlemek sona eklenir, yani önce denenir.
    for (const tap of [true, false]) {
      const runner = { ...node.runner };
      if (tap && !jump(runner)) continue;
      let safe = true;
      for (let i = 0; i < DECISION_STEPS && safe; i++) {
        advance(runner, course);
        safe = !hits(runner, course);
      }
      if (safe) {
        stack.push({ runner, step: node.step + DECISION_STEPS, taps: tap ? [...node.taps, node.step] : node.taps });
      }
    }
  }
  return null;
}

function layOut(day: DayKey, salt: number): Course {
  const random = createRandom(dailySeed(day, salt));
  const speed = difficulty(day, [9.2, 7.5, 7.5, 8, 8, 8.6, 8.6], [5.5, 6, 6.4, 6.8, 7.2, 7.6, 8, 8.4, 8.8, 9.2]);
  // İlk bölümlerde engeller hem seyrek hem alçaktır.
  const level = levelOf(day) ?? Infinity;
  const calm = Math.max(0, 1 - (level - 1) / 12);
  const kinds = KINDS.filter((kind) => (level > 3 || kind === "eraser" || kind === "ruler") && (level > 8 || kind !== "pencil"));
  const sectionLength = speed * SECTION_SECONDS;
  const obstacles: Obstacle[] = [];
  for (let section = 0; section < SECTIONS; section++) {
    const end = (section + 1) * sectionLength;
    // Her bölümün başında nefes payı vardır; son bölüme doğru aralıklar daralır.
    let x = section * sectionLength + speed * 1.5;
    while (x < end - speed * 0.6) {
      const choices = section === 0 ? kinds.filter((kind) => kind !== "pencil") : kinds;
      const kind = choices[Math.floor(random() * choices.length)];
      obstacles.push({ kind, x, ...SIZES[kind], color: Math.floor(random() * 8) });
      const rest = 1.15 - section * 0.08 + random() * 0.55 + (kind === "pencil" ? 0.35 : 0) + calm * 1.1;
      x += SIZES[kind].width + speed * rest;
    }
  }
  return {
    speed,
    length: SECTIONS * sectionLength,
    checkpoints: Array.from({ length: SECTIONS }, (_, i) => i * sectionLength),
    obstacles,
  };
}

/** Günün parkuru. Geçilemeyen parkurlar atlanır. */
export function createCourse(day: DayKey): Course {
  for (let salt = 3000; ; salt++) {
    const course = layOut(day, salt);
    if (solve(course)) return course;
  }
}

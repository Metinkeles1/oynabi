import { createRandom } from "../../lib/random.ts";

/** Uzunluk birimi koşucunun çapıdır, süreler saniyedir. */
export const RADIUS = 0.5;
export const STEP = 1 / 120;
const GRAVITY = 42;
const FIRST_JUMP = 13.5;
const SECOND_JUMP = 12;
/** Kenara hafif sürtünme çarpma sayılmaz. */
export const HIT_RADIUS = 0.42;
const CHUNK_SECONDS = 8;

export type ObstacleKind = "log" | "rock" | "hedge" | "cactus" | "hive";
export type Obstacle = { kind: ObstacleKind; x: number; y: number; width: number; height: number };
export type Coin = { x: number; y: number };
export type Power = { kind: "shield" | "magnet"; x: number; y: number };
/** Yol parça parça üretilir; her parça tek başına geçilebilir. */
export type Chunk = { from: number; to: number; obstacles: Obstacle[]; coins: Coin[]; powers: Power[] };
export type Runner = { x: number; y: number; velocity: number; jumps: number };

const SIZES: Record<ObstacleKind, { y: number; width: number; height: number }> = {
  log: { y: 0, width: 0.9, height: 0.8 },
  rock: { y: 0, width: 1.2, height: 1.3 },
  hedge: { y: 0, width: 2.4, height: 0.55 },
  cactus: { y: 0, width: 0.6, height: 2.5 },
  // Altından koşarak geçilir.
  hive: { y: 1.5, width: 1.3, height: 4 },
};

/** Koşu yavaş başlar, yaklaşık bir dakikada en yüksek hıza çıkar. */
export const speedAt = (x: number) => Math.min(10, 6 + Math.max(0, x) / 130);

export const startRunner = (x: number): Runner => ({ x, y: 0, velocity: 0, jumps: 0 });

/** Yerdeyken bir, havadayken bir kez daha zıplanır. */
export function jump(runner: Runner): boolean {
  if (runner.jumps >= 2) return false;
  runner.velocity = runner.jumps === 0 ? FIRST_JUMP : SECOND_JUMP;
  runner.jumps++;
  return true;
}

export function advance(runner: Runner) {
  runner.x += speedAt(runner.x) * STEP;
  if (runner.jumps === 0) return;
  runner.velocity -= GRAVITY * STEP;
  runner.y += runner.velocity * STEP;
  if (runner.y <= 0) Object.assign(runner, { y: 0, velocity: 0, jumps: 0 });
}

/** Koşucunun merkezinden engelin en yakın noktasına uzaklık. */
export function distanceTo(runner: Runner, { x, y, width, height }: Obstacle): number {
  const centerY = runner.y + RADIUS;
  const dx = runner.x - Math.max(x, Math.min(runner.x, x + width));
  const dy = centerY - Math.max(y, Math.min(centerY, y + height));
  return Math.hypot(dx, dy);
}

export const findHit = (runner: Runner, obstacles: Obstacle[]) =>
  obstacles.find((obstacle) => distanceTo(runner, obstacle) < HIT_RADIUS) ?? null;

const DECISION_STEPS = 10;

/** Verilen yere kadar geçiren dokunma anları (adım numarası); yol yoksa null. */
export function solve(obstacles: Obstacle[], from: Runner, to: number): number[] | null {
  const seen = new Set<string>();
  const stack = [{ runner: from, step: 0, taps: [] as number[] }];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (node.runner.x >= to) return node.taps;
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
        advance(runner);
        safe = findHit(runner, obstacles) === null;
      }
      if (safe) {
        stack.push({ runner, step: node.step + DECISION_STEPS, taps: tap ? [...node.taps, node.step] : node.taps });
      }
    }
  }
  return null;
}

/** Altınlar zıplama yolunu çizer: engelin üstünden kavis, kovanın altından düz. */
function coinsFor({ kind, x, width, height }: Obstacle): Coin[] {
  const middle = x + width / 2;
  if (kind === "hive") return [-1.2, -0.4, 0.4, 1.2].map((dx) => ({ x: middle + dx, y: 0.5 }));
  return [-2, -1, 0, 1, 2].map((i) => ({ x: middle + i * 0.8, y: height + 1.15 - i * i * 0.24 }));
}

function layOut(random: () => number, index: number, from: number): Chunk {
  const speed = speedAt(from);
  const to = from + speed * CHUNK_SECONDS;
  const kinds: ObstacleKind[] = ["log", "hedge", ...(index >= 1 ? (["rock", "hive"] as const) : []), ...(index >= 3 ? (["cactus"] as const) : [])];
  const obstacles: Obstacle[] = [];
  // Parça başındaki boşlukta önceki zıplayış biter.
  let x = from + speed * (index === 0 ? 2 : 1.3);
  while (x < to - speed * 0.6) {
    const kind = kinds[Math.floor(random() * kinds.length)];
    obstacles.push({ kind, x, ...SIZES[kind] });
    const rest = Math.max(0.95, 1.9 - index * 0.12) + random() * 0.5 + (kind === "cactus" ? 0.35 : 0);
    x += SIZES[kind].width + speed * rest;
  }
  const powers: Power[] =
    index % 2 === 1 ? [{ kind: index % 4 === 1 ? "shield" : "magnet", x: from + speed * 0.6, y: 1.7 }] : [];
  return { from, to, obstacles, coins: obstacles.flatMap(coinsFor), powers };
}

/** Yolun sıradaki parçası. Geçilemeyen dizilişler atlanır. */
export function createChunk(seed: number, index: number, from: number): Chunk {
  for (let salt = 0; ; salt++) {
    const chunk = layOut(createRandom(seed + index * 7919 + salt * 104_729), index, from);
    if (solve(chunk.obstacles, startRunner(from), chunk.to)) return chunk;
  }
}

/** Tahtanın yüksekliği 10 birimdir, eni ekrana göre değişir. y yukarı doğru artar, süreler saniyedir. */
export const TALL = 10;
export const HEARTS = 3;
export const GRAVITY = 9.5;
export const FREEZE_SECONDS = 4;
export const PARTY_SECONDS = 5;
/** Art arda kesişler bu süre içinde kombo sayılır. */
export const COMBO_GAP = 0.28;
export const STAGE_POINTS = 100;

export const FRUITS = ["karpuz", "portakal", "elma", "kivi", "cilek", "limon", "ananas", "erik"] as const;
export type Fruit = (typeof FRUITS)[number];
export type Kind = Fruit | "sogan" | "buz" | "yildiz";
export type Item = {
  id: number;
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  r: number;
};

export const RADIUS: Record<Kind, number> = {
  karpuz: 1.05, portakal: 0.74, elma: 0.74, kivi: 0.64, cilek: 0.62, limon: 0.66, ananas: 0.9, erik: 0.6,
  sogan: 0.78, buz: 0.72, yildiz: 0.74,
};
/** Küçük meyveyi kesmek zordur, puanı çoktur. */
export const POINTS: Record<Kind, number> = {
  karpuz: 1, portakal: 1, elma: 1, kivi: 2, cilek: 2, limon: 1, ananas: 2, erik: 2, sogan: 0, buz: 3, yildiz: 3,
};
export const isFruit = (kind: Kind): kind is Fruit => (FRUITS as readonly string[]).includes(kind);

export function move(item: Item, seconds: number) {
  item.vy -= GRAVITY * seconds;
  item.x += item.vx * seconds;
  item.y += item.vy * seconds;
  item.angle += item.spin * seconds;
}

/** Bıçağın geçtiği doğru parçası meyveye değiyor mu? */
export function crosses(item: Item, ax: number, ay: number, bx: number, by: number): boolean {
  const [dx, dy] = [bx - ax, by - ay];
  const size = dx * dx + dy * dy;
  const t = size === 0 ? 0 : Math.max(0, Math.min(1, ((item.x - ax) * dx + (item.y - ay) * dy) / size));
  return Math.hypot(ax + dx * t - item.x, ay + dy * t - item.y) < item.r * 1.08;
}

/** Atış, tahtanın içinde kalacak bir yay çizer. */
export function toss(random: () => number, id: number, kind: Kind, wide: number): Item {
  const r = RADIUS[kind];
  const x = wide * (0.14 + random() * 0.72);
  const apex = 5.6 + random() * 2.9;
  const vy = Math.sqrt(2 * GRAVITY * (apex + r));
  const air = (2 * vy) / GRAVITY;
  const to = wide * (0.18 + random() * 0.64);
  return { id, kind, x, y: -r, vx: (to - x) / air, vy, angle: random() * 6, spin: (random() - 0.5) * 5, r };
}

export type Wave = { kinds: Kind[]; gap: number; rest: number };

/** Sıradaki atış: kaç meyve, araları kaç saniye. Dalga ilerledikçe kalabalıklaşır. */
export function createWave(random: () => number, index: number): Wave {
  const most = Math.min(6, 1 + Math.floor(index / 3));
  const count = Math.max(1, Math.ceil(most * (0.45 + random() * 0.55)));
  const kinds: Kind[] = Array.from({ length: count }, () => FRUITS[Math.floor(random() * FRUITS.length)]);
  if (index >= 4 && random() < Math.min(0.6, 0.25 + index * 0.012)) kinds.push("sogan");
  if (index >= 16 && random() < 0.25) kinds.push("sogan");
  if (index > 0 && index % 11 === 7) kinds.push("buz");
  if (index > 0 && index % 14 === 12) kinds.push("yildiz");
  // Soğan her zaman sona kalmasın.
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  return { kinds, gap: random() < 0.45 ? 0.05 : 0.3, rest: Math.max(0.75, 1.7 - index * 0.025) };
}

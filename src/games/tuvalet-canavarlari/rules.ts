/** Süreler saniyedir. */
export const HOLES = 9;
export const HEARTS = 3;
export const RISE = 0.22;
/** Sifon bu kadar canavardan sonra dolar. */
export const FLUSH_AT = 15;
/** Yeni tuvalete geçmek için kovulacak canavar sayısı; her tuvaletin sonunda dev gelir. */
export const ROOM_SIZE = 30;
export const COMBO_STEP = 8;
export const MAX_TIMES = 5;

export type Kind = "slime" | "bucket" | "runner" | "roll" | "duck" | "heart" | "boss";
export type Critter = {
  kind: Kind;
  /** Aynı türün farklı görünüşü */
  look: number;
  age: number;
  /** Yukarıda kaldığı süre */
  stay: number;
  hp: number;
};

type Rule = { hp: number; points: number; /** Yukarıda kalma süresinin çarpanı */ stay: number; /** Kaçarsa can gider */ costs: boolean };
export const KINDS: Record<Kind, Rule> = {
  slime: { hp: 1, points: 10, stay: 1, costs: true },
  bucket: { hp: 2, points: 25, stay: 1.35, costs: true },
  runner: { hp: 1, points: 20, stay: 0.68, costs: true },
  roll: { hp: 1, points: 50, stay: 0.75, costs: false },
  duck: { hp: 1, points: 0, stay: 0.9, costs: false },
  heart: { hp: 1, points: 0, stay: 0.9, costs: false },
  boss: { hp: 12, points: 150, stay: 1, costs: true },
};
export const BOSS_STAY = 6.5;

/** Zorluk kovulan canavar sayısıyla artar ve bir yerde durur. */
export const spawnGap = (beaten: number) => Math.max(0.4, 1.05 * 0.985 ** beaten + 0.08);
export const stayFor = (beaten: number) => Math.max(1, 2.3 * 0.992 ** beaten);
export const crowdFor = (beaten: number) => Math.min(5, 2 + Math.floor(beaten / 18));
export const timesFor = (combo: number) => Math.min(MAX_TIMES, 1 + Math.floor(combo / COMBO_STEP));

export function pickKind(random: () => number, beaten: number, hearts: number): Kind {
  const chances: [Kind, number][] = [
    ["heart", hearts < HEARTS ? 0.05 : 0],
    ["roll", 0.06],
    ["duck", beaten < 6 ? 0 : Math.min(0.2, 0.1 + beaten / 1500)],
    ["bucket", beaten < 10 ? 0 : Math.min(0.24, 0.1 + beaten / 600)],
    ["runner", beaten < 18 ? 0 : Math.min(0.24, 0.1 + beaten / 700)],
  ];
  let place = random();
  for (const [kind, chance] of chances) {
    if (place < chance) return kind;
    place -= chance;
  }
  return "slime";
}

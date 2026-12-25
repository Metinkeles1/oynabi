import { worlds, type World } from "../engelden-kac/worlds";
import type { Kind, Spell } from "./levels";
import type { Side } from "./rules";

type Ctx = CanvasRenderingContext2D;

/** Bölümlerin onar onar geçtiği dünyalar. */
export const battleWorlds: World[] = [
  ...worlds,
  { name: "Ateş Dağı", sky: ["#43163f", "#ff9a5c"], orb: "#ffd9a0", far: "#8a3b56", near: "#642a48", deco: "pine", leaf: ["#3a1a33", "#ff7a3c"], grass: ["#d9744a", "#a9503f"], soil: ["#6d3340", "#4a2130"], air: "#ffc46b", airFalls: false },
];

export const INK = "#23203f";
export const TEAMS = [
  { body: "#2f7df0", light: "#8fc0ff", dark: "#1c4fb0", cloth: "#1c4fb0" },
  { body: "#e8433c", light: "#ffa69a", dark: "#a3232b", cloth: "#7d1f35" },
] as const;

export type Pose = {
  side: Side;
  kind: Kind | "hero";
  boss?: boolean;
  /** Adım açısı */
  phase?: number;
  /** 0 duruyor, 1 yürüyor; arası geçiştir. */
  walk?: number;
  /** Vuruşun 0-1 arası ilerleyişi */
  swing?: number | null;
  digging?: boolean;
  loaded?: boolean;
  hurt?: boolean;
  /** Nefes alma gibi küçük salınımlar için saat */
  clock?: number;
};

export const sizeOf = (kind: Pose["kind"], boss = false) => (boss ? 2.5 : kind === "giant" ? 1.75 : kind === "hero" ? 1.2 : kind === "miner" ? 0.92 : 1);

const circle = (ctx: Ctx, x: number, y: number, r: number, fill: string, line = 0) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) outline(ctx, line);
};
const outline = (ctx: Ctx, width: number, color = INK) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
};
const poly = (ctx: Ctx, points: number[][], fill: string, line = 0) => {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) outline(ctx, line);
};
const rect = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, line = 0) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) outline(ctx, line);
};
/** Dış çizgisi koyu, içi renkli yuvarlak uçlu çubuk */
const rod = (ctx: Ctx, points: number[][], width: number, color: string) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  outline(ctx, width + 0.11);
  outline(ctx, width, color);
};

/** İki parçalı kol veya bacak: dirsek ve diz yana kırılır. */
const limb = (ctx: Ctx, from: number[], to: number[], bend: number, width: number, color: string) => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  rod(ctx, [from, [from[0] + dx / 2 - dy * bend, from[1] + dy / 2 + dx * bend], to], width, color);
};

const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Silah geriye kalkar, hızla iner ve yerine döner; hiçbir anında sıçramaz. */
const swingAngle = (t: number) =>
  t < 0.4 ? mix(-0.75, -2.3, smooth(t / 0.4)) : t < 0.58 ? mix(-2.3, 0.7, smooth((t - 0.4) / 0.18)) : mix(0.7, -0.75, smooth((t - 0.58) / 0.42));

/** Ayakları (0, 0) noktasında, sağa bakan çöp adam. */
export function drawUnit(ctx: Ctx, pose: Pose) {
  const { side, kind, boss = false, phase = 0, walk = 0, swing = null, digging = false, loaded = false, hurt = false, clock = 0 } = pose;
  const team = TEAMS[side];
  const body = hurt ? team.light : team.body;
  const size = sizeOf(kind, boss);
  const thick = kind === "giant" ? 0.21 : 0.16;
  ctx.save();
  ctx.scale(size, size);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const bob = Math.abs(Math.sin(phase)) * 0.07 * walk + Math.sin(clock * 3) * 0.02 * (1 - walk);
  // Vuruşta gövde öne atılır.
  const lunge = swing === null ? 0 : Math.sin(Math.min(1, swing * 1.3) * Math.PI) * 0.14;
  const hip = [lunge * 0.5, -0.68 - bob];
  const neck = [0.05 + lunge + 0.07 * walk, -1.2 - bob];
  const head = [neck[0] + 0.05, neck[1] - 0.34];
  const foot = (offset: number) => [mix(offset ? -0.19 - lunge : 0.19 + lunge, Math.sin(phase + offset) * 0.38, walk), -Math.max(0, Math.cos(phase + offset)) * 0.22 * walk];

  // Silah açısı: 0 ileri, eksi yukarı
  const dig = digging ? Math.sin(clock * 9) : 0;
  const ease = swing === null ? null : swingAngle(swing);
  const melee = kind === "sword" || kind === "hero" || kind === "giant" || kind === "shield" || kind === "miner";
  const angle = digging ? -0.9 + dig * 0.9 : melee ? (ease ?? -0.75 + Math.sin(phase) * 0.18 * walk) : 0;
  const shoulder = [neck[0], neck[1] + 0.13];
  const hand = melee ? [shoulder[0] + Math.cos(angle * 0.8 + 0.35) * 0.46, shoulder[1] + Math.sin(angle * 0.8 + 0.35) * 0.46] : [shoulder[0] + 0.46, shoulder[1] + 0.05];
  const back = [shoulder[0] - 0.24 + Math.sin(phase + 0.5) * 0.2 * walk, shoulder[1] + 0.42];

  if (kind === "hero") {
    const wave = Math.sin(clock * 5 + phase) * 0.08;
    ctx.beginPath();
    ctx.moveTo(neck[0] + 0.05, neck[1]);
    ctx.quadraticCurveTo(neck[0] - 0.5, neck[1] + 0.3, neck[0] - (0.5 + 0.45 * walk), -0.38 + wave - 0.2 * walk);
    ctx.quadraticCurveTo(neck[0] - 0.3, -0.42 - wave, neck[0] - 0.05, -0.5);
    ctx.closePath();
    ctx.fillStyle = side === 0 ? "#ffc928" : "#7d1f35";
    ctx.fill();
    outline(ctx, 0.06);
  }
  if (loaded) {
    circle(ctx, neck[0] - 0.36, neck[1] + 0.2, 0.28, "#b9773f", 0.055);
    circle(ctx, neck[0] - 0.46, neck[1] - 0.02, 0.11, "#ffc928", 0.045);
    circle(ctx, neck[0] - 0.26, neck[1] - 0.06, 0.12, "#ffde6b", 0.045);
  }
  if (kind === "archer") rect(ctx, neck[0] - 0.33, neck[1] - 0.02, 0.17, 0.5, 0.06, "#8b5a34", 0.05);

  // Arkadaki kol ve bacak biraz koyudur.
  const far = hurt ? team.body : team.dark;
  limb(ctx, hip, foot(Math.PI), -0.16, thick, far);
  limb(ctx, shoulder, kind === "shield" || kind === "archer" ? [shoulder[0] + 0.42, shoulder[1] + 0.12] : back, 0.18, thick * 0.9, far);
  limb(ctx, hip, foot(0), -0.16, thick, body);
  rod(ctx, [neck, hip], thick * (kind === "giant" ? 1.9 : 1.25), body);

  if (kind === "mage") poly(ctx, [[neck[0] - 0.1, neck[1]], [neck[0] + 0.13, neck[1]], [hip[0] + 0.34, -0.2], [hip[0] - 0.34, -0.2]], side === 0 ? "#8a55d7" : "#7d1f35", 0.06);
  if (kind === "giant") poly(ctx, [[hip[0] - 0.24, hip[1] - 0.12], [hip[0] + 0.26, hip[1] - 0.12], [hip[0] + 0.2, hip[1] + 0.24], [hip[0], hip[1] + 0.12], [hip[0] - 0.2, hip[1] + 0.24]], "#8b5a34", 0.05);

  drawHead(ctx, head, pose, hurt ? "#ffffff" : team.light);

  ctx.save();
  if (melee) {
    if (kind !== "miner" && swing !== null && swing < 0.8 && angle > -1.4) {
      // Silahın havada bıraktığı iz
      ctx.globalAlpha = 1 - (swing - 0.42) / 0.38;
      ctx.beginPath();
      ctx.arc(shoulder[0], shoulder[1], kind === "giant" ? 1.35 : 1.15, -1.7, angle, false);
      ctx.arc(shoulder[0] + 0.1, shoulder[1], 0.75, angle, -1.5, true);
      ctx.fillStyle = kind === "hero" ? "#ffe066" : "#ffffff";
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.translate(hand[0], hand[1]);
    ctx.rotate(angle);
    drawWeapon(ctx, kind, boss, side);
  } else if (kind === "archer") {
    const pull = swing === null ? 0 : swing < 0.55 ? swing / 0.55 : 0;
    ctx.translate(hand[0], hand[1]);
    ctx.rotate(-0.12);
    ctx.beginPath();
    ctx.moveTo(-0.08, -0.5);
    ctx.quadraticCurveTo(0.34, 0, -0.08, 0.5);
    outline(ctx, 0.15);
    outline(ctx, 0.08, "#c98a4b");
    ctx.beginPath();
    ctx.moveTo(-0.08, -0.5);
    ctx.lineTo(-0.1 - pull * 0.34, 0);
    ctx.lineTo(-0.08, 0.5);
    outline(ctx, 0.03, "#ffffff");
    if (swing === null || swing < 0.55) drawArrow(ctx, 0.22 - pull * 0.34);
  } else {
    const raise = swing === null ? 0 : Math.sin(swing * Math.PI) * 0.35;
    ctx.translate(hand[0], hand[1] - raise);
    rod(ctx, [[0, 0.72], [0, -0.58]], 0.07, "#8b5a34");
    circle(ctx, 0, -0.72, 0.17 + raise * 0.2, side === 0 ? "#6ff0d0" : "#ff9440", 0.05);
    circle(ctx, -0.05, -0.77, 0.05, "#ffffff");
  }
  ctx.restore();
  // Öndeki kol silahın üstünden tutar.
  const grip = kind === "archer" && swing !== null && swing < 0.55 ? [hand[0] - 0.1 - (swing / 0.55) * 0.34, hand[1]] : kind === "archer" ? [shoulder[0] + 0.2, shoulder[1] + 0.3] : [hand[0], hand[1] - (kind === "mage" && swing !== null ? Math.sin(swing * Math.PI) * 0.35 : 0)];
  limb(ctx, shoulder, grip, kind === "archer" ? -0.25 : 0.2, thick * 0.9, body);
  if (kind === "shield") drawShield(ctx, shoulder[0] + 0.42 + lunge, shoulder[1] + 0.22, side);
  ctx.restore();
}

function drawHead(ctx: Ctx, [x, y]: number[], { side, kind, boss, swing = null, hurt }: Pose, skin: string) {
  const dark = side === 0 ? "#1c4fb0" : "#7d1f35";
  if (kind === "mage") poly(ctx, [[x - 0.42, y - 0.12], [x + 0.36, y - 0.2], [x - 0.24, y - 0.98]], side === 0 ? "#8a55d7" : "#7d1f35", 0.06);
  if (kind === "sword") {
    // Bandanın uçuşan ucu
    poly(ctx, [[x - 0.3, y - 0.12], [x - 0.68, y - 0.24], [x - 0.6, y + 0.04]], dark, 0.05);
  }
  circle(ctx, x, y, 0.36, skin, 0.075);
  circle(ctx, x - 0.12, y - 0.17, 0.08, "rgb(255 255 255 / 0.55)");

  const line = { sword: -0.12, archer: -0.08, shield: -0.05, giant: -0.1 }[kind as string];
  if (line !== undefined || kind === "miner") {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 0.36, 0, Math.PI * 2);
    ctx.clip();
    if (kind === "sword") rect(ctx, x - 0.4, y - 0.24, 0.8, 0.14, 0, dark);
    if (kind === "archer") rect(ctx, x - 0.4, y - 0.4, 0.8, 0.28, 0, side === 0 ? "#3aa857" : "#7d1f35");
    ctx.restore();
  }
  if (kind === "archer") {
    poly(ctx, [[x - 0.44, y - 0.1], [x + 0.46, y - 0.12], [x + 0.1, y - 0.46], [x - 0.3, y - 0.42]], side === 0 ? "#3aa857" : "#7d1f35", 0.05);
    poly(ctx, [[x - 0.22, y - 0.36], [x - 0.62, y - 0.72], [x - 0.4, y - 0.3]], side === 0 ? "#ffc928" : "#ff9440", 0.045);
  }
  if (kind === "miner") {
    ctx.beginPath();
    ctx.arc(x, y - 0.1, 0.38, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = "#ffc928";
    ctx.fill();
    outline(ctx, 0.06);
    rect(ctx, x - 0.44, y - 0.15, 0.92, 0.09, 0.04, "#ffde6b", 0.045);
    circle(ctx, x + 0.2, y - 0.3, 0.09, "#ffffff", 0.045);
  }
  if (kind === "shield") {
    ctx.beginPath();
    ctx.arc(x, y - 0.06, 0.39, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = "#c3cddd";
    ctx.fill();
    outline(ctx, 0.06);
    rect(ctx, x + 0.12, y - 0.1, 0.08, 0.3, 0.03, "#c3cddd", 0.035);
    poly(ctx, [[x - 0.3, y - 0.38], [x + 0.16, y - 0.44], [x - 0.02, y - 0.72], [x - 0.36, y - 0.66]], TEAMS[side].body, 0.05);
  }
  if (kind === "mage") {
    ctx.beginPath();
    ctx.ellipse(x - 0.02, y - 0.17, 0.52, 0.1, -0.09, 0, Math.PI * 2);
    ctx.fillStyle = side === 0 ? "#a77bea" : "#a3232b";
    ctx.fill();
    outline(ctx, 0.05);
    circle(ctx, x - 0.08, y - 0.5, 0.07, "#ffe066");
  }
  if (kind === "giant" || boss) {
    ctx.beginPath();
    ctx.arc(x, y - 0.08, 0.39, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = boss ? "#4a4468" : "#a8683a";
    ctx.fill();
    outline(ctx, 0.05);
    for (const turn of [-1, 1]) poly(ctx, [[x + turn * 0.3, y - 0.2], [x + turn * 0.62, y - 0.52], [x + turn * 0.18, y - 0.4]], boss ? "#ffc928" : "#fff3d6", 0.045);
  }
  if (kind === "hero") {
    poly(ctx, [[x - 0.33, y - 0.2], [x - 0.38, y - 0.6], [x - 0.16, y - 0.42], [x, y - 0.7], [x + 0.16, y - 0.42], [x + 0.38, y - 0.6], [x + 0.33, y - 0.2]], "#ffc928", 0.06);
    circle(ctx, x, y - 0.32, 0.06, side === 0 ? "#ff5a4d" : "#8a55d7");
  }

  // Gözler: oyuncunun askerleri neşeli, düşmanlar kızgın bakar.
  for (const dx of [0.03, 0.22]) {
    ctx.beginPath();
    ctx.ellipse(x + dx, y + 0.03, 0.085, hurt ? 0.03 : 0.12, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    if (!hurt) circle(ctx, x + dx + 0.025, y + 0.05, 0.055, INK);
  }
  ctx.beginPath();
  if (side === 1) {
    ctx.moveTo(x - 0.09, y - 0.14);
    ctx.lineTo(x + 0.1, y - 0.05);
    ctx.lineTo(x + 0.32, y - 0.14);
  }
  if (swing !== null) ctx.ellipse(x + 0.15, y + 0.22, 0.06, 0.05, 0, 0, Math.PI * 2);
  else if (side === 0) ctx.arc(x + 0.13, y + 0.15, 0.09, 0.2, Math.PI - 0.2);
  else {
    ctx.moveTo(x + 0.06, y + 0.24);
    ctx.lineTo(x + 0.22, y + 0.22);
  }
  outline(ctx, 0.05);
}

function drawWeapon(ctx: Ctx, kind: Pose["kind"], boss: boolean, side: Side) {
  if (kind === "miner") {
    rod(ctx, [[-0.12, 0], [0.62, 0]], 0.07, "#a8683a");
    ctx.beginPath();
    ctx.moveTo(0.44, -0.36);
    ctx.quadraticCurveTo(0.78, 0, 0.44, 0.36);
    outline(ctx, 0.2);
    outline(ctx, 0.1, "#c3cddd");
    return;
  }
  if (kind === "giant") {
    poly(ctx, [[-0.15, -0.06], [0.85, -0.23], [1.05, 0], [0.85, 0.23], [-0.15, 0.06]], boss ? "#4a4468" : "#a8683a", 0.05);
    for (const [x, y] of [[0.5, -0.17], [0.8, -0.22], [0.5, 0.17], [0.8, 0.22], [1.04, 0]]) circle(ctx, x, y, 0.065, boss ? "#ffc928" : "#fff3d6", 0.03);
    return;
  }
  const long = kind === "hero" ? 1.02 : kind === "shield" ? 0.7 : 0.86;
  const blade = kind === "hero" ? "#ffe066" : "#e8eef8";
  poly(ctx, [[0.1, -0.075], [long - 0.14, -0.075], [long, 0], [long - 0.14, 0.075], [0.1, 0.075]], blade, 0.055);
  rect(ctx, 0.14, -0.06, long - 0.32, 0.05, 0.02, "#ffffff");
  rect(ctx, 0.04, -0.17, 0.08, 0.34, 0.03, kind === "hero" ? "#ff5a4d" : "#ffc928", 0.04);
  rod(ctx, [[-0.12, 0], [0.02, 0]], 0.06, TEAMS[side].dark);
}

function drawShield(ctx: Ctx, x: number, y: number, side: Side) {
  poly(ctx, [[x - 0.26, y - 0.46], [x + 0.26, y - 0.46], [x + 0.28, y + 0.12], [x, y + 0.52], [x - 0.28, y + 0.12]], "#c3cddd", 0.07);
  poly(ctx, [[x - 0.17, y - 0.36], [x + 0.17, y - 0.36], [x + 0.18, y + 0.08], [x, y + 0.36], [x - 0.18, y + 0.08]], TEAMS[side].body);
  drawStar(ctx, x, y - 0.08, 0.15, "#ffe066");
}

export function drawStar(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const [a, reach] = [(i * Math.PI) / 5 - Math.PI / 2, i % 2 ? r * 0.45 : r];
    ctx.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** Ucu (x, 0) noktasında, sağa giden ok */
export function drawArrow(ctx: Ctx, x: number) {
  ctx.lineCap = "round";
  rod(ctx, [[x - 0.62, 0], [x - 0.08, 0]], 0.045, "#e6b980");
  poly(ctx, [[x - 0.12, -0.09], [x + 0.06, 0], [x - 0.12, 0.09]], "#e8eef8", 0.03);
  poly(ctx, [[x - 0.66, -0.1], [x - 0.5, 0], [x - 0.66, 0.1]], "#ffffff", 0.03);
}

export const CASTLE = { width: 6, height: 8.4 };

/** Kale, tabanının ortası (0, 0) olacak şekilde sağa bakar. damage 0-2 arası yıkılma basamağıdır. */
export function drawCastle(ctx: Ctx, side: Side, damage: number) {
  const team = TEAMS[side];
  const [stone, light, shade] = side === 0 ? ["#a9b8d6", "#c9d5ec", "#8496bb"] : ["#8d7489", "#a98ea4", "#6c566b"];
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const tower = (x: number, w: number, h: number, roof: number) => {
    rect(ctx, x - w / 2, -h, w, h + 0.1, 0.08, stone, 0.09);
    rect(ctx, x + w * 0.2, -h + 0.05, w * 0.28, h, 0, shade);
    rect(ctx, x - w / 2 + 0.08, -h + 0.05, w * 0.14, h, 0, light);
    if (roof) {
      poly(ctx, [[x - w * 0.68, -h], [x + w * 0.68, -h], [x, -h - roof]], team.body, 0.09);
      poly(ctx, [[x + w * 0.1, -h - 0.05], [x + w * 0.58, -h - 0.05], [x, -h - roof + 0.1]], team.dark);
    } else {
      for (let i = 0; i < 4; i++) rect(ctx, x - w * 0.6 + i * w * 0.32, -h - 0.42, w * 0.22, 0.5, 0.05, light, 0.07);
      rect(ctx, x - w * 0.6, -h - 0.05, w * 1.2, 0.3, 0.05, light, 0.07);
    }
  };
  const slot = (x: number, y: number) => {
    ctx.beginPath();
    ctx.roundRect(x - 0.15, y - 0.35, 0.3, 0.6, [0.15, 0.15, 0.03, 0.03]);
    ctx.fillStyle = side === 0 ? "#ffe9a8" : "#ff9440";
    ctx.fill();
    outline(ctx, 0.07);
  };
  tower(-1.7, 1.5, 5.4, damage < 2 ? 1.7 : 0);
  tower(0.1, 2.9, 3.9, 0);
  tower(1.75, 1.45, 4.7, damage < 1 ? 1.6 : 0);
  slot(-1.7, -4.4);
  slot(1.75, -3.8);
  slot(-0.1, -3);

  // Kapı
  ctx.beginPath();
  ctx.moveTo(-0.65, 0);
  ctx.lineTo(-0.65, -1.35);
  ctx.arc(0.1, -1.35, 0.75, Math.PI, 0);
  ctx.lineTo(0.85, 0);
  ctx.closePath();
  ctx.fillStyle = "#7a4a22";
  ctx.fill();
  outline(ctx, 0.11);
  for (const x of [-0.28, 0.1, 0.48]) rect(ctx, x - 0.02, -1.9, 0.04, 1.85, 0, "#5a3416");
  rect(ctx, -0.6, -1.1, 1.4, 0.14, 0, "#c3cddd");
  circle(ctx, 0.6, -0.75, 0.08, "#ffc928", 0.03);

  // Taş çizgileri
  ctx.globalAlpha = 0.5;
  for (const [x, y] of [[-2.2, -1.2], [-1.6, -2], [-2.1, -3], [-1, -2.6], [0.6, -3.3], [1.5, -1.3], [2, -2.3], [1.4, -3]]) rect(ctx, x, y, 0.42, 0.16, 0.05, shade);
  ctx.globalAlpha = 1;
  // Flama
  rod(ctx, [[0.1, -4.2], [0.1, -6.1]], 0.06, "#8b5a34");
  poly(ctx, [[0.14, -6.1], [1.2, -5.8], [0.14, -5.4]], team.body, 0.07);
  drawStar(ctx, 0.45, -5.77, 0.17, "#ffe066");

  if (damage === 0) return;
  ctx.beginPath();
  for (const crack of [[[0.9, -3.8], [0.6, -3.2], [0.95, -2.8], [0.7, -2.4]], [[-2.3, -3.6], [-1.9, -3.1], [-2.1, -2.5]], ...(damage > 1 ? [[[2.3, -3.4], [1.9, -2.6], [2.2, -2], [1.8, -1.2]], [[-1.2, -4.8], [-1.6, -4], [-1.2, -3.5]]] : [])]) {
    crack.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  }
  outline(ctx, 0.1);
  for (const [x, r] of [[1.9, 0.3], [2.4, 0.22], [-2.5, 0.28], ...(damage > 1 ? [[1.3, 0.24], [-1.4, 0.3]] : [])]) circle(ctx, x, -r * 0.6, r, stone, 0.07);
}

/** Kale surunun öne uzanan parçası; (0, 0) kapının hizası, length öne doğru boyudur. */
export function drawRampart(ctx: Ctx, side: Side, length: number) {
  const [stone, light, shade] = side === 0 ? ["#a9b8d6", "#c9d5ec", "#8496bb"] : ["#8d7489", "#a98ea4", "#6c566b"];
  ctx.lineJoin = "round";
  // Üstten görünen yürüyüş yolu, önde surun yüzü
  const top = -1.15;
  const front = length + top;
  rect(ctx, -0.5, top, 1, length, 0.06, light, 0.09);
  rect(ctx, -0.24, top, 0.48, length, 0, shade);
  rect(ctx, -0.5, front, 1, -top, 0.06, stone, 0.09);
  for (const [x, y] of [[-0.3, 0.25], [0.08, 0.5], [-0.25, 0.78]]) rect(ctx, x, front + y, 0.3, 0.12, 0.04, shade);
  // Dişler iki kenar boyunca dizilir.
  for (let y = top + 0.3; y < front - 0.1; y += 0.62) for (const x of [-0.6, 0.34]) rect(ctx, x, y - 0.18, 0.26, 0.36, 0.05, stone, 0.06);
  for (const x of [-0.6, -0.13, 0.34]) rect(ctx, x, front - 0.24, 0.26, 0.4, 0.05, light, 0.07);
}

/** Altın madeni, tabanının ortası (0, 0) */
export function drawMine(ctx: Ctx) {
  ctx.lineJoin = "round";
  poly(ctx, [[-1.7, 0], [-1.5, -1.1], [-0.8, -1.9], [0.2, -2.3], [1.1, -1.7], [1.6, -0.8], [1.8, 0]], "#8c86a8", 0.09);
  poly(ctx, [[-1.5, -1.1], [-0.8, -1.9], [0.2, -2.3], [0, -1.6], [-0.9, -1.1]], "#aaa4c4");
  for (const [x, y, s] of [[-0.95, -0.75, 0.5], [0.05, -1.35, 0.6], [0.95, -0.85, 0.52], [0.2, -0.45, 0.44]]) {
    poly(ctx, [[x - s * 0.5, y + s * 0.4], [x - s * 0.35, y - s * 0.4], [x + s * 0.1, y - s * 0.75], [x + s * 0.5, y - s * 0.2], [x + s * 0.4, y + s * 0.45]], "#ffc928", 0.06);
    poly(ctx, [[x - s * 0.35, y - s * 0.4], [x + s * 0.1, y - s * 0.75], [x, y - s * 0.1]], "#fff0a8");
  }
}

export function drawCoin(ctx: Ctx, x: number, y: number, r: number) {
  circle(ctx, x, y, r, "#d98f00");
  circle(ctx, x, y - r * 0.05, r * 0.86, "#ffc928");
  circle(ctx, x - r * 0.3, y - r * 0.35, r * 0.2, "#ffffff");
}

/** Düğmelerdeki büyü resimleri, merkezi (0, 0) ve yarıçapı 1 */
export function drawSpell(ctx: Ctx, spell: Spell) {
  ctx.lineJoin = "round";
  if (spell === "heal") {
    ctx.beginPath();
    ctx.moveTo(0, 0.8);
    ctx.bezierCurveTo(-1.5, -0.2, -0.7, -1.15, 0, -0.4);
    ctx.bezierCurveTo(0.7, -1.15, 1.5, -0.2, 0, 0.8);
    ctx.fillStyle = "#ff5a7a";
    ctx.fill();
    outline(ctx, 0.12);
    rect(ctx, -0.12, -0.38, 0.24, 0.74, 0.05, "#ffffff");
    rect(ctx, -0.37, -0.13, 0.74, 0.24, 0.05, "#ffffff");
    return;
  }
  for (const [x, y] of [[-0.45, 0.35], [0.05, 0.75], [0.5, 0.25]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(1.2);
    ctx.scale(1.7, 1.7);
    drawArrow(ctx, 0);
    ctx.restore();
  }
}

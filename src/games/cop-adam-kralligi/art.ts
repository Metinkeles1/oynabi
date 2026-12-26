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

const FURS = [
  { body: "#b0733f", light: "#d79a62", dark: "#82502a" },
  { body: "#77707f", light: "#9d95a8", dark: "#565060" },
  { body: "#4b3f5c", light: "#75658c", dark: "#33293f" },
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

export const sizeOf = (kind: Pose["kind"], boss = false) => (boss ? 2.5 : kind === "bear" ? 1.75 : kind === "hero" ? 1.2 : kind === "miner" ? 0.92 : 1);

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
  // Ayının rengi kürküdür; takımı yeleğinden anlaşılır.
  const team = kind === "bear" ? FURS[boss ? 2 : side] : TEAMS[side];
  const body = hurt ? team.light : team.body;
  const size = sizeOf(kind, boss);
  const thick = kind === "bear" ? 0.21 : 0.16;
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
  const melee = kind === "sword" || kind === "hero" || kind === "bear" || kind === "shield" || kind === "miner";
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
    drawGem(ctx, neck[0] - 0.46, neck[1] - 0.04, 0.15, GEM);
    drawGem(ctx, neck[0] - 0.25, neck[1] - 0.08, 0.17, GEM);
  }
  if (kind === "archer") rect(ctx, neck[0] - 0.33, neck[1] - 0.02, 0.17, 0.5, 0.06, "#8b5a34", 0.05);

  // Arkadaki kol ve bacak biraz koyudur.
  const far = hurt ? team.body : team.dark;
  limb(ctx, hip, foot(Math.PI), -0.16, thick, far);
  limb(ctx, shoulder, kind === "shield" || kind === "archer" ? [shoulder[0] + 0.42, shoulder[1] + 0.12] : back, 0.18, thick * 0.9, far);
  limb(ctx, hip, foot(0), -0.16, thick, body);
  rod(ctx, [neck, hip], thick * (kind === "bear" ? 1.9 : 1.25), body);

  if (kind === "bear") {
    const [x, y] = [neck[0] - 0.02, (neck[1] + hip[1]) / 2 + 0.02];
    ctx.beginPath();
    ctx.ellipse(x, y, 0.36, 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = body;
    ctx.fill();
    outline(ctx, 0.06);
    poly(ctx, [[x - 0.33, y - 0.2], [x + 0.32, y - 0.24], [x + 0.36, y + 0.12], [x - 0.35, y + 0.14]], TEAMS[side].body, 0.05);
    circle(ctx, x + 0.12, y - 0.04, 0.1, "#ffc928", 0.04);
  }
  if (kind === "rocketeer") {
    // Sırtındaki yedek fişekler
    for (const [dx, color] of [[-0.3, "#ff5a7a"], [-0.18, "#ffc928"]] as const) {
      rect(ctx, neck[0] + dx - 0.06, neck[1] + 0.02, 0.12, 0.42, 0.03, color, 0.045);
      poly(ctx, [[neck[0] + dx - 0.09, neck[1] + 0.03], [neck[0] + dx + 0.09, neck[1] + 0.03], [neck[0] + dx, neck[1] - 0.16]], "#ffffff", 0.04);
    }
  }

  drawHead(ctx, head, pose, hurt ? "#ffffff" : team.light);

  ctx.save();
  if (melee) {
    if (kind !== "miner" && swing !== null && swing < 0.8 && angle > -1.4) {
      // Silahın havada bıraktığı iz
      ctx.globalAlpha = 1 - (swing - 0.42) / 0.38;
      ctx.beginPath();
      ctx.arc(shoulder[0], shoulder[1], kind === "bear" ? 1.35 : 1.15, -1.7, angle, false);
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
    // Omuzdaki fişek borusu; ateşlenince geri teper.
    const kick = swing === null || swing < 0.5 ? 0 : (1 - swing) * 0.4;
    ctx.translate(shoulder[0] + 0.12 - kick, shoulder[1] - 0.06);
    ctx.rotate(-0.22 - kick * 0.5);
    rect(ctx, -0.42, -0.15, 1, 0.3, 0.05, side === 0 ? "#37b7c9" : "#8a3b6e", 0.06);
    for (const x of [-0.24, 0.08]) rect(ctx, x, -0.15, 0.13, 0.3, 0, "#ffffff");
    rect(ctx, 0.5, -0.2, 0.14, 0.4, 0.04, "#ffc928", 0.05);
    if (swing === null || swing < 0.55) poly(ctx, [[0.62, -0.11], [0.86, 0], [0.62, 0.11]], "#ff5a4d", 0.045);
    else if (swing < 0.8) drawStar(ctx, 0.86, 0, 0.36 * (1.6 - swing), "#ffe066");
  }
  ctx.restore();
  // Öndeki kol silahın üstünden tutar.
  const grip = kind === "archer" && swing !== null && swing < 0.55 ? [hand[0] - 0.1 - (swing / 0.55) * 0.34, hand[1]] : kind === "archer" ? [shoulder[0] + 0.2, shoulder[1] + 0.3] : kind === "rocketeer" ? [shoulder[0] + 0.3, shoulder[1] + 0.14] : hand;
  limb(ctx, shoulder, grip, kind === "archer" ? -0.25 : 0.2, thick * 0.9, body);
  if (kind === "shield") drawShield(ctx, shoulder[0] + 0.42 + lunge, shoulder[1] + 0.22, side);
  ctx.restore();
}

function drawHead(ctx: Ctx, [x, y]: number[], { side, kind, boss, swing = null, hurt }: Pose, skin: string) {
  const dark = side === 0 ? "#1c4fb0" : "#7d1f35";
  if (kind === "bear") {
    for (const dx of [-0.26, 0.24]) {
      circle(ctx, x + dx, y - 0.32, 0.15, skin, 0.065);
      circle(ctx, x + dx, y - 0.32, 0.07, "#ffb3a0");
    }
  }
  if (kind === "sword") {
    // Bandanın uçuşan ucu
    poly(ctx, [[x - 0.3, y - 0.12], [x - 0.68, y - 0.24], [x - 0.6, y + 0.04]], dark, 0.05);
  }
  circle(ctx, x, y, 0.36, skin, 0.075);
  circle(ctx, x - 0.12, y - 0.17, 0.08, "rgb(255 255 255 / 0.55)");

  const line = { sword: -0.12, archer: -0.08, shield: -0.05, bear: -0.1 }[kind as string];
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
  if (kind === "rocketeer") {
    // Ponponlu bere ve gözlük
    const cap = side === 0 ? "#ff9440" : "#8a3b6e";
    ctx.beginPath();
    ctx.arc(x, y - 0.1, 0.39, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = cap;
    ctx.fill();
    outline(ctx, 0.06);
    rect(ctx, x - 0.42, y - 0.2, 0.84, 0.13, 0.06, "#ffffff", 0.05);
    circle(ctx, x - 0.04, y - 0.53, 0.12, "#ffffff", 0.05);
  }
  if (kind === "bear") {
    if (boss) {
      poly(ctx, [[x - 0.3, y - 0.26], [x - 0.36, y - 0.66], [x - 0.15, y - 0.48], [x, y - 0.76], [x + 0.15, y - 0.48], [x + 0.36, y - 0.66], [x + 0.3, y - 0.26]], "#ffc928", 0.055);
      circle(ctx, x, y - 0.38, 0.06, "#ff5a7a");
    } else {
      ctx.beginPath();
      ctx.arc(x, y - 0.17, 0.27, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = "#c3cddd";
      ctx.fill();
      outline(ctx, 0.05);
      rect(ctx, x - 0.04, y - 0.46, 0.08, 0.28, 0.03, TEAMS[side].body, 0.035);
    }
  }
  if (kind === "hero") {
    poly(ctx, [[x - 0.33, y - 0.2], [x - 0.38, y - 0.6], [x - 0.16, y - 0.42], [x, y - 0.7], [x + 0.16, y - 0.42], [x + 0.38, y - 0.6], [x + 0.33, y - 0.2]], "#ffc928", 0.06);
    circle(ctx, x, y - 0.32, 0.06, side === 0 ? "#ff5a4d" : "#8a55d7");
  }

  if (kind === "bear") {
    ctx.beginPath();
    ctx.ellipse(x + 0.17, y + 0.17, 0.19, 0.14, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe7cc";
    ctx.fill();
    circle(ctx, x + 0.25, y + 0.1, 0.06, INK);
  }

  // Gözler: oyuncunun askerleri neşeli, düşmanlar kızgın bakar.
  for (const dx of [0.03, 0.22]) {
    ctx.beginPath();
    ctx.ellipse(x + dx, y - (kind === "bear" ? 0.06 : -0.03), 0.085, hurt ? 0.03 : 0.12, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    if (!hurt) circle(ctx, x + dx + 0.025, y - (kind === "bear" ? 0.04 : -0.05), 0.055, INK);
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
  if (kind === "bear") {
    rod(ctx, [[-0.12, 0], [0.72, 0]], 0.09, "#8b5a34");
    rect(ctx, 0.62, -0.36, 0.44, 0.72, 0.08, boss ? "#6d5a94" : "#a8b4c8", 0.06);
    rect(ctx, 0.62, -0.24, 0.44, 0.1, 0, "#ffc928");
    rect(ctx, 0.62, 0.14, 0.44, 0.1, 0, "#ffc928");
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

/** Merkezi (0, 0) olan, sağa uçan havai fişek */
export function drawFirework(ctx: Ctx, side: Side) {
  ctx.lineJoin = "round";
  rect(ctx, -0.26, -0.1, 0.42, 0.2, 0.03, side === 0 ? "#37b7c9" : "#8a3b6e", 0.045);
  rect(ctx, -0.12, -0.1, 0.1, 0.2, 0, "#ffffff");
  poly(ctx, [[0.16, -0.15], [0.38, 0], [0.16, 0.15]], "#ff5a4d", 0.045);
}

export const CASTLE = { width: 6, height: 8.4 };

type Tower = { x: number; w: number; h: number; roof: number };

/** Yuvarlak kule: gölgesi yana doğru koyulaşır, alt kenarı kavislidir. */
function drawTower(ctx: Ctx, side: Side, { x, w, h, roof }: Tower, broken: boolean) {
  const home = side === 0;
  const [stone, light, shade] = home ? ["#f0dcb8", "#fff4dc", "#cfae80"] : ["#6e5a80", "#8d789f", "#4e3f60"];
  const team = TEAMS[side];
  const half = w / 2;
  const body = (from: number, to: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + from * half, -h, (to - from) * half, h + 0.2);
  };
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - half, -h);
  ctx.lineTo(x - half, 0);
  ctx.quadraticCurveTo(x, 0.24, x + half, 0);
  ctx.lineTo(x + half, -h);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  body(-1, 1, stone);
  body(-0.86, -0.5, light);
  body(0.45, 1, shade);
  // Taşlar sıra sıra ve şaşırtmalı
  ctx.globalAlpha = 0.55;
  for (let row = 0; row * 0.62 < h - 0.4; row++) {
    for (let k = 0; k < 2; k++) {
      if ((row * 5 + k * 3) % 4 === 0) continue;
      rect(ctx, x - half * 0.75 + ((row % 2) * 0.35 + k * 0.85) * half, -0.55 - row * 0.62, half * 0.5, 0.2, 0.07, shade);
    }
  }
  ctx.restore();
  outline(ctx, 0.09);
  // Saçak halkası
  rect(ctx, x - half * 1.16, -h - 0.16, w * 1.16, 0.4, 0.12, light, 0.08);
  if (broken) {
    for (let i = 0; i < 4; i++) if (i !== 2) rect(ctx, x - half * 1.1 + i * w * 0.29, -h - 0.5, w * 0.2, 0.42, 0.05, stone, 0.07);
  } else if (home) {
    // Çan biçimli çatı, kiremit çizgileri ve altın tepelik
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(x - half * 1.4, -h - 0.1);
      ctx.quadraticCurveTo(x - half * 0.55, -h - roof * 0.35, x, -h - roof);
      ctx.quadraticCurveTo(x + half * 0.55, -h - roof * 0.35, x + half * 1.4, -h - 0.1);
      ctx.quadraticCurveTo(x, -h + 0.22, x - half * 1.4, -h - 0.1);
      ctx.closePath();
    };
    trace();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = team.body;
    ctx.fillRect(x - w, -h - roof, w * 2, roof + 0.4);
    ctx.fillStyle = team.dark;
    ctx.fillRect(x + half * 0.28, -h - roof, w, roof + 0.4);
    ctx.fillStyle = "rgb(255 255 255 / 0.3)";
    ctx.fillRect(x - half * 0.75, -h - roof, half * 0.3, roof + 0.4);
    for (let y = 0.3; y < roof; y += 0.36) {
      ctx.beginPath();
      ctx.moveTo(x - w, -h - y);
      ctx.quadraticCurveTo(x, -h - y + 0.3, x + w, -h - y);
      outline(ctx, 0.045, "rgb(20 40 110 / 0.45)");
    }
    ctx.restore();
    trace();
    outline(ctx, 0.09);
    circle(ctx, x, -h - roof - 0.06, 0.13, "#ffc928", 0.06);
  } else {
    // Düşman çatısı yana kıvrılan bir boynuz gibidir.
    ctx.beginPath();
    ctx.moveTo(x - half * 1.3, -h - 0.1);
    ctx.quadraticCurveTo(x - half * 0.7, -h - roof * 0.7, x + half * 0.9, -h - roof * 1.1);
    ctx.quadraticCurveTo(x + half * 0.5, -h - roof * 0.5, x + half * 1.3, -h - 0.1);
    ctx.quadraticCurveTo(x, -h + 0.22, x - half * 1.3, -h - 0.1);
    ctx.closePath();
    ctx.fillStyle = team.body;
    ctx.fill();
    outline(ctx, 0.09);
    for (const dx of [-1, 1]) poly(ctx, [[x + dx * half * 0.9, -h + 0.2], [x + dx * half * 1.75, -h - 0.35], [x + dx * half * 1.1, -h - 0.12]], "#fff3d6", 0.06);
  }
  ctx.restore();
}

function drawWindow(ctx: Ctx, side: Side, x: number, y: number, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(-0.2, 0.32);
  ctx.lineTo(-0.2, -0.1);
  if (side === 0) ctx.arc(0, -0.1, 0.2, Math.PI, 0);
  else ctx.lineTo(0, -0.42);
  ctx.lineTo(0.2, side === 0 ? -0.1 : -0.1);
  ctx.lineTo(0.2, 0.32);
  ctx.closePath();
  ctx.fillStyle = side === 0 ? "#7fd4ff" : "#ff9440";
  ctx.fill();
  outline(ctx, 0.08);
  ctx.beginPath();
  ctx.moveTo(0, -0.25);
  ctx.lineTo(0, 0.3);
  outline(ctx, 0.05);
  if (side === 0) {
    // Pencere önünde çiçek
    rect(ctx, -0.27, 0.3, 0.54, 0.13, 0.04, "#a8683a", 0.05);
    for (const [dx, color] of [[-0.17, "#ff5a7a"], [0, "#ffc928"], [0.17, "#ff5a7a"]] as const) circle(ctx, dx, 0.27, 0.085, color);
  }
  ctx.restore();
}

/** Kale, tabanının ortası (0, 0) olacak şekilde sağa bakar. damage 0-2 arası yıkılma basamağıdır. */
export function drawCastle(ctx: Ctx, side: Side, damage: number) {
  const home = side === 0;
  const team = TEAMS[side];
  const [stone, light, shade] = home ? ["#f0dcb8", "#fff4dc", "#cfae80"] : ["#6e5a80", "#8d789f", "#4e3f60"];
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Arkadaki yüksek kule ve sancağı
  drawTower(ctx, side, { x: -0.25, w: 1.7, h: 5.3, roof: 1.75 }, damage > 1);
  drawWindow(ctx, side, -0.25, -4.55, 1.1);
  if (damage < 2) {
    ctx.beginPath();
    ctx.moveTo(home ? -0.25 : 0.5, -7.1);
    ctx.lineTo(home ? -0.25 : 0.5, -7.75);
    outline(ctx, 0.09);
    ctx.beginPath();
    ctx.moveTo(home ? -0.22 : 0.53, -7.75);
    ctx.quadraticCurveTo(0.35, -7.95, 0.85, -7.68);
    ctx.lineTo(0.62, -7.48);
    ctx.lineTo(0.85, -7.26);
    ctx.quadraticCurveTo(0.35, -7.45, home ? -0.22 : 0.53, -7.25);
    ctx.closePath();
    ctx.fillStyle = "#ffc928";
    ctx.fill();
    outline(ctx, 0.07);
  }

  // Orta gövde: mazgallar, sancak ve kapı
  rect(ctx, -2, -3.2, 4, 3.25, 0.1, stone, 0.09);
  rect(ctx, -1.2, -3, 0.4, 2.9, 0, light);
  for (let i = 0; i < 5; i++) if (damage < 2 || i !== 3) rect(ctx, -1.72 + i * 0.75, -3.72, 0.46, 0.6, 0.07, light, 0.075);
  rect(ctx, -2.05, -3.32, 4.1, 0.32, 0.08, light, 0.075);
  for (const [x, y] of [[-1.05, -2.6], [-0.95, -1.1], [1.05, -2.5], [1.15, -1.5], [0.75, -0.5]]) rect(ctx, x, y, 0.36, 0.17, 0.06, shade);

  drawTower(ctx, side, { x: -2, w: 1.35, h: 3.9, roof: 1.6 }, damage > 1);
  drawTower(ctx, side, { x: 2, w: 1.35, h: 3.9, roof: 1.6 }, damage > 0);
  drawWindow(ctx, side, -2, -2.75);
  drawWindow(ctx, side, 2, -2.75);

  // Kapı: taş kemer, ahşap kanatlar
  const arch = (r: number, top: number) => {
    ctx.beginPath();
    ctx.moveTo(-r, 0.02);
    ctx.lineTo(-r, top);
    ctx.arc(0, top, r, Math.PI, 0);
    ctx.lineTo(r, 0.02);
    ctx.closePath();
  };
  arch(0.95, -1.05);
  ctx.fillStyle = shade;
  ctx.fill();
  outline(ctx, 0.08);
  arch(0.7, -1.05);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = home ? "#a8683a" : "#4a2f3d";
  ctx.fillRect(-1, -2, 2, 2.1);
  for (const x of [-0.42, -0.14, 0.14, 0.42]) rect(ctx, x - 0.02, -2, 0.04, 2.1, 0, home ? "#7a4a22" : "#2e1b27");
  for (const y of [-1.3, -0.5]) rect(ctx, -0.8, y, 1.6, 0.13, 0, home ? "#ffc928" : "#9a93ab");
  ctx.restore();
  arch(0.7, -1.05);
  outline(ctx, 0.08);
  ctx.beginPath();
  ctx.moveTo(0, -1.7);
  ctx.lineTo(0, 0);
  outline(ctx, 0.06);

  // Kapının üstündeki arma
  poly(ctx, [[-0.36, -3.05], [0.36, -3.05], [0.36, -2.4], [0, -2.1], [-0.36, -2.4]], team.body, 0.07);
  if (home) poly(ctx, [[-0.2, -2.5], [-0.24, -2.85], [-0.1, -2.7], [0, -2.92], [0.1, -2.7], [0.24, -2.85], [0.2, -2.5]], "#ffe066");
  else for (const dx of [-0.13, 0.13]) poly(ctx, [[dx - 0.09, -2.75], [dx + 0.09, -2.7], [dx, -2.52]], "#ffe066");

  // Etek: bizim kalede çalı ve sarmaşık, düşmanda sivri kazıklar
  if (home) {
    ctx.beginPath();
    ctx.moveTo(-1.5, 0);
    ctx.quadraticCurveTo(-1.65, -1.2, -1.35, -2.1);
    outline(ctx, 0.07, "#2f7a3d");
    for (const [x, y, q] of [[-1.55, -0.6, 0.15], [-1.42, -0.95, 0.13], [-1.6, -1.3, 0.14], [-1.4, -1.65, 0.12], [-1.35, -2.05, 0.11]]) circle(ctx, x, y, q, "#4fb35d");
    for (const [x, q] of [[-2.6, 0.3], [-2.2, 0.38], [-1.5, 0.3], [1.45, 0.3], [2.15, 0.38], [2.6, 0.28]]) circle(ctx, x, -q * 0.55, q, "#3aa857", 0.07);
    for (const [x, y, color] of [[-2.3, -0.35, "#ff86b8"], [-2.05, -0.15, "#ffffff"], [2.05, -0.3, "#ffc928"], [2.3, -0.12, "#ff86b8"]] as const) circle(ctx, x, y, 0.075, color);
  } else {
    for (const x of [-2.6, -2.2, -1.7, 1.55, 2.05, 2.5]) poly(ctx, [[x - 0.16, 0.05], [x + 0.16, 0.05], [x + (x > 0 ? 0.2 : -0.2), -0.75]], "#fff3d6", 0.06);
  }

  if (damage === 0) return;
  ctx.beginPath();
  const cracks = [[[1.3, -3], [1.05, -2.4], [1.4, -1.9], [1.15, -1.4]], [[-1.9, -2], [-2.2, -1.5], [-1.95, -1]]];
  if (damage > 1) cracks.push([[-0.8, -3], [-1.1, -2.2], [-0.8, -1.7]], [[2.3, -2.2], [2, -1.6], [2.3, -1]], [[-0.3, -5], [0.1, -4.4], [-0.2, -3.9]]);
  for (const crack of cracks) crack.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  outline(ctx, 0.09);
  for (const [x, q] of [[1.3, 0.24], [2.75, 0.26], ...(damage > 1 ? [[-1.2, 0.26], [-2.7, 0.24], [0.95, 0.18]] : [])]) circle(ctx, x, -q * 0.6, q, stone, 0.07);
}

/** Kaleden öne uzanan kazık çit; (0, 0) kapının hizası. Öne geldikçe alana doğru açılır. */
export function drawRampart(ctx: Ctx, side: Side, length: number) {
  const home = side === 0;
  ctx.lineJoin = "round";
  const count = 9;
  for (let i = 1; i <= count; i++) {
    const y = (length * i) / count;
    const x = 0.9 * (i / count);
    const h = 1.15 + (i % 3) * 0.09;
    poly(ctx, [[x - 0.17, y], [x - 0.17, y - h], [x, y - h - 0.28], [x + 0.17, y - h], [x + 0.17, y]], home ? "#b97b45" : "#5c4766", 0.07);
    rect(ctx, x + 0.04, y - h + 0.05, 0.08, h - 0.15, 0.02, home ? "#935a2c" : "#433249");
    if (!home) poly(ctx, [[x - 0.13, y - h - 0.05], [x, y - h - 0.28], [x + 0.13, y - h - 0.05]], "#e8433c");
    if (i % 3 !== 0) continue;
    circle(ctx, x, y - 0.68, 0.25, TEAMS[side].body, 0.065);
    drawStar(ctx, x, y - 0.68, 0.14, "#ffe066");
  }
}

/** Her dünyanın kaya rengi [orta, açık, koyu] ve kristali */
const ROCKS: { colors: [string, string, string]; gem: string }[] = [
  { colors: ["#9aa3b5", "#c0c8d6", "#737c91"], gem: "#37c8dc" },
  { colors: ["#d9a066", "#f3c890", "#b0763f"], gem: "#ffb02e" },
  { colors: ["#86a4c8", "#b4cce6", "#6482a8"], gem: "#6fa8ff" },
  { colors: ["#a8623f", "#c98557", "#7d4429"], gem: "#ff6fb0" },
  { colors: ["#665a9c", "#8b7dc4", "#483d76"], gem: "#6dffb4" },
  { colors: ["#4d3344", "#70505f", "#33202d"], gem: "#ff7a3c" },
];
export const GEM = "#37c8dc";

export function drawGem(ctx: Ctx, x: number, y: number, r: number, color: string) {
  poly(ctx, [[x - r * 0.55, y + r * 0.75], [x - r * 0.75, y - r * 0.25], [x, y - r], [x + r * 0.75, y - r * 0.25], [x + r * 0.55, y + r * 0.75]], color, r * 0.24);
  poly(ctx, [[x - r * 0.55, y - r * 0.2], [x, y - r * 0.8], [x, y + r * 0.6], [x - r * 0.42, y + r * 0.6]], "rgb(255 255 255 / 0.45)");
}

/** Kaya biçimleri: yuvarlak, sivri, yassı katlı, ikiz ve yığın. Taban y = 0. */
const SHAPES: number[][][][] = [
  [[[-0.8, 0], [-0.86, -0.5], [-0.5, -0.98], [0.1, -1.12], [0.65, -0.8], [0.86, -0.3], [0.8, 0]]],
  [[[-0.5, 0], [-0.48, -0.9], [-0.18, -1.75], [0.12, -1.9], [0.38, -1.1], [0.56, 0]]],
  [[[-1.05, 0], [-1, -0.42], [0.9, -0.48], [1.05, 0]], [[-0.7, -0.42], [-0.62, -0.8], [0.5, -0.88], [0.66, -0.44]]],
  [[[-0.95, 0], [-0.85, -1.05], [-0.5, -1.3], [-0.12, -0.8], [0, 0]], [[-0.15, 0], [0, -0.6], [0.38, -0.82], [0.76, -0.5], [0.86, 0]]],
  [[[-0.42, -0.55], [-0.3, -1.05], [0.12, -1.18], [0.42, -0.85], [0.4, -0.5]], [[-0.98, 0], [-0.92, -0.5], [-0.5, -0.74], [-0.06, -0.42], [0, 0]], [[-0.04, 0], [0.02, -0.5], [0.45, -0.68], [0.9, -0.4], [0.95, 0]]],
];
export const ROCK_KINDS = SHAPES.length;

/** Her dünyanın kayası ayrıdır: yosunlu, katmanlı, karlı, kurabiye, parlayan ve lavlı. */
export function drawRock(ctx: Ctx, world: number, kind: number) {
  const { colors: [stone, light, dark], gem } = ROCKS[world];
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  SHAPES[kind].forEach((points, part) => {
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const [left, right, top, base] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const [w, h] = [right - left, base - top];
    const trace = () => {
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(x, y);
      ctx.closePath();
    };
    trace();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = stone;
    ctx.fillRect(left, top, w, h);
    poly(ctx, [[right - w * 0.32, top], [right, top], [right, base], [right - w * 0.18, base], [right - w * 0.42, base - h * 0.5]], dark);
    poly(ctx, [[left, base], [left, top], [left + w * 0.55, top], [left + w * 0.3, top + h * 0.45], [left + w * 0.16, base]], light);
    if (world === 0) {
      for (let i = 0; i < 5; i++) circle(ctx, left + (w * (i + 0.2)) / 4.4, top + h * (0.04 + (i % 2) * 0.12), w * 0.16, i % 2 ? "#5cc46b" : "#3aa857");
    } else if (world === 1) {
      for (const y of [0.3, 0.55, 0.8]) rect(ctx, left - 0.1, top + h * y, w + 0.2, h * 0.07, 0, y === 0.55 ? "#fff0cf" : dark);
    } else if (world === 2) {
      ctx.beginPath();
      ctx.moveTo(left - 0.1, top - 0.1);
      ctx.lineTo(right + 0.1, top - 0.1);
      ctx.lineTo(right + 0.1, top + h * 0.3);
      for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(right - (w * (i + 0.5)) / 4, top + h * (i % 2 ? 0.62 : 0.5), right - (w * (i + 1)) / 4, top + h * 0.3);
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    } else if (world === 3) {
      // Üstünden pembe krema akan, şeker taneli kurabiye
      ctx.fillStyle = "#ff9fd0";
      ctx.fillRect(left, top, w, h * 0.32);
      for (let i = 0; i < 4; i++) circle(ctx, left + (w * (i + 0.5)) / 4, top + h * 0.32, w * 0.13, "#ff9fd0");
      ["#ffffff", "#ffe066", "#6fd4ff", "#8ff0a0", "#ffffff"].forEach((color, i) => rect(ctx, left + w * (0.12 + i * 0.17), top + h * (0.12 + (i % 2) * 0.14), w * 0.08, h * 0.05, 0.02, color));
    } else if (world === 4) {
      for (const [x, y] of [[0.25, 0.7], [0.5, 0.45], [0.7, 0.75]]) circle(ctx, left + w * x, top + h * y, w * 0.05, gem);
    } else {
      ctx.beginPath();
      ctx.moveTo(left + w * 0.45, top);
      ctx.lineTo(left + w * 0.35, top + h * 0.35);
      ctx.lineTo(left + w * 0.6, top + h * 0.6);
      ctx.lineTo(left + w * 0.45, base);
      ctx.moveTo(left + w * 0.35, top + h * 0.35);
      ctx.lineTo(left + w * 0.1, top + h * 0.6);
      outline(ctx, 0.12, "#ff6a2c");
      outline(ctx, 0.05, "#ffd84a");
    }
    ctx.restore();
    trace();
    outline(ctx, 0.08);
    if (world === 4 && part === 0) drawGem(ctx, right - w * 0.12, top + h * 0.42, 0.24, gem);
  });
}

/** Kristal madeni, tabanının ortası (0, 0). Kayası ve kristali dünyaya göre değişir. */
export function drawMine(ctx: Ctx, world: number) {
  const { gem } = ROCKS[world];
  const rock = (x: number, y: number, size: number, kind: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    drawRock(ctx, world, kind);
    ctx.restore();
  };
  rock(0.35, -0.1, 1.35, 1);
  rock(1.05, 0, 1.05, 3);
  rock(-0.75, 0, 1.35, 0);
  // Ahşap direkli tünel ağzı
  ctx.beginPath();
  ctx.moveTo(-1.25, 0.04);
  ctx.lineTo(-1.2, -0.75);
  ctx.quadraticCurveTo(-0.75, -1.15, -0.3, -0.75);
  ctx.lineTo(-0.25, 0.04);
  ctx.closePath();
  ctx.fillStyle = "#2a2140";
  ctx.fill();
  outline(ctx, 0.07);
  for (const x of [-1.34, -0.3]) rect(ctx, x, -0.85, 0.16, 0.9, 0.03, "#b97b45", 0.055);
  rect(ctx, -1.48, -1, 1.46, 0.2, 0.05, "#b97b45", 0.055);
  for (const [x, y, r] of [[0.12, -0.32, 0.36], [0.62, -0.62, 0.44], [0.35, -1.25, 0.36], [1.12, -0.3, 0.34], [-0.75, -0.14, 0.2], [1.45, -1, 0.26]]) drawGem(ctx, x, y, r, gem);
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

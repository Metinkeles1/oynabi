import { box, circle, eye, fade, oval, path, star, type Ctx } from "../draw";
import type { Kind } from "./rules";

type Look = { skin: string; dark: string; rind: string; flesh: string; juice: [string, string] };
export const LOOKS: Record<Kind, Look> = {
  karpuz: { skin: "#3fae5a", dark: "#1f7a3a", rind: "#e8ffd0", flesh: "#ff4d5e", juice: ["#ff4d5e", "#ff8f99"] },
  portakal: { skin: "#ff9a2e", dark: "#e07200", rind: "#fff0c9", flesh: "#ffb347", juice: ["#ffa52e", "#ffd08a"] },
  elma: { skin: "#e8433c", dark: "#ab1f24", rind: "#ff8f7a", flesh: "#fff6d6", juice: ["#fff0b8", "#e8433c"] },
  kivi: { skin: "#a8763e", dark: "#7a5024", rind: "#c9e87a", flesh: "#8ed13f", juice: ["#8ed13f", "#c9f08a"] },
  cilek: { skin: "#ff3b5c", dark: "#c4163a", rind: "#ff8fa3", flesh: "#ffd0d8", juice: ["#ff3b5c", "#ff9bb0"] },
  limon: { skin: "#ffdf3a", dark: "#e0b400", rind: "#fffbe0", flesh: "#fff08a", juice: ["#ffe45c", "#fff6b8"] },
  ananas: { skin: "#f2a71b", dark: "#b87310", rind: "#ffe07a", flesh: "#ffd84a", juice: ["#ffd84a", "#fff0a3"] },
  erik: { skin: "#7a3fb8", dark: "#4f2282", rind: "#c58ff0", flesh: "#ffb84d", juice: ["#a35be0", "#ffc67a"] },
  sogan: { skin: "#d9a0e0", dark: "#9b56a8", rind: "#ffffff", flesh: "#f6e8ff", juice: ["#e2c4f0", "#ffffff"] },
  buz: { skin: "#8fe3ff", dark: "#3fa9e8", rind: "#ffffff", flesh: "#d8f6ff", juice: ["#bff0ff", "#ffffff"] },
  yildiz: { skin: "#ffd93b", dark: "#f09a00", rind: "#fff6c2", flesh: "#ffec85", juice: ["#ffd93b", "#ff86b8"] },
};

/** Meyvenin yarıçapı 1'dir; sap ve yapraklar biraz taşar. */
export function drawWhole(ctx: Ctx, kind: Kind) {
  const { skin, dark } = LOOKS[kind];
  const shade = ctx.createRadialGradient(-0.35, -0.4, 0.1, 0, 0, 1.1);
  shade.addColorStop(0, skin);
  shade.addColorStop(0.62, skin);
  shade.addColorStop(1, dark);
  const leaf = (d: string) => path(ctx, d, "#4db05a");

  if (kind === "yildiz") {
    ctx.lineJoin = "round";
    star(ctx, 0, 0, 1.14, dark, 5, 0.6);
    star(ctx, 0, -0.02, 0.98, skin, 5, 0.6);
    star(ctx, 0, -0.04, 0.5, "#fff6c2", 5, 0.6);
    return;
  }
  if (kind === "ananas") {
    for (const angle of [-0.7, 0.7, -0.35, 0.35, 0]) {
      ctx.save();
      ctx.translate(0, -0.72);
      ctx.rotate(angle);
      path(ctx, "M-.16 .1Q-.14 -.4 0 -.62Q.14 -.4 .16 .1Z", angle === 0 ? "#7bd957" : "#3fae5a");
      ctx.restore();
    }
    oval(ctx, 0, 0.12, 0.72, 0.88, dark);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0.1, 0.7, 0.85, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = shade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.strokeStyle = "rgb(140 80 0 / 0.45)";
    ctx.lineWidth = 0.05;
    for (let i = -5; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 0.3 - 1, -1);
      ctx.lineTo(i * 0.3 + 1, 1);
      ctx.moveTo(i * 0.3 + 1, -1);
      ctx.lineTo(i * 0.3 - 1, 1);
      ctx.stroke();
    }
    ctx.restore();
    oval(ctx, -0.32, -0.3, 0.12, 0.22, "rgb(255 255 255 / 0.45)", 0.4);
    return;
  }
  const outline: Partial<Record<Kind, string>> = {
    elma: "M0 -.72Q.35 -1 .72 -.78Q1.12 -.4 .88 .32Q.62 1 .22 .96Q0 .86 -.22 .96Q-.62 1 -.88 .32Q-1.12 -.4 -.72 -.78Q-.35 -1 0 -.72Z",
    cilek: "M0 -.8Q.5 -1 .84 -.6Q1.08 -.1 .5 .6Q.2 .98 0 1Q-.2 .98 -.5 .6Q-1.08 -.1 -.84 -.6Q-.5 -1 0 -.8Z",
    limon: "M-1.1 0Q-.98 -.12 -.86 -.3Q-.5 -.76 0 -.76T.86 -.3Q.98 -.12 1.1 0Q.98 .12 .86 .3Q.5 .76 0 .76T-.86 .3Q-.98 .12 -1.1 0Z",
    sogan: "M0 -1.2Q.06 -.86 .5 -.66Q1 -.4 .96 .2Q.85 .92 0 .95Q-.85 .92 -.96 .2Q-1 -.4 -.5 -.66Q-.06 -.86 0 -1.2Z",
  };
  ctx.fillStyle = shade;
  if (kind === "buz") ctx.fill(boxPath(-0.85, -0.85, 1.7, 1.7, 0.3));
  else if (outline[kind]) ctx.fill(new Path2D(outline[kind]));
  else ctx.fill(boxPath(-1, -1, 2, 2, 1));

  if (kind === "karpuz") {
    for (const d of ["M-.55 -.82Q-.85 -.4 -.62 0T-.55 .82", "M-.12 -.98Q-.3 -.5 -.05 0T-.12 .98", "M.38 -.92Q.2 -.4 .46 0T.38 .92", "M.8 -.58Q.7 -.2 .86 .1T.78 .6"]) path(ctx, d, "#176330", 0.13);
  }
  if (kind === "portakal" || kind === "limon") for (const [x, y] of [[0.3, 0.2], [0.1, 0.5], [-0.3, 0.35], [0.45, -0.2], [0, 0]]) circle(ctx, x, y, 0.045, dark);
  if (kind === "portakal") leaf("M.02 -.92Q.3 -1.3 .7 -1.1Q.45 -.8 .02 -.92Z");
  if (kind === "elma") {
    path(ctx, "M0 -.7Q-.02 -1 .12 -1.18", "#7a4a22", 0.1);
    leaf("M.08 -.95Q.4 -1.35 .78 -1.08Q.45 -.82 .08 -.95Z");
  }
  if (kind === "kivi") for (let i = 0; i < 16; i++) path(ctx, `M${Math.cos(i * 2.4) * (0.2 + i * 0.045)} ${Math.sin(i * 2.4) * (0.2 + i * 0.045)}l.05 .09`, dark, 0.035);
  if (kind === "cilek") {
    for (const [x, y] of [[-0.45, -0.3], [0, -0.35], [0.45, -0.3], [-0.25, 0.05], [0.25, 0.05], [0, 0.4], [-0.6, 0], [0.6, 0]]) oval(ctx, x, y, 0.045, 0.075, "#ffe07a");
    path(ctx, "M0 -.6L-.62 -.62L-.32 -.86L-.5 -1.12L-.12 -.98L0 -1.24L.12 -.98L.5 -1.12L.32 -.86L.62 -.62Z", "#4db05a");
  }
  if (kind === "erik") {
    path(ctx, "M.1 -.98Q.38 0 .1 .97", dark, 0.06);
    path(ctx, "M.05 -.9V-1.2", "#7a4a22", 0.09);
  }
  if (kind === "sogan") {
    path(ctx, "M-.3 -.7Q-.72 0 -.3 .88M.3 -.7Q.72 0 .3 .88M0 -.95V-.6", dark, 0.05);
    path(ctx, "M0 -1.1Q-.2 -1.35 -.12 -1.5M0 -1.1Q.2 -1.3 .22 -1.45", "#5cc46b", 0.09);
    eye(ctx, -0.27, -0.08, 0.24, 0, 0.4);
    eye(ctx, 0.27, -0.08, 0.24, 0, 0.4);
    path(ctx, "M-.55 -.42L-.12 -.3M.55 -.42L.12 -.3", "#5b2468", 0.1);
    path(ctx, "M-.25 .5Q0 .3 .25 .5", "#5b2468", 0.09);
  }
  if (kind === "buz") {
    path(ctx, "M0 -.55V.55M-.48 -.28L.48 .28M.48 -.28L-.48 .28M-.14 -.45L0 -.32L.14 -.45M-.14 .45L0 .32L.14 .45", "#ffffff", 0.1);
    path(ctx, "M-.66 -.4V-.52Q-.66 -.66 -.52 -.66H-.35", "#ffffff", 0.09);
    return;
  }
  oval(ctx, -0.42, -0.5, 0.24, 0.12, "rgb(255 255 255 / 0.55)", -0.6);
}

const boxPath = (x: number, y: number, w: number, h: number, r: number) => {
  const shape = new Path2D();
  shape.roundRect(x, y, w, h, r);
  return shape;
};

/** Kesik yarım: dışı kabuk, kesik yüzü üstte basık bir elips. (0, 0) kesiğin ortasıdır. */
export function drawHalf(ctx: Ctx, kind: Kind) {
  const { skin, dark, rind, flesh } = LOOKS[kind];
  const deep = kind === "limon" ? 0.8 : 1;
  ctx.fillStyle = fade(ctx, 0, deep, skin, skin, dark);
  ctx.beginPath();
  ctx.ellipse(0, 0, 1, deep, 0, 0, Math.PI);
  ctx.fill();
  if (kind === "karpuz") path(ctx, "M-.6 .2Q-.55 .5 -.45 .85M-.1 .25Q-.08 .6 -.1 .95M.45 .2Q.42 .55 .35 .88", "#176330", 0.12);
  oval(ctx, 0, 0, 1, 0.34, dark);
  oval(ctx, 0, 0, 0.95, 0.31, rind);
  oval(ctx, 0, 0, 0.82, 0.25, flesh);
  if (kind === "karpuz") for (const [x, y] of [[-0.5, 0], [-0.2, 0.1], [0.15, -0.08], [0.45, 0.06], [-0.1, -0.12]]) oval(ctx, x, y, 0.055, 0.035, "#2a1a1a");
  if (kind === "portakal" || kind === "limon") {
    for (let i = 0; i < 8; i++) path(ctx, `M0 0L${(Math.cos((i * Math.PI) / 4) * 0.78).toFixed(2)} ${(Math.sin((i * Math.PI) / 4) * 0.23).toFixed(2)}`, rind, 0.045);
  }
  if (kind === "kivi") {
    oval(ctx, 0, 0, 0.26, 0.08, "#f4ffd8");
    for (let i = 0; i < 12; i++) oval(ctx, Math.cos((i * Math.PI) / 6) * 0.45, Math.sin((i * Math.PI) / 6) * 0.145, 0.035, 0.022, "#22330f");
  }
  if (kind === "elma") for (const x of [-0.12, 0.12]) oval(ctx, x, 0, 0.07, 0.04, "#7a4a22");
  if (kind === "erik") oval(ctx, 0, 0, 0.27, 0.1, "#a8683a");
  if (kind === "cilek") oval(ctx, 0, 0, 0.35, 0.1, "#ff8fa3");
  if (kind === "ananas") oval(ctx, 0, 0, 0.22, 0.07, "#f2b705");
  oval(ctx, -0.4, -0.12, 0.24, 0.05, "rgb(255 255 255 / 0.55)", -0.1);
}

/** Duvarda kalan meyve suyu lekesi */
export function drawSplat(ctx: Ctx, color: string, look: number) {
  circle(ctx, 0, 0, 0.55, color);
  for (let i = 0; i < 11; i++) {
    const angle = i * 0.571 + look;
    const reach = 0.5 + ((i * 7 + look * 3) % 5) * 0.11;
    const r = 0.2 - ((i * 3 + look) % 4) * 0.035;
    circle(ctx, Math.cos(angle) * reach, Math.sin(angle) * reach, r, color);
    path(ctx, `M0 0L${(Math.cos(angle) * reach).toFixed(2)} ${(Math.sin(angle) * reach).toFixed(2)}`, color, r * 0.9);
  }
}

export const STAGES = [
  { name: "Mutfak", wood: ["#c98b4c", "#a8683a"], line: "#855029" },
  { name: "Plaj", wood: ["#4fc3f7", "#8fe3ff"], line: "#2f9fd6" },
  { name: "Orman", wood: ["#5fae5a", "#3f8a48"], line: "#2d6b37" },
  { name: "Gün Batımı", wood: ["#8a3a7c", "#ff8a5c"], line: "#6b2a62" },
  { name: "Gece", wood: ["#2b2f7a", "#4a3f94"], line: "#1e2159" },
] as const;

export function drawStage(ctx: Ctx, w: number, h: number, index: number) {
  const { wood, line } = STAGES[index];
  ctx.fillStyle = fade(ctx, 0, h, ...wood);
  ctx.fillRect(0, 0, w, h);
  const plank = Math.max(w, h) / 6;
  // Eğik tahtalar ve damarları
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.09);
  for (let i = -5; i < 5; i++) {
    const x = i * plank;
    box(ctx, x + plank * 0.02, -h, plank * 0.96, h * 2, 0, i % 2 ? "rgb(255 255 255 / 0.05)" : "rgb(0 0 0 / 0.05)");
    ctx.fillStyle = line;
    ctx.fillRect(x, -h, plank * 0.035, h * 2);
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = line;
    ctx.lineWidth = plank * 0.03;
    for (const at of [0.3, 0.6, 0.8]) {
      ctx.beginPath();
      ctx.moveTo(x + plank * at, -h);
      for (let y = -h; y <= h; y += plank * 0.7) ctx.quadraticCurveTo(x + plank * (at + 0.09 * Math.sin(y + i)), y + plank * 0.35, x + plank * at, y + plank * 0.7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  const light = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.max(w, h) * 0.72);
  light.addColorStop(0, "rgb(255 255 255 / 0.22)");
  light.addColorStop(0.55, "rgb(255 255 255 / 0)");
  light.addColorStop(1, "rgb(0 0 0 / 0.38)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
}

import { box, circle, eye, fade, oval, path, star, type Ctx } from "../draw";
import type { Thing, Upgrades } from "./rules";

type Deco = "cactus" | "city" | "pine" | "candle" | "dead";
export type Region = { name: string; sky: [string, string]; orb: string; stars?: boolean; far: string; near: string; deco: Deco; edge: string; soil: [string, string]; road: string };

export const regions: Region[] = [
  { name: "Tozlu Çöl", sky: ["#ff9a5c", "#ffe9b0"], orb: "#fff3c4", far: "#eba765", near: "#d98a4a", deco: "cactus", edge: "#ffd98a", soil: ["#d99a55", "#a9683a"], road: "#5a5468" },
  { name: "Boş Şehir", sky: ["#5f7fc4", "#ffc9a8"], orb: "#ffe7b8", far: "#8d8fc0", near: "#5c5f96", deco: "city", edge: "#c9ccd8", soil: ["#8a8ca3", "#5d5f78"], road: "#454861" },
  { name: "Karlı Dağ", sky: ["#6fa8e8", "#eef8ff"], orb: "#ffffff", far: "#c3dcf5", near: "#9cc1e8", deco: "pine", edge: "#ffffff", soil: ["#b5d0ec", "#7fa3cb"], road: "#5d6f8e" },
  { name: "Perili Orman", sky: ["#1b1650", "#6a4a9c"], orb: "#fdf6d8", stars: true, far: "#3d357c", near: "#2a2560", deco: "dead", edge: "#7bd84a", soil: ["#4a3a6e", "#2c2350"], road: "#37335c" },
  { name: "Şeker Kasabası", sky: ["#ff9fd0", "#fff0c9"], orb: "#fff7d6", far: "#ffc4e1", near: "#ff9fcf", deco: "candle", edge: "#ffffff", soil: ["#b56f4a", "#86482b"], road: "#a34f7d" },
];

export function drawSky(ctx: Ctx, w: number, h: number, { sky, orb, stars }: Region, unit: number) {
  ctx.fillStyle = fade(ctx, 0, h * 0.75, ...sky);
  ctx.fillRect(0, 0, w, h);
  if (stars) for (let i = 0; i < 50; i++) star(ctx, ((i * 61) % 100) * w * 0.01, ((i * 29) % 55) * h * 0.01, unit * (0.05 + (i % 4) * 0.03), "#ffffff", 4, 0.35);
  ctx.globalAlpha = 0.25;
  circle(ctx, w * 0.76, h * 0.27, unit * 2, orb);
  ctx.globalAlpha = 1;
  circle(ctx, w * 0.76, h * 0.27, unit * 1.3, orb);
  if (stars) for (const [x, y, r] of [[-0.4, -0.3, 0.25], [0.35, 0.2, 0.32], [-0.1, 0.55, 0.16]]) circle(ctx, w * 0.76 + x * unit, h * 0.27 + y * unit, r * unit, "#e5dcb4");
}

/** Yana dikişsiz tekrar eden uzak veya yakın tepeler ve süsleri */
export function drawHills(ctx: Ctx, w: number, h: number, region: Region, unit: number, near: boolean) {
  const turn = (Math.PI * 2) / w;
  const topAt = (x: number) => h * (near ? 0.6 : 0.42) - (Math.sin(x * turn * 2 + (near ? 1 : 0)) + Math.sin(x * turn * 3 + 2) * 0.6) * unit * (near ? 0.5 : 0.8);
  const color = near ? region.near : region.far;
  const count = Math.round(w / (unit * (near ? 3.4 : 2.6)));
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) * w) / count;
    ctx.save();
    ctx.translate(x, topAt(x) + unit * 0.15);
    const size = unit * (near ? 1 : 0.75) * (0.8 + ((i * 37) % 10) * 0.05);
    ctx.scale(size, size);
    drawDeco(ctx, region, color, i, near);
    ctx.restore();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 6) ctx.lineTo(x, topAt(x));
  ctx.lineTo(w, h);
  ctx.fill();
}

function drawDeco(ctx: Ctx, { deco }: Region, color: string, i: number, near: boolean) {
  if (deco === "city") {
    const tall = 1.6 + ((i * 53) % 7) * 0.42;
    box(ctx, -0.75, -tall, 1.5, tall + 1.5, 0.06, color);
    if (i % 3 === 0) box(ctx, -0.05, -tall - 0.7, 0.1, 0.8, 0, color);
    if (i % 3 === 1) path(ctx, `M-.75 ${-tall + 0.02}L.1 ${-tall - 0.55}L.75 ${-tall + 0.02}Z`, color);
    for (let row = 0; row < tall / 0.5 - 1; row++) for (let col = 0; col < 3; col++) {
      const lit = (row * 5 + col * 3 + i) % 4 === 0;
      box(ctx, -0.55 + col * 0.42, -tall + 0.25 + row * 0.5, 0.24, 0.28, 0.02, lit ? "#ffe07a" : "rgb(255 255 255 / 0.14)");
    }
    return;
  }
  if (!near && i % 2) return;
  if (deco === "cactus") {
    const leaf = near ? "#6b9a4a" : color;
    path(ctx, "M0 1V-1.5M-.05 -.3H-.5V-1M.05 -.6H.5V-1.2", leaf, 0.3);
  } else if (deco === "pine") {
    const leaf = near ? "#3f8a86" : color;
    path(ctx, "M0 .8V-.4", near ? "#7a5a48" : color, 0.2);
    for (const [y, r] of [[-0.1, 0.8], [-0.75, 0.62], [-1.3, 0.44]]) {
      path(ctx, `M${-r} ${y}L0 ${y - 1}L${r} ${y}Z`, leaf);
      if (near) path(ctx, `M${-r * 0.42} ${y - 0.58}L0 ${y - 1}L${r * 0.42} ${y - 0.58}Q0 ${y - 0.4} ${-r * 0.42} ${y - 0.58}Z`, "#ffffff");
    }
  } else if (deco === "dead") {
    path(ctx, "M0 1V-1.2M0 -.2L-.6 -.9M0 -.6L.55 -1.3M-.35 -.6L-.75 -.6M.3 -.98L.7 -.95", near ? "#17133d" : color, 0.16);
    if (near && i % 2) {
      eye(ctx, -0.12, 0.05, 0.11, 0.2);
      eye(ctx, 0.12, 0.05, 0.11, 0.2);
    }
  } else {
    box(ctx, -0.06, -0.8, 0.12, 2, 0.03, "#ffffff");
    circle(ctx, 0, -1.2, 0.62, near ? ["#ff5f9e", "#8f6bff", "#2fc6e0"][i % 3] : color);
    path(ctx, "M0 -1.2A.2 .2 0 0 1 .3 -1.2A.36 .36 0 0 1 -.32 -1.1A.46 .46 0 0 1 .3 -1.6", "rgb(255 255 255 / 0.7)", 0.09);
  }
}

export const SKINS = ["#8fd16a", "#6fc7a0", "#b5c95a", "#9aa8e0"];
const SHIRTS = ["#e8433c", "#4f7fe0", "#ffb52e", "#c06be0"];

/** Zombi: arabaya, yani sola bakar. (0, 0) ayaklarının ortası, boyu yaklaşık 1.7'dir. */
export function drawZombie(ctx: Ctx, kind: "zombie" | "big", look: number, step: number) {
  const skin = SKINS[look];
  const shirt = SHIRTS[look];
  const swing = step ? 0.16 : -0.16;
  // Bacaklar
  path(ctx, `M-.1 -.6L${-0.12 - swing} -.08M.1 -.6L${0.12 + swing} -.08`, "#4a4f78", 0.19);
  path(ctx, `M${-0.06 - swing} -.05H${-0.24 - swing}M${0.18 + swing} -.05H${0.02 + swing}`, "#2a2d4e", 0.12);
  path(ctx, "M.12 -.95L-.42 -.98", shirt, 0.17);
  path(ctx, "M-.42 -.98L-.58 -1.02", skin, 0.13);
  if (kind === "big") {
    oval(ctx, 0.02, -0.78, 0.44, 0.4, shirt);
    oval(ctx, -0.06, -0.62, 0.28, 0.17, skin);
    circle(ctx, -0.14, -0.6, 0.025, "#3b1030");
  } else {
    path(ctx, "M-.22 -1.12H.22L.27 -.55L.16 -.62L.06 -.52L-.05 -.62L-.16 -.52L-.25 -.6Z", shirt);
    if (look === 1) path(ctx, "M-.2 -.95H.23M-.21 -.75H.24", "#ffffff", 0.05);
    if (look === 2) for (const [x, y] of [[-0.1, -0.95], [0.1, -0.85], [-0.05, -0.7]]) circle(ctx, x, y, 0.045, "#ffffff");
    if (look === 0) path(ctx, "M-.04 -1.1L-.1 -.72L-.03 -.64L.03 -.72Z", "#23285c");
  }
  path(ctx, "M.02 -.92L-.5 -.86", shirt, 0.17);
  path(ctx, "M-.5 -.86L-.68 -.88", skin, 0.14);
  // Koca kafa, farklı büyüklükte gözler, sarkık ağız
  oval(ctx, -0.02, -1.38, 0.35, 0.33, skin);
  circle(ctx, 0.27, -1.34, 0.08, skin);
  eye(ctx, -0.18, -1.44, 0.125, -0.5);
  eye(ctx, 0.08, -1.42, 0.09, -0.3, 0.3);
  path(ctx, "M-.3 -1.61L-.1 -1.6", "#4a6b2e", 0.045);
  path(ctx, "M-.24 -1.24Q-.08 -1.32 .1 -1.24Q.08 -1.08 -.08 -1.08T-.24 -1.24Z", "#3b1030");
  path(ctx, "M-.16 -1.265L-.12 -1.19L-.07 -1.28ZM.02 -1.28L.04 -1.2L.08 -1.25Z", "#ffffff");
  path(ctx, "M-.1 -1.1Q-.06 -1.16 0 -1.1V-1.02Q-.05 -.98 -.1 -1.02Z", "#ff7b8f");
  if (look === 0) path(ctx, "M-.12 -1.68L-.2 -1.86M.02 -1.7V-1.9M.14 -1.66L.24 -1.82", "#3d5a26", 0.055);
  if (look === 1) {
    path(ctx, "M-.36 -1.52Q-.3 -1.82 0 -1.8Q.3 -1.8 .32 -1.52Q0 -1.62 -.36 -1.52Z", "#8d96ac");
    path(ctx, "M.3 -1.58L.62 -1.66", "#5d667c", 0.07);
  }
  if (look === 2) {
    path(ctx, "M-.32 -1.55Q0 -2.25 .5 -1.75Q.2 -1.78 .3 -1.52Q0 -1.66 -.32 -1.55Z", "#4f7fe0");
    circle(ctx, 0.5, -1.74, 0.08, "#ffffff");
  }
  if (look === 3) {
    path(ctx, "M0 -1.7Q-.32 -1.98 -.3 -1.66ZM0 -1.7Q.32 -1.98 .3 -1.66Z", "#ff5f9e");
    circle(ctx, 0, -1.7, 0.07, "#cc2f70");
  }
}

export function drawThing(ctx: Ctx, { kind, look }: Pick<Thing, "kind" | "look">) {
  if (kind === "crate") {
    for (const [x, y, s] of [[-0.55, 0, 0.9], [0.4, 0, 0.8], [-0.1, -0.9, 0.8]]) {
      box(ctx, x - s / 2, y - s, s, s, 0.05, "#8a5429");
      box(ctx, x - s / 2 + 0.05, y - s + 0.05, s - 0.1, s - 0.1, 0.03, look % 2 ? "#d99a55" : "#c98b4c");
      path(ctx, `M${x - s / 2 + 0.1} ${y - s + 0.1}L${x + s / 2 - 0.1} ${y - 0.1}M${x - s / 2 + 0.05} ${y - s / 2}H${x + s / 2 - 0.05}`, "#8a5429", 0.07);
    }
    return;
  }
  if (kind === "coin") {
    circle(ctx, 0, 0, 0.34, "#d98f00");
    circle(ctx, 0, -0.02, 0.3, "#ffc928");
    circle(ctx, 0, 0, 0.21, "#ffde6b");
    star(ctx, 0, 0, 0.15, "#d98f00");
    return;
  }
  box(ctx, -0.42, -0.42, 0.84, 1, 0.12, "#b51f1f");
  box(ctx, -0.42, -0.42, 0.74, 0.94, 0.12, "#e8433c");
  box(ctx, 0.06, -0.62, 0.28, 0.26, 0.05, "#8f1c18");
  path(ctx, "M-.28 -.46V-.6H-.02V-.46", "#8f1c18", 0.08);
  path(ctx, "M-.05 -.26Q.26 .1 .22 .26A.25 .25 0 0 1 -.32 .26Q-.34 .1 -.05 -.26Z", "#ffde6b");
}

/** Geliştirmelerin arabadaki görünüşü. (0, 0) gövdenin merkezidir, burun sağdadır. */
export function drawMods(ctx: Ctx, { engine, tank, plow, turbo }: Upgrades) {
  for (let i = 0; i < Math.ceil(tank / 2); i++) {
    box(ctx, -1.72 - i * 0.05, 0.12 - i * 0.36, 0.4, 0.33, 0.08, i % 2 ? "#ff7b5c" : "#e8433c");
    box(ctx, -1.72 - i * 0.05, 0.24 - i * 0.36, 0.4, 0.06, 0, "#ffffff");
  }
  if (turbo > 0) {
    const s = 0.75 + turbo * 0.08;
    path(ctx, "M-1.2 -.3L-1 -.05M-.75 -.3L-.75 -.05", "#4a5868", 0.09);
    box(ctx, -1.6, -0.36 - 0.2 * s, 1.2, 0.4 * s, 0.16, "#5c6c82");
    box(ctx, -1.6, -0.36 - 0.2 * s, 1.1, 0.16 * s, 0.08, "#b9c6d6");
    path(ctx, `M-1.6 ${-0.36 - 0.2 * s}L-1.82 ${-0.36 - 0.28 * s}V${-0.36 + 0.28 * s}L-1.6 ${-0.36 + 0.2 * s}Z`, "#2f3a4a");
    path(ctx, `M-.4 ${-0.36 - 0.2 * s}Q-.05 -.36 -.4 ${-0.36 + 0.2 * s}Z`, "#ff5f3d");
    for (let i = 0; i < turbo; i++) box(ctx, -1.42 + i * 0.18, -0.36 - 0.2 * s, 0.05, 0.4 * s, 0, "#ffc928");
  }
  if (engine > 0) {
    // Kaputtan çıkan motor boruları
    for (let i = 0; i < Math.min(3, Math.ceil(engine / 2)); i++) path(ctx, `M${0.78 + i * 0.2} -.15V-.42L${0.7 + i * 0.2} -.52`, i % 2 ? "#dfe8f5" : "#b9c6d6", 0.11);
  }
  if (plow > 0) {
    const tall = 0.34 + plow * 0.075;
    path(ctx, "M1.2 .28L1.55 .28", "#4a5868", 0.12);
    path(ctx, `M1.5 ${0.5 - tall * 1.5}Q1.62 .3 2.02 .56L1.5 .58Z`, "#ffb52e");
    path(ctx, `M1.5 ${0.5 - tall * 1.5}Q1.62 .3 2.02 .56`, "#c26a00", 0.06);
    for (let i = 0; i < plow - 1; i++) {
      const y = 0.42 - i * tall * 0.3;
      path(ctx, `M1.6 ${y - 0.07}L${1.95 - i * 0.05} ${y - 0.02}L1.6 ${y + 0.06}Z`, "#f4f6ff");
    }
  }
}

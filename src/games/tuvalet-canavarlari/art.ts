import { box, circle, eye, fade, heart, oval, path, star, type Ctx } from "../draw";
import type { Kind } from "./rules";

/** Her tuvaletin duvarı, zemini ve klozetinin rengi */
export type Room = { name: string; wall: [string, string]; line: string; floor: [string, string]; seat: string; bowl: [string, string]; water: string; deco: "mirror" | "porthole" | "pipes" | "crown" | "leaf" };

export const rooms: Room[] = [
  { name: "Ev Tuvaleti", wall: ["#7fdcec", "#aeeef4"], line: "#ffffff", floor: ["#f7b7c9", "#e88fab"], seat: "#ffffff", bowl: ["#ffffff", "#c9d8ea"], water: "#3fa9e8", deco: "mirror" },
  { name: "Korsan Tuvaleti", wall: ["#b9763f", "#d79a5b"], line: "#8a5429", floor: ["#8b5a34", "#6b4224"], seat: "#ffd166", bowl: ["#c98b4c", "#8a5429"], water: "#2fb59a", deco: "porthole" },
  { name: "Uzay Tuvaleti", wall: ["#2b2f7a", "#5a4bb0"], line: "#7f86ff", floor: ["#4a4f9e", "#33377d"], seat: "#7ff0ff", bowl: ["#dfe6ff", "#8e98d8"], water: "#9b5cff", deco: "pipes" },
  { name: "Orman Tuvaleti", wall: ["#5fbf6a", "#a6e07a"], line: "#3f9450", floor: ["#a9713c", "#855429"], seat: "#ff8fb8", bowl: ["#d9b583", "#a67844"], water: "#4fc3f7", deco: "leaf" },
  { name: "Saray Tuvaleti", wall: ["#c0396b", "#e8608a"], line: "#ffd166", floor: ["#fff0c9", "#f3cf86"], seat: "#ffe07a", bowl: ["#ffd84a", "#d99a00"], water: "#ff86b8", deco: "crown" },
];

/** Duvar, zemin ve süsler; oyun başlamadan bir kez çizilir. */
export function drawRoom(ctx: Ctx, w: number, h: number, room: Room, unit: number) {
  const floorAt = h * 0.86;
  ctx.fillStyle = fade(ctx, 0, floorAt, ...room.wall);
  ctx.fillRect(0, 0, w, floorAt);
  ctx.strokeStyle = room.line;
  ctx.globalAlpha = 0.32;
  ctx.lineWidth = unit * 0.025;
  const tile = unit * 0.42;
  for (let row = 0; row * tile < floorAt; row++) {
    ctx.strokeRect(-1, row * tile, w + 2, tile);
    for (let x = row % 2 ? 0 : -tile; x < w; x += tile * 2) ctx.strokeRect(x + tile, row * tile, tile * 2, tile);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = fade(ctx, floorAt, h, ...room.floor);
  ctx.fillRect(0, floorAt, w, h - floorAt);
  ctx.fillStyle = "rgb(255 255 255 / 0.35)";
  ctx.fillRect(0, floorAt, w, unit * 0.05);

  // Süsler, klozetlerin arasındaki boşluklarda durur.
  for (const [x, y, s] of [[0.33, 0.25, 0.9], [0.67, 0.25, 0.8], [0.33, 0.55, 0.8], [0.67, 0.55, 0.9]] as const) {
    ctx.save();
    ctx.translate(w * x, h * y);
    ctx.scale(unit * 0.16 * s, unit * 0.16 * s);
    ctx.globalAlpha = 0.75;
    if (room.deco === "mirror") for (const [bx, by, r] of [[0, 0, 0.8], [0.9, -0.8, 0.45], [-0.6, -1.1, 0.35]]) {
      circle(ctx, bx, by, r, "rgb(255 255 255 / 0.55)");
      circle(ctx, bx - r * 0.35, by - r * 0.35, r * 0.25, "#ffffff");
    }
    if (room.deco === "porthole") {
      circle(ctx, 0, 0, 1.1, "#ffd166");
      circle(ctx, 0, 0, 0.82, "#4fc3f7");
      path(ctx, "M-.8 .15Q-.4 -.1 0 .15T.8 .15Q.7 .82 0 .82T-.8 .15Z", "#1f7fc4");
    }
    if (room.deco === "pipes") {
      star(ctx, 0, 0, 0.8, "#fff27a", 4, 0.3);
      circle(ctx, 0.9, 0.9, 0.18, "#ffffff");
      circle(ctx, -0.9, -0.7, 0.14, "#ffffff");
    }
    if (room.deco === "leaf") {
      path(ctx, "M0 1Q-1.4 .2 0 -1.2Q1.4 .2 0 1Z", "#2f8f47");
      path(ctx, "M0 1V-.7M0 .4L.5 0M0 .1L-.5 -.3", "#a6e07a", 0.1);
    }
    if (room.deco === "crown") path(ctx, "M-1 .6L-1.1 -.7L-.45 -.1L0 -1L.45 -.1L1.1 -.7L1 .6Z", "#ffd166");
    ctx.restore();
  }
}

/** Klozetin arkası: rezervuar, kapak ve delik. (0, 0) deliğin ortasıdır. */
export function drawToiletBack(ctx: Ctx, room: Room) {
  oval(ctx, 0, 0.44, 0.36, 0.07, "rgb(0 0 0 / 0.22)");
  box(ctx, -0.27, -0.5, 0.54, 0.46, 0.06, room.bowl[1]);
  box(ctx, -0.27, -0.5, 0.48, 0.44, 0.06, room.bowl[0]);
  path(ctx, "M-.2 -.4V-.16", "rgb(255 255 255 / 0.7)", 0.03);
  box(ctx, -0.31, -0.56, 0.62, 0.11, 0.05, room.seat);
  box(ctx, -0.31, -0.49, 0.62, 0.04, 0.02, "rgb(0 0 0 / 0.14)");
  box(ctx, -0.05, -0.61, 0.1, 0.06, 0.03, "#ffc928");
  oval(ctx, 0, 0, 0.42, 0.17, "rgb(0 0 0 / 0.2)");
  oval(ctx, 0, -0.02, 0.42, 0.17, room.seat);
  oval(ctx, 0, 0, 0.32, 0.115, "#16324f");
  oval(ctx, 0, 0.03, 0.29, 0.085, room.water);
  oval(ctx, -0.1, 0.02, 0.09, 0.02, "rgb(255 255 255 / 0.55)");
}

/** Klozetin önü; canavarın alt kısmını örter. */
export function drawToiletFront(ctx: Ctx, room: Room) {
  ctx.fillStyle = fade(ctx, 0, 0.45, ...room.bowl);
  ctx.fill(new Path2D("M-.41 0Q-.4 .27 -.2 .32L-.24 .45H.24L.2 .32Q.4 .27 .41 0A.41 .15 0 0 1 -.41 0Z"));
  path(ctx, "M-.32 .15Q-.29 .23 -.2 .26", "rgb(255 255 255 / 0.8)", 0.035);
  ctx.fillStyle = room.seat;
  ctx.fill(new Path2D("M-.42 -.02A.42 .17 0 0 0 .42 -.02L.32 0A.32 .115 0 0 1 -.32 0Z"));
  path(ctx, "M-.4 .04A.42 .17 0 0 0 .4 .04", "rgb(0 0 0 / 0.16)", 0.02);
}

const SLIMES = [
  { body: "#7bd84a", dark: "#4fa82b" },
  { body: "#b06be8", dark: "#7d3fb5" },
  { body: "#ffa53d", dark: "#db7413" },
  { body: "#41cfc4", dark: "#1f9a95" },
];

export const colorsOf = (kind: Kind, look: number): string[] =>
  kind === "runner" ? ["#ff5f9e", "#ffc1da"]
  : kind === "roll" ? ["#ffc928", "#fff3b0"]
  : kind === "duck" ? ["#ffd93b", "#ffffff"]
  : kind === "heart" ? ["#ff4d6a", "#ffffff"]
  : kind === "boss" ? ["#8b5a34", "#c98b4c", "#7bd84a"]
  : [SLIMES[look].body, SLIMES[look].dark];

/** Canavarlar: genişlik 0.6, yükseklik 0.72; (0, 0) alt kenarın ortasıdır. */
export function drawCritter(ctx: Ctx, kind: Kind, look: number, hurt: boolean) {
  if (kind === "roll") return drawRoll(ctx);
  if (kind === "duck") return drawDuck(ctx, hurt);
  if (kind === "heart") {
    path(ctx, heart(0, -0.36, 0.25), "#ff4d6a");
    path(ctx, heart(0, -0.36, 0.25), "#ffffff", 0.035);
    path(ctx, "M-.2 -.44Q-.19 -.52 -.11 -.53", "#ffd0d8", 0.05);
    return;
  }
  const { body, dark } = kind === "runner" ? { body: "#ff5f9e", dark: "#cc2f70" } : kind === "boss" ? { body: "#a8683a", dark: "#75431f" } : SLIMES[look];
  // Kollar
  path(ctx, hurt ? "M-.22 -.25L-.31 -.42M.22 -.25L.31 -.42" : "M-.22 -.22Q-.33 -.2 -.31 -.34M.22 -.22Q.33 -.2 .31 -.34", dark, 0.075);
  ctx.fillStyle = fade(ctx, -0.62, 0, body, body, dark);
  if (kind === "runner") {
    ctx.fill(new Path2D("M-.23 0V-.4Q-.24 -.5 -.15 -.66Q-.06 -.55 0 -.7Q.06 -.55 .15 -.66Q.24 -.5 .23 -.4V0Z"));
  } else if (kind === "boss") {
    ctx.fill(new Path2D("M-.29 0Q-.34 -.2 -.23 -.26Q-.28 -.42 -.13 -.45Q-.15 -.6 .06 -.7Q.03 -.6 .1 -.56Q.2 -.5 .14 -.44Q.29 -.4 .23 -.26Q.34 -.2 .29 0Z"));
    path(ctx, "M-.2 -.24Q0 -.18 .2 -.26M-.11 -.44Q.02 -.4 .12 -.45", "rgb(0 0 0 / 0.16)", 0.03);
  } else {
    ctx.fill(new Path2D("M-.26 0Q-.29 -.6 0 -.6Q.29 -.6 .26 0Z"));
    path(ctx, "M-.17 -.5Q-.2 -.68 -.12 -.7M.14 -.52Q.2 -.68 .13 -.72", body, 0.06);
    circle(ctx, -0.115, -0.69, 0.045, dark);
    circle(ctx, 0.13, -0.7, 0.045, dark);
    for (const [x, y, r] of [[-0.17, -0.12, 0.035], [0.18, -0.2, 0.028], [0.14, -0.08, 0.022]]) circle(ctx, x, y, r, dark);
  }
  oval(ctx, -0.13, -0.5, 0.045, 0.03, "rgb(255 255 255 / 0.65)", -0.5);

  if (hurt) {
    path(ctx, "M-.17 -.43L-.06 -.33M-.06 -.43L-.17 -.33M.06 -.43L.17 -.33M.17 -.43L.06 -.33", "#2a1a3e", 0.035);
    path(ctx, "M-.12 -.17Q-.06 -.24 0 -.17T.12 -.17", "#2a1a3e", 0.035);
  } else {
    const eyes = kind === "slime" ? [[1, 0.13], [2, 0.09], [3, 0.075], [2, 0.09]][look] : [2, 0.1];
    for (let i = 0; i < eyes[0]; i++) eye(ctx, (i - (eyes[0] - 1) / 2) * eyes[1] * 2.05, -0.37 - (eyes[0] === 3 && i === 1 ? 0.05 : 0), eyes[1], 0, 0.3);
    if (kind === "boss" || kind === "runner") path(ctx, "M-.23 -.5L-.05 -.44M.23 -.5L.05 -.44", dark, 0.045);
    path(ctx, "M-.15 -.23Q0 -.19 .15 -.23Q.13 -.06 0 -.06T-.15 -.23Z", "#3b1030");
    path(ctx, "M-.1 -.222L-.065 -.16L-.03 -.212ZM.03 -.212L.065 -.16L.1 -.222Z", "#ffffff");
    path(ctx, "M-.06 -.08Q0 -.14 .07 -.08Q0 -.05 -.06 -.08Z", "#ff7b8f");
  }
  if (kind === "bucket") {
    path(ctx, "M-.25 -.48L-.19 -.76H.19L.25 -.48Q0 -.42 -.25 -.48Z", "#e8433c");
    path(ctx, "M-.25 -.48Q0 -.42 .25 -.48", "#a92620", 0.045);
    path(ctx, "M-.14 -.7L-.17 -.54", "#ff9b8f", 0.04);
  }
  if (kind === "boss") {
    path(ctx, "M-.16 -.56L-.2 -.76L-.08 -.67L.02 -.8L.11 -.67L.24 -.74L.18 -.55Z", "#ffc928");
    circle(ctx, 0.02, -0.63, 0.03, "#e8433c");
  }
  // Başındaki tuvalet kâğıdı
  if (kind === "slime" && look % 2 === 1) path(ctx, "M-.14 -.57Q.02 -.66 .17 -.55L.24 -.36L.15 -.38L.12 -.5Q0 -.55 -.12 -.5Z", "#ffffff");
}

function drawRoll(ctx: Ctx) {
  path(ctx, "M-.2 -.5V-.1A.2 .08 0 0 0 .2 -.1V-.5Z", "#ffc928");
  path(ctx, "M.2 -.45V0L.27 -.05L.32 0V-.4Z", "#ffde6b");
  path(ctx, "M-.12 -.38V-.12M.02 -.36V-.1", "#e8a400", 0.025);
  oval(ctx, 0, -0.5, 0.2, 0.08, "#fff3b0");
  oval(ctx, 0, -0.5, 0.08, 0.032, "#a8683a");
  star(ctx, 0.02, -0.25, 0.09, "#ffffff");
}

function drawDuck(ctx: Ctx, hurt: boolean) {
  oval(ctx, 0, -0.16, 0.27, 0.18, "#ffd93b");
  circle(ctx, 0, -0.42, 0.19, "#ffd93b");
  path(ctx, "M-.03 -.6Q-.02 -.72 .08 -.7Q.03 -.66 .05 -.6Z", "#ffd93b");
  oval(ctx, -0.17, -0.15, 0.09, 0.12, "#f2b705", 0.4);
  oval(ctx, 0.17, -0.15, 0.09, 0.12, "#f2b705", -0.4);
  if (hurt) path(ctx, "M-.13 -.5L-.05 -.43M-.05 -.5L-.13 -.43M.05 -.5L.13 -.43M.13 -.5L.05 -.43", "#2a1a3e", 0.03);
  else {
    eye(ctx, -0.085, -0.46, 0.055);
    eye(ctx, 0.085, -0.46, 0.055);
  }
  oval(ctx, 0, -0.36, 0.11, 0.05, "#ff8a1f");
  path(ctx, "M-.1 -.36Q0 -.33 .1 -.36", "#c75b00", 0.018);
}

/** Lavabo pompası; (0, 0) lastiğin alt kenarıdır. */
export function drawPlunger(ctx: Ctx) {
  box(ctx, -0.035, -0.85, 0.07, 0.62, 0.03, "#d9a05b");
  box(ctx, -0.035, -0.85, 0.025, 0.62, 0.012, "#f2c88b");
  path(ctx, "M-.24 0Q-.24 -.28 0 -.3Q.24 -.28 .24 0Q0 .07 -.24 0Z", "#d8322c");
  path(ctx, "M-.24 0Q0 .07 .24 0", "#8f1c18", 0.05);
  path(ctx, "M-.15 -.08Q-.14 -.2 -.05 -.23", "#ff8f86", 0.04);
}

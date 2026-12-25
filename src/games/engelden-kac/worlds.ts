import type { ObstacleKind } from "./rules";

type Ctx = CanvasRenderingContext2D;
type Deco = "tree" | "palm" | "pine" | "candy" | "glow";
export type World = {
  name: string;
  sky: [string, string];
  /** Güneş veya ay */
  orb: string;
  stars?: boolean;
  far: string;
  near: string;
  deco: Deco;
  leaf: [string, string];
  grass: [string, string];
  soil: [string, string];
  /** Havada uçuşan taneler */
  air: string;
  airFalls: boolean;
};

/** Koşarken sırayla geçilen dünyalar. */
export const worlds: World[] = [
  { name: "Çayır", sky: ["#4fb8ff", "#d8f4ff"], orb: "#ffe066", far: "#9adf9a", near: "#6cc970", deco: "tree", leaf: ["#3aa857", "#5cc46b"], grass: ["#7bd957", "#57b83a"], soil: ["#b9773f", "#97592b"], air: "#ffffff", airFalls: false },
  { name: "Kumsal", sky: ["#ff8a5c", "#ffe3a3"], orb: "#fff1b8", far: "#f2a65e", near: "#e58a4e", deco: "palm", leaf: ["#2f9e6b", "#49c186"], grass: ["#ffe08a", "#f4c55c"], soil: ["#e0a050", "#c07d35"], air: "#fff3c4", airFalls: false },
  { name: "Karlı Orman", sky: ["#7fb2ea", "#eef7ff"], orb: "#ffffff", far: "#c9dff5", near: "#a7c8ea", deco: "pine", leaf: ["#2f7f78", "#ffffff"], grass: ["#ffffff", "#d5e8fa"], soil: ["#8fb0d3", "#6f93ba"], air: "#ffffff", airFalls: true },
  { name: "Şeker Diyarı", sky: ["#ff9fd0", "#fff0c9"], orb: "#fff7d6", far: "#ffc4e1", near: "#ff9fcf", deco: "candy", leaf: ["#e8433c", "#ffffff"], grass: ["#fff6fb", "#ff86b8"], soil: ["#a8623f", "#86482b"], air: "#fff27a", airFalls: true },
  { name: "Gece Ormanı", sky: ["#171b4d", "#5a4a9c"], orb: "#fdf6d8", stars: true, far: "#3b3a80", near: "#2b2d68", deco: "glow", leaf: ["#8a55d7", "#6ff0d0"], grass: ["#3fae8c", "#2a7f6a"], soil: ["#3d3266", "#2c2450"], air: "#c9ff7a", airFalls: false },
];

const circle = (ctx: Ctx, x: number, y: number, r: number, color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};
const box = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};
const shape = (ctx: Ctx, color: string, points: [number, number][]) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
};

export function drawSkyBackdrop(ctx: Ctx, w: number, h: number, world: World, unit: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.8);
  sky.addColorStop(0, world.sky[0]);
  sky.addColorStop(1, world.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  if (world.stars) for (let i = 0; i < 46; i++) circle(ctx, ((i * 137) % 100) * w * 0.01, ((i * 61) % 60) * h * 0.01, unit * (i % 5 === 0 ? 0.07 : 0.04), "#ffffff");
  const [x, y, r] = [w * 0.78, h * 0.24, unit * 1.15];
  ctx.globalAlpha = 0.2;
  circle(ctx, x, y, r * 1.7, world.orb);
  circle(ctx, x, y, r * 1.35, world.orb);
  ctx.globalAlpha = 1;
  circle(ctx, x, y, r, world.orb);
}

export function drawClouds(ctx: Ctx, w: number, h: number, world: World, unit: number) {
  ctx.globalAlpha = world.stars ? 0.16 : 0.8;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  for (const [x, y, s] of [[0.14, 0.3, 1], [0.48, 0.68, 0.75], [0.82, 0.42, 1.2]]) {
    const [cx, cy, r] = [x * w, y * h, unit * 0.55 * s];
    for (const [dx, dy, size] of [[-1.2, 0.1, 0.75], [0, -0.35, 1.15], [1.2, 0.05, 0.85]]) {
      ctx.moveTo(cx + (dx + size) * r, cy + dy * r);
      ctx.arc(cx + dx * r, cy + dy * r, size * r, 0, Math.PI * 2);
    }
    ctx.roundRect(cx - 1.9 * r, cy, 3.9 * r, 0.9 * r, 0.45 * r);
  }
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** Yan yana dizilince eki görünmeyen tepe ve süs şeridi. */
export function drawHills(ctx: Ctx, w: number, h: number, world: World, unit: number, near: boolean) {
  const color = near ? world.near : world.far;
  const top = (x: number) => {
    const t = (x / w) * Math.PI * 2;
    return h * (near ? 0.7 : 0.42) - (Math.sin(t * 2 + 1) * 0.6 + Math.sin(t * (near ? 5 : 3)) * 0.4) * h * (near ? 0.08 : 0.16);
  };
  const deco = near ? 7 : 9;
  for (let i = 0; i < deco; i++) {
    const x = ((i + 0.5 + ((i * 37) % 10) / 24) * w) / deco;
    const size = unit * (near ? 1.3 : 0.75) * (0.8 + ((i * 53) % 10) / 22);
    // Kenardaki süs iki uca da çizilir.
    for (const shift of [-w, 0, w]) drawDeco(ctx, x + shift, top(x) + size * 0.15, size, world, near ? 1 : 0.45);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += w / 90) ctx.lineTo(x, top(x));
  ctx.lineTo(w, top(w));
  ctx.lineTo(w, h);
  ctx.fill();
}

function drawDeco(ctx: Ctx, x: number, y: number, s: number, { deco, leaf }: World, alpha: number) {
  ctx.globalAlpha = alpha;
  if (deco === "tree") {
    box(ctx, x - s * 0.09, y - s * 0.8, s * 0.18, s * 0.9, s * 0.05, "#8b5a34");
    circle(ctx, x, y - s * 1.2, s * 0.55, leaf[0]);
    circle(ctx, x - s * 0.4, y - s * 0.92, s * 0.38, leaf[0]);
    circle(ctx, x + s * 0.4, y - s * 0.92, s * 0.38, leaf[0]);
    circle(ctx, x - s * 0.15, y - s * 1.35, s * 0.28, leaf[1]);
  } else if (deco === "palm") {
    shape(ctx, "#a8703c", [[x - s * 0.1, y], [x + s * 0.12, y], [x + s * 0.3, y - s * 1.5], [x + s * 0.18, y - s * 1.5]]);
    for (const [dx, dy] of [[-0.8, 0.15], [-0.6, -0.35], [0, -0.5], [0.6, -0.35], [0.8, 0.15]]) {
      ctx.strokeStyle = dy < -0.4 ? leaf[1] : leaf[0];
      ctx.lineWidth = s * 0.17;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x + s * 0.24, y - s * 1.5);
      ctx.quadraticCurveTo(x + s * (0.24 + dx * 0.6), y - s * (1.75 - dy * 0.3), x + s * (0.24 + dx), y - s * (1.5 - dy));
      ctx.stroke();
    }
    circle(ctx, x + s * 0.16, y - s * 1.42, s * 0.1, "#7a4a22");
  } else if (deco === "pine") {
    box(ctx, x - s * 0.08, y - s * 0.3, s * 0.16, s * 0.4, 0, "#7a5136");
    for (let i = 0; i < 3; i++) {
      const [base, half] = [y - s * (0.2 + i * 0.45), s * (0.6 - i * 0.14)];
      shape(ctx, leaf[0], [[x - half, base], [x + half, base], [x, base - s * 0.75]]);
      shape(ctx, leaf[1], [[x - half * 0.42, base - s * 0.435], [x + half * 0.42, base - s * 0.435], [x, base - s * 0.75]]);
    }
  } else if (deco === "candy") {
    box(ctx, x - s * 0.05, y - s * 1.1, s * 0.1, s * 1.2, s * 0.03, "#ffffff");
    circle(ctx, x, y - s * 1.35, s * 0.46, leaf[0]);
    ctx.strokeStyle = leaf[1];
    ctx.lineWidth = s * 0.1;
    ctx.beginPath();
    for (let a = 0; a < 13; a += 0.3) ctx.lineTo(x + Math.cos(a) * a * s * 0.03, y - s * 1.35 + Math.sin(a) * a * s * 0.03);
    ctx.stroke();
  } else {
    box(ctx, x - s * 0.12, y - s * 0.7, s * 0.24, s * 0.8, s * 0.1, "#cbb8f2");
    ctx.fillStyle = leaf[0];
    ctx.beginPath();
    ctx.ellipse(x, y - s * 0.7, s * 0.6, s * 0.52, 0, Math.PI, 0);
    ctx.fill();
    for (const [dx, dy, r] of [[-0.3, 0.9, 0.09], [0.05, 1.05, 0.11], [0.33, 0.86, 0.07]]) circle(ctx, x + dx * s, y - dy * s, r * s, leaf[1]);
  }
  ctx.globalAlpha = 1;
}

export function drawGround(ctx: Ctx, w: number, h: number, world: World, unit: number) {
  ctx.fillStyle = world.soil[0];
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = world.soil[1];
  ctx.fillRect(0, unit * 1.5, w, h);
  const count = Math.round(w / unit);
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) * w) / count;
    circle(ctx, x, unit * (0.95 + ((i * 7) % 5) * 0.32), unit * (0.08 + ((i * 3) % 4) * 0.03), i % 2 ? world.soil[1] : world.soil[0]);
  }
  ctx.fillStyle = world.grass[1];
  ctx.fillRect(0, 0, w, unit * 0.42);
  for (let i = 0; i < count; i++) circle(ctx, ((i + 0.5) * w) / count, unit * 0.4, (w / count) * 0.52, world.grass[1]);
  ctx.fillStyle = world.grass[0];
  ctx.fillRect(0, 0, w, unit * 0.24);
}

/** Engel, tabanı (0, 0) sol alt köşede olacak şekilde birim ölçüyle çizilir. */
export function drawObstacle(ctx: Ctx, kind: ObstacleKind) {
  const dark = "rgb(0 0 0 / 0.18)";
  if (kind === "log") {
    box(ctx, 0, -0.78, 0.9, 0.78, 0.12, "#a8683a");
    box(ctx, 0, -0.78, 0.9, 0.2, 0.1, "#e6b980");
    ctx.strokeStyle = "#a8683a";
    ctx.lineWidth = 0.04;
    ctx.beginPath();
    ctx.ellipse(0.45, -0.68, 0.26, 0.05, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (const x of [0.2, 0.46, 0.7]) box(ctx, x, -0.48, 0.05, 0.34, 0.02, dark);
    circle(ctx, 0.05, -0.2, 0.13, "#5cc46b");
    circle(ctx, 0.84, -0.12, 0.12, "#5cc46b");
  } else if (kind === "rock") {
    shape(ctx, "#8c96a8", [[-0.05, 0], [0.02, -0.7], [0.3, -1.18], [0.72, -1.3], [1.08, -0.86], [1.25, 0]]);
    shape(ctx, "#b3bccb", [[0.02, -0.7], [0.3, -1.18], [0.72, -1.3], [0.55, -0.82], [0.2, -0.6]]);
    shape(ctx, "#717b8f", [[1.08, -0.86], [1.25, 0], [0.7, 0], [0.8, -0.5]]);
    circle(ctx, 0.42, -0.42, 0.07, "#717b8f");
  } else if (kind === "hedge") {
    for (let i = 0; i < 6; i++) circle(ctx, 0.22 + i * 0.392, -0.3, 0.28, i % 2 ? "#3aa857" : "#2f9149");
    box(ctx, 0, -0.32, 2.4, 0.32, 0.1, "#2f9149");
    for (let i = 0; i < 5; i++) {
      const [x, y] = [0.3 + i * 0.45, -0.34 + (i % 2) * 0.14];
      for (let k = 0; k < 5; k++) circle(ctx, x + Math.cos(k * 1.257) * 0.075, y + Math.sin(k * 1.257) * 0.075, 0.055, ["#ff86b8", "#ffffff", "#ffc928"][i % 3]);
      circle(ctx, x, y, 0.045, "#ff9440");
    }
  } else if (kind === "cactus") {
    ctx.strokeStyle = "#2f9149";
    ctx.lineWidth = 0.24;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0.3, -0.9);
    ctx.lineTo(-0.1, -0.95);
    ctx.lineTo(-0.1, -1.45);
    ctx.moveTo(0.3, -1.25);
    ctx.lineTo(0.7, -1.3);
    ctx.lineTo(0.7, -1.8);
    ctx.stroke();
    box(ctx, 0.04, -2.5, 0.52, 2.5, 0.26, "#3aa857");
    box(ctx, 0.14, -2.3, 0.08, 2.2, 0.04, "#6fd487");
    for (let i = 0; i < 6; i++) box(ctx, i % 2 ? 0.44 : 0.3, -2.1 + i * 0.34, 0.03, 0.12, 0, "#ffffff");
    for (let k = 0; k < 5; k++) circle(ctx, 0.3 + Math.cos(k * 1.257) * 0.12, -2.46 + Math.sin(k * 1.257) * 0.12, 0.09, "#ff86b8");
    circle(ctx, 0.3, -2.46, 0.07, "#ffc928");
  } else {
    // Kovan, tabanı aşağıda sallanır; ipi sahne çizer.
    [[0.62, 0.3], [0.9, 0.34], [1.1, 0.34], [1.18, 0.34], [1, 0.34]].forEach(([w, h], i) => box(ctx, 0.65 - w / 2, -1.6 + i * 0.31, w, h, 0.16, i % 2 ? "#ffb52e" : "#ffc94d"));
    circle(ctx, 0.65, -0.42, 0.19, "#6b3f16");
    box(ctx, 0.22, -1.2, 0.1, 0.7, 0.05, "rgb(255 255 255 / 0.4)");
  }
}

export function drawBee(ctx: Ctx) {
  ctx.globalAlpha = 0.8;
  circle(ctx, -0.04, -0.17, 0.12, "#e8f8ff");
  circle(ctx, 0.1, -0.17, 0.1, "#e8f8ff");
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffc928";
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.22, 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  box(ctx, -0.09, -0.14, 0.06, 0.28, 0.02, "#2a1a3e");
  box(ctx, 0.04, -0.14, 0.06, 0.28, 0.02, "#2a1a3e");
  circle(ctx, 0.15, -0.03, 0.03, "#2a1a3e");
}

export function drawCoin(ctx: Ctx) {
  circle(ctx, 0, 0, 0.36, "#d98f00");
  circle(ctx, 0, -0.02, 0.33, "#ffc928");
  circle(ctx, 0, 0, 0.24, "#ffde6b");
  box(ctx, -0.045, -0.13, 0.09, 0.26, 0.04, "#d98f00");
  circle(ctx, -0.14, -0.17, 0.06, "#ffffff");
}

export function drawPower(ctx: Ctx, kind: "shield" | "magnet") {
  circle(ctx, 0, 0, 0.62, "rgb(255 255 255 / 0.45)");
  circle(ctx, 0, 0, 0.52, kind === "shield" ? "#37c0d0" : "#8a55d7");
  circle(ctx, -0.2, -0.24, 0.1, "rgb(255 255 255 / 0.7)");
  if (kind === "shield") {
    shape(ctx, "#ffffff", [[0, -0.32], [0.26, -0.2], [0.22, 0.12], [0, 0.32], [-0.22, 0.12], [-0.26, -0.2]]);
    shape(ctx, "#ffc928", [[0, -0.2], [0.15, -0.12], [0.13, 0.07], [0, 0.2], [-0.13, 0.07], [-0.15, -0.12]]);
    return;
  }
  ctx.lineWidth = 0.15;
  ctx.strokeStyle = "#ff5a4d";
  ctx.beginPath();
  ctx.moveTo(-0.18, 0.18);
  ctx.lineTo(-0.18, -0.05);
  ctx.arc(0, -0.05, 0.18, Math.PI, 0);
  ctx.lineTo(0.18, 0.18);
  ctx.stroke();
  box(ctx, -0.255, 0.12, 0.15, 0.13, 0, "#ffffff");
  box(ctx, 0.105, 0.12, 0.15, 0.13, 0, "#ffffff");
}

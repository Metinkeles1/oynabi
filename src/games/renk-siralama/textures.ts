import type * as Phaser from "phaser";
import { marbles } from "./marbles";
import { CAPACITY } from "./rules";

type Ctx = CanvasRenderingContext2D;
export type Theme = { ink: string; glass: string; accent: string };

export const ballKey = (color: number) => `ball-${color}`;

/** Ölçüler bilye çapı cinsindendir. */
export const TUBE = { width: 1.22, height: CAPACITY + 0.35, floor: 0.11, pad: 0.2 };
export const CORK = { width: 1.1, height: 0.62 };

/** Dokuyu çizer; ekran veya tema değişince aynı adla yeniden çizer. */
function paint(
  textures: Phaser.Textures.TextureManager, key: string, width: number, height: number, draw: (ctx: Ctx) => void,
) {
  if (textures.exists(key)) textures.remove(key);
  const texture = textures.createCanvas(key, Math.max(2, Math.ceil(width)), Math.max(2, Math.ceil(height)));
  if (!texture) return;
  draw(texture.getContext());
  texture.refresh();
}

function drawBall(ctx: Ctx, size: number, index: number) {
  const { color, mark, path } = marbles[index];
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 2, size / 2);
  ctx.beginPath();
  ctx.arc(0, 0, 0.97, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  const shade = ctx.createRadialGradient(-0.3, -0.4, 0.1, 0, 0, 1);
  shade.addColorStop(0, "rgb(255 255 255 / 0.32)");
  shade.addColorStop(0.5, "rgb(255 255 255 / 0)");
  shade.addColorStop(0.72, "rgb(0 0 0 / 0)");
  shade.addColorStop(1, "rgb(0 0 0 / 0.34)");
  ctx.fillStyle = shade;
  ctx.fill();

  ctx.fillStyle = mark;
  ctx.fill(new Path2D(path));

  ctx.beginPath();
  ctx.ellipse(-0.42, -0.6, 0.26, 0.13, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = "rgb(255 255 255 / 0.75)";
  ctx.fill();
}

function tubePath(ctx: Ctx) {
  const half = TUBE.width / 2;
  const bottom = TUBE.height + TUBE.floor;
  ctx.beginPath();
  ctx.moveTo(-half, 0);
  ctx.lineTo(-half, bottom - half);
  ctx.arc(0, bottom - half, half, Math.PI, 0, true);
  ctx.lineTo(half, 0);
}

function drawTube(ctx: Ctx, ball: number, line: string, lineWidth: number, glass: string) {
  ctx.scale(ball, ball);
  ctx.translate(TUBE.width / 2 + TUBE.pad, TUBE.pad);
  tubePath(ctx);
  ctx.fillStyle = glass;
  ctx.fill();
  const depth = ctx.createLinearGradient(-TUBE.width / 2, 0, TUBE.width / 2, 0);
  depth.addColorStop(0, "rgb(24 34 48 / 0.2)");
  depth.addColorStop(0.25, "rgb(24 34 48 / 0)");
  depth.addColorStop(0.75, "rgb(24 34 48 / 0)");
  depth.addColorStop(1, "rgb(24 34 48 / 0.26)");
  ctx.fillStyle = depth;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.strokeStyle = line;
  ctx.stroke();
  // Dudak
  ctx.beginPath();
  ctx.moveTo(-TUBE.width / 2 - 0.08, 0);
  ctx.lineTo(-TUBE.width / 2 + 0.02, 0);
  ctx.moveTo(TUBE.width / 2 - 0.02, 0);
  ctx.lineTo(TUBE.width / 2 + 0.08, 0);
  ctx.lineWidth = lineWidth * 1.8;
  ctx.stroke();
}

/** Bilyelerin önünde duran cam yansıması. */
function drawReflection(ctx: Ctx, ball: number) {
  ctx.scale(ball, ball);
  ctx.translate(TUBE.width / 2 + TUBE.pad, TUBE.pad);
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgb(255 255 255 / 0.5)";
  ctx.lineWidth = 0.08;
  ctx.beginPath();
  ctx.moveTo(-0.49, 0.3);
  ctx.lineTo(-0.49, TUBE.height - 0.75);
  ctx.stroke();
  ctx.strokeStyle = "rgb(255 255 255 / 0.28)";
  ctx.lineWidth = 0.05;
  ctx.beginPath();
  ctx.moveTo(0.5, 0.3);
  ctx.lineTo(0.5, 1.5);
  ctx.stroke();
}

function drawCork(ctx: Ctx, ball: number) {
  ctx.scale(ball, ball);
  const { width, height } = CORK;
  ctx.beginPath();
  ctx.moveTo(0.02, 0.06);
  ctx.quadraticCurveTo(width / 2, -0.04, width - 0.02, 0.06);
  ctx.lineTo(width - 0.1, height - 0.02);
  ctx.lineTo(0.1, height - 0.02);
  ctx.closePath();
  const wood = ctx.createLinearGradient(0, 0, width, 0);
  wood.addColorStop(0, "#a8713f");
  wood.addColorStop(0.35, "#d9a56c");
  wood.addColorStop(1, "#935f32");
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.fillStyle = "rgb(90 52 22 / 0.45)";
  for (const [x, y] of [[0.3, 0.2], [0.62, 0.32], [0.82, 0.16], [0.45, 0.44], [0.74, 0.47]]) {
    ctx.fillRect(x, y, 0.07, 0.035);
  }
}

function drawArrow(ctx: Ctx, ball: number, color: string) {
  ctx.scale(ball, ball);
  ctx.beginPath();
  ctx.moveTo(0.28, 0.04);
  ctx.lineTo(0.52, 0.04);
  ctx.lineTo(0.52, 0.36);
  ctx.lineTo(0.76, 0.36);
  ctx.lineTo(0.4, 0.78);
  ctx.lineTo(0.04, 0.36);
  ctx.lineTo(0.28, 0.36);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawTextures(textures: Phaser.Textures.TextureManager, ball: number, theme: Theme) {
  const tubeWidth = ball * (TUBE.width + TUBE.pad * 2);
  const tubeHeight = ball * (TUBE.height + TUBE.floor + TUBE.pad * 2);
  marbles.forEach((_, index) => {
    const size = Math.max(2, Math.ceil(ball));
    paint(textures, ballKey(index), size, size, (ctx) => drawBall(ctx, size, index));
  });
  paint(textures, "tube", tubeWidth, tubeHeight, (ctx) => drawTube(ctx, ball, theme.ink, 0.055, theme.glass));
  paint(textures, "tube-selected", tubeWidth, tubeHeight, (ctx) =>
    drawTube(ctx, ball, theme.accent, 0.11, theme.glass),
  );
  paint(textures, "reflection", tubeWidth, tubeHeight, (ctx) => drawReflection(ctx, ball));
  paint(textures, "cork", ball * CORK.width, ball * CORK.height, (ctx) => drawCork(ctx, ball));
  paint(textures, "arrow", ball * 0.8, ball * 0.8, (ctx) => drawArrow(ctx, ball, theme.accent));
}

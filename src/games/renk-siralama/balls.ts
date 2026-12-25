import type * as Phaser from "phaser";

/** Her rengin ayrı sembolü vardır; oyun renk ayırt etmeden de oynanır. */
const BALLS = [
  { color: "#c2302a", mark: "#ffffff", symbol: triangle },
  { color: "#1d5fae", mark: "#ffffff", symbol: square },
  { color: "#f2bc1f", mark: "#182230", symbol: star },
  { color: "#2b8a52", mark: "#ffffff", symbol: plus },
  { color: "#7a48b0", mark: "#ffffff", symbol: ring },
  { color: "#f0842c", mark: "#182230", symbol: diamond },
  { color: "#45bfd1", mark: "#182230", symbol: bars },
  { color: "#f093be", mark: "#182230", symbol: heart },
];

type Ctx = CanvasRenderingContext2D;

function polygon(ctx: Ctx, points: [number, number][]) {
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.fill();
}

// Semboller, yarıçapı 1 olan bir daireye göre çizilir.
function triangle(ctx: Ctx) {
  polygon(ctx, [[0, -0.55], [0.55, 0.4], [-0.55, 0.4]]);
}
function square(ctx: Ctx) {
  ctx.fillRect(-0.4, -0.4, 0.8, 0.8);
}
function star(ctx: Ctx) {
  polygon(ctx, Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? 0.62 : 0.27;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  }));
}
function plus(ctx: Ctx) {
  ctx.fillRect(-0.52, -0.16, 1.04, 0.32);
  ctx.fillRect(-0.16, -0.52, 0.32, 1.04);
}
function ring(ctx: Ctx) {
  ctx.lineWidth = 0.24;
  ctx.beginPath();
  ctx.arc(0, 0, 0.4, 0, Math.PI * 2);
  ctx.stroke();
}
function diamond(ctx: Ctx) {
  polygon(ctx, [[0, -0.62], [0.44, 0], [0, 0.62], [-0.44, 0]]);
}
function bars(ctx: Ctx) {
  ctx.fillRect(-0.48, -0.36, 0.96, 0.26);
  ctx.fillRect(-0.48, 0.1, 0.96, 0.26);
}
function heart(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(0, 0.55);
  ctx.bezierCurveTo(-0.95, -0.1, -0.5, -0.75, 0, -0.25);
  ctx.bezierCurveTo(0.5, -0.75, 0.95, -0.1, 0, 0.55);
  ctx.fill();
}

export const ballColors = BALLS.map((ball) => Number.parseInt(ball.color.slice(1), 16));
export const ballKey = (color: number) => `ball-${color}`;

/** Bilyeleri verilen boyda çizer; ekran değişince aynı adla yeniden çizer. */
export function drawBallTextures(textures: Phaser.Textures.TextureManager, diameter: number) {
  const size = Math.max(2, Math.ceil(diameter));
  BALLS.forEach(({ color, mark, symbol }, index) => {
    if (textures.exists(ballKey(index))) textures.remove(ballKey(index));
    const texture = textures.createCanvas(ballKey(index), size, size);
    if (!texture) return;
    const ctx = texture.getContext();
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 2, size / 2);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 0.97, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mark;
    ctx.strokeStyle = mark;
    symbol(ctx);
    ctx.restore();
    texture.refresh();
  });
}

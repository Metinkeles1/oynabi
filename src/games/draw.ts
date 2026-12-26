/** Yeni oyunların ortak tuval çizimleri. */
export type Ctx = CanvasRenderingContext2D;

export const INK = "#23285c";

export function circle(ctx: Ctx, x: number, y: number, r: number, color: string) {
  oval(ctx, x, y, r, r, color);
}

export function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[], color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** SVG yolu; dolgu veya çizgi. */
export function path(ctx: Ctx, d: string, color: string, width = 0) {
  const shape = new Path2D(d);
  if (width === 0) {
    ctx.fillStyle = color;
    ctx.fill(shape);
    return;
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(shape);
}

export function star(ctx: Ctx, x: number, y: number, r: number, color: string, points = 5, inner = 0.45) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const [size, angle] = [i % 2 === 0 ? r : r * inner, (i * Math.PI) / points - Math.PI / 2];
    ctx.lineTo(x + Math.cos(angle) * size, y + Math.sin(angle) * size);
  }
  ctx.closePath();
  ctx.fill();
}

/** Yukarıdan aşağıya renk geçişi */
export function fade(ctx: Ctx, from: number, to: number, ...colors: string[]) {
  const gradient = ctx.createLinearGradient(0, from, 0, to);
  colors.forEach((color, i) => gradient.addColorStop(i / Math.max(1, colors.length - 1), color));
  return gradient;
}

/** Kocaman çizgi film gözü; bakış yönü -1 ile 1 arasındadır. */
export function eye(ctx: Ctx, x: number, y: number, r: number, lookX = 0, lookY = 0) {
  circle(ctx, x, y, r, "#ffffff");
  circle(ctx, x + lookX * r * 0.35, y + lookY * r * 0.35, r * 0.55, "#2a1a3e");
  circle(ctx, x + lookX * r * 0.35 - r * 0.2, y + lookY * r * 0.35 - r * 0.22, r * 0.18, "#ffffff");
}

export const heart = (x: number, y: number, r: number) =>
  `M${x} ${y + r}C${x - r * 1.7} ${y - r * 0.15} ${x - r * 0.9} ${y - r * 1.25} ${x} ${y - r * 0.4}C${x + r * 0.9} ${y - r * 1.25} ${x + r * 1.7} ${y - r * 0.15} ${x} ${y + r}Z`;

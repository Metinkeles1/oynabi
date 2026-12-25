type Ctx = CanvasRenderingContext2D;

const box = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[], color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};

const GLASS = "#1d3142";
const TIRE = "#141b24";

/** Üstten görünen, burnu sağa bakan araç. Uzunluğu eninin iki buçuk katını geçerse kamyon çizilir. */
export function drawTopCar(ctx: Ctx, w: number, h: number, color: string, star = false) {
  const truck = w / h > 2.5;
  const [x, y, bw, bh] = [w * 0.02, h * 0.08, w * 0.96, h * 0.84];
  for (const at of truck ? [0.1, 0.24, 0.8] : [0.16, 0.7]) {
    box(ctx, w * at, 0, h * 0.34, h, h * 0.06, TIRE);
  }
  if (truck) {
    box(ctx, x, y, bw * 0.72, bh, h * 0.07, color);
    ctx.strokeStyle = "rgb(0 0 0 / 0.18)";
    ctx.lineWidth = Math.max(1, h * 0.03);
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x + (bw * 0.72 * i) / 6, y + bh * 0.08);
      ctx.lineTo(x + (bw * 0.72 * i) / 6, y + bh * 0.92);
      ctx.stroke();
    }
    box(ctx, x + bw * 0.74, y, bw * 0.26, bh, [h * 0.08, h * 0.2, h * 0.2, h * 0.08], color);
    box(ctx, x + bw * 0.86, y + bh * 0.1, bw * 0.07, bh * 0.8, h * 0.05, GLASS);
  } else {
    box(ctx, x, y, bw, bh, [h * 0.2, h * 0.32, h * 0.32, h * 0.2], color);
    box(ctx, x + bw * 0.18, y + bh * 0.1, bw * 0.54, bh * 0.8, h * 0.18, GLASS);
    box(ctx, x + bw * 0.27, y + bh * 0.13, bw * 0.31, bh * 0.74, h * 0.12, color);
  }
  // Farlar ve üstten gelen ışık
  box(ctx, x + bw * 0.95, y + bh * 0.1, bw * 0.04, bh * 0.18, h * 0.03, "#fff3c4");
  box(ctx, x + bw * 0.95, y + bh * 0.72, bw * 0.04, bh * 0.18, h * 0.03, "#fff3c4");
  box(ctx, x + bw * 0.06, y + bh * 0.05, bw * 0.84, bh * 0.07, h * 0.03, "rgb(255 255 255 / 0.3)");
  if (star) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const radius = h * (i % 2 === 0 ? 0.23 : 0.1);
      const angle = (i * Math.PI) / 5;
      ctx.lineTo(x + bw * 0.425 + Math.cos(angle) * radius, h / 2 + Math.sin(angle) * radius);
    }
    ctx.fill();
  }
}

/** Yandan görünen gövde; tekerlekler ayrı çizilir. */
export function drawSideCar(ctx: Ctx, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(w * 0.2, h * 0.5);
  ctx.lineTo(w * 0.3, h * 0.08);
  ctx.quadraticCurveTo(w * 0.31, h * 0.02, w * 0.36, h * 0.02);
  ctx.lineTo(w * 0.58, h * 0.02);
  ctx.quadraticCurveTo(w * 0.62, h * 0.02, w * 0.65, h * 0.08);
  ctx.lineTo(w * 0.76, h * 0.46);
  ctx.closePath();
  ctx.fill();
  box(ctx, w * 0.02, h * 0.44, w * 0.96, h * 0.44, [h * 0.14, h * 0.24, h * 0.1, h * 0.1], color);
  ctx.fillStyle = GLASS;
  ctx.beginPath();
  ctx.moveTo(w * 0.27, h * 0.46);
  ctx.lineTo(w * 0.34, h * 0.12);
  ctx.lineTo(w * 0.45, h * 0.12);
  ctx.lineTo(w * 0.45, h * 0.46);
  ctx.moveTo(w * 0.49, h * 0.46);
  ctx.lineTo(w * 0.49, h * 0.12);
  ctx.lineTo(w * 0.59, h * 0.12);
  ctx.lineTo(w * 0.69, h * 0.46);
  ctx.fill();
  box(ctx, w * 0.02, h * 0.78, w * 0.96, h * 0.1, h * 0.05, "rgb(0 0 0 / 0.28)");
  box(ctx, w * 0.92, h * 0.52, w * 0.055, h * 0.13, h * 0.04, "#fff3c4");
  box(ctx, w * 0.02, h * 0.52, w * 0.035, h * 0.13, h * 0.03, "#f0842c");
  box(ctx, w * 0.06, h * 0.47, w * 0.84, h * 0.04, h * 0.02, "rgb(255 255 255 / 0.35)");
}

export function drawWheel(ctx: Ctx, size: number) {
  const r = size / 2;
  const circle = (radius: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(r, r, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  circle(r, TIRE);
  circle(r * 0.6, "#cdd8de");
  ctx.strokeStyle = "#4a5868";
  ctx.lineWidth = r * 0.16;
  for (let i = 0; i < 3; i++) {
    const [dx, dy] = [Math.cos((i * Math.PI) / 3) * r * 0.55, Math.sin((i * Math.PI) / 3) * r * 0.55];
    ctx.beginPath();
    ctx.moveTo(r - dx, r - dy);
    ctx.lineTo(r + dx, r + dy);
    ctx.stroke();
  }
  circle(r * 0.18, "#4a5868");
}

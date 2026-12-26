"use client";

import { useEffect, useRef } from "react";
import { GEM, drawCastle, drawGem, drawSpell, drawUnit, sizeOf } from "./art";
import type { Kind, Spell } from "./levels";

/** Düğmelerdeki resimler savaştaki çizimle aynıdır. */
export function Icon({ name, className }: { name: Kind | Spell | "castle" | "gem"; className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 120, 120);
    if (name === "rain" || name === "heal") {
      ctx.translate(60, 60);
      ctx.scale(46, 46);
      return drawSpell(ctx, name);
    }
    if (name === "gem") return drawGem(ctx, 60, 62, 46, GEM);
    if (name === "castle") {
      ctx.translate(60, 114);
      ctx.scale(13.5, 13.5);
      return drawCastle(ctx, 0, 0);
    }
    // Yalnızca baş ve gövde görünür; asker küçük düğmede de tanınır.
    const scale = 62 / sizeOf(name);
    ctx.translate(48, 158);
    ctx.scale(scale, scale);
    drawUnit(ctx, { side: 0, kind: name });
  }, [name]);
  return <canvas ref={ref} width={120} height={120} aria-hidden="true" className={className} />;
}

"use client";

import Link from "next/link";
import { useStars } from "@/lib/useStars";
import { StarIcon } from "./Stars";

/** Toplam yıldız; dokununca arkadaşlar albümü açılır. */
export function StarBadge() {
  const { total } = useStars();
  return (
    <Link href="/arkadaslar" className="flex min-h-11 min-w-11 items-center justify-center gap-1 font-bold" aria-label={`${total} yıldızın var. Arkadaşlarını gör`}>
      <StarIcon className="size-6" />
      <span className="tabular-nums">{total}</span>
    </Link>
  );
}

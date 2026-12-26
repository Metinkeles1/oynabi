import type { GameMeta } from "../types";

export const meyveDilimle = {
  slug: "meyve-dilimle",
  name: "Meyve Dilimle",
  title: "Meyve Dilimle: Meyve Kesme Oyunu",
  tagline: "Parmağını kaydır, meyveleri havada dilimle.",
  description:
    "Havaya fırlayan meyveleri parmağınla dilimle, tek harekette kombo yap. Soğana dokunma, ağlatır! Sonsuz oyun, üyelik yok, ücretsiz.",
  category: "refleks",
  aim: "Meyveyi kes, soğana dokunma!",
  levels: 0,
  milestones: [30, 80, 150, 250, 400, 600, 850, 1200, 1700, 2500],
  cover: "/kapaklar/meyve-dilimle.svg",
  shareImage: "/paylasim/meyve-dilimle.png",
} as const satisfies GameMeta;

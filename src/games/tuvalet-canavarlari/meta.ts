import type { GameMeta } from "../types";

export const tuvaletCanavarlari = {
  slug: "tuvalet-canavarlari",
  name: "Tuvalet Canavarları",
  title: "Tuvalet Canavarları: Komik Tuvalet Oyunu",
  tagline: "Klozetten fırlayan canavarlara pompayı indir.",
  description:
    "Klozetlerden fırlayan komik canavarlara pompayla vur, sifonu çek, dev canavarı yen. Beş farklı tuvalet, sonsuz rekor. Üyelik yok, ücretsiz.",
  category: "refleks",
  aim: "Pompala, sifonu çek!",
  levels: 0,
  milestones: [500, 1500, 3000, 5000, 8000, 12000, 18000, 26000, 38000, 55000],
  cover: "/kapaklar/tuvalet-canavarlari.svg",
  shareImage: "/paylasim/tuvalet-canavarlari.png",
} as const satisfies GameMeta;

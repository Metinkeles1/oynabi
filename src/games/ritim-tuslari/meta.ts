import type { GameMeta } from "../types";

export const ritimTuslari = {
  slug: "ritim-tuslari",
  name: "Ritim Tuşları",
  title: "Ritim Tuşları: Piyano ve Müzik Oyunu",
  tagline: "Düşen tuşlara dokun, ezgiyi kendin çal.",
  description:
    "Düşen renkli tuşlara sırayla dokun, bilinen ezgileri kendin çal. Uzun tuşları basılı tut, her turda hızlan. Üyelik yok, ücretsiz.",
  category: "muzik",
  aim: "Tuşu kaçırma, ezgiyi çal!",
  levels: 0,
  milestones: [50, 120, 250, 450, 700, 1000, 1500, 2200, 3200, 4500],
  cover: "/kapaklar/ritim-tuslari.svg",
  shareImage: "/paylasim/ritim-tuslari.png",
} as const satisfies GameMeta;

import type { GameMeta } from "../types";

export const zombiYolu = {
  slug: "zombi-yolu",
  name: "Zombi Yolu",
  title: "Zombi Yolu: Araba Geliştirme Oyunu",
  tagline: "Arabanı güçlendir, zombileri savur, daha uzağa git.",
  description:
    "Arabanla komik zombileri savur, altın topla, motoru, depoyu, kepçeyi ve turboyu güçlendir. Her denemede daha uzağa git. Üyelik yok, ücretsiz.",
  category: "araba",
  aim: "Güçlen, daha uzağa git!",
  levels: 0,
  milestones: [80, 150, 250, 350, 500, 650, 800, 1000, 1250, 1500],
  cover: "/kapaklar/zombi-yolu.svg",
  shareImage: "/paylasim/zombi-yolu.png",
} as const satisfies GameMeta;

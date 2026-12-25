import type { GameMeta } from "../types";

export const renkSiralama = {
  slug: "renk-siralama",
  name: "Renk Sıralama",
  title: "Renk Sıralama: Günlük Bilye Bulmacası",
  tagline: "Bilyeleri taşı, her tüpte tek renk kalsın.",
  description:
    "Bilyeleri tüpler arasında taşı, her tüpte tek renk bırak. Her gün herkese aynı yeni bölüm. Üyelik yok, ücretsiz.",
  category: "bulmaca",
  aim: "Her tüpte tek renk topla!",
  levels: 30,
  cover: "/kapaklar/renk-siralama.svg",
  shareImage: "/paylasim/renk-siralama.png",
} as const satisfies GameMeta;

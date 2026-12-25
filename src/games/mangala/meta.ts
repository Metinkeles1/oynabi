import type { GameMeta } from "../types";

export const mangala = {
  slug: "mangala",
  name: "Mangala",
  title: "Mangala Oyna: Bilgisayara Karşı veya İki Kişi",
  tagline: "Taşları dağıt, hazineni rakibinden çok doldur.",
  description:
    "Mangalayı Türk kurallarıyla bilgisayara karşı veya aynı telefonda iki kişi oyna. Zorluk her gün değişir. Üyelik yok, ücretsiz.",
  category: "strateji",
  aim: "Rakibinden çok taş topla!",
  levels: 12,
  cover: "/kapaklar/mangala.svg",
  shareImage: "/paylasim/mangala.png",
} as const satisfies GameMeta;

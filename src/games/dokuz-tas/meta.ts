import type { GameMeta } from "../types";

export const dokuzTas = {
  slug: "dokuz-tas",
  name: "Dokuz Taş",
  title: "Dokuz Taş Oyna: Bilgisayara Karşı veya İki Kişi",
  tagline: "Üç taşı yan yana getir, rakibin taşını al.",
  description:
    "Dokuz taşı bilgisayara karşı veya aynı telefonda iki kişi oyna. Üçlü yap, rakibin taşlarını topla. Üyelik yok, ücretsiz.",
  category: "strateji",
  aim: "Üç taşı yan yana getir!",
  levels: 12,
  cover: "/kapaklar/dokuz-tas.svg",
  shareImage: "/paylasim/dokuz-tas.png",
} as const satisfies GameMeta;

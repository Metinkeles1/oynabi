import type { GameMeta } from "../types";

export const sayiBirlestirme = {
  slug: "sayi-birlestirme",
  name: "Sayı Birleştirme",
  title: "Sayı Birleştirme: Ücretsiz Sayı Oyunu",
  tagline: "Aynı sayıları birleştir, rekorunu kır.",
  description:
    "Bilyeleri kaydır, aynı sayıları birleştir ve en yüksek skoru yap. Yer kalana kadar oyun bitmez. Üyelik yok, ücretsiz.",
  category: "bulmaca",
  aim: "Aynı sayıları birleştir!",
  levels: 0,
  milestones: [100, 300, 700, 1500, 3000, 6000, 10000, 16000, 25000, 40000],
  cover: "/kapaklar/sayi-birlestirme.svg",
  shareImage: "/paylasim/sayi-birlestirme.png",
} as const satisfies GameMeta;

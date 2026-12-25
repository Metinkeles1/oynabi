import type { GameMeta } from "../types";

export const sayiBirlestirme = {
  slug: "sayi-birlestirme",
  name: "Sayı Birleştirme",
  title: "Sayı Birleştirme: Günlük Sayı Oyunu",
  tagline: "Aynı sayıları birleştir, günün hedefine ulaş.",
  description:
    "Bilyeleri kaydır, aynı sayıları birleştir ve günün hedefine en az hamlede ulaş. Her gün aynı başlangıç herkese. Üyelik yok, ücretsiz.",
  category: "bulmaca",
  aim: "Aynı sayıları birleştir!",
  levels: 30,
  cover: "/kapaklar/sayi-birlestirme.svg",
  shareImage: "/paylasim/sayi-birlestirme.png",
} as const satisfies GameMeta;

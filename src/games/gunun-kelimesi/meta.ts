import type { GameMeta } from "../types";

export const gununKelimesi = {
  slug: "gunun-kelimesi",
  name: "Günün Kelimesi",
  title: "Günün Kelimesi: Türkçe Kelime Tahmin Oyunu",
  tagline: "Beş harfli kelimeyi altı tahminde bul.",
  description:
    "Beş harfli Türkçe kelimeyi en çok altı tahminde bul. Her gün herkese aynı yeni kelime. Üyelik yok, ücretsiz.",
  category: "kelime",
  aim: "Beş harfli gizli kelimeyi bul!",
  levels: 30,
  cover: "/kapaklar/gunun-kelimesi.svg",
  shareImage: "/paylasim/gunun-kelimesi.png",
} as const satisfies GameMeta;

import type { GameMeta } from "../types";

export const tirtilKacisi = {
  slug: "tirtil-kacisi",
  name: "Tırtıl Kaçışı",
  title: "Tırtıl Kaçışı: Günlük Kaçış Bulmacası",
  tagline: "Önü açık tırtılı bul, bahçeden çıkar, kelebek olsun.",
  description:
    "Önü açık tırtıla dokun, bahçeden çıkıp kelebek olsun. Tek dokunuşla oynanan ücretsiz kaçış bulmacası: 30 bölüm ve her gün yeni bahçe. Üyelik yok.",
  category: "bulmaca",
  aim: "Önü açık tırtıla dokun!",
  levels: 30,
  cover: "/kapaklar/tirtil-kacisi.svg",
  shareImage: "/paylasim/tirtil-kacisi.png",
} as const satisfies GameMeta;

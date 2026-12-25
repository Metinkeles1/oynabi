import type { GameMeta } from "../types";

export const otoparktanCik = {
  slug: "otoparktan-cik",
  name: "Otoparktan Çık",
  title: "Otoparktan Çık: Günlük Araba Bulmacası",
  tagline: "Araçları kaydır, kırmızı arabaya yol aç.",
  description:
    "Sıkışık otoparkta araçları kaydırıp kırmızı arabayı çıkar. Her gün herkese aynı yeni bölüm. İndirmeden, üye olmadan, ücretsiz.",
  category: "araba",
  aim: "Kırmızı arabaya yol aç!",
  levels: 30,
  cover: "/kapaklar/otoparktan-cik.svg",
  shareImage: "/paylasim/otoparktan-cik.png",
} as const satisfies GameMeta;

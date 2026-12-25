import type { GameMeta } from "../types";

export const blokYerlestirme = {
  slug: "blok-yerlestirme",
  name: "Blok Yerleştirme",
  title: "Blok Yerleştirme: Ücretsiz Blok Oyunu",
  tagline: "Parçaları yerleştir, çizgileri temizle, rekorunu kır.",
  description:
    "Parçaları sekize sekiz tahtaya sürükle, dolan satır ve sütunları temizle. Seri yap, rekorunu kır. Üyelik yok, ücretsiz.",
  category: "bulmaca",
  aim: "Satırları doldur, temizle!",
  levels: 0,
  milestones: [50, 150, 300, 600, 1000, 1800, 3000, 5000, 8000, 12000],
  cover: "/kapaklar/blok-yerlestirme.svg",
  shareImage: "/paylasim/blok-yerlestirme.png",
} as const satisfies GameMeta;

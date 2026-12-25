import type { GameMeta } from "../types";

export const blokYerlestirme = {
  slug: "blok-yerlestirme",
  name: "Blok Yerleştirme",
  title: "Blok Yerleştirme: Günlük Blok Bulmacası",
  tagline: "Parçaları yerleştir, satır ve sütunları temizle.",
  description:
    "Parçaları sekize sekiz tahtaya sürükle, dolan satır ve sütunları temizle. Her gün herkese aynı parçalar. Üyelik yok, ücretsiz.",
  category: "bulmaca",
  aim: "Satırları doldur, temizle!",
  levels: 30,
  cover: "/kapaklar/blok-yerlestirme.svg",
  shareImage: "/paylasim/blok-yerlestirme.png",
} as const satisfies GameMeta;

import type { GameMeta } from "../types";

export const tepeYolu = {
  slug: "tepe-yolu",
  name: "Tepe Yolu",
  title: "Tepe Yolu: Günlük Araba Sürme Oyunu",
  tagline: "Tepeleri devrilmeden aş, bilyeleri topla.",
  description:
    "Gaz ve frenle tepeleri aş, yakıtın bitmeden bayrağa var. Her gün yeni yol, on iki bilye. İndirmeden, üye olmadan, ücretsiz.",
  category: "araba",
  aim: "Devrilmeden bayrağa var!",
  levels: 30,
  cover: "/kapaklar/tepe-yolu.svg",
  shareImage: "/paylasim/tepe-yolu.png",
} as const satisfies GameMeta;

import type { GameMeta } from "../types";

export const gununPisti = {
  slug: "gunun-pisti",
  name: "Günün Pisti",
  title: "Günün Pisti: Günlük Araba Yarışı",
  tagline: "Virajları al, günün turunu en hızlı sen at.",
  description:
    "Her gün yeni pistte tek tur araba yarışı. Rakibi geç, kendi hayaletinle yarış, süreni paylaş. İndirmeden, üye olmadan, ücretsiz.",
  category: "araba",
  aim: "Mavi arabayı geç, turu bitir!",
  levels: 30,
  cover: "/kapaklar/gunun-pisti.svg",
  shareImage: "/paylasim/gunun-pisti.png",
} as const satisfies GameMeta;

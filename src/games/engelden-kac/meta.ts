import type { GameMeta } from "../types";

export const engeldenKac = {
  slug: "engelden-kac",
  name: "Engelden Kaç",
  title: "Engelden Kaç: Günlük Zıplama Oyunu",
  tagline: "Tek dokunuşla zıpla, günün parkurunu bitir.",
  description:
    "Yuvarlanan bilyeyi tek dokunuşla zıplat, masa üstündeki engelleri aş. Her gün herkese aynı yeni parkur. Üyelik yok, ücretsiz.",
  category: "refleks",
  aim: "Zıpla, engellere çarpma!",
  levels: 30,
  cover: "/kapaklar/engelden-kac.svg",
  shareImage: "/paylasim/engelden-kac.png",
} as const satisfies GameMeta;

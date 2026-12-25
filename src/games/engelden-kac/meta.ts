import type { GameMeta } from "../types";

export const engeldenKac = {
  slug: "engelden-kac",
  name: "Engelden Kaç",
  title: "Engelden Kaç: Sonsuz Koşu Oyunu",
  tagline: "Koş, zıpla, altın topla, rekorunu kır.",
  description:
    "Tek dokunuşla zıpla, altınları topla, beş renkli dünyada koş. Kalkan ve mıknatıs yakala, rekorunu kır. Üyelik yok, ücretsiz.",
  category: "refleks",
  aim: "Koş, zıpla, rekoru kır!",
  levels: 0,
  milestones: [50, 150, 300, 600, 1000, 1600, 2500, 4000, 6000, 9000],
  cover: "/kapaklar/engelden-kac.svg",
  shareImage: "/paylasim/engelden-kac.png",
} as const satisfies GameMeta;

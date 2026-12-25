import { blokYerlestirme } from "./blok-yerlestirme/meta";
import { dokuzTas } from "./dokuz-tas/meta";
import { engeldenKac } from "./engelden-kac/meta";
import { gununKelimesi } from "./gunun-kelimesi/meta";
import { mangala } from "./mangala/meta";
import { renkSiralama } from "./renk-siralama/meta";
import { sayiBirlestirme } from "./sayi-birlestirme/meta";
import type { CategorySlug, GameMeta } from "./types";

/** Ana sayfa, kategoriler ve site haritası bu listeden oluşur. Takvim yaprağı her gün sıradakini gösterir. */
export const games: GameMeta[] = [
  renkSiralama,
  engeldenKac,
  mangala,
  blokYerlestirme,
  dokuzTas,
  sayiBirlestirme,
  gununKelimesi,
];

export const categories: Record<CategorySlug, { name: string; title: string; description: string }> = {
  bulmaca: {
    name: "Bulmaca",
    title: "Bulmaca Oyunları",
    description: "Telefonda üye olmadan oynanan, her gün yenilenen ücretsiz bulmaca oyunları.",
  },
  strateji: {
    name: "Strateji",
    title: "Strateji Oyunları",
    description: "Bilgisayara karşı veya aynı telefonda iki kişi oynanan ücretsiz masa oyunları.",
  },
  kelime: {
    name: "Kelime",
    title: "Kelime Oyunları",
    description: "Her gün yeni bir Türkçe kelimeyle oynanan ücretsiz kelime oyunları.",
  },
  refleks: {
    name: "Refleks",
    title: "Refleks Oyunları",
    description: "Tek dokunuşla oynanan, her gün yeni parkurlu ücretsiz refleks oyunları.",
  },
};

export const categorySlugs = (Object.keys(categories) as CategorySlug[]).filter((slug) =>
  games.some((game) => game.category === slug),
);

export const gamePath = (game: GameMeta) => `/oyunlar/${game.slug}`;
export const categoryPath = (slug: CategorySlug) => `/kategori/${slug}`;

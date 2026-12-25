import { renkSiralama } from "./renk-siralama/meta";
import type { CategorySlug, GameMeta } from "./types";

/** Ana sayfa, kategoriler ve site haritası bu listeden oluşur. İlk oyun takvimde görünür. */
export const games: GameMeta[] = [renkSiralama];

export const categories: Record<CategorySlug, { name: string; title: string; description: string }> = {
  bulmaca: {
    name: "Bulmaca",
    title: "Bulmaca Oyunları",
    description: "Telefonda üye olmadan oynanan, her gün yenilenen ücretsiz bulmaca oyunları.",
  },
};

export const categorySlugs = Object.keys(categories) as CategorySlug[];

export const gamePath = (game: GameMeta) => `/oyunlar/${game.slug}`;
export const categoryPath = (slug: CategorySlug) => `/kategori/${slug}`;

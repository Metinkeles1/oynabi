export type CategorySlug = "bulmaca";

export type GameMeta = {
  slug: string;
  name: string;
  /** Kartlarda görünen kısa cümle. */
  tagline: string;
  /** Arama sonuçlarında görünen açıklama. */
  description: string;
  category: CategorySlug;
  cover: string;
};

export type CategorySlug = "bulmaca" | "strateji" | "kelime" | "refleks" | "araba";

export type GameMeta = {
  slug: string;
  name: string;
  /** Sayfa başlığı. */
  title: string;
  /** Kartlarda görünen kısa cümle. */
  tagline: string;
  /** Arama sonuçlarında görünen açıklama. */
  description: string;
  category: CategorySlug;
  cover: string;
  /** Bağlantı paylaşılınca görünen 1200x630 görsel. */
  shareImage: string;
};

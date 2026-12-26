import { blokYerlestirme } from "./blok-yerlestirme/meta";
import { copAdamKralligi } from "./cop-adam-kralligi/meta";
import { dokuzTas } from "./dokuz-tas/meta";
import { engeldenKac } from "./engelden-kac/meta";
import { gununPisti } from "./gunun-pisti/meta";
import { gununKelimesi } from "./gunun-kelimesi/meta";
import { mangala } from "./mangala/meta";
import { meyveDilimle } from "./meyve-dilimle/meta";
import { otoparktanCik } from "./otoparktan-cik/meta";
import { renkSiralama } from "./renk-siralama/meta";
import { ritimTuslari } from "./ritim-tuslari/meta";
import { sayiBirlestirme } from "./sayi-birlestirme/meta";
import { tepeYolu } from "./tepe-yolu/meta";
import { tirtilKacisi } from "./tirtil-kacisi/meta";
import { tuvaletCanavarlari } from "./tuvalet-canavarlari/meta";
import { zombiYolu } from "./zombi-yolu/meta";
import type { CategorySlug, GameMeta } from "./types";

/** Ana sayfa, kategoriler ve site haritası bu listeden oluşur. Takvim yaprağı her gün sıradakini gösterir. */
export const games: GameMeta[] = [
  renkSiralama,
  zombiYolu,
  tuvaletCanavarlari,
  ritimTuslari,
  meyveDilimle,
  copAdamKralligi,
  tirtilKacisi,
  gununPisti,
  mangala,
  otoparktanCik,
  gununKelimesi,
  tepeYolu,
  blokYerlestirme,
  engeldenKac,
  dokuzTas,
  sayiBirlestirme,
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
    description: "Ücretsiz strateji oyunları: ordu kurup kale yıkma savaşı, bilgisayara karşı veya iki kişilik masa oyunları.",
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
  araba: {
    name: "Araba",
    title: "Araba Oyunları",
    description: "Telefonda indirmeden oynanan ücretsiz araba oyunları: her gün yeni pist, yeni otopark, yeni yol.",
  },
  muzik: {
    name: "Müzik",
    title: "Müzik Oyunları",
    description: "Telefonda indirmeden oynanan ücretsiz müzik ve ritim oyunları: tuşlara dokun, ezgiyi kendin çal.",
  },
};

export const categorySlugs = (Object.keys(categories) as CategorySlug[]).filter((slug) =>
  games.some((game) => game.category === slug),
);

export const gamePath = (game: GameMeta) => `/oyunlar/${game.slug}`;
export const categoryPath = (slug: CategorySlug) => `/kategori/${slug}`;

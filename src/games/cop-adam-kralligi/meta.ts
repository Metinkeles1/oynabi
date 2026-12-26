import type { GameMeta } from "../types";

export const copAdamKralligi = {
  slug: "cop-adam-kralligi",
  name: "Çöp Adam Krallığı",
  title: "Çöp Adam Krallığı: Ordu Kur, Kaleyi Yık",
  tagline: "Ordunu kur, komutanını yönet, düşman kalesini yık.",
  description:
    "Çöp adamlardan ordu kur, kristal topla, düşman kalesini yık. 60 bölüm, 6 dünya, 6 asker türü, büyüler ve patron savaşları. Ücretsiz, üyelik yok.",
  category: "strateji",
  aim: "Asker topla, kaleyi yık!",
  levels: 60,
  chapters: ["Çayır", "Kumsal", "Karlı Orman", "Şeker Diyarı", "Gece Ormanı", "Ateş Dağı"],
  cover: "/kapaklar/cop-adam-kralligi.svg",
  shareImage: "/paylasim/cop-adam-kralligi.png",
} as const satisfies GameMeta;

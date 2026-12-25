import type { GameMeta } from "../types";

export const copAdamSavasi = {
  slug: "cop-adam-savasi",
  name: "Çöp Adam Savaşı",
  title: "Çöp Adam Savaşı: Ordu Kur, Kaleyi Yık",
  tagline: "Ordunu kur, komutanını yönet, düşman kalesini yık.",
  description:
    "Çöp adamlardan ordu kur, altın topla, düşman kalesini yık. 60 bölüm, 6 dünya, 6 asker türü, büyüler ve patron savaşları. Ücretsiz, üyelik yok.",
  category: "strateji",
  aim: "Asker topla, kaleyi yık!",
  levels: 60,
  chapters: ["Çayır", "Kumsal", "Karlı Orman", "Şeker Diyarı", "Gece Ormanı", "Ateş Dağı"],
  cover: "/kapaklar/cop-adam-savasi.svg",
  shareImage: "/paylasim/cop-adam-savasi.png",
} as const satisfies GameMeta;

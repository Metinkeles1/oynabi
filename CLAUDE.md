# Günlük oyun sitesi (geçici ad: Günün Oyunu)

## Amaç

- Telefonda tek dokunuşla, üye olmadan oynanan ve her gün geri dönülen oyunlar.
- İlk amaç reklam değil: site, SEO ve geri gelen oyuncu.
- 31 Mart 2027 kontrolü: günde 200 düzenli oyuncu yoksa oyun türü veya tanıtım değişir.

## Teknoloji

- Next.js 16 (App Router) + TypeScript, statik çıktı (`output: "export"`).
- `cacheComponents` ve `partialPrefetching` açılmaz.
- Site arayüzü: Tailwind CSS 4.
- Bütün oyunlar: **Phaser 4** + TypeScript.
- Kayıt: `localStorage` (her erişim `try/catch` içinde). Sunucu yok.
- Yayın: Cloudflare, `out/` klasörü. Analiz: Cloudflare Web Analytics.

## Next.js ve Phaser kuralları

- Next.js kodu yazmadan önce `node_modules/next/dist/docs/` içindeki ilgili rehberi oku.
- Phaser 3 kodu yazma. Emin değilsen `node_modules/phaser` içindeki tiplere bak.
- İçe aktarma: `import * as Phaser from "phaser"`.
- Oyun bileşeni `"use client"` olur. `next/dynamic` + `ssr: false` çağrısı da client bileşeninde durur.
- `useEffect` temizliğinde `game.destroy(true)` çağır.
- Phaser yalnızca oyun sayfasında yüklenir (denemede sıkıştırılmış yaklaşık 400 KB).

## Klasör düzeni

```
src/games/<slug>/rules.ts     saf oyun kuralları (Phaser ve React yok)
src/games/<slug>/scene.ts     Phaser sahnesi
src/games/<slug>/meta.ts      ad, açıklama, kategori, kapak
src/app/oyunlar/<slug>/       SEO metni ve oyun yükleyici
src/components/GameShell.tsx  başlık, seri, paylaş, nasıl oynanır
scripts/                      kural testleri
```

Ana sayfa ve site haritası `meta.ts` bilgilerinden oluşur.

## Oyun sırası

| Sıra | Oyun | Slug | Hedef tarih |
| --- | --- | --- | --- |
| 1 | Renk Sıralama | renk-siralama | 31 Aralık 2026 |
| 2 | Engelden Kaç | engelden-kac | 14 Ocak 2027 |
| 3 | Mangala | mangala | 14 Ocak 2027 |
| 4 | Blok Yerleştirme | blok-yerlestirme | 15 Şubat 2027 |
| 5 | Dokuz Taş | dokuz-tas | 15 Şubat 2027 |
| 6 | Sayı Birleştirme | sayi-birlestirme | 15 Şubat 2027 |
| 7 | Günün Kelimesi | gunun-kelimesi | 15 Şubat 2027 |
| 8 | Tırtıl Kaçışı | tirtil-kacisi | 26 Aralık 2026 |
| 9 | Çöp Adam Krallığı | cop-adam-kralligi | 26 Aralık 2026 |
| 10 | Tuvalet Canavarları | tuvalet-canavarlari | 26 Aralık 2026 |
| 11 | Zombi Yolu | zombi-yolu | 26 Aralık 2026 |
| 12 | Ritim Tuşları | ritim-tuslari | 26 Aralık 2026 |
| 13 | Meyve Dilimle | meyve-dilimle | 26 Aralık 2026 |

## İlk oyun: Renk Sıralama

- Tüp kapasitesi 4, boş tüp sayısı 2.
- Renk sayısı: Pazartesi–Salı 5, Çarşamba–Perşembe 6, Cuma–Cumartesi 7, Pazar 8.
- Aynı gün herkese aynı bölüm. Bölüm Türkiye saatiyle 00:00'da değişir.
- Yalnızca çözülebilen bölüm yayınlanır; test iki yıllık bölümü kontrol eder.
- Geri al, baştan başla, günlük seri, sonucu paylaş.
- Her renge ayrı sembol (renk körleri için).
- Bilye tüpe düşünce hafifçe zıplar. Bölüm bitince kutlama olur.

## Skor oyunları ve garaj

- Engelden Kaç, Sayı Birleştirme, Blok Yerleştirme, Tuvalet Canavarları, Zombi Yolu, Ritim Tuşları ve Meyve Dilimle'de bölüm yoktur: oyun sonsuzdur, rekor tutulur.
- `meta.ts` içinde `levels: 0` ve `milestones` bulunur. Aşılan her skor hedefi 3 yıldız verir. Ortak kod: `src/lib/score.ts`.
- Tepe Yolu ve Günün Pisti ortak garajı kullanır: `src/lib/vehicles.ts`. Araçlar yıldızla açılır, hızları aynıdır.
- Vuruş, kazanç ve bitiş anlarında `kit.ts` içindeki `burst`, `floatText` ve `confetti` kullanılır.

- Zombi Yolu, Tepe Yolu'nun araba fiziğini (`advance` ve `Tuning`) kullanır. Altın ve geliştirmeler `zombi-yolu:progress` kaydında kalır; denge `test-zombie.mts` ile ölçülür.
- Ritim Tuşları ezgileri `songs.ts` içinde nota yazısıyla durur. Yalnızca anonim veya telif süresi dolmuş ezgi eklenir.
- Yeni oyunların tuval çizim yardımcıları `src/games/draw.ts`, can sırası ve ekran efektleri `kit.ts` içindedir.
- Oyundan önce açılan ekran (şarkı listesi, garaj) `SessionBoard` bileşeninin `overlay` özelliğiyle verilir.

## Çöp Adam Krallığı

- 60 bölüm, 6 dünya. Her 5. bölüm dayanma, her 10. bölüm patron savaşıdır. Kan yoktur; yenilen asker yıldız saçarak kaybolur.
- Kurallar saniyede 30 adım ilerler; sahne iki adımın arasını `lastX`, `lastY` ve `session.lead` ile doldurur.
- Alan iki boyutludur (x ve y). Yakın dövüşçü aynı hizaya gelmeden vuramaz. Komutan kaleyi tek başına yıkamaz; test bunu denetler.
- `levels.ts` bölüm zorluğu ve geliştirmeler, `rules.ts` savaş, `art.ts` çizimler (Canvas 2D), `Dock.tsx` düğmeler.
- Geliştirmeler yalnızca bu oyunun bölüm yıldızlarıyla alınır. Günün savaşında geliştirme yoktur.
- Özgünlük: ad, çizimler, dünyalar ve metinler bize aittir. Büyücü, dev, heykel ve altın madeni gibi benzer oyunların tanınan ögeleri eklenmez; bizde Fişekçi, Zırhlı Ayı, Kral Ayı, kale ve kristal vardır.
- Denge değişince `test-battle.mts` ve `test-levels.mts` çalıştırılır; oynayan botlar `scripts/battle-bot.mts` içindedir.

## Görsel stil (onay bekliyor)

- Ana fikir: günün oyunu yırtmalı takvim yaprağında durur. Pazar günü tarih kırmızıdır.
- Zemin `#D9E4E8`, kâğıt `#FFFFFF`, mürekkep `#182230`, kırmızı `#B92A24`, mavi `#17477E`.
- Yazı tipleri: Sofia Sans ve Sofia Sans Extra Condensed (`@fontsource` paketlerinden).
- Animasyon 150–250 ms. `prefers-reduced-motion` desteklenir. Ses varsayılan olarak kapalıdır.
- Koyu ve açık tema.

## SEO

- Her oyunun kendi sayfası vardır: `/oyunlar/<slug>`. Kategoriler: `/kategori/<ad>`.
- Her sayfada başlık, açıklama, canonical ve paylaşım görseli bulunur.
- `sitemap.ts`, `robots.ts` ve `VideoGame` yapılandırılmış verisi eklenir.
- Nasıl oynanır, ipuçları ve sık sorulanlar canvas dışında, normal HTML metni olarak yazılır.

## Kalite hedefleri

- Mobil PageSpeed 90 üzeri, ana içerik 2,5 saniyeden kısa sürede görünür.
- Dokunma alanı en az 44 px.
- Her oyunun kuralları otomatik test edilir.

## Çalışma düzeni

- Her oturumda tek oyun veya tek konu.
- Büyük işte önce kısa plan sun, onaydan sonra yaz.
- Bitirmeden önce: `npm run build`, kural testi, telefon genişliğinde deneme.
- Yeni bağımlılık eklemeden önce sor.
- Arayüz metinleri ve açıklamalar Türkçe, kod adları İngilizce.

## Komutlar

```
npm run dev
npm run build
npm run deploy                   (derler ve Cloudflare'a yayınlar)
node scripts/test-puzzles.mts    (Node 22.18 veya üzeri)
```

## Yapılmayacaklar

- Başka bir oyunun adı, karakteri, görseli veya sesi kopyalanmaz.
- Kullanım hakkı belli olmayan görsel, ses veya yazı tipi kullanılmaz. Kenney (CC0) uygundur.
- Bahis ve para ödülü yok.

## Açık kararlar (tahmin yürütme, sor)

- Site adı ve alan adı.
- Görsel stil onayı.
- Mangala ve Dokuz Taş: öneri, bilgisayara karşı ve aynı telefonda iki kişi. Çevrim içi rakip yok.
- İletişim e-postası.

import { GamePage, gameMetadata } from "@/components/GamePage";
import { gununPisti as game } from "@/games/gunun-pisti/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Başlamak için dokun. Araba kendi kendine gaza basar.",
        "Sola dönmek için ekranın sol yarısını, sağa dönmek için sağ yarısını basılı tut. Bilgisayarda ok tuşlarını kullan.",
        "Mavi araba günün rakibidir. Turu ondan önce bitirmeye çalış.",
        "Yoldan çıkarsan araba yavaşlar. Çok uzaklaşırsan piste geri konursun.",
        "Damalı çizgiye varınca tur biter ve günün yarışı tamamlanır.",
        "Sonraki turlarda mavi araba senin en iyi turundur.",
      ]}
      tips={[
        "Direksiyonu sürekli basılı tutmak arabayı yavaşlatır. Kısa kısa dokun.",
        "Viraja dıştan gir, iç kenara yaklaş.",
        "Sağ üstteki haritada sıradaki virajı görebilirsin.",
        "Pist bütün gün aynıdır. Birkaç turda ezberleyip süreni düşürebilirsin.",
      ]}
      questions={[
        ["Pist ne zaman değişir?", "Her gece Türkiye saatiyle 00:00’da. Aynı gün herkes aynı pistte yarışır."],
        ["Seri için rakibi geçmem gerekir mi?", "Hayır. Turu bitirmen yeter; süreni gün boyunca geliştirebilirsin."],
        ["Hangi süre paylaşılır?", "O günkü en iyi turun."],
        ["Hangi gün daha zor?", "Pazartesi ve salı pist kısa ve kolaydır, pazar en uzun ve en virajlı gündür."],
      ]}
    />
  );
}

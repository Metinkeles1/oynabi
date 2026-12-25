import { GamePage, gameMetadata } from "@/components/GamePage";
import { renkSiralama as game } from "@/games/renk-siralama/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Bir tüpe dokun, en üstteki bilye seçilsin.",
        "Bilyeyi bırakmak istediğin tüpe dokun.",
        "Bilye yalnızca boş tüpe veya aynı renkteki bilyenin üstüne konur.",
        "Üst üste duran aynı renkli bilyeler, yer varsa birlikte gider.",
        "Bir tüpe en fazla dört bilye sığar.",
        "Her tüpte tek renk kalınca günün bölümü biter.",
      ]}
      tips={[
        "Boş tüpleri hemen doldurma. Sıkıştığında seni kurtaran onlardır.",
        "Önce altta kalan rengi açmaya çalış. Üstteki kolay hamleler genelde bekleyebilir.",
        "Boş tüpe koyacağın rengin öteki bilyelerine ulaşabildiğinden emin ol.",
        "Hamle kalmadıysa baştan başlamadan önce birkaç hamle geri al.",
      ]}
      questions={[
        ["Yeni bölüm ne zaman gelir?", "Her gece Türkiye saatiyle 00:00’da. Aynı gün herkes aynı bölümü oynar."],
        ["Her bölüm çözülebilir mi?", "Evet. Çözümü bulunmayan bir dağılım hiçbir zaman günün bölümü olmaz."],
        [
          "Hangi gün daha zor?",
          "Hafta beş renkle başlar. Çarşamba altı, cuma yedi renge çıkar. En zor bölüm sekiz renkle pazar günüdür.",
        ],
        [
          "Seri nasıl işler?",
          "Günün bölümünü bitirdiğinde serin bir gün artar. Bir günü atlarsan seri yeniden başlar.",
        ],
        [
          "Renkleri ayırt edemiyorum, oynayabilir miyim?",
          "Evet. Her rengin üstünde ayrı bir sembol var; yalnızca sembollere bakarak oynayabilirsin.",
        ],
      ]}
    />
  );
}

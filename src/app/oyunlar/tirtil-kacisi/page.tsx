import { GamePage, gameMetadata } from "@/components/GamePage";
import { tirtilKacisi as game } from "@/games/tirtil-kacisi/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Her tırtıl yalnızca başının baktığı yöne gider.",
        "Önü bahçenin kenarına kadar boş olan tırtıla dokun.",
        "Tırtıl bahçeden çıkar ve kelebek olur.",
        "Önü kapalı tırtıla dokunursan öndekine çarpar ve geri döner.",
        "Bütün tırtıllar çıkınca bölüm biter.",
      ]}
      tips={[
        "Önce bahçenin kenarındaki tırtıllara bak.",
        "Dokunmadan önce tırtılın gözlerinin baktığı yolu parmağınla izle.",
        "Bir tırtıl çıkamıyorsa önce yolunu kapatanı çıkar.",
        "Takılırsan İpucu düğmesi önü açık bir tırtılı gösterir.",
      ]}
      questions={[
        ["Oyunda sıkışıp kalır mıyım?", "Hayır. Çıkan her tırtıl yer açar. Bahçe her zaman boşalır."],
        ["Üç yıldızı nasıl alırım?", "Bölümü en çok bir çarpmayla bitir. En çok dört çarpma iki yıldız verir."],
        ["Herkes aynı bahçeyi mi oynuyor?", "Evet. Bölümler ve günün bahçesi herkeste aynıdır."],
        ["Günün bahçesi ne zaman değişir?", "Her gece 00:00’da. Pazar günü en büyük bahçe gelir."],
      ]}
    />
  );
}

import { GamePage, gameMetadata } from "@/components/GamePage";
import { otoparktanCik as game } from "@/games/otoparktan-cik/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Yıldızlı kırmızı araba senin. Onu sağdaki kapıdan çıkar.",
        "Bir aracı tutup ileri veya geri kaydır.",
        "Araçlar yalnızca durdukları yönde gider, yana dönemez.",
        "Araçlar birbirinin üstünden geçemez.",
        "Kapıya giden yol açılınca kırmızı arabayı sağa kaydır.",
        "Bir aracı kaç kare kaydırırsan kaydır, bir hamle sayılır.",
      ]}
      tips={[
        "Önce kırmızı arabanın önünü kapatan araca bak, sonra onu neyin tuttuğunu bul.",
        "Üç karelik kamyonları kenara çekmek çoğu zaman işi çözer.",
        "Kırmızı arabayı geri almak bazen yer açar.",
        "Yanlış gidersen “Geri al” ile adım adım dönebilirsin.",
      ]}
      questions={[
        ["Bölüm ne zaman değişir?", "Her gece Türkiye saatiyle 00:00’da. Aynı gün herkes aynı otoparkı çözer."],
        ["Her bölüm çözülebilir mi?", "Evet. Her bölümün en kısa çözümü önceden hesaplanır ve hamle sayının yanında yazar."],
        ["En az hamleyle bitirmem gerekir mi?", "Hayır. Arabayı çıkarman yeter; en az hamle meraklısı içindir."],
        ["Hangi gün daha zor?", "Pazartesi ve salı yedi hamlelik bölümler gelir, pazar on beş hamle ister."],
      ]}
    />
  );
}

import { GamePage, gameMetadata } from "@/components/GamePage";
import { dokuzTas as game } from "@/games/dokuz-tas/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Kırmızı taşlar senin. Önce dokuzar taşınızı sırayla boş noktalara koyarsınız.",
        "Taşlar bitince sırayla bir taşı çizgi boyunca yandaki boş noktaya kaydırırsınız.",
        "Bir çizgide üç taşını yan yana getirirsen üçlü olur ve rakipten bir taş alırsın.",
        "Rakibin üçlüsündeki taşlar, dışarıda başka taşı varken alınamaz.",
        "Üç taşı kalan oyuncu, taşını istediği boş noktaya götürebilir.",
        "Rakibi iki taşa düşüren veya kıpırdayamaz hale getiren kazanır.",
      ]}
      tips={[
        "Taş koyarken yalnızca üçlüye değil, hareket alanına da bak. Kenar ortaları en çok yolu olan yerlerdir.",
        "Bir taşı ileri geri oynatarak iki üçlü arasında gidip gelebilirsen her hamlede taş alırsın.",
        "Rakibin iki taşı aynı çizgideyse üçüncü noktayı kapat.",
        "Köşelere sıkışma; köşedeki taşın yalnızca iki yolu vardır.",
      ]}
      questions={[
        ["Günlük seri nasıl artar?", "O gün bilgisayarı bir kez yenmen yeterli. İstediğin kadar deneyebilirsin."],
        ["Zorluk neye göre değişiyor?", "Pazartesi ve salı kolay, hafta ortası orta, cuma ve cumartesi zor, pazar çok zordur."],
        ["Oyun berabere biter mi?", "Evet. Art arda 50 hamlede hiç taş alınmazsa oyun berabere sayılır."],
        [
          "İki kişi nasıl oynanır?",
          "“İki kişi oyna” düğmesine bas ve aynı telefonda sırayla oynayın. Halkalı mavi taşlar ikinci oyuncunun.",
        ],
      ]}
    />
  );
}

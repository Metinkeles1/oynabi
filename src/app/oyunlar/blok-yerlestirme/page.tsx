import { GamePage, gameMetadata } from "@/components/GamePage";
import { blokYerlestirme as game } from "@/games/blok-yerlestirme/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Üç parçadan birini tut ve tahtaya sürükle.",
        "Gölge, parçanın nereye oturacağını gösterir. Parmağını kaldırınca parça oraya konur.",
        "Tamamen dolan satır veya sütun temizlenir.",
        "Üç parçayı da yerleştirince yeni üç parça gelir.",
        "Günün çizgi hedefine ulaşınca bölüm biter. Parçalar döndürülemez.",
      ]}
      tips={[
        "Üç parçaya birlikte bak. Sırayı değiştirmek çoğu zaman yer açar.",
        "Üçe üç büyük kare için tahtada hep bir boşluk bırak.",
        "Tek karelik delikler bırakma; onları doldurmak zordur.",
        "Bir parçayla hem satır hem sütun temizlemeye çalış.",
      ]}
      questions={[
        ["Hedef kaç çizgi?", "Hafta 8 çizgiyle başlar, cuma 12’ye, pazar 15’e çıkar."],
        ["Herkese aynı parçalar mı geliyor?", "Evet. Aynı gün herkes aynı parçaları aynı sırayla alır."],
        ["Her günün hedefine ulaşılabilir mi?", "Evet. Çözümü bulunmayan bir parça dizisi yayınlanmaz."],
        ["Yer kalmazsa ne olur?", "İstediğin kadar parçayı geri alabilir veya baştan başlayabilirsin. Serin bozulmaz."],
      ]}
    />
  );
}

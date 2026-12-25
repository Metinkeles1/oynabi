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
        "Tamamen dolan satır veya sütun temizlenir ve puan verir.",
        "Üç parçayı da yerleştirince yeni üç parça gelir. Parçalar döndürülemez.",
        "Hiçbir parça sığmayınca oyun biter ve skorun yazılır.",
      ]}
      tips={[
        "Üç parçaya birlikte bak. Sırayı değiştirmek çoğu zaman yer açar.",
        "İki çizgiyi birden temizlemek tek tek temizlemekten çok daha fazla puan verir.",
        "Art arda çizgi temizlersen seri başlar ve puanın katlanır.",
        "Üçe üç büyük kare için tahtada hep bir boşluk bırak.",
      ]}
      questions={[
        ["Oyunun sonu var mı?", "Hayır. Yer kaldıkça oyun sürer; amaç kendi rekorunu kırmaktır."],
        ["Puan nasıl hesaplanır?", "Koyduğun her kare 1 puandır. Bir çizgi 10, iki çizgi 40, üç çizgi 90 puan verir; seri bunu katlar."],
        ["Kaç kez geri alabilirim?", "Her oyunda üç kez."],
        ["Oyunu yarıda bırakırsam ne olur?", "Kaldığın yer bu tarayıcıda saklanır, ertesi gün de sürdürebilirsin."],
      ]}
    />
  );
}

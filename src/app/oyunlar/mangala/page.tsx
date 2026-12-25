import { GamePage, gameMetadata } from "@/components/GamePage";
import { mangala as game } from "@/games/mangala/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Alttaki altı kuyu ve sağdaki kırmızı hazine senin. Her kuyuda dört taşla başlanır.",
        "Bir kuyuna dokun. İlk taş aynı kuyuya, kalanlar sağa doğru birer birer dağıtılır.",
        "Kuyuda tek taş varsa doğrudan yandaki kuyuya geçer. Rakibin hazinesine taş bırakılmaz.",
        "Son taş kendi hazinene düşerse bir daha oynarsın.",
        "Son taş rakibin kuyusundaki taşları çift sayı yaparsa o taşları alırsın.",
        "Son taş kendi boş kuyuna düşerse, karşı kuyuda taş varsa ikisini de alırsın.",
        "Bir tarafın kuyuları boşalınca oyun biter; o oyuncu karşıda kalan taşları da alır. Çok taş toplayan kazanır.",
      ]}
      tips={[
        "Taş sayısı hazineye uzaklığına denk gelen kuyuyu ara; bir hamle daha kazanırsın.",
        "Rakibin tek sayılı kuyularına dikkat et. Son taşın oraya düşerse hepsini alırsın.",
        "Boş kuyun, karşısındaki kuyu doluyken değerlidir.",
        "Oyun sonuna doğru kendi kuyularını önce bitirmek çok taş kazandırabilir.",
      ]}
      questions={[
        ["Günlük seri nasıl artar?", "O gün bilgisayarı bir kez yenmen yeterli. İstediğin kadar deneyebilirsin."],
        ["Zorluk neye göre değişiyor?", "Pazartesi ve salı kolay, hafta ortası orta, cuma ve cumartesi zor, pazar çok zordur."],
        [
          "İki kişi nasıl oynanır?",
          "“İki kişi oyna” düğmesine bas. Aynı telefonda sırayla oynarsınız: alt sıra kırmızı, üst sıra mavi oyuncunun.",
        ],
        ["İnternetten rakiple oynanıyor mu?", "Hayır. Yalnızca bilgisayara karşı veya aynı cihazda iki kişi oynanır."],
      ]}
    />
  );
}

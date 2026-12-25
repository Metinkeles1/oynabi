import { GamePage, gameMetadata } from "@/components/GamePage";
import { engeldenKac as game } from "@/games/engelden-kac/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Başlamak için dokun. Seçtiğin arkadaş kendi kendine koşar.",
        "Zıplamak için dokun. Bilgisayarda boşluk tuşunu da kullanabilirsin.",
        "Havadayken bir kez daha dokunursan ikinci kez zıplarsın.",
        "Arı kovanlarının altından zıplamadan geç.",
        "Altınları topla. Her altın 5 puan, koştuğun her adım da puandır.",
        "Bir engele çarpınca koşu biter ve skorun yazılır.",
      ]}
      tips={[
        "Altınlar doğru zıplama yolunu gösterir; onları izle.",
        "Uzun kaktüsü tek zıplayışla geçemezsin. İkinci dokunuşu en yükseğe çıkınca yap.",
        "Engelin çok yakınından geçersen “Kıl payı” puanı alırsın.",
        "Kalkan seni bir çarpmadan korur. Mıknatıs altınları sana çeker.",
      ]}
      questions={[
        ["Koşu nerede biter?", "Bitmez. Yol sonsuzdur; koştukça hızlanır ve yeni dünyalara geçersin."],
        ["Kaç dünya var?", "Beş: Çayır, Kumsal, Karlı Orman, Şeker Diyarı ve Gece Ormanı. Sonra başa döner."],
        ["Geçilemeyen bir yer çıkar mı?", "Hayır. Yolun her parçasını oyun önce kendi dener, geçilemeyeni atar."],
        ["Seri nasıl işler?", "Günde bir kez oynaman yeter; serin bir gün artar."],
      ]}
    />
  );
}

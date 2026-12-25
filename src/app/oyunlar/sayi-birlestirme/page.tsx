import { GamePage, gameMetadata } from "@/components/GamePage";
import { sayiBirlestirme as game } from "@/games/sayi-birlestirme/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Parmağını tahtada istediğin yöne kaydır. Bilgisayarda ok tuşlarını kullan.",
        "Bütün bilyeler o yöne kayar.",
        "Aynı sayılı iki bilye çarpışınca birleşir ve sayı ikiye katlanır.",
        "Her hamleden sonra boş bir yere yeni bir 2 veya 4 gelir.",
        "Günün hedef sayısına ulaşınca bölüm biter.",
      ]}
      tips={[
        "En büyük sayını bir köşede tut ve oradan ayırma.",
        "Çoğunlukla iki yöne kaydır; öteki yönleri yalnızca gerekince kullan.",
        "Büyük sayıları yan yana ve sıralı diz, birleşmeleri zincirleme olur.",
        "Üç geri alma hakkını tahta dolmaya başladığında kullan.",
      ]}
      questions={[
        ["Hedef her gün aynı mı?", "Pazartesiden perşembeye 256, cumadan pazara 512."],
        [
          "Herkes aynı oyunu mu oynuyor?",
          "Evet. Başlangıç aynıdır; aynı hamleleri yapan iki kişiye aynı sayılar gelir.",
        ],
        ["Kaybedersem ne olur?", "Aynı bölümü istediğin kadar yeniden deneyebilirsin. Serin bozulmaz."],
        ["Seri nasıl işler?", "Günün hedefine ulaştığında serin bir gün artar. Bir günü atlarsan yeniden başlar."],
      ]}
    />
  );
}

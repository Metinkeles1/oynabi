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
        "Birleşen her sayı kadar puan kazanırsın.",
        "Her hamleden sonra boş bir yere yeni bir 2 veya 4 gelir.",
        "Hiç hamle kalmayınca oyun biter ve skorun yazılır.",
      ]}
      tips={[
        "En büyük sayını bir köşede tut ve oradan ayırma.",
        "Çoğunlukla iki yöne kaydır; öteki yönleri yalnızca gerekince kullan.",
        "Büyük sayıları yan yana ve sıralı diz, birleşmeleri zincirleme olur.",
        "Üç geri alma hakkını tahta dolmaya başladığında kullan.",
      ]}
      questions={[
        ["Oyunun sonu var mı?", "Hayır. Yer kaldıkça oyun sürer; amaç kendi rekorunu kırmaktır."],
        ["Her oyun aynı mı başlar?", "Hayır. Her yeni oyunda sayılar farklı yerlere gelir."],
        ["Oyunu yarıda bırakırsam ne olur?", "Kaldığın yer bu tarayıcıda saklanır, ertesi gün de sürdürebilirsin."],
        ["Seri nasıl işler?", "Bir oyunu bitirdiğin her gün serin bir gün artar."],
      ]}
    />
  );
}

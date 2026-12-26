import { GamePage, gameMetadata } from "@/components/GamePage";
import { meyveDilimle as game } from "@/games/meyve-dilimle/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Parmağını meyvenin üstünden kaydır, ikiye ayrılsın.",
        "Meyve düşerse bir canın gider. Üç canın var.",
        "Soğana dokunma! Gözünü yakar, bir canını alır.",
        "Tek kaydırışta üç veya daha çok meyve kesersen kombo puanı alırsın.",
        "Buz her şeyi yavaşlatır. Yıldız meyve, meyve şölenini başlatır.",
      ]}
      tips={[
        "Hemen kesme; meyveler yan yana gelince tek çizgide kes.",
        "Küçük meyveler ve ananas 2 puandır.",
        "Şölende kaçan meyve can götürmez, hızlı hızlı kaydır.",
        "Her 100 puanda bir can geri gelir.",
      ]}
      questions={[
        ["Oyun nerede biter?", "Üç canın bitince. O zamana kadar meyveler hızlanır ve kalabalıklaşır."],
        ["Neden soğan var?", "Çünkü soğan kesmek ağlatır! Meyvelerin arasına karışır, ona dokunmadan kesmelisin."],
        ["Kaç meyve var?", "Sekiz: karpuz, portakal, elma, kivi, çilek, limon, ananas ve erik."],
        ["Bilgisayarda oynanır mı?", "Evet. Farenin düğmesini basılı tutup kaydır."],
      ]}
    />
  );
}

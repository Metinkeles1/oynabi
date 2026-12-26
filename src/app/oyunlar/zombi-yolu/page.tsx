import { GamePage, gameMetadata } from "@/components/GamePage";
import { zombiYolu as game } from "@/games/zombi-yolu/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Yola çık düğmesine bas. Ekranın sağına basınca gaz, soluna basınca fren olur.",
        "Zombilere çarp, yıldız saçarak savrulsunlar. Her zombi altın verir.",
        "Kırmızı bidonları al, yakıtın dolsun.",
        "Yakıt bitince yolculuk biter. Altınların sende kalır.",
        "Garajda motoru, depoyu, kepçeyi ve turboyu güçlendir, sonra yeniden dene.",
      ]}
      tips={[
        "Önce depo ve motoru güçlendir; daha uzağa gidip daha çok altın toplarsın.",
        "Tahta kutular seni çok yavaşlatır. Kepçe bunu azaltır.",
        "Turboyu yokuşta veya zombi sürüsünde yak. Turbo yanarken hiçbir şey seni yavaşlatmaz.",
        "Yokuş aşağı inerken gazı bırak, yakıtın uzun gider.",
      ]}
      questions={[
        ["Yolun sonu var mı?", "Yok. Yol sonsuzdur; her 200 metrede yeni bir bölgeye girersin."],
        ["Güçlendirmeler silinir mi?", "Hayır. Altınların ve parçaların bu tarayıcıda saklanır."],
        ["Başka araba seçebilir miyim?", "Evet. Oyunun altındaki garajdan seç. Araçlar yıldızla açılır, hepsi aynı güçtedir."],
        ["Klavyeyle oynanır mı?", "Evet. Sağ ok gaz, sol ok fren, yukarı ok veya boşluk turbodur."],
      ]}
    />
  );
}

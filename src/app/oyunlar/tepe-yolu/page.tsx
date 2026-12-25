import { GamePage, gameMetadata } from "@/components/GamePage";
import { tepeYolu as game } from "@/games/tepe-yolu/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Başlamak için dokun.",
        "Gaz için ekranın sağ yarısını, fren için sol yarısını basılı tut. Bilgisayarda ok tuşlarını kullan.",
        "Havadayken gaz arabanın burnunu kaldırır, fren indirir.",
        "Kırmızı bidonlar yakıtını doldurur. Turuncu çubuk kalan yakıtı gösterir.",
        "Yoldaki on iki bilyeyi topla.",
        "Mavi bayrağı geçince yerin kaydolur. Kırmızı bayrağa varınca yol biter.",
      ]}
      tips={[
        "Tepeye tam gaz çıkarsan araba takla atabilir. Tepenin ucunda gazı bırak.",
        "İnerken arabayı yola paralel tut; iki tekerlek birlikte değsin.",
        "Dururken fren arabayı geri götürür. Kaçırdığın bilyeye dönebilirsin.",
        "Gazı bırakınca yakıt daha yavaş biter.",
      ]}
      questions={[
        ["Yol ne zaman değişir?", "Her gece Türkiye saatiyle 00:00’da. Aynı gün herkes aynı yolda sürer."],
        ["Devrilirsem ne olur?", "Son bayraktan devam edersin, topladığın bilyeler sende kalır."],
        ["Bütün bilyeleri toplamam gerekir mi?", "Hayır. Bayrağa varman yeter. Yeniden sürüp daha fazlasını toplarsan sonucun güncellenir."],
        ["Hangi gün daha zor?", "Pazartesi ve salı tepeler alçaktır, pazar en yüksek gündür."],
      ]}
    />
  );
}

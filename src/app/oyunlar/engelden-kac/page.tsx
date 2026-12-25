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
        "Asılı kıskaçların altından zıplamadan geç.",
        "Mavi bayrağı geçince yerin kaydolur; çarparsan oradan devam edersin.",
        "Kırmızı bayrağa varınca günün parkuru biter.",
      ]}
      tips={[
        "Uzun kalemleri tek zıplayışla geçemezsin. İkinci dokunuşu en yükseğe çıkınca yap.",
        "Arkadaşına değil, ekranın sağına bak.",
        "Cetvel alçak ama uzundur; zıplamaya geç başla.",
        "Aynı parkur bütün gün değişmez. Zor yeri ezberleyebilirsin.",
      ]}
      questions={[
        ["Parkur ne zaman değişir?", "Her gece Türkiye saatiyle 00:00’da. Aynı gün herkes aynı parkuru oynar."],
        ["Her parkur geçilebilir mi?", "Evet. Yayınlanan her parkur önce bilgisayara baştan sona geçirtilir."],
        ["Çarparsam serim bozulur mu?", "Hayır. Gün içinde istediğin kadar deneyebilirsin; önemli olan parkuru bitirmek."],
        ["Hangi gün daha hızlı?", "Pazartesi ve salı en yavaş, pazar en hızlı gündür."],
      ]}
    />
  );
}

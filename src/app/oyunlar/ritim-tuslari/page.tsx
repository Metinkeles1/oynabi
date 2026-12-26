import { GamePage, gameMetadata } from "@/components/GamePage";
import { ritimTuslari as game } from "@/games/ritim-tuslari/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Listeden bir ezgi seç. Ezgiyi duymak için sesi aç.",
        "Tuşlar yukarıdan iner. En alttaki tuşa, bulunduğu sütundan dokun.",
        "Uzun tuşu sonuna kadar basılı tut, her karesi puan verir.",
        "Tuş kaçarsa veya yanlış sütuna dokunursan bir canın gider.",
        "Ezgi bitince baştan başlar ve hızlanır.",
      ]}
      tips={[
        "Tuşa beyaz çizgiye gelince dokun. Mükemmel vuruş 3 puandır.",
        "İki elinin başparmağını kullan; her biri iki sütuna baksın.",
        "Yirmi beş tuşu hatasız çalarsan 10 puan daha alırsın.",
        "Önce Küçük Yıldız ile başla, sonra Türk Marşı’nı dene.",
      ]}
      questions={[
        ["Hangi ezgiler var?", "Küçük Yıldız, Neşeye Övgü, Uykucu Yakup, Çıngıraklar, Elise İçin, Kankan ve Türk Marşı."],
        ["Neden ses gelmiyor?", "Sitede ses kapalı başlar. Ezgi listesinin üstündeki düğmeyle açabilirsin. Telefonunun sessizde olmadığına da bak."],
        ["Oyun nerede biter?", "Üç canın bitince. Ezgi o zamana kadar döner ve her turda hızlanır."],
        ["Klavyeyle oynanır mı?", "Evet. D, F, J ve K tuşları soldan sağa dört sütundur. 1–4 tuşları da olur."],
      ]}
    />
  );
}

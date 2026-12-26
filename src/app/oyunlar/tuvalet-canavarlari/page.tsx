import { GamePage, gameMetadata } from "@/components/GamePage";
import { tuvaletCanavarlari as game } from "@/games/tuvalet-canavarlari/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Klozetten bir canavar çıkınca ona dokun. Pompa kafasına iner.",
        "Canavar kaçarsa bir canın gider. Üç canın var.",
        "Ördeğe dokunma! O canavar değil, banyo arkadaşın.",
        "Kovalı canavara iki kez vur.",
        "On beş canavar kovunca sifon dolar. Sağ üstteki damlaya dokun, su hepsini süpürsün.",
        "Her tuvaletin sonunda dev gelir. Kaçmadan önce ona hızlı hızlı vur.",
      ]}
      tips={[
        "Boş klozete vurma. Art arda vuruşların sıfırlanır.",
        "Sekiz vuruşta bir puan çarpanın büyür, en çok beş katı olur.",
        "Sifonu hemen çekme. Tuvalet kalabalıklaşınca çek.",
        "Altın tuvalet kâğıdı 50 puandır ama çabuk iner.",
      ]}
      questions={[
        ["Oyun nerede biter?", "Bitmez. Üç canın bitene kadar yeni tuvaletlere geçersin ve canavarlar hızlanır."],
        ["Kaç tuvalet var?", "Beş: Ev, Korsan, Uzay, Orman ve Saray Tuvaleti. Sonra başa döner."],
        ["Can nasıl kazanılır?", "Canın eksikken bazen klozetten kalp çıkar. Ona dokunursan bir can alırsın."],
        ["Klavyeyle oynanır mı?", "Evet. 1–9 tuşları klozetlere vurur, boşluk tuşu sifonu çeker."],
      ]}
    />
  );
}

import { GamePage, gameMetadata } from "@/components/GamePage";
import { copAdamKralligi as game } from "@/games/cop-adam-kralligi/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Madenciler kristal taşır. Kristalle yeni asker al.",
        "Saldır, Savun ve Çekil düğmeleri bütün orduya emir verir.",
        "Savaş alanında bir yere dokun, taçlı komutan oraya gitsin. Yukarı, aşağı ve çapraz da yürür.",
        "Alanı parmağınla kaydır veya üstteki haritaya dokun, uzağı gör.",
        "Düşman kalesinin canı bitince savaşı kazanırsın.",
        "Her beşinci bölümde kaleni süre bitene kadar korursun. Her onuncu bölümde Kral Ayı gelir.",
      ]}
      tips={[
        "Önce iki üç madenci al. Kristalin çabuk çoğalır.",
        "Kalkanlıları okçularla birlikte kullan. Kalkanlı önde durur, okçu arkadan vurur.",
        "Düşman dalgası gelirken savun, dalga bitince saldır.",
        "Ok yağmurunu düşmanlar bir araya gelince kullan.",
        "Komutan kalenin yanında beklerken iyileşir.",
        "Komutanı tek başına kaleye yollama. Ordun vurmayınca düşman duvarını onarır.",
        "Yıldızlarını Ordunu güçlendir bölümünde harca. Zor bölümler kolaylaşır.",
      ]}
      questions={[
        ["Kaç asker türü var?", "Altı tür var: madenci, kılıçlı, okçu, kalkanlı, fişekçi ve zırhlı ayı. Bölümler ilerledikçe açılırlar."],
        [
          "Üç yıldızı nasıl alırım?",
          "Düşman kalesini hedef süreden önce yık. Koruma bölümlerinde ise kalenin canını yüksek tut. Hedefler oyunun altında yazar.",
        ],
        ["Bir bölümü geçemiyorum, ne yapmalıyım?", "Eski bölümlerde eksik yıldızlarını tamamla ve ordunu güçlendir. Güçleri istediğin zaman geri alıp başka yere harcayabilirsin."],
        ["Günün savaşında ne değişiyor?", "Her gün yeni bir savaş gelir. O gün herkes aynı orduyla ve geliştirme olmadan savaşır."],
        ["Klavyeyle oynanır mı?", "Evet. 1–6 asker alır, Q, W ve E emir verir, R ve T büyü yapar, ok tuşları komutanı yürütür."],
      ]}
    />
  );
}

import { GamePage, gameMetadata } from "@/components/GamePage";
import { gununKelimesi as game } from "@/games/gunun-kelimesi/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Beş harfli bir kelime yaz ve “Gir” tuşuna bas.",
        "Yeşil ve altı çizgili harf doğru yerdedir.",
        "Sarı ve noktalı harf kelimede vardır ama yeri başkadır.",
        "Gri harf kelimede yoktur.",
        "Kelimeyi bulmak için altı tahminin var.",
      ]}
      tips={[
        "İlk tahminde sık geçen harfleri dene: A, E, İ, K, L, N, R.",
        "Ünlüleri erken bul; ünlü uyumu kalan harfleri daraltır.",
        "Aynı harf kelimede iki kez geçebilir.",
        "I ile İ, O ile Ö, U ile Ü ayrı harflerdir.",
      ]}
      questions={[
        ["Yeni kelime ne zaman gelir?", "Her gece Türkiye saatiyle 00:00’da. Aynı gün herkes aynı kelimeyi arar."],
        ["Kelimeyi bulamazsam ne olur?", "Doğru kelime gösterilir ve serin sona erer. Ertesi gün yeniden başlarsın."],
        ["Her tahmin sözlükte olmalı mı?", "Hayır. Oyun tahminini sözlükte aramaz, beş harf yazman yeterli."],
        ["Kelimeler zor mu?", "Günlük hayatta kullanılan, herkesin bildiği kelimeler seçilir. Özel isim yoktur."],
      ]}
    />
  );
}

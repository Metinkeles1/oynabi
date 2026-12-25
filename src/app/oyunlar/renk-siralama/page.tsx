import { GameShell } from "@/components/GameShell";
import { JsonLd } from "@/components/JsonLd";
import { gamePath } from "@/games";
import { renkSiralama as game } from "@/games/renk-siralama/meta";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { GameLoader } from "./GameLoader";

export const metadata = pageMetadata({
  title: `${game.name}: Günlük Bilye Bulmacası`,
  description: game.description,
  path: gamePath(game),
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VideoGame",
          name: game.name,
          description: game.description,
          url: site.url + gamePath(game),
          image: site.url + game.cover,
          inLanguage: "tr",
          genre: "Bulmaca",
          gamePlatform: "Web tarayıcısı",
          isAccessibleForFree: true,
        }}
      />
      <GameShell
        slug={game.slug}
        name={game.name}
        howToPlay={
          <ol className="list-decimal space-y-2 pl-5">
            <li>Bir tüpe dokun, en üstteki bilye seçilsin.</li>
            <li>Bilyeyi bırakmak istediğin tüpe dokun.</li>
            <li>Bilye yalnızca boş tüpe veya aynı renkteki bilyenin üstüne konur.</li>
            <li>Üst üste duran aynı renkli bilyeler, yer varsa birlikte gider.</li>
            <li>Bir tüpe en fazla dört bilye sığar.</li>
            <li>Her tüpte tek renk kalınca günün bölümü biter.</li>
          </ol>
        }
      >
        <GameLoader />
      </GameShell>
    </>
  );
}

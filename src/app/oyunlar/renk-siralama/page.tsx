import { GameShell } from "@/components/GameShell";
import { JsonLd } from "@/components/JsonLd";
import { gamePath } from "@/games";
import { renkSiralama as game } from "@/games/renk-siralama/meta";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { GameLoader } from "./GameLoader";
import { Details, HowToPlay } from "./Guide";

export const metadata = pageMetadata({
  title: `${game.name}: Günlük Bilye Bulmacası`,
  description: game.description,
  path: gamePath(game),
  shareImage: game.shareImage,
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
          image: site.url + game.shareImage,
          inLanguage: "tr",
          genre: "Bulmaca",
          gamePlatform: "Web tarayıcısı",
          isAccessibleForFree: true,
        }}
      />
      <GameShell slug={game.slug} name={game.name} howToPlay={<HowToPlay />} details={<Details />}>
        <GameLoader />
      </GameShell>
    </>
  );
}

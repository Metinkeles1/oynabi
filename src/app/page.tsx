import { CalendarLeaf } from "@/components/CalendarLeaf";
import { Greeting } from "@/components/Greeting";
import { GameList } from "@/components/GameList";
import { WeekStrip } from "@/components/WeekStrip";
import { gamePath, games } from "@/games";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";

export const metadata = {
  ...pageMetadata({ title: site.name, description: site.description, path: "/" }),
  title: { absolute: `${site.name}: Çocuklar İçin Ücretsiz Oyunlar` },
};

export default function Page() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-x-12 gap-y-10 px-4 pb-12 pt-2 lg:grid-cols-[20rem_minmax(0,1fr)] lg:pt-6">
      <div className="max-lg:order-2">
        <CalendarLeaf games={games.map((game) => ({ name: game.name, tagline: game.tagline, href: `${gamePath(game)}#gunun` }))} />
        <section className="mt-8">
          <h2 className="mb-3 font-display text-3xl">Bu hafta</h2>
          <WeekStrip slugs={games.map((game) => game.slug)} />
        </section>
      </div>

      <div className="grid content-start gap-8">
        <Greeting />
        <section>
          <h1 className="mb-3 font-display text-3xl lg:text-4xl">Oyunlar</h1>
          <GameList games={games} />
        </section>
        <p className="max-w-[60ch] text-ink-soft">
          Bölümleri bitir, yıldız topla, yeni arkadaşlar kazan. Günün oyunları her gece 00:00’da yenilenir.
          Üyelik yok, ücret yok. Yıldızların yalnızca bu tarayıcıda saklanır.
        </p>
      </div>
    </div>
  );
}

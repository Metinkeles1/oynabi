import { CalendarLeaf } from "@/components/CalendarLeaf";
import { GameList } from "@/components/GameList";
import { WeekStrip } from "@/components/WeekStrip";
import { gamePath, games } from "@/games";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";

export const metadata = {
  ...pageMetadata({ title: site.name, description: site.description, path: "/" }),
  title: { absolute: `${site.name}: Her Gün Yeni Bölüm, Ücretsiz Oyna` },
};

export default function Page() {
  const [featured] = games;

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-x-16 gap-y-10 px-4 pb-12 pt-2 lg:grid-cols-[24rem_minmax(0,1fr)] lg:pt-6">
      <CalendarLeaf name={featured.name} tagline={featured.tagline} href={gamePath(featured)} />

      <div className="grid content-start gap-10">
        <section>
          <h2 className="mb-3 font-display text-3xl lg:text-4xl">Bu hafta</h2>
          <WeekStrip slug={featured.slug} />
        </section>
        <section>
          <h2 className="mb-3 font-display text-3xl lg:text-4xl">Bütün oyunlar</h2>
          <GameList games={games} />
        </section>
        <p className="max-w-[60ch] text-ink-soft">
          Her gece 00:00’da yeni bölüm gelir ve herkes aynı bölümü oynar. Üyelik yok, ücret yok. Serin
          yalnızca bu tarayıcıda saklanır.
        </p>
      </div>
    </div>
  );
}

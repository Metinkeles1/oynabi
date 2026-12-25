import Link from "next/link";
import { CalendarLeaf } from "@/components/CalendarLeaf";
import { GameList } from "@/components/GameList";
import { categories, categoryPath, categorySlugs, gamePath, games } from "@/games";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";

export const metadata = {
  ...pageMetadata({ title: site.name, description: site.description, path: "/" }),
  title: { absolute: `${site.name}: Her Gün Yeni Bölüm, Ücretsiz Oyna` },
};

export default function Page() {
  const [featured] = games;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12 pt-2">
      <CalendarLeaf name={featured.name} tagline={featured.tagline} href={gamePath(featured)} />

      <section className="mt-12">
        <h2 className="mb-3 font-display text-3xl">Bütün oyunlar</h2>
        <GameList games={games} />
      </section>

      <nav aria-label="Kategoriler" className="mt-6 flex flex-wrap gap-x-4">
        {categorySlugs.map((slug) => (
          <Link key={slug} href={categoryPath(slug)} className="text-link">
            {categories[slug].title}
          </Link>
        ))}
      </nav>
    </div>
  );
}

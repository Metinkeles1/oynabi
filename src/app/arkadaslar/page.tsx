import { BuddyAlbum } from "@/components/BuddyAlbum";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Arkadaşlarım: Yıldız Topla, Yeni Arkadaş Kazan",
  description: "Oyunlardaki bölümleri bitirip yıldız topla, on altı bilye arkadaşın hepsini aç.",
  path: "/arkadaslar",
});

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-3 lg:pt-6">
      <h1 className="font-display text-4xl sm:text-5xl">Arkadaşlarım</h1>
      <p className="mb-3 mt-1 text-ink-soft">Bölümleri bitir, yıldız topla. Dokunduğun arkadaş oyunlarda yanında olur.</p>
      <BuddyAlbum />
    </div>
  );
}

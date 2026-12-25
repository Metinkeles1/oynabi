import type { MetadataRoute } from "next";
import { categoryPath, categorySlugs, gamePath, games } from "@/games";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/arkadaslar", ...games.map(gamePath), ...categorySlugs.map(categoryPath)].map((path) => ({
    url: new URL(path, site.url).href,
  }));
}

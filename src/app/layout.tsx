import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource/sofia-sans/400.css";
import "@fontsource/sofia-sans/700.css";
import "@fontsource/sofia-sans-extra-condensed/800.css";
import { categories, categoryPath, categorySlugs } from "@/games";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#D9E4E8" },
    { media: "(prefers-color-scheme: dark)", color: "#10171F" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <body className="flex min-h-svh flex-col bg-ground font-sans text-ink antialiased">
        <header className="mx-auto w-full max-w-5xl px-4 pt-1 lg:pt-3">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-lg font-bold">
            <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
              <rect x="3" y="3" width="26" height="26" rx="3" className="fill-paper" />
              <path d="M3 6a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v5H3z" className="fill-binding" />
              <circle cx="16" cy="20" r="6" className="fill-blue" />
            </svg>
            {site.name}
          </Link>
        </header>
        <main className="grow">{children}</main>
        <footer className="mx-auto w-full max-w-5xl px-4 pb-6">
          <nav aria-label="Kategoriler" className="flex flex-wrap gap-x-5 border-t border-ink-soft/40 pt-2">
            {categorySlugs.map((slug) => (
              <Link key={slug} href={categoryPath(slug)} className="text-link">
                {categories[slug].title}
              </Link>
            ))}
          </nav>
        </footer>
      </body>
    </html>
  );
}

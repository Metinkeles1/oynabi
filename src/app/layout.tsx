import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource/sofia-sans/400.css";
import "@fontsource/sofia-sans/700.css";
import "@fontsource/sofia-sans-extra-condensed/800.css";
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
      <body className="min-h-svh bg-ground font-sans text-ink antialiased">
        <header className="mx-auto w-full max-w-3xl px-4 pt-1">
          <Link href="/" className="inline-flex min-h-11 items-center font-bold">
            {site.name}
          </Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}

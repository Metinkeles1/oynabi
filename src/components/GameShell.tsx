"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { readStored } from "@/lib/storage";
import { currentStreak, parseStreak } from "@/lib/streak";
import { useToday } from "@/lib/useToday";

type Props = {
  slug: string;
  name: string;
  howToPlay: ReactNode;
  children: ReactNode;
};

function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export function GameShell({ slug, name, howToPlay, children }: Props) {
  const today = useToday();
  const streak = useSyncExternalStore(
    subscribeToStorage,
    () => (today ? currentStreak(parseStreak(readStored(`${slug}:streak`)), today) : 0),
    () => 0,
  );
  const [shareNote, setShareNote] = useState("");

  async function share() {
    const url = window.location.origin + window.location.pathname;
    try {
      if (navigator.share) {
        await navigator.share({ title: name, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareNote("Bağlantı kopyalandı.");
      }
    } catch (error) {
      // Paylaşım penceresini kapatmak hata sayılmaz.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareNote("Paylaşılamadı. Adresi tarayıcıdan kopyalayabilirsin.");
    }
  }

  return (
    <article className="mx-auto w-full max-w-xl px-4 pb-10">
      <header className="flex items-end justify-between gap-4 py-3">
        <h1 className="font-display text-4xl leading-none">{name}</h1>
        <p className="shrink-0 text-ink-soft">
          Seri: <strong className="text-ink">{streak} gün</strong>
        </p>
      </header>

      <div className="relative h-[62svh] min-h-80 overflow-hidden rounded-sm bg-paper text-ink shadow-leaf">
        {children}
      </div>

      <div className="mt-4 flex items-center gap-4">
        <button type="button" onClick={share} className="button">
          Paylaş
        </button>
        <p role="status" className="text-ink-soft">{shareNote}</p>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-3xl">Nasıl oynanır?</h2>
        {howToPlay}
      </section>
    </article>
  );
}

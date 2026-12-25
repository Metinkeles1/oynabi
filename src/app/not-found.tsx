import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-12">
      <h1 className="font-display text-4xl">Bu sayfa takvimde yok</h1>
      <p className="mb-6 mt-2 text-ink-soft">Adres yanlış yazılmış veya sayfa kaldırılmış olabilir.</p>
      <Link href="/" className="button">Günün oyununa dön</Link>
    </div>
  );
}
